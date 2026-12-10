// 起動・復帰のときに、どの画面を出すか（D-59）。画面から切り離した純粋な関数だけを置く。
import { dayPart, kiriDayKey } from "./kiriDay";
import { deviceTimeZone } from "./localTime";

// 書きかけか：気分か文章があって、それがまだ記録になっていない（直前の記録と同じ文なら、もう書き終えている）。
export function isDrafting(entry, latestRecord = null) {
  const event = entry?.event ?? "";
  const intuition = entry?.intuition ?? "";
  if (!entry?.emoji && !event.trim() && !intuition.trim()) return false;
  const saved = latestRecord?.entry;
  return !(saved && saved.emoji === entry.emoji && saved.event === event && (saved.intuition ?? "") === intuition);
}

// 起動したとき。hasDraft＝ポリシーを読みに行く前の書きかけ、lastView＝今夜見ていた結果（D-57）。
// hasRecords＝記録が 1 件でもあるか。まだ無い人は、朝でも記録の画面から（日記のアプリだと先に伝える。ひとみうさ 2026-12-10）。
export function screenAtBoot({ hasProfile, hasRecords = true, hasDraft = false, lastView = null, now = new Date(), timeZone = deviceTimeZone() }) {
  if (!hasProfile) return "start";
  if (hasDraft) return "input";
  if (lastView) return "result";
  if (!hasRecords) return "input";
  return dayPart(now, timeZone) === "morning" ? "whisper" : "input";
}

// 区切り＝（Kiri の日, 朝か夜）。画面を替えるのは、これをまたいだときだけ。
export function daySlot(now = new Date(), timeZone = deviceTimeZone()) {
  return `${kiriDayKey(now, timeZone)} ${dayPart(now, timeZone)}`;
}

// アプリへ戻ったとき。seenSlot（その画面を見始めた区切り）をまたいでいたら行き先を返す（null＝そのまま）。
// 自分で選んで移った画面は、同じ区切りのあいだ勝手に戻さない。書きかけ（保存できていない結果も）・読み解き中・何かを開いている間は替えない。
export function screenOnReturn({ step, seenSlot, hasRecords = true, drafting = false, busy = false, now = new Date(), timeZone = deviceTimeZone() }) {
  if (busy || drafting || !["whisper", "input", "result"].includes(step)) return null;
  if (seenSlot === daySlot(now, timeZone)) return null;
  if (!hasRecords) return "input";
  return dayPart(now, timeZone) === "morning" ? "whisper" : "input";
}
