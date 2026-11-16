// 月の手紙（D-46 2-2・4-5）。端末で作る抜き書きと、受け取れるかどうかの判定と、画面の文言。純粋関数だけを置く。
// AI は呼ばない（送るのは画面側から /api/letter へ）。日付は端末の地域の暦で数える（振り返り＝lookback.js と同じ日）。
// Web の本番ではこのモジュールは使われず、バンドルから消える（D-24・F-B6）。消えるように、モジュールの直下には
// 文字列リテラルと関数だけを置く（配列・オブジェクト・変数を埋め込んだ文字列を置かない。kiriTalk.js と同じ約束）。
// 文言の規律: 「暗号化」「パスワード」「占い」「無制限」「パターン分析」を使わない（テストで検査）。
import { detectCrisis } from "./kiriSafety";
import { findMood } from "./moods";
import {
  LETTER_EVENT_MAX_CHARS, LETTER_INTUITION_MAX_CHARS, LETTER_KIRI_LINE_MAX_CHARS,
  LETTER_MAX_DAYS, LETTER_MIN_DAYS, LETTER_MOOD_MAX_CHARS, LETTER_TOP_MOODS_MAX, NICKNAME_MAX_CHARS,
} from "./inputContract";
import { compareMonth, groupRecordsByDay, kiriLineOf, monthOf, shiftMonth } from "./lookback";

// 切り方（2-2）。"off" にすると約束は 2 つに戻り、手紙のカードも入口カードの 1 行も出さない。
export const LETTER_FEATURE = "on";

export function letterFeatureOn(feature = LETTER_FEATURE) {
  return feature === "on";
}

// 手紙の作り方（D-47）。"local"＝端末の中だけで組み立てる（AI もサーバーも使わない・既定）／
// "ai"＝保留中の AI 版（確認画面 → /api/letter。サーバーも環境変数 KIRI_LETTER_AI=1 のときだけ動く）。
// AI 版に戻す手順は docs/plans/2026-11-16/premium/60-design-letter-music.md の B-6。
export const LETTER_MODE = "local";

// 谷の便り（73 の 4-1）の置き場所。"before"＝書き出しのすぐあと（記録の前・ひとみうさの決定 2026-11-17）／
// "ps"＝署名のあとに「追伸」／"off"＝入れない。
export const LETTER_VALLEY_NEWS = "before";

export function letterUsesAi(mode = LETTER_MODE) {
  return mode === "ai";
}

// 購読者ごとのひと月の上限（サーバーの apiGuard.js の LETTER_USER_MONTHLY_LIMIT_DEFAULT と同じ数字。テストで照合）。
// 画面の約束・設定の「購読中にできること」はここから作る（数字を直書きしない）。
export function letterMonthlyLimit() {
  return 3;
}

// 入口カードの 1 行を探す範囲（今月を除いて、さかのぼる月の数）。
function lookbackMonths() {
  return 12;
}

function pad2(value) {
  return String(value).padStart(2, "0");
}

// 月のキー（例 "2026-10"）。手紙の保存・抜き書き・サーバーの month と同じ形。
export function letterMonthKey({ year, month }) {
  return `${year}-${pad2(month)}`;
}

export function parseLetterMonth(key) {
  const match = /^(\d{4})-(\d{2})$/.exec(key ?? "");
  if (!match) return null;
  const month = Number(match[2]);
  if (month < 1 || month > 12) return null;
  return { year: Number(match[1]), month };
}

function clipText(value, limit) {
  return typeof value === "string" ? value.trim().slice(0, limit) : "";
}

function moodLabelOf(record) {
  return clipText(findMood(record?.entry?.emoji)?.label, LETTER_MOOD_MAX_CHARS);
}

// 寄り添いの案内が出た記録・危機の言葉を含む記録（2-2「送らないもの」）。
export function isSensitiveRecord(record) {
  if (record?.result?.support) return true;
  const entry = record?.entry ?? {};
  // 判定するのは送る欄（出来事・直感・Kiri のひとこと）と、気分の古い自由記述欄。
  return detectCrisis(entry.event, entry.intuition, entry.mood, kiriLineOf(record));
}

// 1 件の記録から、抜き書きの 1 日ぶん。気分・出来事・直感のどれも無ければ null（手紙に使える記録ではない）。
function digestDayOf(dayKey, record) {
  const day = {
    day: dayKey,
    mood: moodLabelOf(record),
    event: clipText(record?.entry?.event, LETTER_EVENT_MAX_CHARS),
    intuition: clipText(record?.entry?.intuition, LETTER_INTUITION_MAX_CHARS),
    kiriLine: clipText(kiriLineOf(record) ?? "", LETTER_KIRI_LINE_MAX_CHARS),
  };
  if (!day.mood && !day.event && !day.intuition) return null;
  return day;
}

// その月の「手紙に使える日」（日付順・古い順）。日ごとに 1 件。
// 寄り添いの案内か危機の言葉が 1 件でもあった日は、その日まるごと送らない（同じ日の別の記録から、その日の重さを伝えないため）。
// 残った日の中では、いちばん新しい記録のうち、手紙に使えるもの。
function usableDaysOf(history, { year, month }) {
  const prefix = `${letterMonthKey({ year, month })}-`;
  const byDay = groupRecordsByDay(history);
  const days = [];
  for (const [key, records] of byDay) {
    if (!key.startsWith(prefix)) continue;
    if (records.some(isSensitiveRecord)) continue;
    const sorted = [...records].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
    for (const record of sorted) {
      const day = digestDayOf(key, record);
      if (day) { days.push({ day, record }); break; }
    }
  }
  return days.sort((a, b) => (a.day.day < b.day.day ? -1 : a.day.day > b.day.day ? 1 : 0));
}

// 多すぎるときは、最初と最後を含めて等間隔に選ぶ（乱数を使わない＝毎回同じ結果）。
function pickEvenly(items, limit) {
  if (items.length <= limit) return items;
  const picked = [];
  for (let i = 0; i < limit; i += 1) picked.push(items[Math.round((i * (items.length - 1)) / (limit - 1))]);
  return picked;
}

// 抜き書きに使った記録の中で、よく選んだ気分（多い順・同数なら早く選んだ順。数だけ）。
function topMoodsOf(entries) {
  const counts = new Map();
  entries.forEach(({ day }, order) => {
    if (!day.mood) return;
    const current = counts.get(day.mood) ?? { label: day.mood, count: 0, firstSeen: order };
    current.count += 1;
    counts.set(day.mood, current);
  });
  return [...counts.values()]
    .sort((a, b) => b.count - a.count || a.firstSeen - b.firstSeen)
    .slice(0, LETTER_TOP_MOODS_MAX)
    .map(({ label, count }) => ({ label, count }));
}

// 端末版の手紙（kiriLetterLocal.js）が使う、その月の手紙に使える日（[{ day, record }]・古い順）。3 日に満たなければ null。
export function letterUsableDays(history, { year, month } = {}) {
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) return null;
  const usable = usableDaysOf(history, { year, month });
  return usable.length >= LETTER_MIN_DAYS ? usable : null;
}

// 端末版のひと月の回数（D-47）: 端末に残っている手紙のうち、受け取った日（createdAt）が端末の地域の暦の今月のもの。
// サーバーの回数は使わない。新しい保存の場所も足さない。
export function lettersReceivedThisMonth(letters, now = new Date()) {
  const current = monthOf(now);
  return (Array.isArray(letters) ? letters : []).filter((letter) => {
    const time = Date.parse(letter?.createdAt ?? "");
    return Number.isFinite(time) && compareMonth(monthOf(new Date(time)), current) === 0;
  }).length;
}

// /api/letter に送る抜き書き（形は T3 の 20-build-log 参照）。手紙に使える日が 3 日に満たなければ null。
// 送らないもの: 寄り添いの日・危機の言葉の記録・生年月日・命式・会話。
export function buildLetterDigest(history, { year, month, nickname = "" } = {}) {
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) return null;
  const usable = usableDaysOf(history, { year, month });
  if (usable.length < LETTER_MIN_DAYS) return null;
  return {
    month: letterMonthKey({ year, month }),
    nickname: clipText(nickname, NICKNAME_MAX_CHARS),
    dayCount: usable.length,
    topMoods: topMoodsOf(usable),
    days: pickEvenly(usable, LETTER_MAX_DAYS).map(({ day }) => day),
  };
}

export function findLetter(letters, monthKey) {
  return (Array.isArray(letters) ? letters : []).find((letter) => letter?.month === monthKey) ?? null;
}

// その月の手紙の状態。
//   "received"  受け取り済み（購読していなくても読める）
//   "current"   今月（「月が明けたら受け取れます」）
//   "future"    来月より先（何も出さない）
//   "too_few"   手紙に使える日が 3 日に満たない（何も出さない）
//   "available" 受け取れる
export function letterEligibility(history, letters, { year, month }, now = new Date()) {
  const key = letterMonthKey({ year, month });
  if (findLetter(letters, key)) return "received";
  const order = compareMonth({ year, month }, monthOf(now));
  if (order === 0) return "current";
  if (order > 0) return "future";
  return buildLetterDigest(history, { year, month }) ? "available" : "too_few";
}

// 入口カード（購読中）の 1 行に使う月。先月から 12 か月さかのぼって、受け取れるいちばん新しい月。無ければ null。
export function latestWaitingMonth(history, letters, now = new Date()) {
  const current = monthOf(now);
  for (let delta = 1; delta <= lookbackMonths(); delta += 1) {
    const target = shiftMonth(current, -delta);
    if (letterEligibility(history, letters, target, now) === "available") return target;
  }
  return null;
}

// 入口カード（購読中）の手紙の 1 行に使う月。寄り添いの結果画面（support）では出さない（R-P2-2・Ruling 3）。
// 書き出しの問いを history[0].result.support で止めるのと同じ規律（重い日には、次の誘いを置かない）。
export function entryLetterMonth({ entitled, support, history, letters, now = new Date(), feature = LETTER_FEATURE }) {
  if (!entitled || support || !letterFeatureOn(feature)) return null;
  return latestWaitingMonth(history, letters, now);
}

// 振り返りの手紙のカードの出し分け（4-5・Ruling 3）。null なら何も出さない。
//   received  受け取り済み（購読していなくても読める）
//   available 受け取りのボタン（購読中だけ）
//   current   今月（「月が明けたら」。購読中だけ）
//   too_few   過ぎた月で、手紙に使える日が 1〜2 日（「記録が3日以上ある月に…」。購読中だけ。A1-05）
// 未購読の人には、受け取りのボタンも誘いも出さない。切り替えが off なら何も出さない。
// supportRecent: 直近の記録が寄り添いの結果（history[0].result.support）。次の記録を書くまで、受け取りのボタンと
// 記録不足の 1 行は出さない（重い日には次の誘いを置かない。入口カードと同じ規律。Ruling 19）。受け取り済みと今月の 1 行はそのまま。
export function letterCardView({ history, letters, month, entitled, supportRecent = false, now = new Date(), feature = LETTER_FEATURE }) {
  if (!letterFeatureOn(feature) || !month) return null;
  const status = letterEligibility(history, letters, month, now);
  if (status === "received") {
    return { mode: "received", title: letterTitle(month), content: findLetter(letters, letterMonthKey(month)).content };
  }
  if (!entitled) return null;
  if (supportRecent && (status === "available" || status === "too_few")) return null;
  if (status === "available") return { mode: "available", title: LETTER_CARD_TITLE, buttonLabel: letterReceiveLabel(month) };
  if (status === "current") return { mode: "current", note: letterCurrentMonthNote(month) };
  // 記録が 1 件も無い過ぎた月には出さない（その月に手紙に使える日が 1 日以上あるときだけ）。
  if (status === "too_few" && usableDaysOf(history, month).length > 0) return { mode: "too_few", note: letterTooFewNote() };
  return null;
}

// /api/letter に送る本文。抜き書き（buildLetterDigest）と匿名の ID だけ。
export function letterRequestBody({ digest, appUserId }) {
  return { ...(typeof appUserId === "string" && appUserId ? { appUserId } : {}), digest };
}

// /api/letter の返事を読む。手紙／危機（固定の文と窓口カード）／失敗（エラーコード）。
export function letterOutcome(ok, data) {
  if (ok && data?.success && data.support) return { kind: "support" };
  const content = typeof data?.letter === "string" ? data.letter.trim() : "";
  if (ok && data?.success && content) return { kind: "letter", content };
  return { kind: "error", code: data?.code };
}

// ---- 画面の文言（4-5） ----
export const LETTER_CARD_TITLE = "Kiriからの手紙";
export const LETTER_CONFIRM_ACCEPT = "お願いする";
export const LETTER_CONFIRM_DECLINE = "やめておく";
export const LETTER_WRITING = "Kiriが手紙を書いています…";
// 書いている間の行の下に小さく出す（取りやめのボタンは無い。D-46 Ruling 1）。
// Ruling 20 の推奨案（言い回しはひとみうさが替えてよい）。アプリを閉じると届かないことがあるため、開いたままにしてと添える。
export const LETTER_WRITING_CLOSE_NOTE = "この画面を閉じても、届いたら残しておくね。アプリは開いたままにしていてね。";
export const LETTER_CONSENT_REVOKED = "……いまは、AIへの送信の同意が取り消されているから、手紙をお願いできないみたい。「Kiriに読み解いてもらう」を押したときの確認画面で同意すると、またお願いできるよ。";
// 同じ月で、うまく書けないことが 2 回続いたとき（Ruling 16 の推奨案。言い回しはひとみうさが替えてよい）。
export const LETTER_UNUSABLE_TODAY = "……この月の手紙は、今日はうまく書けないみたい。また明日、お願いしてみて。";
// 端末版の手紙の下に添える注記（AI がつくった文ではないので、AI 生成の表示の代わりに。D-47）。
export const LETTER_LOCAL_NOTE = "この手紙は、あなたの記録から、この端末の中で組み立てています。未来を約束するものではありません。";
export const LETTER_SAVE_FAILED = "手紙は届きましたが、端末に保存できていません。アプリを閉じる前に「保存をもう一度試す」から保存してください。";

// 確認画面の本文（S-P1-3・Ruling 8）。実際に送る項目（buildLetterDigest の nickname・dayCount・topMoods・days の
// mood/event/intuition/kiriLine）と一致させる（テストで照合）。読みやすいよう短い段落 3 つに分ける。
export function letterConfirmParagraphs() {
  return [
    `この月の記録から、日ごとの気分・出来事と直感の書き出し（先頭の一部）・そのときのKiriのひとことと、ニックネーム・書いた日数・よく選んだ気分の数を抜き書きします。送るのは最大${LETTER_MAX_DAYS}日分です。`,
    "寄り添いの案内が出た日と、つらい気持ちを表す言葉のある日の記録は送りません。",
    "くうが株式会社のサーバーを経由して、米国の会社 Anthropic社のAI（Claude）に送り、手紙を書いてもらいます。運営者のサーバーには保存しません。Anthropic社では、通常30日以内に削除されます（例外はプライバシーポリシーをご覧ください）。",
  ];
}

// 確認画面の注記（Ruling 7 の推奨文。最終の言い回しはひとみうさが決める）。
export function letterConfirmNote() {
  return `手紙は、1つの月に1通です。お願いできるのは、ひと月に${letterMonthlyLimit()}通まで。受け取った手紙は、この端末に残ります。`;
}

// 記録が 3 日に満たない過ぎた月の 1 行（A1-05・Ruling 13）。
export function letterTooFewNote() {
  return `記録が${LETTER_MIN_DAYS}日以上ある月に、手紙を書けるよ。`;
}

export function letterReceiveLabel({ month }) {
  return `${month}月の手紙を受け取る`;
}

export function letterCurrentMonthNote({ month }) {
  return `${month}月の手紙は、月が明けたら受け取れます。`;
}

export function letterTitle({ month }) {
  return `${month}月の手紙`;
}

export function letterConfirmTitle({ month }) {
  return `${month}月の手紙をお願いしますか？`;
}

// 入口カード（購読中）の 1 行。
export function letterWaitingLine({ month }) {
  return `${month}月の手紙を受け取れます`;
}

// /api/letter のエラーコード → Kiri の口調の案内。
export function letterErrorMessage(code) {
  switch (code) {
    case "not_entitled":
      return "……いまは手紙を書けないみたい。『Kiriと話す』を確かめてみて。";
    case "user_monthly_limit":
      return "……今月の手紙は、ここまでにしておくね。月が変わったら、また書かせて。";
    case "daily_limit":
      return "……今日はたくさんの手紙を書いて、わたしも少し休んでいるんだ。また明日、お願いしてみて。";
    default:
      return "……いまは言葉がうまくまとまらないみたい。少ししてから、もう一度お願いしてみて。";
  }
}
