// 書き出しの問い（D-46 設計書 2-3・4-6・Ruling 14/17）。購読中だけ、日記の「記録する」欄の薄い例文を Kiri からの問いに替える。
// 問いは固定の 31 個。端末の地域の日付（D-45）から順に決まり、同じ日は同じ問い（D-04）。保存しない・AI を呼ばない。
// 書き方のきまり: つらさを掘り出す問い・評価を求める問い・体調を診るような問いは入れない。予定の日でも答えられる言い方にする。
// Web の本番ではこのモジュールは使われず、バンドルから消える（D-24）。消えるように、モジュールの直下には関数だけを置く
// （配列は使われていなくても Web のバンドルに残るため、問いの並びは関数の中に書く。kiriTalk.js と同じ規律）。
import { deviceTimeZone, zonedDateKey } from "./localTime";

// 31 個の問い（4-6 の順番どおり）。
export function kiriQuestionList() {
  return [
    "きょう、いちばん長く眺めていたものは何だった？",
    "きょうの空気は、どんな手ざわりだった？",
    "湯気の立つものを、何か口にした？",
    "きょう、ふっと肩の力が抜けた瞬間はあった？",
    "耳に残っている音はある？",
    "きょう出会った色の中で、どれがいちばん近くにいた？",
    "誰かの言葉で、まだ手のひらに残っているものはある？",
    "きょう、急がなかった時間はあった？",
    "いま、まわりでいちばん静かなものは何？", // S-P2-6: からだから離した推奨案（言い回しはひとみうさが替えてよい）
    "きょうの自分に、ひとことだけ声をかけるなら？",
    "小さく「いいな」と思ったものは何？",
    "きょう、そっと置いておきたいことはある？",
    "窓の外は、どんなふうに見えた？",
    "きょうの中で、もう一度味わいたい場面は？",
    "まだ名前のついていない気持ちが、どこかにある？",
    "きょう、いちばんゆっくり歩いたのはどこ？",
    "においで覚えている場面はある？",
    "きょう、誰かの声の調子がやわらいだ瞬間はあった？",
    "あしたの自分に、ひとつ預けておきたいものは？",
    "きょうの終わりに、まだあたたかいものは何？",
    "思いがけず見つけたものはあった？",
    "きょう、自分の歩幅でいられたのはどんなとき？",
    "いちばん丸い出来事は何だった？",
    "きょう、待っていたものはある？",
    "ふわっと笑ったのは、どんなとき？",
    "きょうの天気は、気持ちのどのあたりに似ていた？",
    "「ありがとう」を渡したくなった場面はあった？",
    "きょう、はじめて気づいたことはある？",
    "いま、いちばん近くにある音は何？",
    "きょうを一枚の絵にするなら、まんなかに何がある？",
    "これから会いたい景色はある？",
  ];
}

// その地域の暦日の通し番号（1970-01-01 を 0 とする日数）。時計の時刻やタイムゾーンの差に左右されず、暦日だけで決まる。
function dayNumber(date, timeZone) {
  const [year, month, day] = zonedDateKey(date, timeZone).split("-").map(Number);
  return Math.floor(Date.UTC(year, month - 1, day) / 86_400_000);
}

// 今日の問い。端末の地域の日付から、31 個を 1 日ずつ順に。
export function questionOfDay(date = new Date(), timeZone = deviceTimeZone()) {
  const list = kiriQuestionList();
  const index = ((dayNumber(date, timeZone) % list.length) + list.length) % list.length;
  return list[index];
}

// 大きい文字のとき、欄の上に見える行として出す問い（A2-01・Ruling 25）。例文は欄の中で途中で切れるため。
export function questionLine(date = new Date(), timeZone = deviceTimeZone()) {
  return `Kiriからの問い　${questionOfDay(date, timeZone)}`;
}

// 「記録する」欄に出す薄い例文（プレースホルダー）と、読み上げ用の説明（sr-only）に使う同じ文。
export function questionPlaceholder(date = new Date(), timeZone = deviceTimeZone()) {
  return `Kiriからの問い — ${questionOfDay(date, timeZone)}\n思いつかなければ、今日あったことをそのまま書いてね。`;
}
