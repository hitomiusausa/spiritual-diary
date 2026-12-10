import { describe, expect, it } from "vitest";
import { splitPhrases } from "../phrases";

describe("splitPhrases（言葉の途中で折らない）", () => {
  it("BudouX 0.10.5 と同じところで分ける", () => {
    expect(splitPhrases("今日は天気です。")).toEqual(["今日は", "天気です。"]);
  });
  it("iPhone で途中で折れていた言葉を分けない", () => {
    const starts = (text) => splitPhrases(text).map((part) => part[0]);
    for (const [text, word] of [["部屋のまんなかあたりに目をやって、しばらく視線を休める。気持ちも、まんなかに戻ってくる", "気持ちも、"], ["今は、7回ゆっくり息をするあいだに浮かんだことを、ひとことだけ書きとめておく", "浮かんだ"]]) {
      expect(splitPhrases(text).some((part) => part.startsWith(word))).toBe(true);
      expect(starts(text).some((c) => "てんをにはがの、。）」".includes(c))).toBe(false);
      expect(splitPhrases(text).join("")).toBe(text);
    }
  });
  it("最後のまとまりが短いときは前とくっつける。空は空", () => {
    expect(Array.from(splitPhrases("明日はまた違っていい").at(-1)).length).toBeGreaterThanOrEqual(4);
    expect(splitPhrases("")).toEqual([]);
    expect(splitPhrases(null)).toEqual([]);
  });
});
