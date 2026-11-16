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
    // 会話の見本（架空）も入っていて、手紙はあなたの発言だけを引く（Kiri の返事は引かない）
    expect(data.chat.length).toBeGreaterThan(0);
    const withChat = composeLocalLetter(data.history, { year: 2026, month: 10, nickname: "みほん", chat: data.chat });
    expect(withChat.startsWith("みほんへ")).toBe(true);
    expect(data.chat.filter((m) => m.role === "user").some((m) => withChat.includes(`「${m.content}」`))).toBe(true);
    for (const m of data.chat.filter((m) => m.role === "assistant")) expect(withChat).not.toContain(m.content);
  });

  it("見本の会話の挨拶は、どの月の手紙にも引かれない（72-fable-reread B-1）", () => {
    for (const year of [2026, 2027]) {
      for (let month = 1; month <= 12; month += 1) {
        const data = buildReviewDemoBackup({ year, month });
        expect(data.chat.some((m) => m.role === "user" && m.content.startsWith("こんばんは"))).toBe(true);
        const letter = composeLocalLetter(data.history, { year, month, nickname: "みほん", chat: data.chat });
        expect(letter).not.toContain("こんばんは");
      }
    }
  });
});
