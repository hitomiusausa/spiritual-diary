import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { keepsDraftAfterDeleteAll } from "@/lib/deleteAll";

// 2026-11-14 UX/審査レビューの直し（05-ux P1/P2・02 R2-01・03 A-1/A-4/A-5/A-8）を、画面のソースで固定する。
const read = (file) => readFileSync(join(process.cwd(), file), "utf8");
const diary = read("src/components/SpiritualDiary.jsx");
const consent = read("src/components/ConsentModal.jsx");
const whisper = read("src/components/WhisperScreen.jsx");
const stripComments = (source) => source
  .replace(/\{\/\*[\s\S]*?\*\/\}/g, "")
  .replace(/\/\*[\s\S]*?\*\//g, "")
  .replace(/(^|[^:])\/\/.*$/gm, "$1");

function block(startMarker, endMarker) {
  const start = diary.indexOf(startMarker);
  expect(start).toBeGreaterThan(-1);
  const end = diary.indexOf(endMarker, start + startMarker.length);
  return diary.slice(start, end === -1 ? undefined : end);
}

describe("R2-01 入力画面の「すべて削除」で書きかけを消さない", () => {
  it("入力画面では書きかけを残し、結果画面では入力も空にする", () => {
    expect(keepsDraftAfterDeleteAll("input")).toBe(true);
    expect(keepsDraftAfterDeleteAll("result")).toBe(false);
  });

  it("すべて削除の処理は、画面に応じて clearAll を呼ぶか決める", () => {
    const performDelete = block("const performDelete = async () => {", "const renderStorageNotice");
    expect(performDelete).toMatch(/if \(keepsDraftAfterDeleteAll\(step\)\) setResult\(null\);\s*else clearAll\(\);/);
  });
});

describe("審査向けの言葉（A-1・A-4・A-5・A-8）", () => {
  it.each([["SpiritualDiary.jsx", diary], ["ConsentModal.jsx", consent], ["WhisperScreen.jsx", whisper]])("%s の画面の文字に「占い」「運勢」「占術」を使わない", (_name, source) => {
    expect(stripComments(source)).not.toMatch(/占い|占う|占っ|運勢|占術/);
  });

  it("テーマの名前は予言に読めない言い方にする", () => {
    expect(whisper).toContain('label="からだのリズム"');
    expect(whisper).toContain('label="お金との向き合い方"');
    expect(diary + whisper).not.toContain("健康・活力");
  });

  it("結果画面に、AIの読みものであって未来の約束ではないことを添える", () => {
    const result = block("if (step === 'result') {", "const renderLockLayer");
    expect(result).toContain("Kiriの言葉はAIがつくる読みものです。");
    expect(result).toContain("未来を約束するものではありません。");
  });

  it("今は出していない絵文字のことを言わない", () => {
    expect(diary).not.toContain("気分の絵文字");
  });
});

describe("迷わない導線（05-ux）", () => {
  it("お知らせの帯は画面の高さを持たない（すべて削除のあとに空白が出ない）", () => {
    const notice = block("const renderStorageNotice", "const renderHistoryListModal");
    expect(notice).toContain("<aside");
    expect(notice).not.toContain("kiri-shell");
  });

  it("画面が変わったら先頭から見せる", () => {
    expect(diary).toMatch(/if \(step !== 'boot'\) window\.scrollTo\(0, 0\);/);
  });

  it("振り返りを開いた直後のフォーカスは、暦で選んである日か閉じるボタン（すべて削除ではない）", () => {
    const list = block("const renderHistoryListModal", "const renderConfirmDeleteModal");
    // 件数で selector を変えると ModalFrame の効果が作り直され、Escape 後のフォーカス復帰が外れる（独立検収 P2-3）。
    expect(list).toContain('initialFocus="[data-history-initial]"');
    expect(list).toContain("data-history-initial={!lookbackDay || undefined}");
    expect(diary).toContain("data-history-initial={selected || undefined}");
    // すべて削除は閉じる×の隣ではなく、一覧の下に44pxの高さで置く
    const header = list.slice(list.indexOf('<div className="p-4 border-b'), list.indexOf('<div className="flex-1 overflow-y-auto'));
    expect(header).not.toContain("すべて削除");
    expect(list).toMatch(/min-h-11[^"]*"\s*>\s*すべて削除/);
    expect(list).toContain("記録は新しいものから{MAX_HISTORY_ITEMS}件まで残ります。");
  });

  it("結果画面にも記録と設定を置き、削除の確認文は画面にある物だけを案内する", () => {
    const result = block("if (step === 'result') {", "const renderLockLayer");
    expect(result).toContain("renderSettingsModal()");
    expect(result).toContain('aria-label="設定"');
    expect(result).toContain('aria-label="振り返り"');
    expect(diary).not.toContain("設定アイコン");
  });

  it("結果画面の下のボタンは「前の画面に戻る」1つだけ（D-58）", () => {
    const result = block("if (step === 'result') {", "const renderLockLayer");
    expect(result).toContain("前の画面に戻る");
    expect(result).not.toMatch(/>\s*書き直す\s*</);
    expect(result).not.toMatch(/>\s*新しく書く\s*</);
    expect(diary).not.toContain("今日の記録をクリアする");
  });

  it("ヘッダーの小さなボタンは当たり判定を44pxにする", () => {
    for (const step of ["input", "result"]) {
      const screen = block(`if (step === '${step}') {`, step === "input" ? "if (step === 'loading')" : "const renderLockLayer");
      expect(screen).toMatch(/aria-label="振り返り"[\s\S]{0,200}className="kiri-hit /);
      expect(screen).toMatch(/aria-label="設定"[\s\S]{0,200}className="kiri-hit /);
    }
  });

  it("エラーの帯は自動で消さず、関数として呼ぶ", () => {
    expect(diary).not.toContain("ERROR_BANNER_AUTO_DISMISS_MS");
    expect(diary).not.toContain("<ErrorBanner");
    expect(diary).toContain("{renderErrorBanner()}");
  });

  it("同意の説明は、実際のボタン名で書く", () => {
    expect(diary).toContain("'Kiriに読み解いてもらう'");
    expect(consent).toContain("「Kiriに読み解いてもらう」を押すと");
    expect(stripComments(consent)).not.toMatch(/「読み解く」/);
    expect(stripComments(diary)).not.toMatch(/「読み解く」/);
  });

  it("どの端末でも通じる言い方にする（マウスでも「タップ」と言わない見出しの案内）", () => {
    expect(diary).not.toContain('collapsedHint="タップで確認"');
    expect(diary).not.toContain("かもしてません");
  });
});

// 月の手紙の画面（D-46 T5）。送るまでの順番と、Web 本番から消える置き方をソースで固定する。
describe("月の手紙のカード（D-46 T5）", () => {
  const card = stripComments(read("src/components/LetterCard.jsx"));
  // 送信・保存はカードの外（letterDelivery.js）に持つ（D-46 Ruling 1・2）。
  const delivery = stripComments(read("src/lib/letterDelivery.js"));

  it("振り返りの中で CHAT_UI_BUILD の内側に置き、未購読かどうかは talkEntitled で渡す", () => {
    expect(diary).toMatch(/\{CHAT_UI_BUILD && \(\s*<LetterCard[\s\S]*?entitled=\{talkEntitled\}/);
    const lookback = block("const renderHistoryListModal", "const renderConfirmDeleteModal");
    expect(lookback.indexOf("この月によく選んだ気分")).toBeLessThan(lookback.indexOf("<LetterCard"));
  });

  it("確認画面は alertdialog。送る前と確認のあとの両方で同意を確かめる", () => {
    expect(card).toContain('role="alertdialog"');
    expect(card).toContain("hasConsent(getStorage())");
    expect(delivery).toContain("hasConsent(storage())");
    expect(card).toContain("LETTER_CONSENT_REVOKED");
    expect(delivery).toContain("LETTER_CONSENT_REVOKED");
  });

  it("送受信はチャットと同じ型（取りやめ・打ち切り・古い応答を採用しない）で、匿名の ID を付ける", () => {
    expect(delivery).toContain("createChatRequestSession(");
    expect(delivery).toContain("withChatAbort(getAppUserId()");
    expect(delivery).toContain("request.current()");
    expect(delivery).toContain('apiUrl("/api/letter")');
  });

  it("保存の完了は手紙のキーの flush を待ち、失敗を隠さない", () => {
    expect(delivery).toContain("flush({ keys: [LETTERS_STORAGE_KEY] })");
    expect(delivery).toContain("flush = flushStorageWrites");
    expect(card).toContain("LETTER_SAVE_FAILED");
    expect(card).toContain("保存をもう一度試す");
  });

  it("危機の返事は固定の文と相談窓口カード", () => {
    expect(delivery).toContain("CRISIS_LETTER_MESSAGE");
    expect(card).toContain("<SupportCard compact />");
  });

  it("入口カードの 1 行は購読中で、受け取れる月があるときだけ。振り返りをその月で開く", () => {
    expect(diary).toContain("entryLetterMonth({ entitled: talkEntitled, support: supportResult, history, letters })");
    expect(diary).toContain("const supportResult = Boolean(result?.support);");
    // D-61: 手紙の 1 行は丸い Kiri（購読中）の下。寄り添いの結果では resultTalkView が出さない（kiriTalk.test.js）
    expect(diary).toContain("openLookbackAt(view.letterMonth)");
  });

  it("「すべて削除」では、送信中の手紙の依頼を取りやめてから消す（R-P2-1）", () => {
    expect(diary).toMatch(/if \(CHAT_UI_BUILD\) resetLetterDelivery\(\);\s*clearAllRecords\(getStorage\(\)\);/);
  });

  it("「すべて削除」の確認は、購入機能のあるビルドで手紙も消えると書く", () => {
    expect(diary).toContain("CHAT_UI_BUILD ? '日記の記録・読み解き・Kiriとの会話と手紙がすべて消え");
  });
});

describe("A2-03 確認画面は上端から開く（Ruling 27）", () => {
  it("ModalFrame の最初のフォーカスはスクロールさせない", () => {
    const modal = stripComments(read("src/components/ModalFrame.jsx"));
    expect(modal).toContain("target?.focus({ preventScroll: true });");
    expect(modal).not.toMatch(/target\?\.focus\(\);/);
    // showModal のあと、中のスクロールする箱を上端へ戻す
    expect(modal).toContain("if (element.scrollTop > 0) element.scrollTop = 0;");
  });
});

// D-61 夜の結果画面を短くする・Kiriのハミングを静かな画面へ（2026-12-11・見比べ docs/plans/2026-12-11/result-length/）
describe("D-61 夜の結果画面（今日の記録カードをやめる・丸い Kiri・ハミングの入口）", () => {
  const result = block("if (step === 'result') {", "const renderLockLayer");
  const settings = block("const renderTalkSettings = () => {", "const renderSettingsModal");

  it("「今日の記録」カードは出さず、小さな 1 行で「振り返り」へ案内する", () => {
    expect(result).not.toMatch(/>今日の記録</);
    expect(result).not.toContain("今日の気分</span>");
    expect(result).toContain("書いた記録は、左上の「振り返り」で読めます。");
    // 1 行は入口と「前の画面に戻る」のあいだ（上 20px）
    const line = result.indexOf("書いた記録は、左上の「振り返り」で読めます。");
    expect(line).toBeGreaterThan(result.indexOf("<HummingEntry"));
    expect(line).toBeLessThan(result.indexOf("前の画面に戻る\n"));
    expect(result).toMatch(/mt-5[^"]*"[^>]*>書いた記録は/);
  });

  it("「Kiriに聞く」の出し分けは resultTalkView（kiriTalk.js）。購読中は丸い Kiri、未購読は今のカード", () => {
    expect(result).toContain("resultTalkView({");
    expect(result).toContain("view.kind === 'orb'");
    expect(result).toContain("aria-label={view.ariaLabel}");
    expect(result).toMatch(/data-kiri-lit=\{talkLitAttr\(view\.lit\)\}/);
    expect(result).toMatch(/kiri-lit-breath kiri-lit-swell/);
    expect(result).toMatch(/src="\/kiri-avatar-144\.png"[^>]*width=\{56\}/);
    expect(result).toContain("onClick={openTalk}");
    expect(result).toContain("view.letterLine");
    // 未購読のカードは今のまま
    expect(result).toContain("Kiriに続けて聞く");
    expect(result).toContain("これまでの会話を読む");
  });

  it("ハミングは入口のボタン 1 つ（出す条件は showSleepMusic のまま）。無料期間の終わりの文はハミングの下の細い枠", () => {
    expect(result).not.toContain("<SleepMusicCard");
    expect(result).toMatch(/showSleepMusic\(\{ entitled: talkEntitled, available: true, place: 'result', support: Boolean\(result\?\.support\) \}\)/);
    expect(result).toContain("<HummingEntry onOpen={openHumming} />");
    const trial = result.indexOf("{view.trialNote}");
    expect(trial).toBeGreaterThan(result.indexOf("<HummingEntry"));
    expect(result).toMatch(/border border-white\/10[^"]*"[^>]*>\{view\.trialNote\}/);
  });

  it("設定の中のハミングも同じ入口のボタン → 同じ静かな画面", () => {
    expect(settings).not.toContain("<SleepMusicCard");
    expect(settings).toContain("<HummingEntry onOpen={openHumming} />");
    expect(diary).not.toContain("SleepMusicCard");
  });

  it("静かな画面は購入機能のあるビルドだけ（CHAT_UI_BUILD の内側）。閉じたら state を戻す", () => {
    expect(diary).toMatch(/\{CHAT_UI_BUILD && showHumming && <HummingScreen onClose=\{\(\) => setShowHumming\(false\)\} \/>\}/);
    expect(diary).toContain("const openHumming = () => setShowHumming(true);");
  });
});
