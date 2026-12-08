import { describe, expect, it, vi } from "vitest";
import { buildHintSeed, calculateTodayHints, getDayDescription, getHourDescription, HINT_ROLE_ORDERS, HINT_TEMPLATES, HINT_WATCHED_WORDS, recordLabel } from "@/lib/todayHints";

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

  it("can choose different color names for different inputs (still varied, just seeded)", () => {
    const names = new Set();
    for (let i = 0; i < 40; i += 1) {
      names.add(calculateTodayHints(BIRTH, TODAY, { p: 0, e: 0, i: 0 }, SCORES, { event: `記録${i}` }).color.value);
    }
    expect(names.size).toBeGreaterThan(1);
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
      const hints = calculateTodayHints(BIRTH, TODAY, { p: i - 40, e: 10, i: 20 }, SCORES, entry);
      const text = cards(hints).join("\n");
      expect(`${text}\n${hints.distance.message}`).not.toMatch(/遅く起きた|お腹いっぱい|と書いていた/);
      expect(count(text, "今は")).toBe(1);
      expect(count(text, "仕事や学び")).toBe(1); // SCORES でいちばん高いのは work
      roleSets.add(cards(hints).map((m) => (m.includes("今は") ? "now" : m.includes("仕事や学び") ? "theme" : "plain")).join(","));
    }
    expect(roleSets.size).toBeGreaterThan(1); // 役の割り当てもシードで変わる
  });

  it("rarely repeats a watched word across all four cards (the distance card is picked to avoid the others)", () => {
    let repeated = 0;
    const total = 1000;
    for (let i = 0; i < total; i += 1) {
      const bio = { p: (i % 21) * 10 - 100, e: ((i * 7) % 21) * 10 - 100, i: ((i * 13) % 21) * 10 - 100 };
      const scores = { love: (i * 11) % 97, money: (i * 17) % 89, work: (i * 23) % 83, health: (i * 29) % 79 };
      const hints = calculateTodayHints(BIRTH, TODAY, bio, scores, { event: `記録${i}`, emoji: "😌" });
      const text = [hints.color.message, hints.number.message, hints.direction.message, hints.distance.message.replaceAll("今日", "")].join("\n");
      if (HINT_WATCHED_WORDS.some((word) => word !== "今日" && count(text, word) > 1)) repeated += 1;
    }
    expect(repeated / total).toBeLessThan(0.05);
  });

  it("templates of different roles never share a watched word, for any role order", () => {
    const words = { color: "柔らかな赤", number: 7, direction: "南", theme: "お金や判断" };
    const watched = HINT_WATCHED_WORDS.filter((word) => word !== "今日");
    for (const order of HINT_ROLE_ORDERS) {
      const pools = ["color", "number", "direction"].map((card) => HINT_TEMPLATES[card][order[card]].map((t) => t(words)));
      for (const a of pools[0]) for (const b of pools[1]) for (const c of pools[2]) {
        const text = [a, b, c].join("\n");
        for (const word of watched) {
          expect(count(text, word), `${word}: ${text}`).toBeLessThanOrEqual(1);
        }
      }
    }
  });
});
