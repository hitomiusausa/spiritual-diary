import { describe, expect, it } from "vitest";
import { buildReviewDemoBackup, demoMonth } from "../lib/reviewDemo.mjs";
import { parseBackup } from "@/lib/backup";
import { composeLocalLetter } from "@/lib/kiriLetterLocal";
import { letterEligibility } from "@/lib/kiriLetter";

describe("審査員向けの見本バックアップ（D-47 B-5）", () => {
  it("既定は先月。YYYY-MM でも指定できる", () => {
    expect(demoMonth(undefined, new Date(2027, 0, 10))).toEqual({ year: 2026, month: 12 });
    expect(demoMonth("2026-10")).toEqual({ year: 2026, month: 10 });
    expect(() => demoMonth("2026-13")).toThrow();
  });

  it("アプリのバックアップとして読み込めて、その月の手紙を受け取れる（端末で組み立てる）", () => {
    const data = parseBackup(JSON.stringify(buildReviewDemoBackup({ year: 2026, month: 10 })));
    expect(data.history).toHaveLength(6);
    expect(letterEligibility(data.history, [], { year: 2026, month: 10 }, new Date(2026, 10, 5))).toBe("available");
    const letter = composeLocalLetter(data.history, { year: 2026, month: 10 });
    expect(letter).toContain("霧の谷から");
    expect(letter).toContain("6日");
  });
});
