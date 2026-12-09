import { describe, expect, it, vi } from "vitest";
import { buildHintSeed, calculateTodayHints, DISTANCE_TEMPLATES, DISTANCE_VALUES, getDayDescription, getHourDescription, HINT_TEMPLATES, HINT_WATCHED_WORDS, recordLabel } from "@/lib/todayHints";
import { TRADITIONAL_COLORS } from "@/lib/hintColors";

const BIRTH = { year: "庚午", month: "己卯", day: "丙子", hour: "甲午" };
const TODAY = { year: "丙午", month: "己亥", day: "壬寅", hour: "丙午" };
const SCORES = { love: 60, money: 50, work: 70, health: 40 };
const LONE_SURROGATE = /[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/;

describe("today hints (L-04: same day, same input, same hints)", () => {
  it("returns identical hints and descriptions for identical input, without Math.random", () => {
    const random = vi.spyOn(Math, "random");
    const entry = { event: "静かに過ごした", intuition: "", emoji: "😌", type: "past" };
    for (const bio of [{ p: 10, e: -20, i: 30 }, { p: 90, e: 80, i: 70 }, { p: -90, e: -80, i: -70 }]) {
      for (const scores of [SCORES, { love: 90, money: 90, work: 90, health: 90 }, { love: 10, money: 10, work: 10, health: 10 }]) {
        const first = calculateTodayHints(BIRTH, TODAY, bio, scores, entry);
        const second = calculateTodayHints(BIRTH, TODAY, bio, scores, entry);
        expect(second).toEqual(first);
      }
    }
    const seed = buildHintSeed(BIRTH, TODAY, { p: 1, e: 2, i: 3 }, entry);
    expect(getDayDescription(TODAY.day, seed)).toBe(getDayDescription(TODAY.day, seed));
    expect(getHourDescription(TODAY.hour, seed)).toBe(getHourDescription(TODAY.hour, seed));
    expect(random).not.toHaveBeenCalled();
    random.mockRestore();
  });

  it("D-55: the same day gives the same sentences whatever the diary says", () => {
    const first = calculateTodayHints(BIRTH, TODAY, { p: 0, e: 0, i: 0 }, SCORES, { event: "朝は雨" }, { dayNumber: 20500 });
    const second = calculateTodayHints(BIRTH, TODAY, { p: 0, e: 0, i: 0 }, SCORES, { event: "夜は月がきれい" }, { dayNumber: 20500 });
    expect(second).toEqual(first);
  });

  it("D-55: day by day, colors, sentences and distance words rotate without coming back too soon", () => {
    const days = [0, 1, 2, 3, 4, 5].map((d) => calculateTodayHints(BIRTH, TODAY, { p: 0, e: 0, i: 0 }, SCORES, {}, { dayNumber: 20500 + d }));
    expect(new Set(days.map((h) => h.color.value)).size).toBe(6); // 同じ段の 6 色を 6 日で一巡
    expect(new Set(days.map((h) => h.distance.value)).size).toBe(6); // 段階ごと 8 語
    expect(new Set(days.slice(0, 4).map((h) => h.number.message)).size).toBeGreaterThanOrEqual(3);
    const color = days[0].color;
    expect(color).toMatchObject({ kana: expect.any(String), romaji: expect.any(String), en: expect.any(String), note: expect.any(String) });
    expect(color.hex).toMatch(/^#[0-9A-Fa-f]{6}$/);
    expect(color.message.startsWith(`${color.value}は、${color.note}のこと。`)).toBe(true); // 色の意味を先に伝える
  });

  it("D-55: every card uses most of the 4 sentences of each role, and the distance card never repeats the next day", () => {
    const seen = { number: new Set(), direction: new Set() };
    let prevDistance = "";
    for (let d = 0; d < 48; d += 1) {
      const h = calculateTodayHints(BIRTH, TODAY, { p: 0, e: 0, i: 0 }, SCORES, {}, { dayNumber: 21000 + d });
      if (h.number.message.startsWith("今は")) seen.number.add(h.number.message.replace(/[0-9]/g, "#"));
      if (h.direction.message.startsWith("今は")) seen.direction.add(h.direction.message);
      const shape = h.distance.message.replace(h.distance.value, "◯");
      expect(shape).not.toBe(prevDistance);
      prevDistance = shape;
    }
    // 3 枚で同じ言葉が重なる日は別の型に送るので、人によっては 1 つ出にくい型がある
    expect(seen.number.size).toBeGreaterThanOrEqual(3);
    expect(seen.direction.size).toBeGreaterThanOrEqual(3);
  });

  it("D-55: the traditional color table has 6 colors per element and tier, each with reading, English name and note", () => {
    const names = new Set();
    for (const element of ["木", "火", "土", "金", "水"]) {
      for (const tier of ["bright", "mid", "dark"]) {
        expect(TRADITIONAL_COLORS[element][tier]).toHaveLength(6);
        for (const c of TRADITIONAL_COLORS[element][tier]) {
          expect(c.kana).toMatch(/^[ぁ-ゖー]+$/);
          expect(c.hex).toMatch(/^#[0-9A-Fa-f]{6}$/);
          expect(c.en.length).toBeGreaterThan(2);
          expect(c.note.length).toBeGreaterThanOrEqual(12);
          expect(c.note).not.toMatch(/[。・＝]/); // 「◯◯は、<note>のこと。」に入る
          names.add(c.name);
        }
      }
    }
    expect(names.size).toBe(90);
  });

  it("D-55: on a center (土) day the direction card uses its own sentences", () => {
    const earthDay = { ...TODAY, day: "戊寅" };
    for (let d = 0; d < 8; d += 1) {
      const hints = calculateTodayHints(BIRTH, earthDay, { p: 0, e: 0, i: 0 }, SCORES, {}, { dayNumber: 20500 + d });
      expect(hints.direction.value).toBe("中央");
      expect(hints.direction.message).not.toContain("中央");
    }
  });
});

describe("record label (L-05: surrogate-safe 36 chars)", () => {
  it("does not split an emoji at the 36th character", () => {
    const label = recordLabel("あ".repeat(35) + "😀" + "い");
    expect(label).toBe("あ".repeat(35) + "😀");
    expect(label).not.toMatch(LONE_SURROGATE);
  });

  it("never leaves a lone surrogate in any hint message", () => {
    const entry = { event: "あ".repeat(35) + "😀😀", type: "past" };
    for (let i = 0; i < 20; i += 1) {
      const hints = calculateTodayHints(BIRTH, TODAY, { p: i * 5 - 50, e: 0, i: 0 }, SCORES, entry);
      expect(JSON.stringify(hints, (_k, v) => v)).not.toMatch(LONE_SURROGATE);
      for (const part of [hints.color, hints.number, hints.direction]) expect(part.message).not.toMatch(LONE_SURROGATE);
    }
  });
});

describe("today hints do not quote the diary, and say 「今は」 and the theme once each (D-49)", () => {
  const cards = (hints) => [hints.color.message, hints.number.message, hints.direction.message];
  const count = (text, word) => text.split(word).length - 1;

  it("never quotes the diary; 「今は」 and the theme label appear exactly once across color, number and direction", () => {
    const roleSets = new Set();
    for (let i = 0; i < 80; i += 1) {
      const entry = { event: `今日は遅く起きた。夕方はダンスのクラス${i}。`, intuition: "お腹いっぱい", emoji: "😌", type: "past" };
      const hints = calculateTodayHints(BIRTH, TODAY, { p: i - 40, e: 10, i: 20 }, SCORES, entry, { dayNumber: 20000 + i });
      const text = cards(hints).join("\n");
      expect(`${text}\n${hints.distance.message}`).not.toMatch(/遅く起きた|お腹いっぱい|と書いていた/);
      expect(count(text, "今は")).toBe(1);
      expect(count(text, "仕事や学び")).toBe(1); // SCORES でいちばん高いのは work
      roleSets.add(cards(hints).map((m) => (m.includes("今は") ? "now" : m.includes("仕事や学び") ? "theme" : "plain")).join(","));
    }
    expect(roleSets.size).toBeGreaterThan(1); // 役の割り当ても日付で変わる
  });

  it("rarely repeats a watched word across all four cards (the distance card is picked to avoid the others)", () => {
    let repeated = 0;
    const total = 1000;
    for (let i = 0; i < total; i += 1) {
      const bio = { p: (i % 21) * 10 - 100, e: ((i * 7) % 21) * 10 - 100, i: ((i * 13) % 21) * 10 - 100 };
      const scores = { love: (i * 11) % 97, money: (i * 17) % 89, work: (i * 23) % 83, health: (i * 29) % 79 };
      const hints = calculateTodayHints(BIRTH, TODAY, bio, scores, { event: `記録${i}`, emoji: "😌" }, { dayNumber: 20000 + i });
      const theme = ["人とのやりとり", "お金や判断", "仕事や学び", "体と休息"];
      let text = [hints.color.message, hints.number.message, hints.direction.message, hints.distance.message.replaceAll("今日", "")].join("\n");
      for (const label of theme) text = text.split(label).join("〓"); // テーマの言葉の中の「休」「息」は数えない（D-55）
      if (HINT_WATCHED_WORDS.some((word) => word !== "今日" && count(text, word) > 1)) repeated += 1;
    }
    expect(repeated / total).toBeLessThan(0.05);
  });

  it("no single sentence uses the same watched word twice (D-55: the theme label is not counted)", () => {
    const watched = HINT_WATCHED_WORDS.filter((word) => word !== "今日");
    const texts = [];
    for (const theme of ["人とのやりとり", "お金や判断", "仕事や学び", "体と休息"]) {
      for (const card of ["color", "number", "direction", "directionCenter"]) {
        for (const role of ["now", "theme", "plain"]) {
          expect(HINT_TEMPLATES[card][role]).toHaveLength(4);
          for (const t of HINT_TEMPLATES[card][role]) texts.push(t({ color: "茜色", number: 7, direction: "南西", theme }).split(theme).join("〓"));
        }
      }
      for (const words of Object.values(DISTANCE_VALUES)) for (const distance of words) for (const t of DISTANCE_TEMPLATES) texts.push(t({ distance, theme }).split(theme).join("〓").replaceAll("今日", ""));
    }
    for (const text of texts) for (const word of watched) expect(count(text, word), `${word}: ${text}`).toBeLessThanOrEqual(1);
  });

});
