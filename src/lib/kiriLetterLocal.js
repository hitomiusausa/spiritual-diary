// 月の手紙を端末の中だけで組み立てる（D-47・LETTER_MODE="local"）。AI もサーバーも使わない。純粋関数だけを置く。
// 文の部品は kiriLetterTemplates.js（ひとみうさが直す場所）。ここは「どの事実を、どの部品に入れるか」だけ。
// 使う事実は、端末の記録に実在するものだけ: 書いた日数・よく選んだ気分・読み解いた日の暦の五行・本人の言葉、
// それに「Kiriと話す」の会話の履歴（端末に残るもの）から、話した日数と本人の言葉 1 つ（Kiri の返事は引かない）。
// （色・方角・数字のヒントは履歴に保存されていないので使わない。設計書 60 B-2）
// 同じ月・同じ記録なら同じ文。部品ごとに違う回し方で月の順番に選び、1 通の中で同じ言葉が重なるときは次の候補へずらす。
import { detectCrisis } from "./kiriSafety";
import { findMood } from "./moods";
import { getElement, stablePicker } from "./todayHints";
import { groupRecordsByDay, recordDayKey } from "./lookback";
import { NICKNAME_MAX_CHARS } from "./inputContract";
import { LETTER_VALLEY_NEWS, isSensitiveRecord, letterMonthKey, letterUsableDays } from "./kiriLetter";
import {
  letterBridgeLines, letterChatDayLines, letterChatQuoteAfterLines, letterChatQuoteLines, letterClosingQuestions, letterDayCountLines, letterElementLines,
  letterHeavyMoodLines, letterMoodLines, letterNoQuoteLines, letterQuietClosings, letterQuoteAfterLines, letterQuoteLines,
  letterSalutation, letterSeasonOpenings, letterSignature, letterValleyNews, softSounds,
} from "./kiriLetterTemplates";

// 本人の言葉をそのまま引ける長さ（コードポイント）。長い言葉は最初の文だけ。それでも長ければ引かない。
const QUOTE_MAX_CHARS = 40;
// よく選んだ気分・暦の巡りを言うのは、同じものが 2 日以上あったときだけ。
const MIN_REPEAT_DAYS = 2;
// 1 通の中で、同じ言葉（watchedWords）を使ってよい回数。
const MAX_WORD_REPEATS = 2;
// 文の終わりを比べる長さ（となりの文と同じ語尾にならないように。73 の 4-8）。
const ENDING_CHARS = 3;
// 1 通に入れてよい、やわらかな擬態語の数（ふつうの月・つらい月。73 の 3-2）。
const MAX_SOFT_SOUNDS = 3;
const MAX_SOFT_SOUNDS_QUIET = 2;
// 谷の便りを 2 文にする、記録の側（つなぎ〜引用）の最短の字数（コードポイント）。これより短い月は 1 文目だけ（73 の 4-2）。
const VALLEY_NEWS_FULL_MIN_CHARS = 120;
// 会話から引く発言の最短の長さ（コードポイント）。挨拶・あいづちのような短い発言は引かない（72-fable-reread B-1）。
const CHAT_QUOTE_MIN_CHARS = 8;

// AI 版の手紙と同じ規律: これらの言葉を含む本人の言葉は引かない（D-27・D-44）。
// 正規表現・配列はモジュールの直下に置かない（Web のバンドルに残らないように。kiriTalk.js と同じ約束）。
function unquotable(text) {
  return /占い|運勢|吉凶|金運|恋愛運|仕事運|健康運|全体運/.test(text);
}

// 会話から引いてよい発言か（72-fable-reread B-1）: 8 字以上・Kiri への質問（？で終わる）でない・挨拶や呼びかけで始まらない。
// 会話はたいてい挨拶か呼びかけで始まるので、その日の最初の発言をそのまま引くと「こんばんは」が手紙に入ってしまう。
function chatQuotable(words) {
  if (charLength(words) < CHAT_QUOTE_MIN_CHARS) return false;
  if (/[？?]$/.test(words)) return false;
  return !/^(おはよう|こんにちは|こんばんは|ただいま|おやすみ|ねえ|ねぇ|kiri|キリ|きり)/i.test(words);
}

// 1 通の中で重ねたくない言葉（単調さの見張り）。本人の言葉の中は数えない。
function watchedWords() {
  return ["ハリー", "テイル", "霧", "谷", "灯り", "そっと", "静か", "言葉", "届", "夜", "棚", "根もと", "手もと", "葉っぱ", "しまっ", "置い", "読ん", "待っ", "覚え", "話", "ページ", "残", "ゆっくり", "あったね"];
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

function countOf(text, word) {
  return text.split(word).length - 1;
}

// 文ごとの語尾（。？で区切る）。
function endingsOf(text) {
  return (text.match(/[^。？]*[。？]/g) ?? []).map((sentence) => sentence.replace(/」。$/, "」").slice(-ENDING_CHARS));
}

// 文ごとの擬態語（softSounds）。同じ仲間の語は仲間の最初の語にまとめ、1 文の中の同じ語は 1 つに数える。
// 返すのは文の数だけの配列（それぞれ、その文に出た仲間の名前）。
export function softSoundsBySentence(text) {
  const { calm, bright, families } = softSounds();
  const pattern = new RegExp([...calm, ...bright].sort((a, b) => b.length - a.length).join("|"), "g");
  const familyOf = (word) => families.find((family) => family.includes(word))?.[0] ?? word;
  return (text.match(/[^。？]+[。？]?/g) ?? []).map((sentence) => [...new Set((sentence.match(pattern) ?? []).map(familyOf))]);
}

// 「明るい」擬態語か（つらい月には使わない）。仲間のどれかが明るい語なら明るい。
function isBrightSound(name) {
  const { bright, families } = softSounds();
  const family = families.find((members) => members.includes(name)) ?? [name];
  return family.some((word) => bright.includes(word));
}

export function hasBrightSound(text) {
  return softSoundsBySentence(text).flat().some(isBrightSound);
}

// 文の終わりの「よ／ね」を外す（「並んでいたよ。」→「並んでいた。」）。た・る・く・い・だ で終わる文だけ。
function withoutEndingParticle(text) {
  return text.replace(/([たるくいだ])[よね]。/g, "$1。");
}

// 文の終わりに「よ」を添える（「並んでいた。」→「並んでいたよ。」「読んだんだ。」→「読んだんだよ。」）。た・だ で終わる文だけ。
// 「よ／ね」を外しても前の文と同じ語尾になるとき（前の文が言い切りのとき）の、もうひとつの直し方（73 の 4-8）。
function withEndingParticle(text) {
  return text.replace(/([たいだ])。/g, (whole, last, offset) => (text[offset - 1] === "」" ? whole : `${last}よ。`));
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

function rotate(items, index) {
  return items[((index % items.length) + items.length) % items.length];
}

function letterSeed(monthKey, usable, chatQuotes) {
  return [monthKey, ...usable.map(({ day }) => `${day.day}/${day.mood}/${day.event}/${day.intuition}`), ...chatQuotes.map((q) => `${q.day}/${q.words}`)].join("|");
}

// 部品ごとの回し方 [掛ける数, ずらし, 年ごとのずらし]。掛ける数は 12 と互いに素＝同じ年の 12 か月で 12 種を 1 回ずつ。
// ずらしで部品どうしの組み合わせを散らし、年ごとのずらしで「去年のひと月前と同じ組み合わせ」にならないようにする。
// 結びは裁定 1-4 のまま（year * 13 + month。年が変わると 1 つずれる）。
function partTurns() {
  return {
    bridge: [5, 1, 1], dayCount: [7, 2, 5], mood: [11, 3, 7], heavyMood: [5, 4, 2], element: [7, 5, 3], chatDays: [11, 6, 5],
    quote: [1, 7, 4], chatQuote: [5, 8, 7], quoteAfter: [7, 9, 1], chatQuoteAfter: [11, 10, 5], noQuote: [5, 11, 3], closing: [1, 0, 0], quiet: [7, 3, 0],
  };
}

// 1 通ぶんの選び手。月の順番の候補から始めて、同じ言葉が 3 回目になる・となりの文と同じ語尾になる・同じ文をもう使った・
// 擬態語の決まり（73 の 3-2）に外れる、のどれかに当たれば次の候補へ。全部当たれば最初の候補（同じ月・同じ記録なら同じ文のまま）。
// quiet: つらい月（静かな結びの月）。擬態語は 2 つまで・静かな語だけ。
function letterChooser(monthIndex, year, quiet = false) {
  const counts = new Map();
  const used = new Set();
  let endings = [];
  let sounds = [];
  const soundsFit = (bare) => {
    const found = softSoundsBySentence(bare);
    if (found.some((names) => names.length > 1)) return false; // 1 文に 1 つ
    const flat = found.flat();
    if (new Set(flat).size !== flat.length || flat.some((name) => sounds.includes(name))) return false; // 同じ仲間は 1 通に 1 回
    if (sounds.length + flat.length > (quiet ? MAX_SOFT_SOUNDS_QUIET : MAX_SOFT_SOUNDS)) return false;
    return !(quiet && flat.some(isBrightSound));
  };
  const plain = (text, userWords) => (userWords ? text.split(`「${userWords}」`).join("「」") : text);
  const fits = (text, userWords, ending) => {
    if (used.has(text)) return false;
    const bare = plain(text, userWords);
    if (watchedWords().some((word) => (counts.get(word) ?? 0) + countOf(bare, word) > MAX_WORD_REPEATS)) return false;
    if (!soundsFit(bare)) return false;
    if (!ending) return true;
    // となりの文と同じ語尾にしない（段落をまたいでも見る。結びは見ない。73 の 4-8）
    const next = [...endings, ...endingsOf(bare)];
    return !next.some((end, i) => i >= endings.length && i >= 1 && end === next[i - 1]);
  };
  const take = (text, userWords, ending) => {
    used.add(text);
    const bare = plain(text, userWords);
    for (const word of watchedWords()) counts.set(word, (counts.get(word) ?? 0) + countOf(bare, word));
    if (ending) endings = [...endings, ...endingsOf(bare)];
    sounds = [...sounds, ...softSoundsBySentence(bare).flat()];
    return text;
  };
  return {
    // 回して決める文（書き出し・谷の便り）。候補は替えない。文ごとに、前の文と同じ語尾なら「よ／ね」を外すか「よ」を添える（73 の 4-8 の 3）。
    // ending: false のときは語尾の並びを見ない・足さない（署名のあとの追伸用）
    note(text, { ending = true } = {}) {
      if (!ending) return take(text, "", false);
      let previous = endings.at(-1);
      const sentences = (text.match(/[^。？]+[。？]?/g) ?? []).map((sentence) => {
        const choice = [sentence, withoutEndingParticle(sentence), withEndingParticle(sentence)]
          .find((candidate) => endingsOf(candidate)[0] !== previous) ?? sentence;
        previous = endingsOf(choice)[0];
        return choice;
      });
      return take(sentences.join(""), "", true);
    },
    // その文が擬態語の決まりに合うか（書き出し・便りを選ぶとき用。数えるだけで、入れない）
    soundsFit: (text) => soundsFit(text),
    // ending: false のときは語尾の並びを見ない・足さない（先に選んでおく結び用。結びは最後の段落で、問いか静かな言い切り）
    choose(part, templates, values = {}, { ending = true } = {}) {
      const [step, shift, yearShift] = partTurns()[part];
      const base = monthIndex * step + shift + year * yearShift;
      const userWords = values.words ?? "";
      const first = fill(rotate(templates, base), values);
      if (fits(first, userWords, ending)) return take(first, userWords, ending);
      // 語尾だけがとなりと同じときは、同じ文の「よ／ね」を外した形にする（よその月の文を借りない＝12 か月で同じ文にならないまま）
      const plainEnding = withoutEndingParticle(first);
      if (plainEnding !== first && fits(plainEnding, userWords, ending)) return take(plainEnding, userWords, ending);
      // 前の文が言い切りで同じ語尾のときは、「よ」を添えた形にする
      const softEnding = withEndingParticle(first);
      if (softEnding !== first && fits(softEnding, userWords, ending)) return take(softEnding, userWords, ending);
      // 同じ言葉が 3 回目になるときだけ、次の候補へ（まれに、よその月の文と同じになることがある）
      for (let k = 1; k < templates.length; k += 1) {
        const text = fill(rotate(templates, base + k), values);
        if (fits(text, userWords, ending)) return take(text, userWords, ending);
      }
      return take(first, userWords, ending);
    },
  };
}

// 「Kiriと話す」の会話から、その月のあなたの発言（日付のあるもの）を日ごとに。引くのは chatQuotable を満たす最初の発言（無ければその日は引かない）。Kiri の返事は使わない。
// 寄り添いの返事があった日・危機の言葉があった日は、その日まるごと外す（数にだけ入れる）。
function chatDaysOf(chat, monthKey) {
  const prefix = `${monthKey}-`;
  const byDay = new Map();
  for (const message of Array.isArray(chat) ? chat : []) {
    const key = recordDayKey(message?.at);
    if (!key.startsWith(prefix)) continue;
    if (!byDay.has(key)) byDay.set(key, []);
    byDay.get(key).push(message);
  }
  const talked = [];
  const sensitive = new Set();
  for (const [key, messages] of byDay) {
    const mine = messages.filter((message) => message?.role === "user" && typeof message.content === "string");
    if (mine.length) talked.push(key);
    if (messages.some((message) => message?.support) || mine.some((message) => detectCrisis(message.content))) sensitive.add(key);
  }
  return { byDay, talked: talked.sort(), sensitive };
}

// その月の手紙の本文。手紙に使える日（日記）が 3 日に満たなければ null（letterEligibility と同じ条件）。
// chat: 端末に残る「Kiriと話す」の会話（無くてよい。無ければ日記だけで組み立てる）。
// valleyNews: 谷の便りの置き場所（既定は LETTER_VALLEY_NEWS。"before"＝書き出しのすぐあと／"ps"＝署名のあとの追伸／"off"＝入れない）。
// 手紙で仲間の名前がはじめて出るところだけ、だれなのかを添える（ひとみうさ 2026-11-17）。
export function introduceFriends(text) {
  return text
    .replace("ハリー", "友だちのハリネズミのハリー")
    .replace("テイル", "友だちのモモンガのテイル");
}

export function composeLocalLetter(history, { year, month, nickname = "", chat = [], valleyNews = LETTER_VALLEY_NEWS } = {}) {
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) return null;
  const usable = letterUsableDays(history, { year, month });
  if (!usable) return null;
  const monthKey = letterMonthKey({ year, month });
  const monthIndex = year * 13 + month;

  // 日記の日: 書いた日数はその月に記録がある日すべて（寄り添いの日も数には入れる。中身には触れない）。
  const prefix = `${monthKey}-`;
  const diaryByDay = new Map([...groupRecordsByDay(history)].filter(([key]) => key.startsWith(prefix)));
  const dayCount = diaryByDay.size;
  // 会話の言葉を引かない日: 日記で寄り添い・危機の日、重い気分の日、会話で寄り添い・危機の日
  const chatInfo = chatDaysOf(chat, monthKey);
  const quietDays = new Set(chatInfo.sensitive);
  for (const [key, records] of diaryByDay) if (records.some((record) => isSensitiveRecord(record) || isHeavyDay(record))) quietDays.add(key);

  const chatQuotes = [];
  for (const key of chatInfo.talked) {
    if (quietDays.has(key)) continue;
    for (const message of chatInfo.byDay.get(key)) {
      if (message?.role !== "user") continue;
      const words = quotableWords(message.content);
      if (words && chatQuotable(words)) { chatQuotes.push({ day: key, date: formatDay(key), words }); break; }
    }
  }
  const pick = stablePicker(letterSeed(monthKey, usable, chatQuotes));
  // つらい月（静かな結びの月）を先に決める: 寄り添い・危機の日があった月（日記・会話）か、いちばん多い気分が重い月（裁定 1-3 の 4）。
  // 記録だけで決まるので、書き出しより先に決めてよい（書き出しと擬態語の選び方が変わる。73 の 4-3・3-2）
  const mood = mostCommon(usable.map(({ day }) => day.mood));
  // いちばん多い気分が重いか（気分の名前→その日の記録の絵文字で引く）
  const moodIsHeavy = Boolean(mood) && mood.count >= MIN_REPEAT_DAYS
    && usable.some(({ day, record }) => day.mood === mood.value && isHeavyDay(record));
  const diarySensitive = [...diaryByDay.values()].some((records) => records.some(isSensitiveRecord));
  const quiet = diarySensitive || chatInfo.sensitive.size > 0 || moodIsHeavy;
  const element = mostCommon(usable.map(({ record }) => getElement(record?.result?.saju?.today?.day)));

  // 日記の言葉 1 つ（重い気分の日は引かない＝蒸し返さない。裁定 1-3 の 3 案 A）
  const diaryQuotes = [];
  for (const { day, record } of usable) {
    if (isHeavyDay(record)) continue;
    for (const raw of [record?.entry?.event, record?.entry?.intuition]) {
      const words = quotableWords(raw);
      if (words) { diaryQuotes.push({ day: day.day, date: formatDay(day.day), words }); break; }
    }
  }
  const diaryQuote = diaryQuotes.length ? pick(diaryQuotes) : null;
  // 会話の言葉 1 つ（日記の言葉と同じ日からは取らない）
  const chatChoices = chatQuotes.filter((quote) => quote.day !== diaryQuote?.day);
  const chatQuote = chatChoices.length ? pick(chatChoices) : null;

  const name = Array.from(String(nickname ?? "").trim()).slice(0, NICKNAME_MAX_CHARS).join("");
  const salutation = name && !detectCrisis(name) && !unquotable(name) ? fill(letterSalutation(), { nickname: name }) : "";

  // 1 通を組み立てる。newsLong: 谷の便りを 2 文にするか（false なら 1 文目だけ）。
  // 便りの長さは記録の側の字数で決まるので、まず長い形で組み、記録の側が短ければ短い形で組み直す（どちらも記録と月だけで決まる）。
  const build = (newsLong) => {
    const chooser = letterChooser(monthIndex, year, quiet);
    // 書き出し: 同じ月の 3 種を「年＋月」で回す（となりの月で形が変わり、同じ月は 3 年重ならない。73 の 4-3）。
    // つらい月は「明るい」擬態語の無い文だけで回す
    const openings = letterSeasonOpenings(month).filter((line) => !quiet || !hasBrightSound(line));
    const opening = chooser.note(rotate(openings, year + month));
    // 谷の便り（73 の 4-5・4-9）: 月の 3 話を「年＋月＋1」で回す。つらい月は calm の話だけ。書き出しと同じ擬態語になる話は次の話へ
    let news = "";
    if (valleyNews === "before" || valleyNews === "ps") {
      const stories = letterValleyNews(month).filter((story) => !quiet || story.calm);
      for (let k = 0; k < stories.length && !news; k += 1) {
        const story = rotate(stories, year + month + 1 + k);
        const text = newsLong ? story.first + story.second : story.first;
        if (chooser.soundsFit(text)) news = text;
      }
      if (news) news = chooser.note(news, { ending: valleyNews === "before" });
    }
    // 結びは先に選ぶ（月の順番＝裁定 1-4 の回り方を、ほかの部品の言葉で崩さないため）。置くのは最後。
    const closing = quiet
      ? chooser.choose("quiet", letterQuietClosings(), {}, { ending: false })
      : chooser.choose("closing", letterClosingQuestions(), {}, { ending: false });

    const facts = [
      chooser.choose("bridge", letterBridgeLines()),
      chooser.choose("dayCount", letterDayCountLines(), { dayCount, monthLabel: `${month}月` }),
    ];
    if (mood && mood.count >= MIN_REPEAT_DAYS) {
      facts.push(moodIsHeavy
        ? chooser.choose("heavyMood", letterHeavyMoodLines(), { mood: mood.value })
        : chooser.choose("mood", letterMoodLines(), { mood: mood.value }));
    }
    // つらい月は暦の文を出さない（重い気分の文のすぐあとだと「水の巡りだから不安だった」と読めるため。73 の 4-7）
    if (element && element.count >= MIN_REPEAT_DAYS && !quiet) facts.push(chooser.choose("element", letterElementLines(), { element: element.value }));
    if (chatInfo.talked.length) facts.push(chooser.choose("chatDays", letterChatDayLines(), { chatDays: chatInfo.talked.length }));

    const record = [facts.join("")];
    if (diaryQuote) record.push(chooser.choose("quote", letterQuoteLines(), diaryQuote) + chooser.choose("quoteAfter", letterQuoteAfterLines()));
    if (chatQuote) record.push(chooser.choose("chatQuote", letterChatQuoteLines(), chatQuote) + chooser.choose("chatQuoteAfter", letterChatQuoteAfterLines()));
    if (!diaryQuote && !chatQuote) record.push(chooser.choose("noQuote", letterNoQuoteLines()));

    const paragraphs = [];
    if (salutation) paragraphs.push(salutation);
    paragraphs.push(opening);
    if (news && valleyNews === "before") paragraphs.push(news);
    // 結び（先に選んだもの）: 1 年で 12 種を 1 回ずつ。年が変わると 1 つずれる（毎年 1 月が同じ結びにならない）
    paragraphs.push(...record, closing, letterSignature());
    if (news && valleyNews === "ps") paragraphs.push(`追伸　${news}`);
    return { letter: introduceFriends(paragraphs.join("\n\n")), recordChars: charLength(record.join("")) };
  };

  // 短い形（便りは 1 文目だけ）: つらい月・引用が 1 つも無い月・記録の側が短い月（73 の 4-2）
  const mayBeLong = !quiet && Boolean(diaryQuote || chatQuote);
  const long = mayBeLong ? build(true) : null;
  if (long && long.recordChars >= VALLEY_NEWS_FULL_MIN_CHARS) return long.letter;
  return build(false).letter;
}
