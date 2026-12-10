// 夜の「おかえりなさい」を、Kiri の1日に 1 回だけ出すための印（D-59）。端末の中だけに置く。
import { dayPart, kiriDayKey } from "./kiriDay";
import { deviceTimeZone } from "./localTime";

export const WELCOME_STORAGE_KEY = "spiritual-diary.welcome.v1";
// 出してから、ふわっと消え始めるまで／消えるのにかかる時間（globals.css の .kiri-welcome-leave と同じ）
export const WELCOME_SHOW_MS = 2000;
export const WELCOME_FADE_MS = 700;

export function shouldWelcome(storage, now = new Date(), timeZone = deviceTimeZone()) {
  if (dayPart(now, timeZone) !== "evening") return false;
  try { return storage?.getItem(WELCOME_STORAGE_KEY) !== kiriDayKey(now, timeZone); } catch { return false; }
}

export function markWelcomed(storage, now = new Date(), timeZone = deviceTimeZone()) {
  try { storage?.setItem(WELCOME_STORAGE_KEY, kiriDayKey(now, timeZone)); } catch { /* もう一度出るだけ */ }
}
