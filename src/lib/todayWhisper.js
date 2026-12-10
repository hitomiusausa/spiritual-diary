// その日の導き（バイオリズム・四柱・テーマ別・ヒント）。朝の「今日のささやき」と読み解きのサーバーが同じものを使う（D-59）。
// 日記も気分も AI も使わない。基本情報と日付だけで決まる。
import { calculateBiorhythm } from "./biorhythm";
import { kiriDayKey, kiriDayNoon, kiriDayNumber } from "./kiriDay";
import { DEFAULT_TIME_ZONE } from "./localTime";
import { calculateSaju } from "./saju";
import { calculateThemeScores } from "./themeScores";
import { calculateTodayHints } from "./todayHints";

export function calculateKiriDay({ birthDate, birthTime = "", gender = "", now = new Date(), timeZone = DEFAULT_TIME_ZONE }) {
  const noon = kiriDayNoon(now, timeZone);
  const saju = calculateSaju({ birthDate, birthTime, gender, now: noon, timeZone });
  const biorhythm = calculateBiorhythm(birthDate, noon, timeZone);
  const themeScores = calculateThemeScores(saju.birth, saju.today, biorhythm, saju.birth.hasBirthTime);
  const todayHints = calculateTodayHints(saju.birth, saju.today, biorhythm, themeScores, {}, { dayNumber: kiriDayNumber(now, timeZone) });
  return { dayKey: kiriDayKey(now, timeZone), saju, biorhythm, themeScores, todayHints };
}
