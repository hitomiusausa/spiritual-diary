import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it, expect } from "vitest";
import { recordQuestion, recordQuestionNote, recordQuestionParts } from "@/lib/kiriQuestions";

// 購入まわりの禁止語（kiriTalk.test.js と同じ）に、内省の問いで避ける「運勢」を足す（D-27・D-44）。
const FORBIDDEN = /暗号化|パスワード|占い|運勢|無制限|パターン分析|開発プレビュー|StoreKit|プレミアム/;
// つらさを掘り出す・評価を求める・体調を診る言い方。
const HEAVY = /反省|できたこと|つらい|辛い|悩み|不安|失敗|体調|痛/;

describe("「記録する」欄の問い（D-50）", () => {
  it("全員に同じ 1 つの問い（ひらがなの「きょう」・半角の数字）", () => {
    expect(recordQuestion()).toBe("きょうはどんな1日だった？ 心に残っていることを教えて");
  });

  it("問いのすぐ下のひとことは「ひとことでも大丈夫」", () => {
    expect(recordQuestionNote()).toBe("ひとことでも大丈夫");
  });

  it("折ってよい切れ目は、ことばの途中で切らない（「心に残って／いる」にしない）", () => {
    const parts = recordQuestionParts();
    expect(parts.join("")).toBe("きょうはどんな1日だった？心に残っていることを教えて");
    expect(parts).toContain("心に残っている");
    for (const part of parts) expect(part.length).toBeLessThanOrEqual(7);
  });

  it("禁止語と重い言い方が無い", () => {
    for (const text of [recordQuestion(), recordQuestionNote()]) {
      expect(text).not.toMatch(FORBIDDEN);
      expect(text).not.toMatch(HEAVY);
    }
  });

  it("モジュール直下は関数だけ（配列・オブジェクトを置かない）", () => {
    const source = readFileSync(join(process.cwd(), "src/lib/kiriQuestions.js"), "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/(^|[^:])\/\/.*$/gm, "$1");
    const topLevel = source.split("\n").filter((line) => /^(export )?(const|let|var) /.test(line));
    expect(topLevel).toEqual([]);
  });
});

describe("「記録する」欄の組み方（D-50）", () => {
  const diary = readFileSync(join(process.cwd(), "src/components/SpiritualDiary.jsx"), "utf8");
  it("問いは欄の上に見える行で全員に出し、欄の中に例文を置かない", () => {
    expect(diary).toContain("{recordQuestionParts().map(");
    expect(diary).toContain("{recordQuestionNote()}");
    expect(diary).not.toContain("placeholder={eventQuestion");
    expect(diary).not.toContain("今日の予定や出来事を、自由に記録してください");
    expect(diary).not.toContain("朝のコーヒーが美味しくて");
  });
  it("文字数の目安は欄の右下、読み上げは問いとひとことを欄に結ぶ", () => {
    expect(diary).toContain("1,200文字まで</span>");
    expect(diary).toContain("aria-describedby=\"kiri-event-question kiri-event-note kiri-event-limit\"");
  });
});
