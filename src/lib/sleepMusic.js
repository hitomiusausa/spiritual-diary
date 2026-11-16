// 眠る前の音楽（D-47・設計書 60 C）の曲・タイマー・画面の文言。純粋関数だけを置く。
// 購読中（と無料トライアル中）だけ使える。音源はアプリに同梱（ios/App/App/SleepAudio/）。AI も通信も使わない。
// Web の本番ではこのモジュールは使われず、バンドルから消える（D-24）。消えるように、モジュールの直下には
// 文字列リテラル・数・関数だけを置く（配列・オブジェクトは関数の中で返す。kiriTalk.js と同じ約束）。

// 終わりにゆっくり小さくする長さ（秒）。ネイティブ側（KiriSleepAudioPlugin.swift の fadeSeconds）と同じ数（テストで照合）。
export const SLEEP_FADE_SECONDS = 60;
// 前面にいるあいだ、再生の状態を読み直す間隔（ミリ秒）。バックグラウンド中の知らせを取りこぼしても表示がずれないように。
export const SLEEP_STATUS_POLL_MS = 20_000;

export const SLEEP_MUSIC_TITLE = "眠る前の音楽";
export const SLEEP_MUSIC_NOTE = "画面を消しても、流れつづけます。";
export const SLEEP_PLAY_LABEL = "流す";
export const SLEEP_STOP_LABEL = "止める";
export const SLEEP_TIMER_LABEL = "おやすみタイマー";

// 曲（id はファイル名 ios/App/App/SleepAudio/<id>.m4a。曲名は仮・ひとみうさが決める）。
export function sleepTracks() {
  return [
    { id: "sleep-01", title: "霧の谷の子守唄", titleEn: "Lullaby of the Misty Valley" },
    { id: "sleep-02", title: "灯りのそばで", titleEn: "By the Lantern" },
    { id: "sleep-03", title: "月の湖", titleEn: "Moon Lake" },
  ];
}

export function sleepTrackOf(id) {
  return sleepTracks().find((track) => track.id === id) ?? null;
}

// おやすみタイマー（分）。
export function sleepTimerOptions() {
  return [15, 30, 60];
}

export function defaultSleepMinutes() {
  return 30;
}

export function validSleepRequest({ track, minutes } = {}) {
  return Boolean(sleepTrackOf(track)) && sleepTimerOptions().includes(minutes);
}

function pad2(value) {
  return String(value).padStart(2, "0");
}

// 流れているときの 1 行（終わる時刻。毎秒の残り時間は出さない）。endsAt はミリ秒。
export function sleepEndLine(endsAt) {
  if (!Number.isFinite(endsAt)) return "";
  const end = new Date(endsAt);
  return `${end.getHours()}:${pad2(end.getMinutes())}ごろ、そっと小さくなって止まります`;
}

// 再生のエラーコード → Kiri の口調の案内。
export function sleepErrorMessage(code) {
  if (code === "missing_audio") return "……この曲は、まだ届いていないみたい。";
  return "……いまは音楽を流せないみたい。少ししてから、もう一度試してみて。";
}

// どこに出すか（設計書 60 C-1）。未購読には出さない。寄り添いの結果画面にも出さない（設定からは使える）。
export function showSleepMusic({ entitled, available, place, support = false }) {
  if (!entitled || !available) return false;
  if (place === "result" && support) return false;
  return true;
}
