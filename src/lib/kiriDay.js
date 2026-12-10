// Kiri の1日と、朝・夜の画面の分かれ目（D-59・ひとみうさ 2026-12-10）。時刻の決まりはここだけに置く。
// - Kiri の1日は朝 5 時から翌朝 5 時まで（0〜4 時台は前の日のつづき。D-57 と同じ）
// - 朝（今日のささやき）は 5:00〜15:59、夜（今日の記録）は 16:00〜翌 4:59
// - その日の数字（バイオリズム・四柱推命・テーマ別・ヒント）は、その日の正午の時刻で数える
//   ＝朝見ても夜見ても、真夜中を過ぎても同じ
import { DEFAULT_TIME_ZONE, zonedParts } from "./localTime";

export const KIRI_DAY_START_HOUR = 5;
export const EVENING_START_HOUR = 16;
const NOON_HOUR = 12;
const DAY_MS = 86_400_000;

// その日の暦日（年・月・日を UTC の 0 時に置いた数）。
function kiriDayUtc(now, timeZone) {
  const { year, month, day, hour } = zonedParts(now, timeZone);
  return Date.UTC(year, month - 1, day) - (hour < KIRI_DAY_START_HOUR ? DAY_MS : 0);
}

// Kiri の1日の日付（YYYY-MM-DD）。
export function kiriDayKey(now = new Date(), timeZone = DEFAULT_TIME_ZONE) {
  return new Date(kiriDayUtc(now, timeZone)).toISOString().slice(0, 10);
}

// 1970-01-01 からの日数（ヒントの文を日付で回す。D-55）。
export function kiriDayNumber(now = new Date(), timeZone = DEFAULT_TIME_ZONE) {
  return kiriDayUtc(now, timeZone) / DAY_MS;
}

// Kiri の1日の正午の時刻。地域の時計で 12 時になるように合わせる（夏時間の切り替わりの日も）。
export function kiriDayNoon(now = new Date(), timeZone = DEFAULT_TIME_ZONE) {
  const wanted = kiriDayUtc(now, timeZone) + NOON_HOUR * 3_600_000;
  let instant = wanted;
  for (let i = 0; i < 2; i += 1) {
    const { year, month, day, hour, minute } = zonedParts(new Date(instant), timeZone);
    instant += wanted - Date.UTC(year, month - 1, day, hour, minute);
  }
  return new Date(instant);
}

// 最初に出す画面：'morning'（今日のささやき）か 'evening'（今日の記録）。
export function dayPart(now = new Date(), timeZone = DEFAULT_TIME_ZONE) {
  const { hour } = zonedParts(now, timeZone);
  return hour >= KIRI_DAY_START_HOUR && hour < EVENING_START_HOUR ? "morning" : "evening";
}
