// Kiriのハミング（旧名「眠る前の音楽」。D-47・設計書 60 C と C-追補）の曲・くり返し・タイマー・画面の文言。純粋関数だけを置く。
// 購読中（と無料トライアル中）だけ使える。音源はアプリに同梱（ios/App/App/SleepAudio/）。AI も通信も使わない。
// Web の本番ではこのモジュールは使われず、バンドルから消える（D-24）。消えるように、モジュールの直下には
// 文字列リテラル・数・関数だけを置く（配列・オブジェクトは関数の中で返す。kiriTalk.js と同じ約束）。

// 終わりにゆっくり小さくする長さ（秒）。ネイティブ側（KiriSleepAudioPlugin.swift の fadeSeconds）と同じ数（テストで照合）。
export const SLEEP_FADE_SECONDS = 60;
// 「止める」を押したとき、音を小さくしていく長さ（秒）。ネイティブ（KiriSleepAudioPlugin.swift の softStopSeconds）と同じ（テストで照合）。
export const SLEEP_SOFT_STOP_SECONDS = 1.0;
// 灯りの窓と再生中の行を出し入れする長さ（ミリ秒）。globals.css の .kiri-hum-reveal と合わせる（テストで照合）。止めたあと、この長さだけ中身を残す。
export const SLEEP_REVEAL_MS = 900;
// 前面にいるあいだ、再生の状態を読み直す間隔（ミリ秒）。バックグラウンド中の知らせを取りこぼしても表示がずれないように。
export const SLEEP_STATUS_POLL_MS = 20_000;

// 開発のモック（音を出さない見せかけ）で、全曲くり返しのときに 1 曲を何秒とみなすか（本物の曲は約 6 分）。
export const SLEEP_MOCK_TRACK_SECONDS = 360;
// くり返しの選択を覚えるキー（D-22 の getStorage。ネイティブでは Preferences）。中身は {"repeat":"all"|"one"}。
export const SLEEP_PREFS_STORAGE_KEY = "spiritual-diary.sleep.v1";

export const SLEEP_MUSIC_TITLE = "Kiriのハミング";
// 見出しの下に添える 1 行（70-fable-ruling 裁定 2-1）。ひとみうさの文（2026-11-17・一字一句このまま）。空にすれば出さない。
// 画面の声で書き、Kiri の口で勧めない・眠りへの効き目を言わない。
export const SLEEP_MUSIC_LEAD = "霧の谷から聞こえてくるメロディ。ゆっくりやわらかなひと時を。";
// 再生中の灯りの窓の縁（裁定 2-2 の 10）。"fade" = 枠なし・上下の端で薄く消える（案 A・ひとみうさ決定 2026-11-17）／"line" = 薄い枠（案 B）。
export const SLEEP_GLOW_EDGE = "fade";
// 灯りの丸のぼかし（px）。いまの入口の窓（倍率 1）は globals.css の .kiri-hum-orb と同じ 14px。大きい窓では √倍率 で広げる。
export const SLEEP_GLOW_BLUR_PX = 14;
// 静かな画面の大きい窓（D-61・見比べ index.html の Q3 b/c の値）。流す前は弱めの灯り、流れているときは大きく。
export const SLEEP_GLOW_IDLE_SCALE = 1.8;
export const SLEEP_GLOW_PLAYING_SCALE = 2.4;
export const SLEEP_GLOW_IDLE_HEIGHT_PX = 220;
export const SLEEP_GLOW_PLAYING_HEIGHT_PX = 330;
// 流す前（dim）の濃さ: 下限×0.8・上限×0.6（まだ流れていないので弱く）。
export const SLEEP_GLOW_DIM_MIN_RATIO = 0.8;
export const SLEEP_GLOW_DIM_MAX_RATIO = 0.6;
// 流れているあいだ、灯りの窓の下に出す 1 行（ひとみうさの文・2026-11-17・一字一句このまま）。止まる時刻は出さない（時刻の計算もしない。タイマーはネイティブ側のまま）。
export const SLEEP_PLAYING_LINE = "月灯りのそばでそっと静かに止まります。";
export const SLEEP_MUSIC_NOTE = "画面を消しても、流れつづけます。";
// 静かな画面（D-61）の文言。
export const SLEEP_BACK_LABEL = "戻る";
// 流れているとき、画面の下に小さく出す案内（目立たせない）。流れているあいだは選び直せないので「選べます」とは書かない。
export const SLEEP_CHOICES_HINT = "画面にふれると、曲やタイマーが出ます";
// ふれる所（灯りの窓のボタン）の読み上げ名。開いているかは aria-expanded で伝える。
export const SLEEP_CHOICES_TOGGLE_LABEL = "曲とタイマーを見る";
// 流れているときに出した選ぶ部分の下の注記（押せないわけ。今のアプリと同じく、止めてから選び直す）。
export const SLEEP_PLAYING_CHOICES_NOTE = "流れているあいだは、止めてから選び直せます。";
// 入口のボタンの読み上げ（流れているとき）。曲名は出さない（D-61）。
export const SLEEP_ENTRY_PLAYING_SUFFIX = "（流れています）";
export const SLEEP_PLAY_LABEL = "流す";
export const SLEEP_STOP_LABEL = "止める";
export const SLEEP_TIMER_LABEL = "おやすみタイマー";
export const SLEEP_REPEAT_LABEL = "くり返し";

// 曲（id はファイル名 ios/App/App/SleepAudio/<id>.m4a）。2026-12-09 ひとみうさが Suno で作った3曲に決定（① はハミングの声入り。歌の入った曲を「霧の谷の子守唄」に）。
export function sleepTracks() {
  return [
    { id: "sleep-01", title: "霧の谷の子守唄", titleEn: "Lullaby of the Misty Valley" },
    { id: "sleep-02", title: "木の葉からこぼれ落ちる星たち", titleEn: "Stars Falling Through the Leaves" },
    { id: "sleep-03", title: "月の湖", titleEn: "Moon Lake" },
  ];
}

export function sleepTrackOf(id) {
  return sleepTracks().find((track) => track.id === id) ?? null;
}

// おやすみタイマー（分）。ネイティブ（KiriSleepAudioPlugin.swift の allowedMinutes）と同じ（テストで照合）。
export function sleepTimerOptions() {
  return [30, 60, 90];
}

// くり返し（C-追補-2）。all = リストの順に流し、最後のあとは最初へ／one = 同じ曲をくり返す。
export function sleepRepeatOptions() {
  return [
    { id: "all", label: "全曲くり返し" },
    { id: "one", label: "1曲くり返し" },
  ];
}

export function defaultSleepRepeat() {
  return "all";
}

export function validSleepRepeat(repeat) {
  return sleepRepeatOptions().some((option) => option.id === repeat);
}

// 全曲くり返しの次の曲（リストの順・最後のあとは最初へ）。
export function nextSleepTrackId(id) {
  const tracks = sleepTracks();
  const index = tracks.findIndex((track) => track.id === id);
  return tracks[(index + 1) % tracks.length].id;
}

// 端末に覚えたくり返しの選択を読む。読めない・壊れているときは既定。
export function loadSleepRepeat(storage) {
  try {
    const parsed = JSON.parse(storage?.getItem(SLEEP_PREFS_STORAGE_KEY) ?? "null");
    return validSleepRepeat(parsed?.repeat) ? parsed.repeat : defaultSleepRepeat();
  } catch {
    return defaultSleepRepeat();
  }
}

export function saveSleepRepeat(storage, repeat) {
  if (!validSleepRepeat(repeat)) return false;
  try {
    storage.setItem(SLEEP_PREFS_STORAGE_KEY, JSON.stringify({ repeat }));
    return true;
  } catch {
    return false;
  }
}

export function defaultSleepMinutes() {
  return 30;
}

export function validSleepRequest({ track, minutes, repeat } = {}) {
  return Boolean(sleepTrackOf(track)) && sleepTimerOptions().includes(minutes) && validSleepRepeat(repeat);
}

// 再生中の灯りの丸（設計書 60 C-追補-5・70-fable-ruling 裁定 2-2）。窓が出たときに 1 回だけ呼ぶ。
// 霧の側の光: 読み解き中の灯りより暗く遅く（濃さ 下限 0.08〜0.14・上限 0.20〜0.30／呼吸 8〜12 秒／漂い 36〜60 秒／幅 ±24px）。
// 丸は 3 つ・金は 1 つまで（色は既存トークンのクラスだけ）。音に合わせない。位置は窓を 3 つに分けた中で揺らす（重なりすぎない）。
// scale: 大きい窓（静かな画面）では丸の大きさ・揺れ幅を scale 倍に、ぼかしを √scale 倍に（D-61）。位置・速さ・色は同じ。
// dim: 流す前の弱めの灯り（濃さ 下限×SLEEP_GLOW_DIM_MIN_RATIO・上限×SLEEP_GLOW_DIM_MAX_RATIO）。
export function sleepGlowOrbs(random = Math.random, { scale = 1, dim = false } = {}) {
  const between = (min, max) => min + random() * (max - min);
  const step = () => `${Math.round(between(-24, 24) * scale)}px`;
  const blur = `blur(${Math.round(SLEEP_GLOW_BLUR_PX * Math.sqrt(scale))}px)`;
  return ["bg-kiri-lilac", "bg-kiri-gold", "bg-kiri-rain"].map((color, index) => {
    const size = Math.round(between(44, 72) * scale);
    return {
      key: index,
      color,
      style: {
        width: size,
        height: size,
        filter: blur,
        left: `${Math.round(between(6 + index * 26, 20 + index * 26))}%`,
        top: `${Math.round(between(12, 46))}%`,
        "--wander": `${between(36, 60).toFixed(1)}s`,
        "--breathe": `${between(8, 12).toFixed(1)}s`,
        "--delay": `-${between(0, 40).toFixed(1)}s`,
        "--wx1": step(), "--wy1": step(), "--wx2": step(), "--wy2": step(), "--wx3": step(), "--wy3": step(),
        "--fog-min": Number((between(0.08, 0.14) * (dim ? SLEEP_GLOW_DIM_MIN_RATIO : 1)).toFixed(2)),
        "--fog-max": Number((between(0.2, 0.3) * (dim ? SLEEP_GLOW_DIM_MAX_RATIO : 1)).toFixed(2)),
      },
    };
  });
}

// 見出しの下の説明文を文ごとに分ける（「。」でかならず改行する。D-61）。文字列に改行は入れず、画面は 1 文ずつ block で出す。
export function sleepMusicLeadLines(lead = SLEEP_MUSIC_LEAD) {
  return lead.match(/[^。]+。?/g) ?? [];
}

// 結果画面・設定の入口のボタン（D-61）。曲名は出さず、流れているかは読み上げと動き（月の息・灯り）で伝える。
export function sleepEntryView(playing) {
  return { ariaLabel: playing ? `${SLEEP_MUSIC_TITLE}${SLEEP_ENTRY_PLAYING_SUFFIX}` : SLEEP_MUSIC_TITLE, playing: Boolean(playing) };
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
