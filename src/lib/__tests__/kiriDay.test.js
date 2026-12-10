import { describe, expect, it } from "vitest";
import { dayPart, kiriDayKey, kiriDayNoon, kiriDayNumber } from "../kiriDay";
import { calculateKiriDay } from "../todayWhisper";
import { zonedParts } from "../localTime";

const jst = (text) => new Date(`${text}+09:00`);

describe("朝と夜の分かれ目（D-59）", () => {
  it.each([["04:59", "evening"], ["05:00", "morning"], ["15:59", "morning"], ["16:00", "evening"], ["00:30", "evening"]])("%s は %s", (time, part) => {
    expect(dayPart(jst(`2026-12-11T${time}:00`), "Asia/Tokyo")).toBe(part);
  });
  it("端末の地域の時刻で決める", () => {
    expect(dayPart(new Date("2026-12-11T13:00:00Z"), "America/New_York")).toBe("morning");
    expect(dayPart(new Date("2026-12-11T13:00:00Z"), "Asia/Tokyo")).toBe("evening");
  });
});

describe("Kiri の1日", () => {
  it("5 時に次の日になる（月・年またぎも）", () => {
    expect(kiriDayKey(jst("2027-01-01T04:59:59"), "Asia/Tokyo")).toBe("2026-12-31");
    expect(kiriDayKey(jst("2027-01-01T05:00:00"), "Asia/Tokyo")).toBe("2027-01-01");
    expect(kiriDayNumber(jst("2027-01-01T05:00:00"), "Asia/Tokyo") - kiriDayNumber(jst("2027-01-01T04:00:00"), "Asia/Tokyo")).toBe(1);
  });
  it.each(["Asia/Tokyo", "America/New_York", "Asia/Kathmandu", "Pacific/Kiritimati", "Pacific/Pago_Pago"])("%s の正午は、その日の 12:00（夏時間の切り替わりを含む）", (zone) => {
    for (let hour = 0; hour < 24 * 5; hour += 1) {
      const now = new Date(Date.UTC(2026, 2, 6, hour, 30));
      const noon = kiriDayNoon(now, zone);
      expect(zonedParts(noon, zone)).toMatchObject({ hour: 12, minute: 0 });
      expect(kiriDayKey(noon, zone)).toBe(kiriDayKey(now, zone));
    }
  });
});

describe("その日の導き", () => {
  const person = { birthDate: "1985-05-05", birthTime: "06:20", gender: "female", timeZone: "Asia/Tokyo" };
  const at = (text) => calculateKiriDay({ ...person, now: jst(text) });
  it("朝 5 時から翌朝 5 時まで、ひとつも変わらない（出生時刻があっても）", () => {
    const morning = at("2026-12-11T05:00:00");
    for (const time of ["2026-12-11T09:10:00", "2026-12-11T15:59:00", "2026-12-11T23:30:00", "2026-12-12T01:00:00", "2026-12-12T04:59:00"]) expect(at(time)).toEqual(morning);
    expect(at("2026-12-12T05:00:00").todayHints).not.toEqual(morning.todayHints);
  });
  it("朝の画面に要るものがそろっている", () => {
    const { todayHints, themeScores, saju, biorhythm } = at("2026-12-11T08:00:00");
    for (const key of ["color", "number", "direction", "distance"]) expect(todayHints[key].message).toBeTruthy();
    for (const value of Object.values(themeScores)) expect(value).toBeGreaterThanOrEqual(0);
    expect(saju.today.day).toHaveLength(2);
    expect(Object.keys(biorhythm)).toEqual(["p", "e", "i"]);
  });
  it("出生時刻・性別が無くても出せる", () => {
    expect(() => calculateKiriDay({ birthDate: "1985-05-05", now: jst("2026-12-11T08:00:00"), timeZone: "Asia/Tokyo" })).not.toThrow();
  });
});
