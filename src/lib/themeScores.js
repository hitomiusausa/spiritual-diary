// テーマ別のめやす（D-59）。朝の画面（端末）と読み解き（サーバー）で同じ数字にするため、ここだけで計算する。
// 気分は入れない：朝はまだ気分を選んでいないので、夜に選んだ気分で数字が動くと食い違う。
import { getElement } from "./todayHints";

// 五行の相性スコア（相生・相剋）
function getElementCompatibility(element1, element2) {
  const compatibility = {
    '木': { '木': 0.7, '火': 1.0, '土': 0.4, '金': 0.3, '水': 0.8 },
    '火': { '木': 0.8, '火': 0.7, '土': 1.0, '金': 0.4, '水': 0.3 },
    '土': { '木': 0.3, '火': 0.8, '土': 0.7, '金': 1.0, '水': 0.4 },
    '金': { '木': 0.4, '火': 0.3, '土': 0.8, '金': 0.7, '水': 1.0 },
    '水': { '木': 1.0, '火': 0.4, '土': 0.3, '金': 0.8, '水': 0.7 }
  };
  return compatibility[element1]?.[element2] || 0.5;
}

// テーマ別のめやす（スコア）を計算
export function calculateThemeScores(birthSaju, todaySaju, biorhythm, hasBirthTime) {
  const birthElement = getElement(birthSaju.day);
  const todayElement = getElement(todaySaju.day);
  const baseCompatibility = getElementCompatibility(birthElement, todayElement);

  // 時柱の影響（出生時刻がある場合のみ）
  let hourBonus = 0;
  if (hasBirthTime && birthSaju.hour && todaySaju.hour) {
    const birthHourElement = getElement(birthSaju.hour);
    const todayHourElement = getElement(todaySaju.hour);
    const hourCompatibility = getElementCompatibility(birthHourElement, todayHourElement);
    hourBonus = (hourCompatibility - 0.5) * 0.1; // -0.1 ~ +0.1 の範囲
  }

  const scores = {
    love: Math.max(0, Math.min(1,
      baseCompatibility * 0.4 +           // 四柱推命(日柱): 0〜0.4
      (biorhythm.e / 100) * 0.3 +         // バイオリズム: -0.3〜0.3
      hourBonus +                         // 時柱ボーナス: -0.1〜0.1
      0.25                                // ベース: 0.25
    )),
    money: Math.max(0, Math.min(1,
      baseCompatibility * 0.4 +
      (biorhythm.i / 100) * 0.3 +
      hourBonus +
      0.25
    )),
    work: Math.max(0, Math.min(1,
      baseCompatibility * 0.4 +
      ((biorhythm.p + biorhythm.i) / 200) * 0.3 +
      hourBonus +
      0.25
    )),
    health: Math.max(0, Math.min(1,
      baseCompatibility * 0.4 +
      (biorhythm.p / 100) * 0.3 +
      hourBonus +
      0.25
    ))
  };

  return {
    love: Math.round(scores.love * 100),
    money: Math.round(scores.money * 100),
    work: Math.round(scores.work * 100),
    health: Math.round(scores.health * 100)
  };
}
