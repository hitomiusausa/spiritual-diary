// 「Kiriと話す」（月額サブスク）の画面の文言と出し分け（D-28・D-30・設計 Ruling 5/7/9）。純粋関数だけを置く。
// 価格は必ず StoreKit の文字列（getChatOffering().priceString）を使い、ここに数字を書かない（Ruling 8）。
// 文言の規律: 「暗号化」「パスワード」（D-25）・「占い」（D-27）・「無制限」「パターン分析」（D-30）を使わない（テストで検査）。
// Web の本番ではこのモジュールは使われず、バンドルから消える（D-24・F-B6）。消えるように、モジュールの直下には
// 文字列リテラルと関数だけを置く（配列・オブジェクト・変数を埋め込んだ文字列は、使われていなくても Web の
// バンドルに残る＝next 16 の本番ビルドで確認。Object.freeze も同じ）。scripts/check-web-bundle.mjs が検査する。
import { deviceTimeZone } from "./localTime";
import { LETTER_FEATURE, LETTER_MODE, letterFeatureOn, letterMonthlyLimit, letterUsesAi, letterWaitingLine } from "./kiriLetter";
import { LETTER_MIN_DAYS } from "./inputContract";
import { sleepTracks } from "./sleepMusic";

export const KIRI_TALK_NAME = "Kiriと話す";
export const KIRI_TALK_KIND = "月額の自動更新サブスクリプション";

// 会話ログは端末に新しいものから MAX_CHAT_MESSAGES 件まで残る（古いものから消える）。件数は規約・サポートに書く（F-B1）。
// 保存サイズの見積もり（F-B1・D-22）: 1件は保存時に1,800字で切る（送る側は入力欄で1,200字まで）。日本語は UTF-8 で約3バイト。
//   典型（Kiri の返事 300〜500字・自分 100字前後）で 1,000件 ≒ 1MB 前後、最悪（全件 1,800字）で ≒ 5.4MB。
//   iOS では Preferences（UserDefaults）の1つの値になり、書くたびに全体を書き直す。UserDefaults は約4MBを超える値で
//   警告が出る（tvOS では書けない）ので、最悪ケースは Filesystem への移設（D-09 第三段階）で解消する。
// 購読者ごとの 1 日の上限の既定（サーバーの apiGuard.js の USER_DAILY_LIMIT_DEFAULT と同じ数字。テストで照合）。
// 画面に数字を直書きしない（D-46 2-4）。サーバーの返事に quota があればそちらの limit を使う。
function talkDailyLimit() {
  return 60;
}

// Kiriのハミングを購入画面の約束・設定の「購読中にできること」に出すか（70-fable-ruling 裁定 3・ひとみうさ決定 2026-11-17 は案 A）。
// 実機でロック中の再生を確かめ、本物の 3 曲を入れたので "on"（D-60・2026-12-10）。"off" に戻すと約束から消える（おまけになる）。
// "on" にするときは /legal の役務の内容・規約・サポート・ASC の説明とスクリーンショット・審査メモも同時にそろえる。
export const HUMMING_PROMISE = "on";

export function hummingPromiseOn(humming = HUMMING_PROMISE) {
  return humming === "on";
}

// 約束の行（曲数は同梱の曲の一覧から作り、直書きしない）。「ロック中も」「いつでも」「ぐっすり」「癒やし」「聴き放題」は書かない。
function hummingPromise() {
  const count = sleepTracks().length;
  return { icon: "humming", title: `眠る前に、Kiriのハミング（${count}曲）`, detail: `霧の谷から聞こえてくる、やわらかな${count}曲です。おやすみタイマーで、そっと小さくなって止まります` };
}

// 購入画面の約束（D-46 4-1）。icon は PaywallSheet の PROMISE_ICONS の名前。
// keepDetail: 大きい文字でも説明の行を隠さない（手紙の条件＝記録が3日以上・ひと月に3通まで は約束の一部。S2-P1-1・Ruling 22）。
// 月の手紙の切り替え（kiriLetter.js の LETTER_FEATURE）が "off" なら、今までの 2 つに戻る。
export function kiriTalkPromises(letterFeature = LETTER_FEATURE, humming = HUMMING_PROMISE) {
  const talk = { icon: "talk", title: `Kiriと話せる（1日${talkDailyLimit()}通まで）`, detail: "今日の読み解きと記録をふまえて返事をします" };
  const hum = hummingPromiseOn(humming) ? [hummingPromise()] : [];
  if (!letterFeatureOn(letterFeature)) {
    return [talk, ...hum, { icon: "keep", title: "会話はこの端末に残ります", detail: "解約したあとも、残っている会話は読めます" }];
  }
  return [
    talk,
    // 「ひと月に3通」は 1 つの月の数ではなく、お願いできる回数（S-P1-1・Ruling 7 の推奨文。最終の言い回しはひとみうさ）。
    { icon: "letter", title: "月が明けたら、Kiriから手紙が1通", detail: `記録が${LETTER_MIN_DAYS}日以上ある月の手紙です。過ぎた月の分も、ひと月に${letterMonthlyLimit()}通まで受け取れます`, keepDetail: true },
    ...hum,
    { icon: "keep", title: "会話と手紙はこの端末に残ります", detail: "解約したあとも、残っている会話と手紙は読めます" },
  ];
}

// チャット欄の「読むだけ」（未購読・解約後。D-28）の案内とボタン。
export const KIRI_TALK_READ_ONLY_NOTE = "これまでの会話は、いつでも読めます。続きを話すなら『Kiriと話す』で。";
export const KIRI_TALK_START_LABEL = "Kiriと話すを始める";
// チャット欄に常に小さく出す、AI生成の表示（A-5）。
export const KIRI_TALK_AI_GENERATED_NOTE = "Kiriの言葉はAIがつくる読みものです。未来を約束するものではありません。";

// 購入前に知らせる AI 送信の告知（Ruling 7。購入は同意の対価にしない＝同意が無くても購入画面は開ける）。
// 月の手紙があるときは、手紙のための記録の抜き書きも送ることを書く（D-46 4-1）。
export const KIRI_TALK_AI_NOTICE = "対話の言葉と、手紙のための記録の抜き書きは Anthropic社のAI（Claude）に送られます（送信の同意はあとで設定から取り消せます）。";
export const KIRI_TALK_AI_NOTICE_TALK_ONLY = "対話の言葉は Anthropic社のAI（Claude）に送られます（送信の同意はあとで設定から取り消せます）。";

// 端末版の手紙（LETTER_MODE="local"・D-47）は何も送らないので、対話だけの文。
export function talkAiNotice(letterFeature = LETTER_FEATURE, letterMode = LETTER_MODE) {
  return letterFeatureOn(letterFeature) && letterUsesAi(letterMode) ? KIRI_TALK_AI_NOTICE : KIRI_TALK_AI_NOTICE_TALK_ONLY;
}

const FREE_NOTE = "読み解きと日記はこれまでどおり無料です。";
const CANCEL_NOTE = "解約は iPhone の「設定」からいつでもできます。";
// 無料期間の文のあとに続けるときは「いつでも」を言わない（24時間前までと言ったすぐあとなので。A2-08）。
const CANCEL_HOW_NOTE = "解約は iPhone の「設定」からできます。";

// 自動更新する無料期間の終わりの文（A2-08・Ruling 29）。歓迎と入口カードはここ 1 か所から作る。
// 推奨案。言い回しはひとみうさが替えてよい。
function trialRenewNote(date) {
  return `無料期間は${date}まで。続けないときは、終わる24時間前までに解約してください。そのあとは月額で自動更新されます。`;
}

function trialOf(offering) {
  return offering?.trial?.eligible && offering.trial.periodLabel ? offering.trial : null;
}

// offering: undefined（読み込み中）／null（取れなかった）／{ priceString, productId, trial }
export function paywallView(offering) {
  if (offering === undefined) return { status: "loading", priceLabel: null, priceSub: null, ctaLabel: null, fine: null };
  if (!offering?.priceString) return { status: "error", priceLabel: null, priceSub: null, ctaLabel: null, fine: null };
  const price = offering.priceString;
  const trial = trialOf(offering);
  if (trial) {
    return {
      status: "ready",
      priceLabel: `月額 ${price}`,
      priceSub: `最初の${trial.periodLabel}は無料・その後は毎月自動で更新`,
      ctaLabel: `${trial.periodLabel} 無料で試す`,
      fine: `無料期間が終わる24時間前までに解約しない場合、月額${price}で自動更新されます。${CANCEL_NOTE}${FREE_NOTE}`,
    };
  }
  return {
    status: "ready",
    priceLabel: `月額 ${price}`,
    priceSub: "毎月自動で更新",
    ctaLabel: `月額${price}で始める`,
    fine: `次の更新日の24時間前までに解約しない場合、自動で更新されます。${CANCEL_NOTE}${FREE_NOTE}`,
  };
}

// 無料期間の終わりを知らせ始める日数（D-46 4-2: 終わりの 3 日前から）。
function trialEndingNoticeMs() {
  return 3 * 86_400_000;
}

// 結果画面の入口カード「Kiriに続けて聞く」。購読中・トライアル中は小見出しと本文を替え、無料期間の終わり 3 日前からは
// 注記（trialNote）を出す（D-46 4-2）。未購読の表示は今のまま。
export function entryCardView({ entitled, offering, hasLog, isTrial = false, willRenew = false, expiresAt = null, now = Date.now() }) {
  if (entitled) {
    const left = Date.parse(expiresAt ?? "") - now;
    const date = isTrial && left > 0 && left <= trialEndingNoticeMs() ? formatRenewalDate(expiresAt) : null;
    return {
      kicker: `${KIRI_TALK_NAME}・${isTrial ? "無料期間中" : "利用中"}`,
      body: "今日の読み解きのつづきを、Kiriに話しかけられます。",
      primaryLabel: "Kiriに聞く",
      note: null,
      trialNote: date ? (willRenew ? trialRenewNote(date) : `無料期間は${date}までです。`) : null,
      showReadLog: false,
    };
  }
  const trial = trialOf(offering);
  const price = offering?.priceString;
  return {
    kicker: `${KIRI_TALK_NAME}（月額）`,
    body: "今日の読み解きと記録をふまえて、気になったところをKiriに話しかけられます。",
    primaryLabel: trial ? `まずは${trial.periodLabel}、無料で試す` : "Kiriと話してみる",
    note: price ? `${trial ? "その後 " : ""}月額${price}・いつでも解約できます` : null,
    trialNote: null,
    showReadLog: Boolean(hasLog),
  };
}

// 結果画面の「Kiriに聞く」（D-61・2026-12-11 ひとみうさ。見比べ docs/plans/2026-12-11/result-length/round3.html の並A・息2）。
// 購読中は丸い Kiri のボタン 1 つ（kind "orb"）。見える文字は「Kiriに聞く」だけにし、利用中・無料期間中は読み上げで伝える。
// lit: 輪をともして呼吸させるか。寄り添いの結果（support）では、ともさず・手紙の行も出さない（R-P2-2・Ruling 19 と同じ規律）。
// 無料期間の終わりの注記（trialNote）は entryCardView と同じ文。置き場所はハミングの入口の下（画面側）。
// 未購読は今のカード（entryCardView）のまま（kind "card"）。
// waitingMonth: kiriLetter.js の entryLetterMonth の結果（受け取れる月の手紙。無ければ null）。
export function resultTalkView({ entitled, support = false, offering, hasLog, isTrial = false, willRenew = false, expiresAt = null, waitingMonth = null, now = Date.now() }) {
  const card = entryCardView({ entitled, offering, hasLog, isTrial, willRenew, expiresAt, now });
  if (!entitled) return { kind: "card", card };
  const letterMonth = support ? null : waitingMonth ?? null;
  return {
    kind: "orb",
    label: "Kiriに聞く",
    ariaLabel: `Kiriに聞く（${isTrial ? "無料期間中" : "利用中"}）`,
    lit: !support,
    trialNote: card.trialNote,
    letterMonth,
    letterLine: letterMonth ? letterWaitingLine(letterMonth) : null,
  };
}

// 設定の欄の「購読中にできること」（D-46 4-3）。月の手紙・ハミングの行は、それぞれの切り替えが "on" のときだけ。
export function talkBenefits(letterFeature = LETTER_FEATURE, humming = HUMMING_PROMISE) {
  return [
    `Kiriと話す（1日${talkDailyLimit()}通まで）`,
    ...(letterFeatureOn(letterFeature) ? ["月の手紙（月が明けたら1通）"] : []),
    ...(hummingPromiseOn(humming) ? [`Kiriのハミング（${sleepTracks().length}曲・おやすみタイマー）`] : []),
  ];
}

// /api/chat の成功の返事の quota（{ used, limit }。数字だけ）を確かめる。形が違えば null。
export function chatQuotaOf(value) {
  const used = value?.used;
  const limit = value?.limit;
  if (!Number.isInteger(used) || !Number.isInteger(limit) || used < 0 || limit <= 0) return null;
  return { used: Math.min(used, limit), limit };
}

// チャット欄の注記の行の残り通数（D-46 2-4）。最初の返事が来るまでは上限だけを出す。
export function remainingLabel(quota) {
  const valid = chatQuotaOf(quota);
  if (!valid) return `1日${talkDailyLimit()}通まで`;
  return `今日はあと${valid.limit - valid.used}通`;
}

// 上限に達した（429 user_daily_limit）ときの quota。わかっている上限があればそれを、無ければ既定の数字を使う。
export function exhaustedQuota(quota) {
  const limit = chatQuotaOf(quota)?.limit ?? talkDailyLimit();
  return { used: limit, limit };
}

// 購読状態を取り直すのは「権利なし」のときだけ。chat_unavailable（照会の障害・サーバーの設定漏れ）では走らせない（D-46 Ruling 5）。
export function shouldRefreshEntitlement(code) {
  return code === "not_entitled";
}

// /api/chat のエラーコード → Kiri の口調の案内（Ruling 5。chat_disabled は廃止）。
export function chatErrorMessage(code) {
  switch (code) {
    case "not_entitled":
      // 解約した人にもずれない言い方。「購入を復元」ではなく「Kiriと話す」へ（F-B9）。
      return "……いまは続きを話せないみたい。『Kiriと話す』を確かめてみて。";
    case "user_daily_limit":
      return "……今日はここまでにしておこう。また明日、続きを聞かせて。";
    case "daily_limit":
      // 全体の上限（サーバー全体の1日の上限）。個人の上限とは別の文（F-B10）。
      return "……今日はたくさんの声が届いて、わたしも少し休んでいるんだ。また明日、続きを聞かせて。";
    case "chat_unavailable":
      return "……いまは声が届きにくいみたい。少ししてから、もう一度聞かせて。";
    case "rate_limited":
      return "……少し言葉が続きすぎたみたい。ひと呼吸おいてから、また聞かせて。";
    default:
      return "……少し声が届かなかったみたい。もう一度聞かせて。";
  }
}

// purchaseChat() の結果 → 購入画面に出す案内（成功・キャンセルは何も出さない）。
export function purchaseNotice(result) {
  if (result?.entitled || result?.cancelled) return null;
  if (result?.error === "offering_changed") return "購入の情報が変わりました。価格を再読み込みして、内容を確かめてください。";
  if (result?.error === "pending") return "購入の承認を待っています。承認されると、Kiriと話せるようになります。";
  if (result?.error === "not_reflected") return "購入を受け付けました。反映まで少しかかることがあります。少しして『購入を復元』を試してください。";
  if (result?.error === "already_purchased") return "すでに購読しています。『購入を復元』を試してください。";
  return "購入を完了できませんでした。通信の状態を確かめて、もう一度お試しください。";
}

// restorePurchases() の結果 → 案内。
export function restoreNotice(result) {
  if (result?.entitled) return "購入を復元しました。";
  if (result?.error) return "いまは復元できませんでした。通信の状態を確かめて、もう一度お試しください。";
  return "有効な購読が見つかりませんでした。";
}

// 次の更新・終了の日付（端末の地域の「11月17日」。D-45）。
export function formatRenewalDate(iso, timeZone = deviceTimeZone()) {
  const time = Date.parse(iso ?? "");
  if (!Number.isFinite(time)) return null;
  const parts = new Intl.DateTimeFormat("ja-JP", { timeZone, month: "numeric", day: "numeric" }).formatToParts(new Date(time));
  const get = (type) => parts.find((part) => part.type === type)?.value;
  return `${get("month")}月${get("day")}日`;
}

// 設定の「Kiriと話す」の欄。
export function talkSettingsView({ entitled, willRenew, expiresAt, isTrial } = {}) {
  if (!entitled) return { subscribed: false, status: "使っていません", renewalLabel: null, renewalDate: null };
  return {
    subscribed: true,
    status: isTrial ? "無料期間中" : "利用中",
    renewalLabel: willRenew ? "次の更新" : "終了予定",
    renewalDate: formatRenewalDate(expiresAt),
  };
}

// 購読中の見た目（D-46 設計書 3 章・Ruling 12）。案の名前はここ 1 か所。案A「ともしび」＝金の細い光の輪と線。
// 見た目の実体は globals.css の「購読中の見た目」のブロック。案を替えるときは、この文字列とそのブロックを差し替える。
export const TALK_LOOK = "tomoshibi";

// 購読中だけ各面のいちばん外の要素に付ける data-kiri-lit の値。未購読は undefined（属性を付けない＝今の見た目のまま）。
export function talkLitAttr(entitled) {
  return entitled ? TALK_LOOK : undefined;
}

// 購読の状態を文字でも伝える（色と光だけに頼らない）。未購読は null。
export function talkStatusLabel(talk) {
  if (!talk?.entitled) return null;
  return talk.isTrial ? "無料期間中" : "利用中";
}

// 購入・復元の直後、チャット欄の最初に 1 回だけ出す歓迎（D-46 4-4・Ruling 13。保存しない）。未購読は null。
// 日付が取れないときは日付の文を出さない（うその日付を作らない）。自動更新が止まっている購読（解約後の復元）には
// 「更新されます」と書かない。
export function welcomeView(talk) {
  if (!talk?.entitled) return null;
  const date = formatRenewalDate(talk.expiresAt);
  let note = null;
  if (date && talk.isTrial) {
    note = talk.willRenew ? `${trialRenewNote(date)}${CANCEL_HOW_NOTE}` : `無料期間は${date}までです。`;
  } else if (date) {
    note = talk.willRenew ? `次の更新は${date}です。${CANCEL_NOTE}` : `${date}まで使えます。`;
  }
  return {
    title: "灯りがともりました",
    voice: "……来てくれたんだね。霧の谷の灯りを、ひとつともしておいたよ。答えを急がなくていいから、気になったことを、ここに置いていって。",
    note,
  };
}

// 購入・復元の直後の状態（F-B8）。読み直し（getEntitlementState）が失敗すると「権利なし」に見えるので、
// 購入・復元が権利を返していればその結果（outcome.state）から作り、読み直しで上書きしない。
export function talkStateAfterPurchase(fresh, outcome) {
  if (!outcome?.entitled || fresh?.entitled) return fresh;
  return outcome.state?.entitled ? outcome.state : { entitled: true, expiresAt: null, willRenew: false, isTrial: false, managementUrl: null };
}

// 購入直後もサーバーの権利検証を優先する。入力を残し、利用者の操作で再試行する。
export const PURCHASE_REFLECTION_NOTICE = "購入の情報がまだ反映されていないかもしれません。少し時間をおいて、残っている入力でもう一度送ってください。購入し直す必要はありません。";
