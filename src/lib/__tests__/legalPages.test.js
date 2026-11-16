import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { LETTER_USER_MONTHLY_ATTEMPT_LIMIT, LETTER_USER_MONTHLY_LIMIT_DEFAULT, USER_DAILY_LIMIT_DEFAULT } from "@/lib/apiGuard";
import { MAX_CHAT_MESSAGES } from "@/lib/chatHistory";

// 法務・サポートページの文言規律（DECISIONS.md D-25 の禁止語、D-28/D-30 の有料機能の約束、設計書 Ruling 11）。
// JSX の改行・インデントに左右されないよう、空白を全部取り除いてから見る。
const read = (path) => readFileSync(join(process.cwd(), path), "utf8");
const stripComments = (source) =>
  source
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, "")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:])\/\/.*$/gm, "$1");
const compact = (source) => stripComments(source).replace(/\s+/g, "");

const PAGES = { terms: "src/app/terms/page.js", support: "src/app/support/page.js", privacy: "src/app/privacy/page.js", legal: "src/app/legal/page.js" };
const TEXT = Object.fromEntries(Object.entries(PAGES).map(([name, path]) => [name, compact(read(path))]));

describe("法務ページ共通", () => {
  it.each(Object.keys(PAGES))("%s に禁止語（暗号化・パスワード）と「開発プレビュー」を使わない", (name) => {
    expect(TEXT[name]).not.toMatch(/暗号化|パスワード/);
    expect(TEXT[name]).not.toContain("開発プレビュー");
  });

  it.each(["terms", "support", "legal"])("%s に価格の数字を書かない（価格はアプリ内の購入画面に表示）", (name) => {
    expect(TEXT[name]).not.toMatch(/480|[¥￥]|[0-9,]+円/);
    expect(TEXT[name]).toContain("アプリ内の購入画面に表示");
  });
});

describe("/terms の有料機能", () => {
  const t = TEXT.terms;
  it.each([
    ["商品名", "Kiriと話す"],
    ["月額の自動更新サブスクリプション", "月額の自動更新サブスクリプション"],
    ["1週間の無料トライアル（初回のみ・Appleの規定）", "初めて購読する方"],
    ["1週間", "1週間の無料トライアル"],
    ["24時間前までに解約", "24時間前までに解約"],
    ["解約の方法（iPhoneの設定）", "iPhoneの「設定」"],
    ["返金はAppleの規定", "返金はAppleの規定"],
    ["1日60通の上限", "1日60通"],
    ["解約後も端末内の会話は読める", "解約したあとも"],
    ["Webでは対話なし・iOSで購読", "ウェブ版では"],
  ])("%s を書いている", (_label, phrase) => {
    expect(t).toContain(phrase);
  });

  it("無料の範囲とAIへの送信に触れている", () => {
    expect(t).toContain("読み解きと日記は、これまでどおり無料です");
    expect(t).toContain("Anthropic社のAI（Claude）に送られます");
  });
});

describe("/support の購読まわりのFAQ", () => {
  const t = TEXT.support;
  it.each([
    "購入を復元",
    "iPhoneの「設定」",
    "1日60通",
    "ウェブ版では",
    "解約したあとも",
    "Appleの規定",
  ])("%s に触れている", (phrase) => {
    expect(t).toContain(phrase);
  });
});

describe("/privacy の第三者提供", () => {
  const t = TEXT.privacy;
  it("RevenueCat, Inc. に匿名IDと取引情報だけを送ること、日記・会話は送らないことを書く", () => {
    expect(t).toContain("RevenueCat,Inc.");
    expect(t).toContain("匿名のID（AppUserID）");
    expect(t).toContain("AppStoreの取引情報");
    expect(t).toMatch(/日記や会話[^。]*送りません/);
  });

  it("Upstash に置く情報に、権利の有無（最長10分）と購読者ごとの日次回数（最長2日）を足している", () => {
    expect(t).toContain("最長10分で自動消去");
    expect(t).toContain("購読者ごとの1日の利用回数");
    expect(t).toContain("最長2日で自動消去");
  });
});

// 法務の数字とコード定数を結ぶ（どちらかだけ変えたらここで落ちる）。
describe("法務の数字とコード定数", () => {
  const numbersBefore = (text, unit) => [...text.matchAll(new RegExp(`([0-9,]+)${unit}`, "g"))].map((m) => Number(m[1].replace(/,/g, "")));

  it.each(["terms", "support"])("%s の「1日N通」は USER_DAILY_LIMIT_DEFAULT と同じ", (name) => {
    // 手紙の「ひと月にN通まで」は下の「月の手紙の法務」で見る。
    const found = [...TEXT[name].matchAll(/1日([0-9,]+)通/g)].map((m) => Number(m[1].replace(/,/g, "")));
    expect(found.length).toBeGreaterThan(0);
    for (const n of found) expect(n).toBe(USER_DAILY_LIMIT_DEFAULT);
    expect(TEXT[name]).toContain(`1日${USER_DAILY_LIMIT_DEFAULT}通`);
  });

  it.each(["terms", "support", "privacy"])("%s の会話の保存件数は MAX_CHAT_MESSAGES と同じ", (name) => {
    const found = numbersBefore(TEXT[name], "件");
    expect(found.some((n) => n === MAX_CHAT_MESSAGES)).toBe(true);
    expect(TEXT[name]).not.toMatch(/最大40メッセージ/);
  });

  it.each(["terms", "support"])("%s に「新しいものから1,000件まで端末に残る」と書いている", (name) => {
    expect(TEXT[name]).toContain("この端末に、新しいものから1,000件まで残ります");
  });
});

describe("課金の時期（トライアルあり）", () => {
  it("terms: 無料期間の終了時にApple IDへ課金されると正確に書き、24時間前までの解約も残す", () => {
    expect(TEXT.terms).toContain("無料期間の終了時にAppleIDへ課金されます");
    expect(TEXT.terms).toContain("24時間前までに解約");
  });
});

describe("/privacy RevenueCat は起動時に送られる", () => {
  const t = TEXT.privacy;
  it("購読の有無にかかわらず起動時に匿名IDと端末の基本情報が送られると書き、「購読した場合のみ」を使わない", () => {
    expect(t).not.toContain("購読した場合のみ");
    expect(t).toMatch(/購読の有無にかかわらず/);
    expect(t).toContain("起動時");
    expect(t).toContain("OS・アプリのバージョン・地域設定");
  });
  it("Webでは送らない、日記・会話は送らないと書く", () => {
    expect(t).toMatch(/ウェブ版では[^。]*送りません|ウェブ版では、この送信は行われません/);
    expect(t).toMatch(/日記や会話[^。]*送りません/);
  });
  it("削除は「振り返り」の「すべて削除」で日記・読み解き・会話がすべて消えると書く", () => {
    expect(t).toContain("「振り返り」の「すべて削除」");
    expect(t).toMatch(/日記・読み解き・会話/);
  });
});

// 2026-11-14 安全・法務の敵対的レビュー（A-1・A-9・B-3・B-4）。法律の文言は専門家の確認待ち。
describe("法務ページの言葉の重心（A-1・4.3(b)）", () => {
  it.each(Object.keys(PAGES))("%s の画面の文字に「占い」「占う」「運勢」「占術」を使わない", (name) => {
    expect(TEXT[name]).not.toMatch(/占い|占う|占っ|運勢|占術/);
  });

  it("「気分の絵文字」という古い言い方を使わない（A-8・D-17）", () => {
    for (const name of Object.keys(PAGES)) expect(TEXT[name]).not.toContain("気分の絵文字");
  });
});

describe("/terms 緊急時と免責（A-9・B-4）", () => {
  it("緊急時の相談窓口ではないことと、119・サポートページの窓口を案内する", () => {
    expect(TEXT.terms).toContain("緊急時の相談窓口ではありません");
    expect(TEXT.terms).toContain("119");
    expect(TEXT.terms).toContain('href="/support"');
  });

  it("軽過失の責任を全部免除する書き方をしない（消費者契約法8条）", () => {
    expect(TEXT.terms).not.toMatch(/故意または重過失による場合を除き、責任を負いません/);
    expect(TEXT.terms).toContain("運営者に故意または過失がある場合");
    expect(TEXT.terms).toContain("軽過失");
  });
});

describe("/privacy 外国にある第三者への提供と要配慮個人情報（B-3）", () => {
  const t = TEXT.privacy;
  it("Anthropic, PBC と国名（アメリカ）と米国の制度の概要・相手の措置を書く", () => {
    expect(t).toContain("Anthropic,PBC");
    expect(t).toContain("外国にある第三者への提供");
    expect(t).toMatch(/包括的な[^。]*法令はなく/);
    expect(t).toContain("https://www.ppc.go.jp/personalinfo/legal/kaiseihogohou/#gaikoku");
    expect(t).toMatch(/学習には使用されません|学習に使いません/);
  });

  it("日記に心身の状態が書かれている場合も、同意のうえで読み解きのために送ると書く", () => {
    expect(t).toContain("心身の状態");
    expect(t).toContain("要配慮個人情報");
  });
});

describe("/legal 特商法表記（D-45）", () => {
  it("必要な項目をそろえ、代表者・所在地・電話は請求時に開示とする", () => {
    for (const item of ["販売事業者", "運営責任者", "所在地", "電話番号", "メールアドレス", "販売価格", "支払方法", "支払時期", "提供時期", "申込みの撤回・解約", "動作環境"]) {
      expect(TEXT.legal).toContain(item);
    }
    expect(TEXT.legal).toContain("ご請求があれば、遅滞なく開示します。");
    expect(TEXT.legal).not.toContain("要記入");
  });
});

// 月の手紙（D-46 T5・Ruling 5/7/15）。数字はコード定数と結ぶ。
describe("月の手紙の法務", () => {
  const monthlyNumbers = (text) => [...text.matchAll(/ひと月に([0-9,]+)通/g)].map((m) => Number(m[1].replace(/,/g, "")));

  it.each(["terms", "support"])("%s の「ひと月にN通」は LETTER_USER_MONTHLY_LIMIT_DEFAULT と同じ", (name) => {
    const found = monthlyNumbers(TEXT[name]);
    expect(found.length).toBeGreaterThan(0);
    for (const n of found) expect(n).toBe(LETTER_USER_MONTHLY_LIMIT_DEFAULT);
  });

  it("「通まで」の数字は、1日の上限かひと月の上限のどちらか", () => {
    for (const name of ["terms", "support"]) {
      for (const m of TEXT[name].matchAll(/(1日|ひと月に)([0-9,]+)通まで/g)) {
        expect(Number(m[2])).toBe(m[1] === "1日" ? USER_DAILY_LIMIT_DEFAULT : LETTER_USER_MONTHLY_LIMIT_DEFAULT);
      }
      const all = [...TEXT[name].matchAll(/([0-9,]+)通まで/g)].length;
      const known = [...TEXT[name].matchAll(/(1日|ひと月に)[0-9,]+通まで/g)].length;
      expect(all).toBe(known);
    }
  });

  it("privacy: 第3節に、手紙は端末の中で組み立てて送らないこと・引用しない日（D-47）", () => {
    const t = TEXT.privacy;
    expect(t).toContain("月の手紙");
    expect(t).toContain("利用者の端末の中だけで組み立てます");
    expect(t).toMatch(/手紙のために、記録や会話の履歴をAnthropic社や運営者のサーバーへ送信することはありません/);
    expect(t).toMatch(/寄り添いの案内が出た日[^。]*の記録と会話は、手紙の中で引用しません/);
    // 会話の履歴も端末の中で使う（送らない）・Kiri の返事は使わない・送った日時を残す（D-47 追補）
    expect(t).toContain("端末に残る「Kiriと話す」の会話の履歴");
    expect(t).toContain("Kiriの返事は使いません");
    expect(t).toContain("送った日時も含みます");
    // AI 版の文（その都度の確認・抜き書きの送信・サーバーの回数）は残さない
    expect(t).not.toContain("その都度");
    expect(t).not.toContain("抜き書き");
    expect(t).not.toContain("購読者ごとの月の手紙の回数");
    expect(t).not.toMatch(/月の手紙の生成/);
  });

  it("privacy: 保存場所と削除に手紙", () => {
    expect(TEXT.privacy).toMatch(/月の手紙（[^）]*最大36通/);
    expect(TEXT.privacy).toMatch(/「すべて削除」[^。]*手紙/);
  });

  it("terms: 手紙の上限・受け取れる月・保存・解約後も読める", () => {
    const t = TEXT.terms;
    expect(t).toContain("月の手紙");
    expect(t).toContain("記録が3日以上ある月");
    expect(t).toContain("月が明けてから");
    expect(t).toMatch(/手紙[^。]*この端末に[^。]*残ります/);
    expect(t).toMatch(/解約したあとも[^。]*手紙/);
  });

  it("support: 手紙の Q&A", () => {
    const t = TEXT.support;
    expect(t).toContain("Q.月の手紙");
    expect(t).toContain("振り返り");
    expect(t).toContain("月が明けてから");
  });

  it("手紙の確認画面と手紙の文を、法務ページでも「占い」と言わない・価格の数字を書かない", () => {
    for (const name of ["terms", "support"]) expect(TEXT[name]).not.toMatch(/480|[¥￥]|[0-9,]+円/);
  });

  it("Web のバンドル検査の目印（手紙を受け取る）を法務ページに書かない", () => {
    for (const name of Object.keys(PAGES)) expect(TEXT[name]).not.toContain("手紙を受け取る");
  });
});

// 第1周の直し（D-46 40-fix-1 Ruling 9）。約束と法務の文をそろえる。
describe("約束と法務の読み合わせ（S-P2-1〜4・R-P2-6）", () => {
  it("/legal に役務の内容を書き、提供時期を対話と月の手紙で書き分ける", () => {
    expect(TEXT.legal).toContain("役務の内容");
    expect(TEXT.legal).toContain(`Kiriと話す（1日${USER_DAILY_LIMIT_DEFAULT}通まで。1日は日本時間で数えます）`);
    expect(TEXT.legal).toContain(`月が明けてから1通。お願いできるのはひと月に${LETTER_USER_MONTHLY_LIMIT_DEFAULT}通まで`);
    expect(TEXT.legal).toContain("対話は、購入の手続きが終わったあとすぐに");
    expect(TEXT.legal).toContain("月の手紙は、月が明けてから");
  });

  it("ポリシーの同意は読み解き・チャットだけ（端末版の手紙は送らない。D-47）", () => {
    expect(TEXT.privacy).toContain("読み解きとチャットの送信は、最初の確認画面で同意をいただいた場合にだけ行います。");
    expect(TEXT.privacy).not.toContain("お願いするたびに表示する確認画面");
    expect(TEXT.privacy).toContain("読み解き・応答の生成のためにだけ行います。");
  });

  it("規約とサポートに、手紙は端末の中で組み立てて AI へ送らないこと・引用しない日を書く（D-47）", () => {
    for (const name of ["terms", "support"]) {
      expect(TEXT[name]).toContain("この端末の中で組み立てます");
      expect(TEXT[name]).toMatch(/AIやサーバーへ[^。]*送りません/);
      expect(TEXT[name]).toMatch(/つらい気持ちを表す言葉のある日[^。]*の記録と会話は、手紙の中で引用しません/);
      expect(TEXT[name]).toMatch(/「Kiriと話す」の会話（話した日数と、[^）]*自身の発言。Kiriの返事は引用しません）/);
      // AI 版の文（混む日・数えない・試みの回数・確認画面）は残さない
      expect(TEXT[name]).not.toContain("多くの手紙が重なった日");
      expect(TEXT[name]).not.toContain("ひと月の回数に数えません");
      expect(TEXT[name]).not.toMatch(/ひと月に[0-9]+回まで/);
      expect(TEXT[name]).not.toContain("手紙のための記録の抜き書き");
    }
    expect(TEXT.terms).toContain("端末の地域の暦のひと月に3通まで");
    // 書き出しの問いは約束に並べず、規約と特商法の役務の内容に 1 文だけ（70-fable-ruling 裁定 3）
    for (const name of ["terms", "legal"]) expect(TEXT[name]).toContain("Kiriからの書き出しの問い（1日に1つ・あらかじめ用意した文で、AIは使いません）を表示します");
  });

  it("1 日の上限は日本時間で数えると、規約とサポートに書いてある", () => {
    expect(TEXT.terms).toMatch(/1日60通までです（日本時間で日付が変わると戻ります）/);
    expect(TEXT.support).toContain("日本時間で日付が変わると");
  });

  it("設定の同意の文（購入機能のあるビルド）は読み解きと会話（端末版の手紙は送らない。D-47）。Web 側の文は変えない", () => {
    const diary = read("src/components/SpiritualDiary.jsx");
    expect(diary).toContain("(CHAT_UI_BUILD ? '読み解きや会話のときに、必要な入力内容を");
    expect(diary).toContain("'読み解きのときに、必要な入力内容をAnthropic社のAI（Claude）へ送ることに同意しています。");
  });
});
