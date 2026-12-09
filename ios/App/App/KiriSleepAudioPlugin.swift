import AVFoundation
import Capacitor
import Foundation
import MediaPlayer

// Kiriのハミング（旧名「眠る前の音楽」。D-47・docs/plans/2026-11-16/premium/60-design-letter-music.md の C-2・C-追補）。
// アプリに同梱した子守唄（SleepAudio/<id>.m4a）を AVAudioPlayer で流す。WKWebView の <audio> では
// volume を JavaScript から変えられず（Apple の Safari HTML5 Audio ガイド）、ロック中に JS のタイマーが止まりうるので、
// 再生・おやすみタイマー・最後のフェードはすべてここ（ネイティブ）で持つ。
// - ロック中も鳴る: AVAudioSession の category .playback ＋ Info.plist の UIBackgroundModes audio
// - session は流すときだけ有効にし、止めたら無効にする（2.5.4: バックグラウンドの音は実際に鳴らす間だけ）
// - フェード: AVAudioPlayer.setVolume(_:fadeDuration:)（iOS 10 以降）
// - ロック画面: MPNowPlayingInfoCenter（曲名）と MPRemoteCommandCenter（再生・一時停止）
// - くり返し: "one" は numberOfLoops = -1（stop まで同じ曲）。"all" は numberOfLoops = 0 で 1 回ずつ流し、
//   AVAudioPlayerDelegate の audioPlayerDidFinishPlaying で、先に prepareToPlay しておいた次の曲を鳴らす
//   （リストの順・最後のあとは最初へ。session は有効なままなのでロック中も進む。曲名も書きかえる）
// JavaScript 側の窓口は src/lib/sleepAudio.js（registerPlugin("KiriSleepAudio")）。
@objc(KiriSleepAudioPlugin)
public class KiriSleepAudioPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "KiriSleepAudioPlugin"
    public let jsName = "KiriSleepAudio"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "play", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stop", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getStatus", returnType: CAPPluginReturnPromise),
    ]

    // 終わりにゆっくり小さくする長さ（秒）。src/lib/sleepMusic.js の SLEEP_FADE_SECONDS と同じ（テストで照合）。
    private static let fadeSeconds: TimeInterval = 60
    // 「止める」を押したとき、ぷつっと切らずに小さくしていく長さ（秒）。2026-12-10 ひとみうさ「音もやさしくとめたい」。
    // src/lib/sleepMusic.js の SLEEP_SOFT_STOP_SECONDS と同じ（テストで照合）。
    private static let softStopSeconds: TimeInterval = 1.0
    // おやすみタイマー（分）。src/lib/sleepMusic.js の sleepTimerOptions と同じ（テストで照合）。
    private static let allowedMinutes: Set<Int> = [30, 60, 90]
    // くり返し。src/lib/sleepMusic.js の sleepRepeatOptions と同じ。
    private static let allowedRepeats: Set<String> = ["one", "all"]
    // 全曲くり返しの順（src/lib/sleepMusic.js の sleepTracks の順と同じ）。
    private static let trackOrder = ["sleep-01", "sleep-02", "sleep-03"]
    // 曲の id（= ファイル名）とロック画面に出す曲名。src/lib/sleepMusic.js の sleepTracks と同じ。
    private static let trackTitles: [String: String] = [
        "sleep-01": "霧の谷の子守唄",
        "sleep-02": "木の葉からこぼれ落ちる星たち",
        "sleep-03": "月の湖",
    ]
    private static let audioFolder = "SleepAudio"
    private static let audioExtension = "m4a"
    private static let artistName = "Kiri"
    // ロック画面のアルバム名＝機能の呼び名（70-fable-ruling 裁定 2-1）
    private static let albumName = "Kiriのハミング"

    private var player: AVAudioPlayer?
    // 全曲くり返しで次に鳴らす曲（先に prepareToPlay しておき、切り替わりの待ちを短くする）
    private var nextPlayer: AVAudioPlayer?
    private var nextTrackId: String?
    private var trackId: String?
    private var minutes: Int?
    private var repeatMode: String?
    private var endsAt: Date?
    // 終わりのフェードを始めた時刻（フェードの途中で曲が切り替わったら、その時点の音量で続ける）
    private var fadeStartedAt: Date?
    private var fadeWork: DispatchWorkItem?
    private var stopWork: DispatchWorkItem?
    // 「止める」で消えていく途中の曲（状態はもう止まったことにしてある）と、消え終わりの処理
    private var fadingOut: AVAudioPlayer?
    private var fadeOutWork: DispatchWorkItem?
    private var remoteTargets: [(MPRemoteCommand, Any)] = []
    private var interruptionObserver: NSObjectProtocol?

    public override func load() {
        // 電話などの中断: 終わって「再開してよい」と言われたら続きを流す（止めるのはシステム側）。
        interruptionObserver = NotificationCenter.default.addObserver(
            forName: AVAudioSession.interruptionNotification, object: AVAudioSession.sharedInstance(), queue: .main
        ) { [weak self] notification in
            guard let self = self, let player = self.player,
                  let info = notification.userInfo,
                  let typeValue = info[AVAudioSessionInterruptionTypeKey] as? UInt,
                  AVAudioSession.InterruptionType(rawValue: typeValue) == .ended,
                  let optionsValue = info[AVAudioSessionInterruptionOptionKey] as? UInt,
                  AVAudioSession.InterruptionOptions(rawValue: optionsValue).contains(.shouldResume) else { return }
            player.play()
            self.updateNowPlayingRate()
        }
    }

    deinit {
        if let observer = interruptionObserver { NotificationCenter.default.removeObserver(observer) }
    }

    @objc func play(_ call: CAPPluginCall) {
        guard let track = call.getString("track"), let title = Self.trackTitles[track],
              let minutes = call.getInt("minutes"), Self.allowedMinutes.contains(minutes),
              let repeatMode = call.getString("repeat"), Self.allowedRepeats.contains(repeatMode) else {
            call.reject("invalid request", "invalid_request")
            return
        }
        DispatchQueue.main.async {
            guard Self.audioURL(track) != nil else {
                call.reject("missing audio", "missing_audio")
                return
            }
            self.finishFadeOut()
            self.stopPlayback(deactivate: false)
            do {
                let session = AVAudioSession.sharedInstance()
                try session.setCategory(.playback, mode: .default)
                try session.setActive(true)
                guard let player = self.makePlayer(track: track, repeatMode: repeatMode), player.play() else {
                    self.stopPlayback(deactivate: true)
                    call.reject("could not play", "unavailable")
                    return
                }
                self.player = player
                self.trackId = track
                self.minutes = minutes
                self.repeatMode = repeatMode
                self.scheduleTimer(minutes: minutes)
                self.prepareNext(after: track)
                self.setUpRemoteCommands()
                self.setNowPlaying(title: title)
                call.resolve(self.status())
            } catch {
                self.stopPlayback(deactivate: true)
                call.reject("could not play", "unavailable")
            }
        }
    }

    @objc func stop(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.stopSoftly()
            call.resolve(self.status())
        }
    }

    @objc func getStatus(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            call.resolve(self.status())
        }
    }

    // MARK: - 曲と全曲くり返し

    private static func audioURL(_ track: String) -> URL? {
        Bundle.main.url(forResource: track, withExtension: audioExtension, subdirectory: audioFolder)
    }

    // 曲の player を作る。"one" は stop まで同じ曲（numberOfLoops = -1）、"all" は 1 回（0）で終わりの知らせを受ける。
    private func makePlayer(track: String, repeatMode: String) -> AVAudioPlayer? {
        guard let url = Self.audioURL(track), let player = try? AVAudioPlayer(contentsOf: url) else { return nil }
        player.numberOfLoops = repeatMode == "all" ? 0 : -1
        player.delegate = self
        player.volume = currentFadeVolume()
        player.prepareToPlay()
        return player
    }

    // 全曲くり返しのとき、次の曲を先に用意しておく（リストの順・最後のあとは最初へ）。
    private func prepareNext(after track: String) {
        nextPlayer = nil
        nextTrackId = nil
        guard repeatMode == "all", let index = Self.trackOrder.firstIndex(of: track) else { return }
        let next = Self.trackOrder[(index + 1) % Self.trackOrder.count]
        nextPlayer = makePlayer(track: next, repeatMode: "all")
        nextTrackId = nextPlayer == nil ? nil : next
    }

    // 曲が終わった（全曲くり返しのときだけ来る。電話などの中断では来ない＝Apple の文書）。次の曲へ。
    fileprivate func advance(from finished: AVAudioPlayer) {
        guard finished === player, repeatMode == "all" else { return }
        guard let next = nextPlayer, let nextId = nextTrackId, let title = Self.trackTitles[nextId] else {
            stopPlayback(deactivate: true)
            notifyListeners("stateChange", data: status())
            return
        }
        // フェードの途中なら、その時点の音量で始めて、残りの秒数で 0 へ続ける（1 に跳ね戻る段差を出さない）
        next.volume = currentFadeVolume()
        guard next.play() else {
            stopPlayback(deactivate: true)
            notifyListeners("stateChange", data: status())
            return
        }
        if let remaining = remainingFadeSeconds() { next.setVolume(0, fadeDuration: remaining) }
        player = next
        trackId = nextId
        setNowPlaying(title: title)
        prepareNext(after: nextId)
        notifyListeners("stateChange", data: status())
    }

    // 終わりのフェードの中での今の音量（直線で近似。setVolume(_:fadeDuration:) の曲線は文書に無い）。
    private func currentFadeVolume() -> Float {
        guard let remaining = remainingFadeSeconds() else { return 1 }
        return Float(max(0, min(1, remaining / Self.fadeSeconds)))
    }

    private func remainingFadeSeconds() -> TimeInterval? {
        guard fadeStartedAt != nil, let endsAt = endsAt else { return nil }
        return max(0, endsAt.timeIntervalSinceNow)
    }

    // MARK: - タイマーとフェード

    private func scheduleTimer(minutes: Int) {
        let total = TimeInterval(minutes * 60)
        endsAt = Date().addingTimeInterval(total)
        let fade = DispatchWorkItem { [weak self] in
            guard let self = self else { return }
            self.fadeStartedAt = Date()
            let remaining = self.remainingFadeSeconds() ?? Self.fadeSeconds
            self.player?.setVolume(0, fadeDuration: remaining)
        }
        let stop = DispatchWorkItem { [weak self] in
            guard let self = self else { return }
            self.stopPlayback(deactivate: true)
            self.notifyListeners("stateChange", data: self.status())
        }
        fadeWork = fade
        stopWork = stop
        // 壁時計で数える（端末の時刻どおりに止まる）
        DispatchQueue.main.asyncAfter(wallDeadline: .now() + max(0, total - Self.fadeSeconds), execute: fade)
        DispatchQueue.main.asyncAfter(wallDeadline: .now() + total, execute: stop)
    }

    // 「止める」：状態はすぐ止まったことにし（画面・ロック画面・タイマーはすぐ片づく）、音だけ softStopSeconds かけて小さくしてから止める。
    // 消えていく途中で「流す」が押されたら、play の先頭の finishFadeOut で残りをすぐ止める。
    private func stopSoftly() {
        guard let current = player else {
            stopPlayback(deactivate: true)
            return
        }
        current.delegate = nil
        player = nil
        stopPlayback(deactivate: false)
        finishFadeOut()
        fadingOut = current
        current.setVolume(0, fadeDuration: Self.softStopSeconds)
        let work = DispatchWorkItem { [weak self] in
            guard let self = self else { return }
            self.fadingOut?.stop()
            self.fadingOut = nil
            self.fadeOutWork = nil
            if self.player == nil {
                // ほかのアプリの音に「戻ってよい」と知らせる
                try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
            }
        }
        fadeOutWork = work
        DispatchQueue.main.asyncAfter(deadline: .now() + Self.softStopSeconds + 0.1, execute: work)
    }

    private func finishFadeOut() {
        fadeOutWork?.cancel()
        fadeOutWork = nil
        fadingOut?.stop()
        fadingOut = nil
    }

    private func stopPlayback(deactivate: Bool) {
        fadeWork?.cancel()
        stopWork?.cancel()
        fadeWork = nil
        stopWork = nil
        let wasPlaying = player != nil
        player?.delegate = nil
        player?.stop()
        player = nil
        nextPlayer?.delegate = nil
        nextPlayer = nil
        nextTrackId = nil
        trackId = nil
        minutes = nil
        repeatMode = nil
        endsAt = nil
        fadeStartedAt = nil
        removeRemoteCommands()
        MPNowPlayingInfoCenter.default().nowPlayingInfo = nil
        if deactivate && wasPlaying {
            // ほかのアプリの音に「戻ってよい」と知らせる
            try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
        }
    }

    private func status() -> [String: Any] {
        var result: [String: Any] = ["playing": player != nil, "paused": player.map { !$0.isPlaying } ?? false]
        if let trackId = trackId { result["track"] = trackId }
        if let minutes = minutes { result["minutes"] = minutes }
        if let repeatMode = repeatMode { result["repeat"] = repeatMode }
        if let endsAt = endsAt { result["endsAt"] = (endsAt.timeIntervalSince1970 * 1000).rounded() }
        return result
    }

    // MARK: - ロック画面

    private func setNowPlaying(title: String) {
        MPNowPlayingInfoCenter.default().nowPlayingInfo = [
            MPMediaItemPropertyTitle: title,
            MPMediaItemPropertyArtist: Self.artistName,
            MPMediaItemPropertyAlbumTitle: Self.albumName,
            MPNowPlayingInfoPropertyPlaybackRate: 1.0,
        ]
    }

    private func updateNowPlayingRate() {
        guard var info = MPNowPlayingInfoCenter.default().nowPlayingInfo else { return }
        info[MPNowPlayingInfoPropertyPlaybackRate] = (player?.isPlaying ?? false) ? 1.0 : 0.0
        MPNowPlayingInfoCenter.default().nowPlayingInfo = info
    }

    private func setUpRemoteCommands() {
        removeRemoteCommands()
        let center = MPRemoteCommandCenter.shared()
        let play = center.playCommand.addTarget { [weak self] _ in
            guard let player = self?.player else { return .noSuchContent }
            player.play()
            self?.updateNowPlayingRate()
            return .success
        }
        let pause = center.pauseCommand.addTarget { [weak self] _ in
            guard let player = self?.player else { return .noSuchContent }
            player.pause()
            self?.updateNowPlayingRate()
            return .success
        }
        let toggle = center.togglePlayPauseCommand.addTarget { [weak self] _ in
            guard let player = self?.player else { return .noSuchContent }
            if player.isPlaying { player.pause() } else { player.play() }
            self?.updateNowPlayingRate()
            return .success
        }
        center.playCommand.isEnabled = true
        center.pauseCommand.isEnabled = true
        center.togglePlayPauseCommand.isEnabled = true
        remoteTargets = [(center.playCommand, play), (center.pauseCommand, pause), (center.togglePlayPauseCommand, toggle)]
    }

    private func removeRemoteCommands() {
        for (command, target) in remoteTargets {
            command.removeTarget(target)
            command.isEnabled = false
        }
        remoteTargets = []
    }
}

// 曲の終わりの知らせ（AVAudioPlayerDelegate）。どのスレッドで来るかは文書に無いので、main に移して扱う。
extension KiriSleepAudioPlugin: AVAudioPlayerDelegate {
    public func audioPlayerDidFinishPlaying(_ finished: AVAudioPlayer, successfully flag: Bool) {
        DispatchQueue.main.async { [weak self] in self?.advance(from: finished) }
    }

    public func audioPlayerDecodeErrorDidOccur(_ failed: AVAudioPlayer, error: Error?) {
        DispatchQueue.main.async { [weak self] in
            guard let self = self, failed === self.player else { return }
            self.stopPlayback(deactivate: true)
            self.notifyListeners("stateChange", data: self.status())
        }
    }
}

// アプリの画面（Capacitor のブリッジ）。アプリの中のプラグイン KiriSleepAudio をここで登録する
// （Capacitor 公式「Custom Native iOS Code」の型: capacitorDidLoad で registerPluginInstance）。
class KiriBridgeViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(KiriSleepAudioPlugin())
    }
}
