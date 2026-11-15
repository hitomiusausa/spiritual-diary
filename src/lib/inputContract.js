// 入力と送信の上限。JS string.length（UTF-16単位）でUIとAPIをそろえる。
export const NICKNAME_MAX_CHARS = 40;
export const ENTRY_EVENT_MAX_CHARS = 1200;
export const ENTRY_INTUITION_MAX_CHARS = 600;
export const CHAT_CONTEXT_MESSAGES = 12;
export const CHAT_USER_MAX_CHARS = 1200;
export const CHAT_REPLY_MAX_CHARS = 1800;
export const ANALYZE_UPSTREAM_TIMEOUT_MS = 60_000;
export const CHAT_UPSTREAM_TIMEOUT_MS = 30_000;

// 最大の通常入力（日本語/絵文字とJSONエスケープを含む）に余裕を持たせる。
// 履歴保存1000件とは別で、会話APIへは直近12件だけを送る。
export const ANALYZE_BODY_MAX_BYTES = 32 * 1024;
export const CHAT_BODY_MAX_BYTES = 192 * 1024;

// 月の手紙（D-46 2-2）。端末の buildLetterDigest とサーバーの /api/letter が同じ数字を使う。
// 抜き書きは 1 日 1 件・最大 20 日ぶん（合計 約 6,200 字）。サーバーでも字数で切り直す。
export const LETTER_MIN_DAYS = 3;
export const LETTER_MAX_DAYS = 20;
export const LETTER_EVENT_MAX_CHARS = 160;
export const LETTER_INTUITION_MAX_CHARS = 80;
export const LETTER_KIRI_LINE_MAX_CHARS = 60;
export const LETTER_MOOD_MAX_CHARS = 12;
export const LETTER_TOP_MOODS_MAX = 3;
export const LETTER_MIN_CHARS = 80;
export const LETTER_MAX_CHARS = 1200;
export const LETTER_BODY_MAX_BYTES = 32 * 1024;
export const LETTER_UPSTREAM_TIMEOUT_MS = 60_000;

const BIRTH_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const BIRTH_DATE_TIME_ZONE = "Asia/Tokyo";

// 生年月日が日本時間の今日より後でないか（L-08）。UIの「はじめる」とAPIの両方で使う。
// 形式（YYYY-MM-DD）でなければ false。実在する日付かどうかは saju.js の parseBirthInput が確かめる。
export function isBirthDateNotFuture(birthDate, now = new Date()) {
  if (typeof birthDate !== "string" || !BIRTH_DATE_PATTERN.test(birthDate)) return false;
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: BIRTH_DATE_TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit",
  }).format(now);
  return birthDate <= today;
}
