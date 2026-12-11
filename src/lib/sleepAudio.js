// Kiriのハミングの再生（D-47・設計書 60 C-2・C-追補）。iOS ではアプリの中のネイティブのプラグイン KiriSleepAudio が鳴らす
// （AVAudioPlayer・ロック中も鳴る・フェードとタイマーもネイティブ側）。ここは JavaScript からの窓口だけ。
// - iOS（ネイティブ）: @capacitor/core の registerPlugin で KiriSleepAudio を呼ぶ（動的 import。Web では読み込まない）
// - 開発のモック購入（NEXT_PUBLIC_KIRI_IAP_MOCK=1）の Web: 音を出さない見せかけの再生（状態だけ）。画面の確認用
// - それ以外: 使えない（available=false）
// Web の本番ではこのモジュールは使われず、バンドルから消える（D-24）。モジュールの直下には関数と null だけを置く。
import { isNativePlatform } from "./native";
import { SLEEP_MOCK_TRACK_SECONDS, sleepTracks, validSleepRepeat, validSleepRequest } from "./sleepMusic";

const stopped = () => ({ playing: false, track: null, minutes: null, repeat: null, endsAt: null });

function normalizeStatus(raw) {
  if (!raw || raw.playing !== true) return stopped();
  const endsAt = Number(raw.endsAt);
  const minutes = Number(raw.minutes);
  return {
    playing: true,
    track: typeof raw.track === "string" ? raw.track : null,
    minutes: Number.isFinite(minutes) ? minutes : null,
    repeat: validSleepRepeat(raw.repeat) ? raw.repeat : null,
    endsAt: Number.isFinite(endsAt) ? endsAt : null,
  };
}

// 失敗の形をそろえる（Capacitor の reject は code を持つ）。
function failure(error) {
  const code = typeof error?.code === "string" ? error.code : typeof error?.message === "string" && error.message === "missing_audio" ? "missing_audio" : "unavailable";
  return { ok: false, code };
}

function createNativeBackend(loadCore) {
  let plugin = null;
  // 注意: Capacitor のプラグインは Proxy で、then を含むどの名前もネイティブの呼び出しになる（＝thenable）。
  // async 関数から plugin を返したり await したりすると、ネイティブの「then」を待ち続けて止まる
  // （2026-12-09 実機で「流す」が押されたまま鳴らなかった原因）。plugin は変数に置き、await しない。
  const ensure = async () => {
    if (!plugin) {
      const { registerPlugin } = await loadCore();
      plugin = registerPlugin("KiriSleepAudio");
    }
  };
  return {
    async play(request) { await ensure(); return normalizeStatus(await plugin.play(request)); },
    async stop() { await ensure(); await plugin.stop(); return stopped(); },
    async getStatus() { await ensure(); return normalizeStatus(await plugin.getStatus()); },
  };
}

// 音を出さない見せかけ（開発のモック購入だけ）。終わる時刻を過ぎたら止まったことにする。
// 全曲くり返しでは 1 曲を SLEEP_MOCK_TRACK_SECONDS とみなし、経過時間から今の曲を出す（リストの順・最後のあとは最初へ）。
function createMockBackend(now) {
  let status = stopped();
  let startedAt = 0;
  let startTrack = null;
  const current = () => {
    if (!status.playing) return status;
    if (status.endsAt <= now()) { status = stopped(); return status; }
    if (status.repeat === "all") {
      const ids = sleepTracks().map((item) => item.id);
      const advanced = Math.floor((now() - startedAt) / (SLEEP_MOCK_TRACK_SECONDS * 1000));
      status = { ...status, track: ids[(ids.indexOf(startTrack) + advanced) % ids.length] };
    }
    return status;
  };
  return {
    async play({ track, minutes, repeat }) {
      startedAt = now();
      startTrack = track;
      status = { playing: true, track, minutes, repeat, endsAt: startedAt + minutes * 60_000 };
      return status;
    },
    async stop() { status = stopped(); return status; },
    async getStatus() { return current(); },
  };
}

// deps はテストで差し替える。
export function createSleepAudio({
  native = isNativePlatform(),
  mock = process.env.NEXT_PUBLIC_KIRI_IAP_MOCK === "1",
  loadCore = () => import("@capacitor/core"),
  now = () => Date.now(),
} = {}) {
  const backend = native ? createNativeBackend(loadCore) : mock ? createMockBackend(now) : null;
  // 結果画面と設定のカードが同時にあるとき、片方で流す・止めると、もう片方にも知らせる。
  const listeners = new Set();
  const notify = (status) => { for (const listener of listeners) listener(status); };
  return {
    available: Boolean(backend),
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    async play(request) {
      if (!backend || !validSleepRequest(request)) return { ok: false, code: "unavailable" };
      try {
        const status = await backend.play(request);
        notify(status);
        return { ok: true, status };
      } catch (error) { return failure(error); }
    },
    async stop() {
      if (!backend) return { ok: true, status: stopped() };
      try {
        const status = await backend.stop();
        notify(status);
        return { ok: true, status };
      } catch (error) { return failure(error); }
    },
    async getStatus() {
      if (!backend) return stopped();
      try { return await backend.getStatus(); } catch { return stopped(); }
    },
  };
}

// 止まっている状態（画面の初期値。D-61 の useSleepStatus）。
export function stoppedSleepStatus() {
  return stopped();
}

let shared = null;

// アプリの中で 1 つだけ（結果画面と設定のカードが同じ状態を読む）。
export function getSleepAudio() {
  shared ??= createSleepAudio();
  return shared;
}
