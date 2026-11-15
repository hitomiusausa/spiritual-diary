import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it, expect } from "vitest";
import { kiriQuestionList, questionLine, questionOfDay, questionPlaceholder } from "@/lib/kiriQuestions";

// 購入まわりの禁止語（kiriTalk.test.js と同じ）に、内省の問いで避ける「運勢」を足す（D-27・D-44）。
const FORBIDDEN = /暗号化|パスワード|占い|運勢|無制限|パターン分析|開発プレビュー|StoreKit|プレミアム/;
// つらさを掘り出す・評価を求める・体調を診る言い方（4-6 の書き方のきまり）。
const HEAVY = /反省|できたこと|つらい|辛い|悩み|不安|失敗|体調|痛/;

describe("書き出しの問い（D-46 2-3・4-6）", () => {
  it("問いは 31 個で、重複が無い", () => {
    const list = kiriQuestionList();
    expect(list).toHaveLength(31);
    expect(new Set(list).size).toBe(31);
  });

  it("31 個すべてに禁止語と「占い」「運勢」が無く、重い言い方もしない", () => {
    for (const question of kiriQuestionList()) {
      expect(question).not.toMatch(FORBIDDEN);
      expect(question).not.toMatch(HEAVY);
    }
  });

  it("同じ日は同じ問い（朝と夜で変わらない）", () => {
    const morning = new Date("2026-11-16T00:30:00+09:00");
    const night = new Date("2026-11-16T23:30:00+09:00");
    expect(questionOfDay(morning, "Asia/Tokyo")).toBe(questionOfDay(night, "Asia/Tokyo"));
  });

  it("日付が変わると次の問いになり、31 日でひとまわりする", () => {
    const list = kiriQuestionList();
    const day = (n) => new Date(Date.UTC(2026, 10, 16 + n, 3));
    const first = list.indexOf(questionOfDay(day(0), "Asia/Tokyo"));
    expect(first).toBeGreaterThanOrEqual(0);
    expect(questionOfDay(day(1), "Asia/Tokyo")).toBe(list[(first + 1) % 31]);
    expect(questionOfDay(day(31), "Asia/Tokyo")).toBe(questionOfDay(day(0), "Asia/Tokyo"));
    const month = new Set(Array.from({ length: 31 }, (_, n) => questionOfDay(day(n), "Asia/Tokyo")));
    expect(month.size).toBe(31);
  });

  it("日付の境目は端末の地域で決まる（同じ瞬間でも東京とロサンゼルスで日が違えば問いも違う）", () => {
    // 2026-11-16 23:59 東京 / 00:00 東京（翌日）
    const before = new Date("2026-11-16T23:59:00+09:00");
    const after = new Date("2026-11-17T00:00:00+09:00");
    expect(questionOfDay(before, "Asia/Tokyo")).not.toBe(questionOfDay(after, "Asia/Tokyo"));
    // 同じ瞬間（東京 11/17 08:00 = ロサンゼルス 11/16 15:00）
    const instant = new Date("2026-11-16T23:00:00Z");
    expect(questionOfDay(instant, "Asia/Tokyo")).toBe(questionOfDay(new Date("2026-11-17T12:00:00+09:00"), "Asia/Tokyo"));
    expect(questionOfDay(instant, "America/Los_Angeles")).toBe(questionOfDay(new Date("2026-11-16T12:00:00+09:00"), "Asia/Tokyo"));
    expect(questionOfDay(instant, "America/Los_Angeles")).not.toBe(questionOfDay(instant, "Asia/Tokyo"));
  });

  it("使えないタイムゾーンは日本時間に倒す", () => {
    const date = new Date("2026-11-16T12:00:00+09:00");
    expect(questionOfDay(date, "Not/AZone")).toBe(questionOfDay(date, "Asia/Tokyo"));
  });

  it("プレースホルダーは「Kiriからの問い — （問い）」と、書けないときのひとこと", () => {
    const date = new Date("2026-11-16T12:00:00+09:00");
    const text = questionPlaceholder(date, "Asia/Tokyo");
    expect(text).toBe(`Kiriからの問い — ${questionOfDay(date, "Asia/Tokyo")}\n思いつかなければ、今日あったことをそのまま書いてね。`);
    expect(text).not.toMatch(FORBIDDEN);
  });

  it("Web の本番バンドルから消えるよう、モジュール直下は関数だけ（配列・オブジェクトを置かない）", () => {
    const source = readFileSync(join(process.cwd(), "src/lib/kiriQuestions.js"), "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/(^|[^:])\/\/.*$/gm, "$1");
    const topLevel = source.split("\n").filter((line) => /^(export )?(const|let|var) /.test(line));
    expect(topLevel).toEqual([]);
  });
});

describe("書き出しの問いのきまり（S-P2-6）", () => {
  it("体調を診るような問い（からだ）を入れない。9 番目は、まわりの静かなもの", async () => {
    const { kiriQuestionList } = await import("@/lib/kiriQuestions");
    const list = kiriQuestionList();
    expect(list).toHaveLength(31);
    expect(list[8]).toBe("いま、まわりでいちばん静かなものは何？");
    for (const question of list) expect(question).not.toMatch(/からだ|体調|具合/);
  });
});

describe("大きい文字の見える問いの行（A2-01）", () => {
  it("「Kiriからの問い　」＋今日の問い", () => {
    const date = new Date("2026-11-16T12:00:00+09:00");
    expect(questionLine(date, "Asia/Tokyo")).toBe(`Kiriからの問い　${questionOfDay(date, "Asia/Tokyo")}`);
  });
});
