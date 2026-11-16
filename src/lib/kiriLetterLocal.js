// 月の手紙を端末の中だけで組み立てる（D-47・LETTER_MODE="local"）。AI もサーバーも使わない。純粋関数だけを置く。
// 文の部品は kiriLetterTemplates.js（ひとみうさが直す場所）。ここは「どの事実を、どの部品に入れるか」だけ。
// 使う事実は、端末の記録に実在するものだけ: 書いた日数・よく選んだ気分・読み解いた日の暦の五行・本人の言葉 1 つ。
// （色・方角・数字のヒントは履歴に保存されていないので使わない。設計書 60 B-2）
// 同じ月・同じ記録なら同じ文（シードつきの選び方＝todayHints.js の stablePicker）。
import { detectCrisis } from "./kiriSafety";
import { findMood } from "./moods";
import { getElement, stablePicker } from "./todayHints";
import { groupRecordsByDay } from "./lookback";
import { letterMonthKey, letterUsableDays } from "./kiriLetter";
import {
  letterClosingQuestions, letterDayCountLines, letterElementLines, letterHeavyMoodLines, letterMoodLines, letterQuietClosings,
  letterQuoteAfterLines, letterQuoteLines, letterSeasonOpenings, letterSignature,
} from "./kiriLetterTemplates";

// 本人の言葉をそのまま引ける長さ（コードポイント）。長い言葉は最初の文だけ。それでも長ければ引かない。
const QUOTE_MAX_CHARS = 40;
// よく選んだ気分・暦の巡りを言うのは、同じものが 2 日以上あったときだけ。
const MIN_REPEAT_DAYS = 2;
// AI 版の手紙と同じ規律: これらの言葉を含む本人の言葉は引かない（D-27・D-44）。
// 正規表現はモジュールの直下に置かない（Web のバンドルに残らないように。kiriTalk.js と同じ約束）。
function unquotable(text) {
  return /占い|運勢|吉凶|金運|恋愛運|仕事運|健康運|全体運/.test(text);
}

// 重い気分（moods.js の bonus がこれ以下）。手紙では数えず、その日の言葉は引かない（70-fable-ruling 1-3）。
function heavyMoodBonus() {
  return -0.1;
}
function isHeavyDay(record) {
  const bonus = findMood(record?.entry?.emoji)?.bonus;
  return typeof bonus === "number" && bonus <= heavyMoodBonus();
}

function fill(template, values) {
  return template.replace(/\{(\w+)\}/g, (whole, name) => (name in values ? String(values[name]) : whole));
}

function charLength(text) {
  return Array.from(text).length;
}

// 引ける形の言葉（そのまま／最初の文）。無理なら ""。
export function quotableWords(raw) {
  const text = String(raw ?? "").replace(/\s+/g, " ").trim().replace(/「/g, "『").replace(/」/g, "』");
  if (!text) return "";
  let words = text;
  if (charLength(words) > QUOTE_MAX_CHARS) {
    const first = /^[^。！？!?]*[。！？!?]/.exec(text)?.[0]?.trim() ?? "";
    words = first && charLength(first) <= QUOTE_MAX_CHARS ? first : "";
  }
  // 文の終わりの「。」は「」の中に入れない（「海を見た。」→「海を見た」）
  words = words.replace(/。$/, "");
  if (!words || detectCrisis(words) || unquotable(words)) return "";
  return words;
}

function formatDay(dayKey) {
  const match = /^\d{4}-(\d{2})-(\d{2})$/.exec(dayKey);
  return match ? `${Number(match[1])}月${Number(match[2])}日` : "";
}

// いちばん多いもの（同数なら先に出たもの）。{ value, count } か null。
function mostCommon(values) {
  const counts = new Map();
  values.forEach((value, order) => {
    if (!value) return;
    const current = counts.get(value) ?? { value, count: 0, order };
    current.count += 1;
    counts.set(value, current);
  });
  return [...counts.values()].sort((a, b) => b.count - a.count || a.order - b.order)[0] ?? null;
}

// 毎月届くものなので、結びと書き出しは順番で回す（続けて同じ文にしない。同じ月なら同じ文＝D-47 の安定のまま。70-fable-ruling 裁定 1-4）。
function rotate(items, index) {
  return items[((index % items.length) + items.length) % items.length];
}

function letterSeed(monthKey, usable) {
  return [monthKey, ...usable.map(({ day }) => `${day.day}/${day.mood}/${day.event}/${day.intuition}`)].join("|");
}

// その月の手紙の本文。手紙に使える日が 3 日に満たなければ null（letterEligibility と同じ条件）。
export function composeLocalLetter(history, { year, month } = {}) {
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) return null;
  const usable = letterUsableDays(history, { year, month });
  if (!usable) return null;
  const monthKey = letterMonthKey({ year, month });
  const pick = stablePicker(letterSeed(monthKey, usable));

  // 書いた日数は、その月に記録がある日すべて（寄り添いの日も数には入れる。中身には触れない）。
  const prefix = `${monthKey}-`;
  const dayCount = [...groupRecordsByDay(history).keys()].filter((key) => key.startsWith(prefix)).length;
  const facts = [fill(pick(letterDayCountLines()), { dayCount, monthLabel: `${month}月` })];
  const mood = mostCommon(usable.map(({ day }) => day.mood));
  // いちばん多い気分が重いか（気分の名前→その日の記録の絵文字で引く）
  const moodIsHeavy = Boolean(mood) && usable.some(({ day, record }) => day.mood === mood.value && isHeavyDay(record));
  if (mood && mood.count >= MIN_REPEAT_DAYS) {
    facts.push(fill(pick(moodIsHeavy ? letterHeavyMoodLines() : letterMoodLines()), { mood: mood.value }));
  }
  const element = mostCommon(usable.map(({ record }) => getElement(record?.result?.saju?.today?.day)));
  if (element && element.count >= MIN_REPEAT_DAYS) facts.push(fill(pick(letterElementLines()), { element: element.value }));

  const quotes = [];
  // 重い気分の日の言葉は引かない（蒸し返さない。裁定 1-3 の 3 案 A）
  for (const { day, record } of usable) {
    if (isHeavyDay(record)) continue;
    for (const raw of [record?.entry?.event, record?.entry?.intuition]) {
      const words = quotableWords(raw);
      if (words) { quotes.push({ date: formatDay(day.day), words }); break; }
    }
  }
  // 書き出し: 同じ月の 3 種を年ごとに回す（3 年は同じ文にならない）
  const paragraphs = [rotate(letterSeasonOpenings(month), year), facts.join("")];
  if (quotes.length) {
    const quote = pick(quotes);
    paragraphs.push(`${fill(pick(letterQuoteLines()), quote)}${pick(letterQuoteAfterLines())}`);
  }
  // 結び: 1 年で 12 種を 1 回ずつ。年が変わると 1 つずれる（毎年 1 月が同じ結びにならない）
  // 寄り添い・危機の日があった月（手紙に使えなかった日がある）か、いちばん多い気分が重い月は、問わずに静かに結ぶ（裁定 1-3 の 4）
  const quiet = dayCount > usable.length || (moodIsHeavy && mood.count >= MIN_REPEAT_DAYS);
  paragraphs.push(rotate(quiet ? letterQuietClosings() : letterClosingQuestions(), year * 13 + month), letterSignature());
  return paragraphs.join("\n\n");
}
