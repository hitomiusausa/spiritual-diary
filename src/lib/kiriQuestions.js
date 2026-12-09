// 「記録する」欄の問い（D-50。D-46 の日替わり 31 個・購読中だけ、を置きかえ）。
// 全員に、毎日同じ 1 つの問いを、欄の上に見出しのように出す（書いている間も見える）。そのすぐ下に「ひとことでも大丈夫」。
// 毎日ちがう問いはやめた（ひとみうさ 2026-12-09）。作った問いのストックは docs/plans/2026-12-09/question-bank/ に残す。
// モジュールの直下には関数だけを置く（kiriTalk.js と同じ規律）。

// 欄の上に出す問い。スマホ幅でことばの途中で折れないよう、折ってよい切れ目で分けておく（画面はかたまりごとに折る）。
export function recordQuestionParts() {
  return ["きょうは", "どんな", "1日だった？", "心に残っている", "ことを", "教えて"];
}

// 問いの全文（読み上げ・テスト用）。「？」のあとにだけ空白を入れる。
export function recordQuestion() {
  return recordQuestionParts().join("").replace("？", "？ ");
}

// 問いのすぐ下のひとこと。
export function recordQuestionNote() {
  return "ひとことでも大丈夫";
}
