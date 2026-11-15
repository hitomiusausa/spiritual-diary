import { describe, expect, it } from "vitest";
import { DataRecoveryRequiredError, getDataIssues } from "@/lib/dataIntegrity";
import {
  LETTERS_STORAGE_KEY, MAX_LETTERS, clearLetters, hasStoredLetters, loadLetters, planLetterMerge, saveLetter,
} from "@/lib/letterStore";
import { createMemoryStorage } from "@/lib/storage";

const monthKey = (index) => {
  const year = 2020 + Math.floor(index / 12);
  return `${year}-${String((index % 12) + 1).padStart(2, "0")}`;
};
const letter = (month, content = `${month}の手紙`) => ({ month, content, createdAt: "2026-11-02T00:00:00.000Z" });

describe("月の手紙の保存（spiritual-diary.letters.v1）", () => {
  it("キー名", () => {
    expect(LETTERS_STORAGE_KEY).toBe("spiritual-diary.letters.v1");
    expect(MAX_LETTERS).toBe(36);
  });

  it("無ければ空。保存すると月の古い順に残る", () => {
    const storage = createMemoryStorage();
    expect(loadLetters(storage)).toEqual([]);
    expect(saveLetter(storage, letter("2026-10")).added).toBe(true);
    expect(saveLetter(storage, letter("2026-08")).added).toBe(true);
    expect(loadLetters(storage).map((l) => l.month)).toEqual(["2026-08", "2026-10"]);
    expect(Object.keys(loadLetters(storage)[0]).sort()).toEqual(["content", "createdAt", "month"]);
  });

  it("同じ月は 1 通。2 通目は書かない（書き直さない）", () => {
    const storage = createMemoryStorage();
    saveLetter(storage, letter("2026-10", "最初"));
    const result = saveLetter(storage, letter("2026-10", "二通目"));
    expect(result.added).toBe(false);
    expect(loadLetters(storage)).toHaveLength(1);
    expect(loadLetters(storage)[0].content).toBe("最初");
  });

  it("1 通 1,200 字で切り、余計な項目は保存しない", () => {
    const storage = createMemoryStorage();
    saveLetter(storage, { ...letter("2026-10", `  ${"あ".repeat(1500)}`), extra: "x" });
    const [saved] = loadLetters(storage);
    expect(saved.content).toHaveLength(1200);
    expect(saved).not.toHaveProperty("extra");
  });

  it("形の壊れた手紙は保存しない（月・本文・日時）", () => {
    const storage = createMemoryStorage();
    expect(() => saveLetter(storage, letter("2026-13"))).toThrow(TypeError);
    expect(() => saveLetter(storage, letter("2026-10", "   "))).toThrow(TypeError);
    expect(() => saveLetter(storage, { month: "2026-10", content: "a", createdAt: "きのう" })).toThrow(TypeError);
    expect(storage.getItem(LETTERS_STORAGE_KEY)).toBeNull();
  });

  it("37 通目で、いちばん古い月が落ちる", () => {
    const storage = createMemoryStorage();
    for (let i = 0; i < 36; i += 1) saveLetter(storage, letter(monthKey(i)));
    expect(loadLetters(storage)).toHaveLength(36);
    expect(saveLetter(storage, letter(monthKey(36))).added).toBe(true);
    const months = loadLetters(storage).map((l) => l.month);
    expect(months).toHaveLength(36);
    expect(months[0]).toBe(monthKey(1));
    expect(months.at(-1)).toBe(monthKey(36));
  });

  it("36 通あるときに、それより古い月の手紙は入らない（新しい月を押し出さない）", () => {
    const storage = createMemoryStorage();
    for (let i = 1; i <= 36; i += 1) saveLetter(storage, letter(monthKey(i)));
    const before = storage.getItem(LETTERS_STORAGE_KEY);
    expect(saveLetter(storage, letter(monthKey(0))).added).toBe(false);
    expect(storage.getItem(LETTERS_STORAGE_KEY)).toBe(before);
  });

  it("壊れた原本がある間は上書きしない（JSON でない）", () => {
    const storage = createMemoryStorage({ [LETTERS_STORAGE_KEY]: "{壊れた" });
    expect(loadLetters(storage)).toEqual([]);
    expect(() => saveLetter(storage, letter("2026-10"))).toThrow(DataRecoveryRequiredError);
    expect(storage.getItem(LETTERS_STORAGE_KEY)).toBe("{壊れた");
  });

  it("壊れた原本がある間は上書きしない（1 通だけ壊れている）", () => {
    const raw = JSON.stringify([letter("2026-09"), { month: "2026-10", content: 3 }]);
    const storage = createMemoryStorage({ [LETTERS_STORAGE_KEY]: raw });
    expect(loadLetters(storage).map((l) => l.month)).toEqual(["2026-09"]);
    expect(() => saveLetter(storage, letter("2026-11"))).toThrow(DataRecoveryRequiredError);
    expect(storage.getItem(LETTERS_STORAGE_KEY)).toBe(raw);
  });

  it("同じ月が 2 通ある原本は壊れているとみなし、上書きしない", () => {
    const raw = JSON.stringify([letter("2026-09", "一"), letter("2026-09", "二")]);
    const storage = createMemoryStorage({ [LETTERS_STORAGE_KEY]: raw });
    expect(loadLetters(storage)).toHaveLength(1);
    expect(getDataIssues(storage).map(({ key }) => key)).toContain(LETTERS_STORAGE_KEY);
    expect(() => saveLetter(storage, letter("2026-11"))).toThrow(DataRecoveryRequiredError);
    expect(storage.getItem(LETTERS_STORAGE_KEY)).toBe(raw);
  });

  it("37 通以上ある原本は壊れているとみなし、上書きしない", () => {
    const raw = JSON.stringify(Array.from({ length: 37 }, (_, i) => letter(monthKey(i))));
    const storage = createMemoryStorage({ [LETTERS_STORAGE_KEY]: raw });
    expect(loadLetters(storage)).toHaveLength(36);
    expect(() => saveLetter(storage, letter("2030-01"))).toThrow(DataRecoveryRequiredError);
  });

  it("clearLetters で消え、破損の印も外れる", () => {
    const storage = createMemoryStorage({ [LETTERS_STORAGE_KEY]: "{壊れた" });
    loadLetters(storage);
    expect(hasStoredLetters(storage)).toBe(true);
    expect(clearLetters(storage)).toEqual([]);
    expect(storage.getItem(LETTERS_STORAGE_KEY)).toBeNull();
    expect(hasStoredLetters(storage)).toBe(false);
    expect(() => saveLetter(storage, letter("2026-10"))).not.toThrow();
  });
});

describe("planLetterMerge（バックアップの取り込み）", () => {
  it("端末に無い月だけ足し、端末にある月は置きかえない", () => {
    const existing = [letter("2026-09", "端末")];
    const plan = planLetterMerge(existing, [letter("2026-09", "ファイル"), letter("2026-10")]);
    expect(plan.letters.map((l) => [l.month, l.content])).toEqual([["2026-09", "端末"], ["2026-10", "2026-10の手紙"]]);
    expect(plan.lettersAdded).toBe(1);
    expect(plan.lettersSkipped).toBe(0);
  });

  it("空き枠より多いときは新しい月から入れ、端末の手紙は押し出さない", () => {
    const existing = Array.from({ length: 34 }, (_, i) => letter(monthKey(i + 10)));
    const imported = [letter(monthKey(0)), letter(monthKey(1)), letter(monthKey(2)), letter(monthKey(60))];
    const plan = planLetterMerge(existing, imported);
    expect(plan.letters).toHaveLength(36);
    expect(plan.lettersAdded).toBe(2);
    expect(plan.lettersSkipped).toBe(2);
    expect(plan.letters.map((l) => l.month)).toContain(monthKey(60));
    expect(plan.letters.map((l) => l.month)).toContain(monthKey(2));
    for (const item of existing) expect(plan.letters).toContainEqual(item);
  });
});
