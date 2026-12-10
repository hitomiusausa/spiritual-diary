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
export function screenAtBoot({ hasProfile, hasDraft = false, lastView = null, now = new Date(), timeZone = deviceTimeZone() }) {
  if (!hasProfile) return "start";
  if (hasDraft) return "input";
  if (lastView) return "result";
  return dayPart(now, timeZone) === "morning" ? "whisper" : "input";
}

// アプリへ戻ったとき。替えるときだけ行き先を返す（null＝そのまま）。resultAt＝結果を見始めた時刻。
// 書きかけ・読み解き中・何かを開いている間は替えない。
export function screenOnReturn({ step, drafting = false, busy = false, resultAt = null, now = new Date(), timeZone = deviceTimeZone() }) {
  if (busy || drafting) return null;
  const part = dayPart(now, timeZone);
  const home = part === "morning" ? "whisper" : "input";
  if (step === "result") {
    if (!resultAt) return null;
    const sameDay = kiriDayKey(resultAt, timeZone) === kiriDayKey(now, timeZone);
    return sameDay && dayPart(resultAt, timeZone) === part ? null : home;
  }
  if (step !== "whisper" && step !== "input") return null;
  return step === home ? null : home;
}
