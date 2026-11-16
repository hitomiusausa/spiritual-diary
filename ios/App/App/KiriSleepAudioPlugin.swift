import AVFoundation
import Capacitor
import Foundation
import MediaPlayer

// 眠る前の音楽（D-47・docs/plans/2026-11-16/premium/60-design-letter-music.md の C-2）。
// アプリに同梱した子守唄（SleepAudio/<id>.m4a）を AVAudioPlayer で流す。WKWebView の <audio> では
// volume を JavaScript から変えられず（Apple の Safari HTML5 Audio ガイド）、ロック中に JS のタイマーが止まりうるので、
// 再生・おやすみタイマー・最後のフェードはすべてここ（ネイティブ）で持つ。
// - ロック中も鳴る: AVAudioSession の category .playback ＋ Info.plist の UIBackgroundModes audio
// - session は流すときだけ有効にし、止めたら無効にする（2.5.4: バックグラウンドの音は実際に鳴らす間だけ）
// - フェード: AVAudioPlayer.setVolume(_:fadeDuration:)（iOS 10 以降）
// - ロック画面: MPNowPlayingInfoCenter（曲名）と MPRemoteCommandCenter（再生・一時停止）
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
    // おやすみタイマー（分）。src/lib/sleepMusic.js の sleepTimerOptions と同じ。
    private static let allowedMinutes: Set<Int> = [15, 30, 60]
    // 曲の id（= ファイル名）とロック画面に出す曲名。src/lib/sleepMusic.js の sleepTracks と同じ。
    private static let trackTitles: [String: String] = [
        "sleep-01": "霧の谷の子守唄",
        "sleep-02": "灯りのそばで",
        "sleep-03": "月の湖",
    ]
    private static let audioFolder = "SleepAudio"
    private static let audioExtension = "m4a"
    private static let artistName = "Kiri"

    private var player: AVAudioPlayer?
    private var trackId: String?
    private var minutes: Int?
    private var endsAt: Date?
    private var fadeWork: DispatchWorkItem?
    private var stopWork: DispatchWorkItem?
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
              let minutes = call.getInt("minutes"), Self.allowedMinutes.contains(minutes) else {
            call.reject("invalid request", "invalid_request")
            return
        }
        DispatchQueue.main.async {
            guard let url = Bundle.main.url(forResource: track, withExtension: Self.audioExtension, subdirectory: Self.audioFolder) else {
                call.reject("missing audio", "missing_audio")
                return
            }
            self.stopPlayback(deactivate: false)
            do {
                let session = AVAudioSession.sharedInstance()
                try session.setCategory(.playback, mode: .default)
                try session.setActive(true)
                let player = try AVAudioPlayer(contentsOf: url)
                player.numberOfLoops = -1 // 曲をくり返す（止めるのはタイマー）
                player.volume = 1
                player.prepareToPlay()
                guard player.play() else {
                    self.stopPlayback(deactivate: true)
                    call.reject("could not play", "unavailable")
                    return
                }
                self.player = player
                self.trackId = track
                self.minutes = minutes
                self.scheduleTimer(minutes: minutes)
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
            self.stopPlayback(deactivate: true)
            call.resolve(self.status())
        }
    }

    @objc func getStatus(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            call.resolve(self.status())
        }
    }

    // MARK: - タイマーとフェード

    private func scheduleTimer(minutes: Int) {
        let total = TimeInterval(minutes * 60)
        endsAt = Date().addingTimeInterval(total)
        let fade = DispatchWorkItem { [weak self] in
            self?.player?.setVolume(0, fadeDuration: Self.fadeSeconds)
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

    private func stopPlayback(deactivate: Bool) {
        fadeWork?.cancel()
        stopWork?.cancel()
        fadeWork = nil
        stopWork = nil
        let wasPlaying = player != nil
        player?.stop()
        player = nil
        trackId = nil
        minutes = nil
        endsAt = nil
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
        if let endsAt = endsAt { result["endsAt"] = (endsAt.timeIntervalSince1970 * 1000).rounded() }
        return result
    }

    // MARK: - ロック画面

    private func setNowPlaying(title: String) {
        MPNowPlayingInfoCenter.default().nowPlayingInfo = [
            MPMediaItemPropertyTitle: title,
            MPMediaItemPropertyArtist: Self.artistName,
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

// アプリの画面（Capacitor のブリッジ）。アプリの中のプラグイン KiriSleepAudio をここで登録する
// （Capacitor 公式「Custom Native iOS Code」の型: capacitorDidLoad で registerPluginInstance）。
class KiriBridgeViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(KiriSleepAudioPlugin())
    }
}
