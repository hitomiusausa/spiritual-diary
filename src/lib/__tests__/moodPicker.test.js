import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it, expect } from "vitest";

const read = (file) => readFileSync(join(process.cwd(), file), "utf8");

describe("今日の気分を選んだあとの流れ（D-51）", () => {
  const diary = read("src/components/SpiritualDiary.jsx");
  const picker = read("src/components/MoodPicker.jsx");
  const css = read("src/app/globals.css");

  it("気分は最初は選ばれていない（「おだやか」で始めない）", () => {
    expect(diary).toContain("emoji: '',");
    expect(diary).not.toContain("DEFAULT_MOOD");
  });

  it("気分を選ぶまで「記録する」の欄を出さない。選ばずに送ろうとしたら気分を頼む", () => {
    expect(diary).toContain("{entry.emoji && !moodChoosing && (");
    expect(diary).toContain("message: '今日の気分を選んでね。'");
  });

  it("選んだあとは見出し・大きい輪・名前・「気分を選びなおす」。輪も選びなおすボタン", () => {
    expect(picker).toContain(">今日の気分</p>");
    expect(picker).toContain("気分を選びなおす");
    expect(picker).toContain("aria-label={`今日の気分: ${mood?.label || ''}。気分を選びなおす`}");
  });

  it("動きは見本で決めた長さ。視差効果を減らす設定では動かさない", () => {
    expect(picker).toContain("const MOOD_FLIGHT_MS = 1100;");
    expect(picker).toContain("const MOOD_FADE_MS = 800;");
    expect(picker).toContain("prefers-reduced-motion: reduce");
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\s*\.kiri-mood-breathe/);
  });

  it("明滅の始まりは止まったときの輪と同じ。内側の明るさは輪のまんなか", () => {
    expect(css).toContain("radial-gradient(circle at 50% 50%, rgba(232, 201, 142, 0.22)");
    expect(css).toMatch(/\.kiri-mood-ring \{[^}]*box-shadow: 0 0 0 1px rgba\(232, 201, 142, 0\.45\);/);
    expect(css).toMatch(/0%, 100% \{ box-shadow: 0 0 0 1px rgba\(232, 201, 142, 0\.45\), 0 0 0 0 rgba\(232, 201, 142, 0\); \}/);
  });

  it("問いは Kiri の言葉なので明朝（D-13）", () => {
    expect(diary).toContain('<p id="kiri-event-question" className="font-display');
  });

  it("「記録する」と「ひらめき」の間に金色の細い線（案B）。600文字の目安は見出しの行", () => {
    expect(diary).toContain('<div className="kiri-record-rule" aria-hidden="true" />');
    expect(css).toContain("linear-gradient(90deg, transparent, rgba(232, 201, 142, 0.45), transparent)");
    expect(diary).toContain('<span id="kiri-intuition-limit"');
    expect(diary).not.toContain(">600文字まで書けます。</p>");
  });

  it("「Kiriに読み解いてもらう」は書く前から押せる。空のまま押したら欄のすぐ下で案内して欄へ", () => {
    expect(diary).toContain("disabled={loading}");
    expect(diary).not.toContain("disabled={!entry.event || loading}");
    expect(diary).toContain("ひとことでいいので、ここに書いてみてね");
    expect(diary).toContain("eventInputRef.current?.focus();");
  });

  it("色の規則（D-52）: 下線の押せる文字は金（「すべて削除」とお知らせ内の「閉じる」だけ例外）。名前は白", () => {
    const files = ["SpiritualDiary.jsx", "MoodPicker.jsx", "PaywallSheet.jsx", "KiriChatPanel.jsx", "SupportCard.jsx", "LetterCard.jsx", "LockScreen.jsx"];
    const offenders = [];
    for (const f of files) {
      const src = read(`src/components/${f}`);
      src.split("\n").forEach((line, i) => {
        if (/className="[^"]*\bunderline\b/.test(line) && !/text-kiri-gold/.test(line) && !/すべて削除|setQuarantineDismissed/.test(line + src.split("\n")[i + 2])) offenders.push(`${f}:${i + 1}`);
      });
    }
    expect(offenders).toEqual([]);
    expect(diary).toContain('<p className="text-white text-sm font-medium">{nickname}さん</p>');
  });
  it("問いを主役に（D-52・案2）: Kiri の横顔・問い 18px", () => {
    expect(diary).toContain('src="/kiri-side.png"');
    expect(diary).toContain('font-display text-lg font-semibold text-kiri-fog');
    // 生年月日と「変更する」は設定へ引っ越し（D-59）
    expect(diary).not.toContain("kiri-birth-change");
    expect(diary).toMatch(/基本情報<\/h4>[\s\S]{0,600}変更する/);
  });
});
