// D-46 T6: 課金エリアの見た目の比較ページと、今夜の便の文書の約束を固定する。
import { describe, it, expect } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { kiriTalkPromises, talkBenefits } from "../../src/lib/kiriTalk.js";

const root = process.cwd();
const COMPARE = join(root, "docs/plans/2026-11-16/premium/compare/premium-ui-compare.html");
const FORBIDDEN = /暗号化|パスワード|占い|無制限|パターン分析|開発プレビュー|StoreKit|プレミアム/;
const PLACES = ["entry", "chat", "settings", "paywall", "welcome", "input", "letter"];

const read = (p) => readFileSync(p, "utf8");
const html = () => read(COMPARE);
// 見える文字だけ（style・script・タグ・data URI を除く）
const visibleText = (s) => s
  .replace(/<style[\s\S]*?<\/style>/g, "")
  .replace(/<script[\s\S]*?<\/script>/g, "")
  .replace(/data:[^"')\s]+/g, "")
  .replace(/<[^>]+>/g, " ");

describe("比較ページ premium-ui-compare.html（D-46 T6）", () => {
  it("単体のファイルとして開ける（外部の読み込みが無い）", () => {
    expect(existsSync(COMPARE)).toBe(true);
    const s = html();
    expect(s).toMatch(/^<!doctype html>/i);
    expect(s).toContain('name="viewport"');
    expect(s).not.toMatch(/<script[^>]+src=/i);
    expect(s).not.toMatch(/<link[^>]+href="https?:/i);
    expect(s).not.toMatch(/<img[^>]+src="(?!data:)/i);
  });

  it("案A・B・C を 7 つの場所で並べる", () => {
    const s = html();
    for (const plan of ["a", "b", "c"]) {
      for (const place of PLACES) {
        expect(s, `${plan}/${place}`).toContain(`data-plan="${plan}" data-place="${place}"`);
      }
    }
    expect(s).toContain("ともしび");
    expect(s).toContain("月");
    expect(s).toContain("手紙");
  });

  it("選ぶボタンは案ごとの小さな絵つきで、絵ごと押せる", () => {
    const s = html();
    for (const plan of ["a", "b", "c"]) {
      const m = s.match(new RegExp(`<button[^>]*data-choose="${plan}"[^>]*>([\\s\\S]*?)</button>`));
      expect(m, plan).not.toBeNull();
      expect(m[1]).toMatch(/<svg|<img/);
    }
  });

  it("案A は実装の実物のスクリーンショットを添える", () => {
    const shots = html().match(/<img[^>]+src="data:image\/(?:jpeg|png|webp);base64,/g) || [];
    expect(shots.length).toBeGreaterThanOrEqual(5);
  });

  it("色はアプリのトークンを写す（夜色・面・金・文字）", () => {
    const s = html();
    for (const hex of ["#171522", "#28233a", "#e8c98e", "#f8f4ef", "#c7b8dc", "#d6cbe7"]) {
      expect(s.toLowerCase()).toContain(hex);
    }
    expect(read(join(root, "src/app/globals.css"))).toContain("--color-kiri-gold: #e8c98e");
  });

  it("色の着せ替えは「足すならこの色」の見本として末尾に置く", () => {
    const s = html();
    const swatch = s.indexOf('id="swatches"');
    expect(swatch).toBeGreaterThan(0);
    for (const place of PLACES) expect(s.lastIndexOf(`data-place="${place}"`)).toBeLessThan(swatch);
    expect(visibleText(s)).toContain("足すならこの色");
  });

  it("今の文にそろっている（40-fix-2 Ruling 28・S2-P2-4）", () => {
    const text = visibleText(html());
    expect(text).not.toContain("（ひと月に3通まで）");
    expect(text).not.toContain("取りやめる");
    for (const p of kiriTalkPromises("on", "off")) {
      expect(text, p.title).toContain(p.title);
      expect(text, p.detail).toContain(p.detail);
    }
    for (const b of talkBenefits("on", "off")) expect(text, b).toContain(b);
  });

  it("案A の変種（A1-09）を購入シートと入力画面に、絵つきのボタンで足す", () => {
    const s = html();
    for (const [place, variants] of [["paywall", ["now", "orb"]], ["input", ["now", "column"]]]) {
      const start = s.indexOf(`data-plan="a" data-place="${place}"`);
      const fig = s.slice(start, s.indexOf('data-plan="b"', start));
      for (const v of variants) {
        const m = fig.match(new RegExp(`<button[^>]*data-variant="${v}"[^>]*>([\\s\\S]*?)</button>`));
        expect(m, `${place}/${v}`).not.toBeNull();
        expect(m[1]).toMatch(/<svg/);
      }
      expect(fig).toContain("アプリには入れていません");
    }
    expect(s).toContain("figure[data-variant=\"orb\"] .promise .pi { border-color: var(--lit-line); }");
  });

  it("禁止語が無い", () => {
    expect(visibleText(html())).not.toMatch(FORBIDDEN);
  });
});

describe("今夜の便の文書（D-46 T6）", () => {
  it("DECISIONS に D-46（実装済み・確認待ち・実AIでは未確認）", () => {
    const s = read(join(root, "DECISIONS.md"));
    const d46 = s.slice(s.indexOf("## D-46"));
    expect(d46).toContain("実装済み・ひとみうさの確認待ち");
    expect(d46).toContain("実AIでは未確認");
    expect(d46).toMatch(/手紙の文体/);
    expect(d46).toMatch(/キャッシュ/);
  });

  it("HANDOVER の冒頭に今夜の便と切り方 3 つ", () => {
    const s = read(join(root, "HANDOVER.md"));
    const head = s.slice(0, s.indexOf("## ★ 2026-11-16 未明"));
    for (const k of ["LETTER_FEATURE", "TALK_LOOK", "KIRI_CHAT_PROMPT_CACHE", "実AIでは未確認"]) expect(head).toContain(k);
  });

  it("審査メモに手紙の説明が [CONFIRM] 付きで", () => {
    const s = read(join(root, "docs/releases/release-review-2026-11-14/app-review-notes.md"));
    expect(s).toMatch(/\[CONFIRM[^\]]*\][^\n]*letter/i);
  });
});
