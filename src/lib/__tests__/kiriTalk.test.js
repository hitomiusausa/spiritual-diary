import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it, expect } from "vitest";
import {
  shouldRefreshEntitlement,
  KIRI_TALK_NAME,
  kiriTalkPromises,
  KIRI_TALK_AI_NOTICE,
  KIRI_TALK_AI_GENERATED_NOTE,
  KIRI_TALK_READ_ONLY_NOTE,
  KIRI_TALK_START_LABEL,
  chatErrorMessage,
  entryCardView,
  resultTalkView,
  formatRenewalDate,
  paywallView,
  purchaseNotice,
  restoreNotice,
  talkSettingsView,
  talkStateAfterPurchase,
  TALK_LOOK,
  talkLitAttr,
  talkStatusLabel,
  welcomeView,
  talkBenefits,
  chatQuotaOf,
  remainingLabel,
  exhaustedQuota,
  KIRI_TALK_AI_NOTICE_TALK_ONLY,
  talkAiNotice,
  HUMMING_PROMISE,
} from "@/lib/kiriTalk";
import { sleepTracks } from "@/lib/sleepMusic";
import { LETTER_USER_MONTHLY_LIMIT_DEFAULT, USER_DAILY_LIMIT_DEFAULT } from "@/lib/apiGuard";
import { recordQuestion, recordQuestionNote } from "@/lib/kiriQuestions";

const eligible = { priceString: "¥480", productId: "p", trial: { eligible: true, periodLabel: "1週間" } };
const ineligible = { priceString: "¥480", productId: "p", trial: { eligible: false, periodLabel: "1週間" } };
const noTrial = { priceString: "$2.99", productId: "p", trial: null };

// 画面に出してはいけない語（D-25・D-27・D-30・3.1.2: 未実装・上限ありの約束をしない）。
const FORBIDDEN = /暗号化|パスワード|占い|無制限|パターン分析|開発プレビュー|StoreKit|プレミアム/;

describe("商品名と約束（D-30）", () => {
  it("商品名は「Kiriと話す」", () => {
    expect(KIRI_TALK_NAME).toBe("Kiriと話す");
  });

  it("約束は4つ（話す・月の手紙・ハミング・端末に残る。D-46 4-1・D-60）", () => {
    expect(kiriTalkPromises()).toEqual([
      { icon: "talk", title: "Kiriと話せる（1日60通まで）", detail: "今日の読み解きと記録をふまえて返事をします" },
      { icon: "letter", title: "月が明けたら、Kiriから手紙が1通", detail: "記録が3日以上ある月の手紙です。過ぎた月の分も、ひと月に3通まで受け取れます", keepDetail: true },
      { icon: "humming", title: "眠る前に、Kiriのハミング（3曲）", detail: "霧の谷から聞こえてくる、やわらかな3曲です。おやすみタイマーで、そっと小さくなって止まります" },
      { icon: "keep", title: "会話と手紙はこの端末に残ります", detail: "解約したあとも、残っている会話と手紙は読めます" },
    ]);
  });

  it("手紙の約束だけは大きい文字でも説明を隠さない（keepDetail）。説明に「3日以上」「3通まで」が入る（S2-P1-1・Ruling 22）", () => {
    const [talk, letter, humming, keep] = kiriTalkPromises();
    expect(humming).not.toHaveProperty("keepDetail");
    expect(letter.keepDetail).toBe(true);
    expect(letter.detail).toContain("3日以上");
    expect(letter.detail).toContain("3通まで");
    expect(talk).not.toHaveProperty("keepDetail");
    expect(keep).not.toHaveProperty("keepDetail");
    for (const promise of kiriTalkPromises("off")) expect(promise).not.toHaveProperty("keepDetail");
  });

  it("Kiriのハミングの約束は切り替えで、既定は on（実機で確かめたので on。70-fable-ruling 裁定 3 案 A・D-60）", () => {
    expect(HUMMING_PROMISE).toBe("on");
    expect(kiriTalkPromises().map((promise) => promise.icon)).toEqual(["talk", "letter", "humming", "keep"]);
    expect(kiriTalkPromises("on", "off").map((promise) => promise.icon)).toEqual(["talk", "letter", "keep"]);
    const on = kiriTalkPromises("on", "on");
    expect(on.map((promise) => promise.icon)).toEqual(["talk", "letter", "humming", "keep"]);
    const count = sleepTracks().length;
    expect(on[2]).toEqual({ icon: "humming", title: `眠る前に、Kiriのハミング（${count}曲）`, detail: `霧の谷から聞こえてくる、やわらかな${count}曲です。おやすみタイマーで、そっと小さくなって止まります` });
    for (const word of ["ロック中も", "いつでも", "ぐっすり", "癒やし", "聴き放題", "よく眠れ", "リラックス"]) expect(JSON.stringify(on)).not.toContain(word);
    expect(kiriTalkPromises("off", "on").map((promise) => promise.icon)).toEqual(["talk", "humming", "keep"]);
    expect(talkBenefits("on", "off")).not.toContain(`Kiriのハミング（${count}曲・おやすみタイマー）`);
    expect(talkBenefits("on", "on")).toEqual(["Kiriと話す（1日60通まで）", "月の手紙（月が明けたら1通）", `Kiriのハミング（${count}曲・おやすみタイマー）`]);
    const sheet = readFileSync(join(process.cwd(), "src/components/PaywallSheet.jsx"), "utf8");
    expect(sheet).toMatch(/humming: Music/);
  });

  it("手紙の切り替えが off なら、約束は今までの2つ", () => {
    expect(kiriTalkPromises("off", "off")).toEqual([
      { icon: "talk", title: "Kiriと話せる（1日60通まで）", detail: "今日の読み解きと記録をふまえて返事をします" },
      { icon: "keep", title: "会話はこの端末に残ります", detail: "解約したあとも、残っている会話は読めます" },
    ]);
  });

  it("約束の手紙の数字はサーバーの LETTER_USER_MONTHLY_LIMIT_DEFAULT と同じ", () => {
    // 見出しは「1つの月に1通」、説明は「お願いできるのはひと月に3通」（S-P1-1・Ruling 7）。
    expect(kiriTalkPromises()[1].title).toBe("月が明けたら、Kiriから手紙が1通");
    expect(kiriTalkPromises()[1].detail).toContain(`ひと月に${LETTER_USER_MONTHLY_LIMIT_DEFAULT}通まで`);
    expect(talkBenefits()[1]).toBe("月の手紙（月が明けたら1通）");
  });

  it("AI 送信の告知（Ruling 7）。手紙があるときは抜き書きの送信も書く（4-1）", () => {
    expect(KIRI_TALK_AI_NOTICE).toBe("対話の言葉と、手紙のための記録の抜き書きは Anthropic社のAI（Claude）に送られます（送信の同意はあとで設定から取り消せます）。");
    expect(KIRI_TALK_AI_NOTICE_TALK_ONLY).toBe("対話の言葉は Anthropic社のAI（Claude）に送られます（送信の同意はあとで設定から取り消せます）。");
    // 端末版の手紙（既定・D-47）は何も送らないので、対話だけの文。AI 版に戻したときだけ手紙の抜き書きを書く。
    expect(talkAiNotice()).toBe(KIRI_TALK_AI_NOTICE_TALK_ONLY);
    expect(talkAiNotice("on", "ai")).toBe(KIRI_TALK_AI_NOTICE);
    expect(talkAiNotice("off", "ai")).toBe(KIRI_TALK_AI_NOTICE_TALK_ONLY);
  });

  it("購入画面の約束のアイコンに Mail（手紙）がある", () => {
    const source = readFileSync(join(process.cwd(), "src/components/PaywallSheet.jsx"), "utf8");
    expect(source).toMatch(/PROMISE_ICONS[^\n]*letter: Mail/);
    expect(source).toContain("talkAiNotice()");
  });
});

describe("paywallView（購入画面の価格の箱・ボタン・注意書き）", () => {
  it("読み込み中", () => {
    expect(paywallView(undefined)).toMatchObject({ status: "loading", ctaLabel: null });
  });

  it("取れなかったとき", () => {
    expect(paywallView(null)).toMatchObject({ status: "error", ctaLabel: null });
  });

  it("トライアル適格: 価格を主に、2行目にトライアル、ボタンは「1週間 無料で試す」", () => {
    const view = paywallView(eligible);
    expect(view).toMatchObject({
      status: "ready",
      priceLabel: "月額 ¥480",
      priceSub: "最初の1週間は無料・その後は毎月自動で更新",
      ctaLabel: "1週間 無料で試す",
    });
    expect(view.fine).toBe(
      "無料期間が終わる24時間前までに解約しない場合、月額¥480で自動更新されます。解約は iPhone の「設定」からいつでもできます。読み解きと日記はこれまでどおり無料です。",
    );
  });

  it.each([[ineligible], [noTrial]])("トライアル不適格・なし: ボタンは「月額{価格}で始める」", (offering) => {
    const view = paywallView(offering);
    expect(view.priceLabel).toBe(`月額 ${offering.priceString}`);
    expect(view.priceSub).toBe("毎月自動で更新");
    expect(view.ctaLabel).toBe(`月額${offering.priceString}で始める`);
    expect(view.fine).toBe(
      "次の更新日の24時間前までに解約しない場合、自動で更新されます。解約は iPhone の「設定」からいつでもできます。読み解きと日記はこれまでどおり無料です。",
    );
  });
});

describe("entryCardView（結果画面の入口カード）", () => {
  const unsubscribedKicker = "Kiriと話す（月額）";
  const unsubscribedBody = "今日の読み解きと記録をふまえて、気になったところをKiriに話しかけられます。";
  const now = Date.parse("2026-11-16T03:00:00Z");
  const days = (n) => new Date(now + n * 86_400_000).toISOString();

  it("購読中はそのまま聞ける。小見出しは「Kiriと話す・利用中」", () => {
    expect(entryCardView({ entitled: true, offering: eligible, hasLog: true, now })).toEqual({
      kicker: "Kiriと話す・利用中",
      body: "今日の読み解きのつづきを、Kiriに話しかけられます。",
      primaryLabel: "Kiriに聞く",
      note: null,
      trialNote: null,
      showReadLog: false,
    });
  });

  it("トライアル中は「無料期間中」。終わりまで 3 日より先なら注記を出さない", () => {
    const card = entryCardView({ entitled: true, isTrial: true, willRenew: true, expiresAt: days(5), now });
    expect(card.kicker).toBe("Kiriと話す・無料期間中");
    expect(card.trialNote).toBeNull();
  });

  it("トライアルの終わり 3 日前からは、終わりの日と自動更新を知らせる（4-2）", () => {
    const expiresAt = "2026-11-18T20:00:00Z"; // 日本時間 11月19日 05:00（残り 2 日と 17 時間）
    expect(entryCardView({ entitled: true, isTrial: true, willRenew: true, expiresAt, now }).trialNote)
      .toBe("無料期間は11月19日まで。続けないときは、終わる24時間前までに解約してください。そのあとは月額で自動更新されます。");
    expect(entryCardView({ entitled: true, isTrial: true, willRenew: true, expiresAt: days(3), now }).trialNote).not.toBeNull();
  });

  it("自動更新が止まったトライアルには「更新されます」と書かない", () => {
    expect(entryCardView({ entitled: true, isTrial: true, willRenew: false, expiresAt: "2026-11-18T20:00:00Z", now }).trialNote)
      .toBe("無料期間は11月19日までです。");
  });

  it("トライアルでない購読・期限が取れない・過ぎている、は注記なし", () => {
    expect(entryCardView({ entitled: true, isTrial: false, willRenew: true, expiresAt: days(1), now }).trialNote).toBeNull();
    expect(entryCardView({ entitled: true, isTrial: true, willRenew: true, expiresAt: null, now }).trialNote).toBeNull();
    expect(entryCardView({ entitled: true, isTrial: true, willRenew: true, expiresAt: days(-1), now }).trialNote).toBeNull();
  });

  it("未購読・トライアル適格（表示は今のまま）", () => {
    expect(entryCardView({ entitled: false, offering: eligible, hasLog: false })).toEqual({
      kicker: unsubscribedKicker,
      body: unsubscribedBody,
      primaryLabel: "まずは1週間、無料で試す",
      note: "その後 月額¥480・いつでも解約できます",
      trialNote: null,
      showReadLog: false,
    });
  });

  it("未購読・不適格", () => {
    expect(entryCardView({ entitled: false, offering: ineligible, hasLog: false })).toEqual({
      kicker: unsubscribedKicker,
      body: unsubscribedBody,
      primaryLabel: "Kiriと話してみる",
      note: "月額¥480・いつでも解約できます",
      trialNote: null,
      showReadLog: false,
    });
  });

  it("未購読・価格が取れていない（価格を書かない）", () => {
    expect(entryCardView({ entitled: false, offering: null, hasLog: false })).toEqual({ kicker: unsubscribedKicker, body: unsubscribedBody, primaryLabel: "Kiriと話してみる", note: null, trialNote: null, showReadLog: false });
  });

  it("未購読でも会話ログがあれば「これまでの会話を読む」（D-28）", () => {
    expect(entryCardView({ entitled: false, offering: null, hasLog: true }).showReadLog).toBe(true);
  });
});

describe("resultTalkView（結果画面の「Kiriに聞く」・D-61）", () => {
  const now = Date.parse("2026-11-16T03:00:00Z");
  const nearEnd = "2026-11-18T20:00:00Z"; // 日本時間 11月19日 05:00（残り 2 日と 17 時間）
  const waiting = { month: 11, year: 2026 };

  it("購読中は丸い Kiri のボタン 1 つ。見える文字は「Kiriに聞く」、読み上げで利用中と伝える", () => {
    expect(resultTalkView({ entitled: true, now })).toEqual({
      kind: "orb",
      label: "Kiriに聞く",
      ariaLabel: "Kiriに聞く（利用中）",
      lit: true,
      trialNote: null,
      letterMonth: null,
      letterLine: null,
    });
  });

  it("無料期間中は読み上げで「無料期間中」。終わり近くの注記は entryCardView と同じ文", () => {
    const view = resultTalkView({ entitled: true, isTrial: true, willRenew: true, expiresAt: nearEnd, now });
    expect(view.ariaLabel).toBe("Kiriに聞く（無料期間中）");
    expect(view.trialNote).toBe(entryCardView({ entitled: true, isTrial: true, willRenew: true, expiresAt: nearEnd, now }).trialNote);
    expect(view.trialNote).toContain("11月19日");
  });

  it("受け取れる手紙があれば、丸のすぐ下に 1 行", () => {
    const view = resultTalkView({ entitled: true, waitingMonth: waiting, now });
    expect(view.letterMonth).toBe(waiting);
    expect(view.letterLine).toBe("11月の手紙を受け取れます");
  });

  it("寄り添いの結果では、輪をともさず（呼吸も光もなし）、手紙の行も出さない。丸いボタンは出す", () => {
    const view = resultTalkView({ entitled: true, support: true, waitingMonth: waiting, now });
    expect(view.kind).toBe("orb");
    expect(view.lit).toBe(false);
    expect(view.letterMonth).toBeNull();
    expect(view.letterLine).toBeNull();
  });

  it("未購読は今のカードのまま（丸いボタンは出さない・手紙の行も出さない）", () => {
    const view = resultTalkView({ entitled: false, offering: eligible, hasLog: true, waitingMonth: waiting, now });
    expect(view).toEqual({ kind: "card", card: entryCardView({ entitled: false, offering: eligible, hasLog: true, now }) });
  });
});

describe("購読中にできること・残り通数（D-46 2-4・4-3）", () => {
  it("上限の数字はサーバーの既定（USER_DAILY_LIMIT_DEFAULT）と同じ", () => {
    expect(kiriTalkPromises()[0].title).toBe(`Kiriと話せる（1日${USER_DAILY_LIMIT_DEFAULT}通まで）`);
    expect(talkBenefits()).toEqual([`Kiriと話す（1日${USER_DAILY_LIMIT_DEFAULT}通まで）`, "月の手紙（月が明けたら1通）", "Kiriのハミング（3曲・おやすみタイマー）"]);
    expect(talkBenefits("off", "off")).toEqual([`Kiriと話す（1日${USER_DAILY_LIMIT_DEFAULT}通まで）`]);
    expect(remainingLabel(null)).toBe(`1日${USER_DAILY_LIMIT_DEFAULT}通まで`);
  });

  it("返事のあとは「今日はあと◯通」。数字は limit から作る", () => {
    expect(remainingLabel({ used: 18, limit: 60 })).toBe("今日はあと42通");
    expect(remainingLabel({ used: 1, limit: 5 })).toBe("今日はあと4通");
    expect(remainingLabel({ used: 60, limit: 60 })).toBe("今日はあと0通");
    expect(remainingLabel({ used: 70, limit: 60 })).toBe("今日はあと0通");
  });

  it("quota の形が違えば使わない（数字だけを受け取る）", () => {
    for (const bad of [undefined, null, {}, { used: "3", limit: 60 }, { used: 3 }, { used: -1, limit: 60 }, { used: 1.5, limit: 60 }, { used: 1, limit: 0 }]) {
      expect(chatQuotaOf(bad)).toBeNull();
      expect(remainingLabel(bad)).toBe("1日60通まで");
    }
    expect(chatQuotaOf({ used: 2, limit: 60, extra: "x" })).toEqual({ used: 2, limit: 60 });
  });

  it("上限に達したら「あと0通」（わかっている上限を使う）", () => {
    expect(remainingLabel(exhaustedQuota({ used: 40, limit: 50 }))).toBe("今日はあと0通");
    expect(exhaustedQuota({ used: 40, limit: 50 })).toEqual({ used: 50, limit: 50 });
    expect(exhaustedQuota(null)).toEqual({ used: 60, limit: 60 });
  });
});

describe("chatErrorMessage（Ruling 5）", () => {
  it.each([
    // 解約した人にもずれない言い方。「購入を復元」ではなく「Kiriと話す」へ（F-B9）。
    ["not_entitled", "……いまは続きを話せないみたい。『Kiriと話す』を確かめてみて。"],
    ["user_daily_limit", "……今日はここまでにしておこう。また明日、続きを聞かせて。"],
    // 全体の上限は個人の上限と別の文（F-B10）。
    ["daily_limit", "……今日はたくさんの声が届いて、わたしも少し休んでいるんだ。また明日、続きを聞かせて。"],
    ["chat_unavailable", "……いまは声が届きにくいみたい。少ししてから、もう一度聞かせて。"],
    ["rate_limited", "……少し言葉が続きすぎたみたい。ひと呼吸おいてから、また聞かせて。"],
  ])("%s", (code, message) => {
    expect(chatErrorMessage(code)).toBe(message);
  });

  it("chat_disabled は廃止（一般の失敗文）", () => {
    expect(chatErrorMessage("chat_disabled")).toBe("……少し声が届かなかったみたい。もう一度聞かせて。");
    expect(chatErrorMessage(undefined)).toBe("……少し声が届かなかったみたい。もう一度聞かせて。");
  });
});

describe("購入・復元の結果の案内", () => {
  it("purchaseNotice", () => {
    expect(purchaseNotice({ entitled: true })).toBeNull();
    expect(purchaseNotice({ cancelled: true })).toBeNull();
    expect(purchaseNotice({ error: "pending" })).toMatch(/承認/);
    expect(purchaseNotice({ error: "failed" })).toMatch(/完了できませんでした/);
    expect(purchaseNotice({ error: "no_offering" })).toMatch(/完了できませんでした/);
  });

  it("purchaseNotice: 購入は通ったが権利がまだ反映されていない・すでに購読している（F-B3）", () => {
    expect(purchaseNotice({ entitled: false, error: "not_reflected" })).toBe(
      "購入を受け付けました。反映まで少しかかることがあります。少しして『購入を復元』を試してください。",
    );
    expect(purchaseNotice({ entitled: false, error: "already_purchased" })).toBe("すでに購読しています。『購入を復元』を試してください。");
  });

  it("restoreNotice", () => {
    expect(restoreNotice({ entitled: true })).toBe("購入を復元しました。");
    expect(restoreNotice({ entitled: false })).toBe("有効な購読が見つかりませんでした。");
    expect(restoreNotice({ entitled: false, error: "failed" })).toMatch(/復元できませんでした/);
  });
});

describe("formatRenewalDate（日本時間の月日）", () => {
  it("ISO 日時を「11月17日」に", () => {
    expect(formatRenewalDate("2026-11-16T20:00:00Z")).toBe("11月17日");
  });
  it("不正・空は null", () => {
    expect(formatRenewalDate(null)).toBeNull();
    expect(formatRenewalDate("x")).toBeNull();
  });
});

describe("talkSettingsView（設定の「Kiriと話す」）", () => {
  it("未購読", () => {
    expect(talkSettingsView({ entitled: false })).toEqual({ subscribed: false, status: "使っていません", renewalLabel: null, renewalDate: null });
  });
  it("購読中（自動更新あり）", () => {
    expect(talkSettingsView({ entitled: true, willRenew: true, expiresAt: "2026-11-16T20:00:00Z" })).toEqual({
      subscribed: true,
      status: "利用中",
      renewalLabel: "次の更新",
      renewalDate: "11月17日",
    });
  });
  it("購読中（解約済み・期間末まで）", () => {
    expect(talkSettingsView({ entitled: true, willRenew: false, expiresAt: "2026-11-16T20:00:00Z" })).toMatchObject({ renewalLabel: "終了予定" });
  });
  it("トライアル中は「無料期間中」（F-B12）", () => {
    expect(talkSettingsView({ entitled: true, willRenew: true, isTrial: true, expiresAt: "2026-11-16T20:00:00Z" })).toMatchObject({
      status: "無料期間中",
      renewalLabel: "次の更新",
    });
  });
});

describe("talkStateAfterPurchase（購入・復元の直後の状態。F-B8）", () => {
  const fromPurchase = { entitled: true, expiresAt: "2026-11-16T20:00:00Z", willRenew: true, isTrial: true, managementUrl: null };
  it("読み直しで権利が見えたら、読み直した状態", () => {
    const fresh = { ...fromPurchase, managementUrl: "https://apps.apple.com/account/subscriptions" };
    expect(talkStateAfterPurchase(fresh, { entitled: true, state: fromPurchase })).toBe(fresh);
  });
  it("読み直しが失敗した（権利なしに見える）ときは、購入の結果から作る（上書きしない）", () => {
    const failed = { entitled: false, expiresAt: null, willRenew: false, isTrial: false, managementUrl: null };
    expect(talkStateAfterPurchase(failed, { entitled: true, state: fromPurchase })).toBe(fromPurchase);
  });
  it("購入の結果に状態が無くても、権利ありとして扱う", () => {
    expect(talkStateAfterPurchase(null, { entitled: true })).toMatchObject({ entitled: true });
  });
  it("購入が権利を返していなければ、読み直した状態のまま", () => {
    const fresh = { entitled: false, expiresAt: null, willRenew: false, isTrial: false, managementUrl: null };
    expect(talkStateAfterPurchase(fresh, { entitled: false })).toBe(fresh);
  });
});

describe("購読中の見た目（案A ともしび・D-46 Ruling 12）", () => {
  it("案の名前は TALK_LOOK の1か所", () => {
    expect(TALK_LOOK).toBe("tomoshibi");
  });
  it("talkLitAttr: 購読中だけ data-kiri-lit の値を返す（未購読は属性を付けない）", () => {
    expect(talkLitAttr(true)).toBe("tomoshibi");
    expect(talkLitAttr(false)).toBeUndefined();
    expect(talkLitAttr(undefined)).toBeUndefined();
  });
  it("talkStatusLabel: 状態を文字でも伝える（色と光だけに頼らない）", () => {
    expect(talkStatusLabel({ entitled: true, isTrial: true })).toBe("無料期間中");
    expect(talkStatusLabel({ entitled: true, isTrial: false })).toBe("利用中");
    expect(talkStatusLabel({ entitled: false })).toBeNull();
    expect(talkStatusLabel(null)).toBeNull();
  });
});

describe("welcomeView（購入・復元の直後の歓迎。D-46 4-4・Ruling 13）", () => {
  const expiresAt = "2026-11-16T20:00:00Z"; // 日本時間 11月17日
  const voice = "……来てくれたんだね。霧の谷の灯りを、ひとつともしておいたよ。答えを急がなくていいから、気になったことを、ここに置いていって。";

  it("トライアル: 無料期間の終わりと自動更新・解約の方法", () => {
    expect(welcomeView({ entitled: true, isTrial: true, willRenew: true, expiresAt })).toEqual({
      title: "灯りがともりました",
      voice,
      note: "無料期間は11月17日まで。続けないときは、終わる24時間前までに解約してください。そのあとは月額で自動更新されます。解約は iPhone の「設定」からできます。",
    });
  });

  it("通常: 次の更新日と解約の方法", () => {
    expect(welcomeView({ entitled: true, isTrial: false, willRenew: true, expiresAt })).toEqual({
      title: "灯りがともりました",
      voice,
      note: "次の更新は11月17日です。解約は iPhone の「設定」からいつでもできます。",
    });
  });

  it("日付が取れないときは日付の文を出さない（うその日付を作らない）", () => {
    expect(welcomeView({ entitled: true, isTrial: true, willRenew: true, expiresAt: null })).toEqual({ title: "灯りがともりました", voice, note: null });
    expect(welcomeView({ entitled: true, isTrial: false, willRenew: true, expiresAt: "x" }).note).toBeNull();
  });

  it("自動更新が止まっている（解約済みの購読を復元した）ときは「更新」と書かない", () => {
    expect(welcomeView({ entitled: true, isTrial: false, willRenew: false, expiresAt }).note).toBe("11月17日まで使えます。");
    expect(welcomeView({ entitled: true, isTrial: true, willRenew: false, expiresAt }).note).toBe("無料期間は11月17日までです。");
  });

  it("未購読は null（出さない）", () => {
    expect(welcomeView({ entitled: false, expiresAt })).toBeNull();
    expect(welcomeView(null)).toBeNull();
    expect(welcomeView(undefined)).toBeNull();
  });
});

describe("読むだけの欄（F-B12）", () => {
  it("案内とボタン", () => {
    expect(KIRI_TALK_READ_ONLY_NOTE).toBe("これまでの会話は、いつでも読めます。続きを話すなら『Kiriと話す』で。");
    expect(KIRI_TALK_START_LABEL).toBe("Kiriと話すを始める");
  });
});

describe("文言の規律", () => {
  const stripComments = (source) =>
    source
      .replace(/\{\/\*[\s\S]*?\*\/\}/g, "")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/(^|[^:])\/\/.*$/gm, "$1");

  it("購入まわりの文言に禁止語が無い", () => {
    const views = [
      KIRI_TALK_NAME,
      KIRI_TALK_AI_NOTICE,
      KIRI_TALK_AI_NOTICE_TALK_ONLY,
      KIRI_TALK_READ_ONLY_NOTE,
      KIRI_TALK_START_LABEL,
      ...[undefined, "not_entitled", "user_daily_limit", "daily_limit", "chat_unavailable"].map(chatErrorMessage),
      ...[{ error: "not_reflected" }, { error: "already_purchased" }, { error: "pending" }, {}].map(purchaseNotice),
      ...kiriTalkPromises().flatMap((p) => [p.title, p.detail]),
      ...kiriTalkPromises("off").flatMap((p) => [p.title, p.detail]),
      ...[undefined, null, eligible, ineligible, noTrial].flatMap((o) => Object.values(paywallView(o)).filter((v) => typeof v === "string")),
      ...[
        { entitled: true, isTrial: true, willRenew: true, expiresAt: "2026-11-16T20:00:00Z" },
        { entitled: true, isTrial: false, willRenew: true, expiresAt: "2026-11-16T20:00:00Z" },
        { entitled: true, isTrial: false, willRenew: false, expiresAt: "2026-11-16T20:00:00Z" },
        { entitled: true, isTrial: true, willRenew: false, expiresAt: "2026-11-16T20:00:00Z" },
        { entitled: true, expiresAt: null },
      ].flatMap((talk) => [...Object.values(welcomeView(talk)).filter((v) => typeof v === "string"), talkStatusLabel(talk)]),
      ...[
        { entitled: true, now: 0 },
        { entitled: true, isTrial: true, willRenew: true, expiresAt: "2026-11-18T20:00:00Z", now: Date.parse("2026-11-16T03:00:00Z") },
        { entitled: false, offering: eligible },
      ].flatMap((args) => Object.values(entryCardView(args)).filter((v) => typeof v === "string")),
      ...[
        { entitled: true, now: 0 },
        { entitled: true, isTrial: true, willRenew: true, expiresAt: "2026-11-18T20:00:00Z", now: Date.parse("2026-11-16T03:00:00Z"), waitingMonth: { month: 11 } },
      ].flatMap((args) => Object.values(resultTalkView(args)).filter((v) => typeof v === "string")),
      ...talkBenefits(),
      ...talkBenefits("off"),
      remainingLabel(null),
      remainingLabel({ used: 3, limit: 60 }),
      recordQuestion(),
      recordQuestionNote(),
    ];
    for (const text of views) expect(text).not.toMatch(FORBIDDEN);
  });

  it.each(["src/components/PaywallSheet.jsx", "src/components/KiriChatPanel.jsx", "src/components/LetterCard.jsx", "src/lib/kiriTalk.js", "src/lib/kiriQuestions.js"])("%s の画面の文字に禁止語が無い", (file) => {
    const source = stripComments(readFileSync(join(process.cwd(), file), "utf8"));
    expect(source).not.toMatch(FORBIDDEN);
  });

  it("Web の本番バンドルから消えるよう、モジュール直下は文字列リテラルと関数だけ（F-B6）", () => {
    const source = stripComments(readFileSync(join(process.cwd(), "src/lib/kiriTalk.js"), "utf8"));
    const topLevel = source.split("\n").filter((line) => /^(export )?(const|let|var) /.test(line));
    for (const line of topLevel) expect(line).toMatch(/^(export )?const \w+ = "[^"`$]*";$/);
  });

  it("文言の中の商品名は KIRI_TALK_NAME と一致", () => {
    expect(KIRI_TALK_READ_ONLY_NOTE).toContain(`『${KIRI_TALK_NAME}』`);
    expect(KIRI_TALK_START_LABEL.startsWith(KIRI_TALK_NAME)).toBe(true);
    expect(chatErrorMessage("not_entitled")).toContain(`『${KIRI_TALK_NAME}』`);
  });

  it("購入画面は必須要素を持つ（3.1.2: 名前と期間・価格・自動更新・復元・規約・プライバシー）", () => {
    const source = readFileSync(join(process.cwd(), "src/components/PaywallSheet.jsx"), "utf8");
    for (const text of ["KIRI_TALK_NAME", "月額の自動更新サブスクリプション", "kiriTalkPromises", "priceLabel", "購入を復元", 'href="/terms"', 'href="/privacy"', "talkAiNotice", "サブスクリプションを管理", 'aria-modal="true"']) {
      expect(source).toContain(text);
    }
  });
});

// A-5（2026-11-14 敵対的レビュー）: チャット欄に、AIがつくる言葉で未来の約束ではないことを常に小さく出す。
describe("チャット欄のAI生成の表示", () => {
  it("AIがつくる読みもので、未来を約束しないと書く", () => {
    expect(KIRI_TALK_AI_GENERATED_NOTE).toContain("AIがつくる");
    expect(KIRI_TALK_AI_GENERATED_NOTE).toContain("未来を約束するものではありません");
  });

  it("KiriChatPanel が会話の有無にかかわらずこの表示を出す", () => {
    const panel = readFileSync(join(process.cwd(), "src/components/KiriChatPanel.jsx"), "utf8");
    expect(panel).toContain("{KIRI_TALK_AI_GENERATED_NOTE}");
  });
});

describe("shouldRefreshEntitlement（D-46 Ruling 5）", () => {
  it("購読状態を取り直すのは not_entitled だけ。chat_unavailable（設定漏れ・照会の障害）では走らせない", () => {
    expect(shouldRefreshEntitlement("not_entitled")).toBe(true);
    for (const code of ["chat_unavailable", "user_daily_limit", "user_monthly_limit", "daily_limit", "upstream_unusable", undefined]) {
      expect(shouldRefreshEntitlement(code)).toBe(false);
    }
  });

  it("チャット欄と手紙の送信（letterDelivery）は、この関数で出し分ける", () => {
    for (const file of ["src/components/KiriChatPanel.jsx", "src/lib/letterDelivery.js"]) {
      const source = readFileSync(join(process.cwd(), file), "utf8");
      expect(source).toContain("shouldRefreshEntitlement(");
      expect(source).not.toMatch(/=== ['"]not_entitled['"]\) onNotEntitled/);
    }
  });
});

describe("無料期間のお知らせの「24時間前まで」（A2-08・Ruling 29）", () => {
  it("自動更新するとき、歓迎と入口カードの両方に「24時間前」が入る。止まっているときは入らない", () => {
    const expiresAt = "2026-11-18T20:00:00Z";
    const now = Date.parse("2026-11-16T03:00:00Z");
    const card = entryCardView({ entitled: true, isTrial: true, willRenew: true, expiresAt, now }).trialNote;
    const welcome = welcomeView({ entitled: true, isTrial: true, willRenew: true, expiresAt }).note;
    expect(card).toContain("24時間前");
    expect(welcome).toContain("24時間前");
    expect(welcome.startsWith(card)).toBe(true); // 同じ 1 か所の文から作る
    expect(entryCardView({ entitled: true, isTrial: true, willRenew: false, expiresAt, now }).trialNote).not.toContain("24時間前");
    expect(welcomeView({ entitled: true, isTrial: true, willRenew: false, expiresAt }).note).not.toContain("24時間前");
  });
});

describe("購入シートの大きい文字（S2-P1-1・Ruling 22）", () => {
  it("説明の行を隠すクラスは keepDetail の無い約束にだけ付ける", () => {
    const source = readFileSync(join(process.cwd(), "src/components/PaywallSheet.jsx"), "utf8");
    expect(source).toContain("promise.keepDetail ? '' : 'kiri-dt-promise-detail '");
  });
});
