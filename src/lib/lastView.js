// ロックから戻ったときに、見ていた読み解きの結果へ戻す（D-57・ひとみうさ 2026-12-09）。
// iOS はロック中に画面（WKWebView）を止めて読み込み直すことがあり、そのたびに入力画面から始まっていた。
// 結果を見ていたら、その「夜」のうちは同じ結果を開く。日付の区切りは朝 5 時（0〜5 時は前の日のつづき）。
// 端末の中だけに置く（D-18）。記録を消したら一緒に消す。
import { KIRI_DAY_START_HOUR, dayPart, kiriDayKey } from "./kiriDay";
import { deviceTimeZone } from "./localTime";

export const LAST_VIEW_STORAGE_KEY = "spiritual-diary.lastView.v1";
export const VIEW_DAY_START_HOUR = KIRI_DAY_START_HOUR; // この時刻より前は前の日あつかい

export function viewDayKey(date, timeZone = deviceTimeZone()) {
  return kiriDayKey(date, timeZone);
}

export function saveLastView(storage, { result, entry }, now = new Date(), timeZone = deviceTimeZone()) {
  if (!storage || !result || !entry) return;
  try {
    const timestamp = result.timestamp instanceof Date ? result.timestamp.toISOString() : result.timestamp ?? null;
    storage.setItem(LAST_VIEW_STORAGE_KEY, JSON.stringify({ v: 1, at: now.toISOString(), day: viewDayKey(now, timeZone), entry, result: { ...result, timestamp } }));
  } catch { /* 戻せないだけで、画面の動作は止めない */ }
}

export function clearLastView(storage) {
  try { storage?.removeItem(LAST_VIEW_STORAGE_KEY); } catch { /* noop */ }
}

// 同じ「夜」なら { result, entry } を返す。古い・壊れているときは消して null。
export function loadLastView(storage, now = new Date(), timeZone = deviceTimeZone()) {
  let raw = null;
  try { raw = storage?.getItem(LAST_VIEW_STORAGE_KEY) ?? null; } catch { return null; }
  if (!raw) return null;
  try {
    const data = JSON.parse(raw);
    const ok = data?.v === 1 && typeof data.day === "string" && data.result && typeof data.result === "object" && data.entry && typeof data.entry === "object";
    if (!ok || data.day !== viewDayKey(now, timeZone)) { clearLastView(storage); return null; }
    // 朝（5〜16 時）に見た結果は、夜になったら戻さない（夜はおかえりと記録から。D-59）
    if (dayPart(new Date(data.at), timeZone) === "morning" && dayPart(now, timeZone) === "evening") { clearLastView(storage); return null; }
    const time = Date.parse(data.result.timestamp);
    return { entry: data.entry, result: { ...data.result, timestamp: Number.isFinite(time) ? new Date(time) : now } };
  } catch {
    clearLastView(storage);
    return null;
  }
}
