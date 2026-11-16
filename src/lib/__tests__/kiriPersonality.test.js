import { describe, expect, it } from "vitest";
import { KIRI_PERSONA, kiriValleySeason, validateKiriResponse } from "../kiriPersonality";

// A-2・A-5（2026-11-14 敵対的レビュー）。弱っている人に「消えたい」の後押しや、
// 食べないこと・依存をすすめるように聞こえる例文を置かない。
describe("KIRI_PERSONA の安全な例文", () => {
  it.each([
    ["依存を招く「唯一の友だち」", /唯一の「?霧越しの友だち/],
    ["溶けて消える比喩", /溶けちゃえば|泥のように溶けて|泥みたいに溶け/],
    ["石になる比喩", /石になりたい/],
    ["食べないことの提案", /空気でも食べて/],
  ])("%s を含まない", (_label, pattern) => {
    expect(KIRI_PERSONA).not.toMatch(pattern);
  });

  it("「一緒に沈む」の直後に、重さが見えたら沈まずに人の声へつなぐ但し書きがある", () => {
    expect(KIRI_PERSONA).toContain("一緒に沈まず");
    expect(KIRI_PERSONA).toContain("安全について");
  });

  it("本気で尋ねられたら、AIがつくった言葉だと正直に伝える指示がある", () => {
    expect(KIRI_PERSONA).toMatch(/人かAIか[^\n]*正直に伝える/);
  });
});

// 霧の谷の一年（73 の 1 章・6 章・9 章）
describe("谷の設定集といまの谷の季節", () => {
  const festival = /クリスマス|正月|元旦|初詣|バレンタイン|ハロウィン|お盆|七夕|節分|ひな祭り|彼岸|冬至|夏至|花見|月見|神さま|神様|祈り|仏|天使|祭り|年越し|サンタ|誕生日/;
  const outsideNoFestival = () => {
    const start = KIRI_PERSONA.indexOf("## 谷にないもの");
    const end = KIRI_PERSONA.indexOf("\n## ", start + 1);
    return KIRI_PERSONA.slice(0, start) + KIRI_PERSONA.slice(end);
  };

  it("谷の伸びの行に「言われている」と、地震や災害のときは話さない指示がある", () => {
    const line = KIRI_PERSONA.split("\n").find((text) => text.includes("目覚めの伸び"));
    expect(line).toContain("言われている");
    expect(line).toMatch(/地震や災害[^\n]*この話をしない/);
  });

  it("「谷にないもの」の節がある・行事の語はその節にだけある", () => {
    expect(KIRI_PERSONA).toContain("## 谷にないもの");
    expect(outsideNoFestival()).not.toMatch(festival);
  });

  it("雷: 遠くの低い音は好き・近くで鳴り響く雷は苦手（73 の 9 章）", () => {
    expect(KIRI_PERSONA).toContain("遠くで鳴る雷の低い音");
    expect(KIRI_PERSONA).toContain("近くで鳴り響く雷");
  });

  it("12 か月のしるし: 月の名前・行事の語・です／ます・眠りへの効き目の言葉が無い。伸びは 3 月だけ。範囲外は空", () => {
    for (let month = 1; month <= 12; month += 1) {
      const text = kiriValleySeason(month);
      expect(text).toContain("いまのしるし");
      expect(text).not.toMatch(/[一二三四五六七八九十]+月|\d+月/);
      expect(text).not.toMatch(festival);
      expect(text).not.toMatch(/です[。、]|ます[。、]|ましょう/);
      expect(text).not.toMatch(/眠れ|寝つき|睡眠/);
      expect(text.includes("伸び")).toBe(month === 3);
    }
    for (const bad of [0, 13, 1.5, "3", null]) expect(kiriValleySeason(bad)).toBe("");
  });

  it("相手が言っていない月の名前を返事に含むと警告（ログ用）", () => {
    expect(validateKiriResponse("三月の谷はね。", "こんばんは")).toContain("月の名前");
    expect(validateKiriResponse("三月なんだね。", "もう三月だね")).not.toContain("月の名前");
  });
});
