import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { composeLocalLetter, introduceFriends, quotableWords, softSoundsBySentence } from "@/lib/kiriLetterLocal";
import * as templates from "@/lib/kiriLetterTemplates";
import { LETTER_MAX_CHARS } from "@/lib/inputContract";
import { buildReviewDemoBackup } from "../../../scripts/lib/reviewDemo.mjs";

// 端末の地域の暦で数えるので、テストの日時も端末の地域の時刻で作る。
const at = (day, hour = 21) => new Date(2026, 9, day, hour).toISOString();
function record(day, { emoji = "😌", event = `出来事${day}`, intuition = "", support = false, dayPillar = "壬子", hour } = {}) {
  return {
    id: `r${day}-${hour ?? 21}`,
    createdAt: at(day, hour),
    entry: { emoji, event, intuition },
    result: { innerMessage: "霧がやわらいだね。", support, saju: { today: { day: dayPillar } } },
  };
}
const OCT = { year: 2026, month: 10 };
// その月に 3 日ぶんの穏やかな記録（結びと書き出しの回り方を見る）
function monthHistory(year, month) {
  return [1, 2, 3].map((day) => ({
    id: `m${year}-${month}-${day}`,
    createdAt: new Date(year, month - 1, day, 21).toISOString(),
    entry: { emoji: "😌", event: `出来事${day}`, intuition: "" },
    result: { innerMessage: "霧", support: false, saju: { today: { day: "壬子" } } },
  }));
}

// となりの文と同じ語尾になるときは「よ／ね」を外した形か、「よ」を添えた形になることがある
// （kiriLetterLocal の withoutEndingParticle・withEndingParticle と同じ）
function variants(line) {
  const base = baseVariants(line);
  return [...base, ...base.map(introduceFriends)];
}

function baseVariants(line) {
  return [line, line.replace(/([たるくいだ])[よね]。/g, "$1。"), line.replace(/([たいだ])。/g, (whole, last, offset) => (line[offset - 1] === "」" ? whole : `${last}よ。`))];
}

// 事実の段落（つなぎの 1 文で始まる段落）の番号。谷の便りの段落が入ったので、番号ではなくつなぎの文で探す（73 の 7 章 9）
function factsIndex(paragraphs) {
  return paragraphs.findIndex((paragraph) => templates.letterBridgeLines().flatMap(variants).some((line) => paragraph.startsWith(line)));
}
// 谷の便りの文（2 文・1 文目だけ、それぞれ語尾の直しを含む）か
function isValleyNews(paragraph, month) {
  const sentences = paragraph.match(/[^。？]+[。？]/g) ?? [];
  const stories = templates.letterValleyNews(month);
  return stories.some(({ first, second }) => {
    const parts = sentences.length === 2 ? [first, second] : [first];
    return sentences.length === parts.length && parts.every((part, i) => variants(part).includes(sentences[i]));
  });
}

function allTemplateLines() {
  const lines = [];
  for (let month = 1; month <= 12; month += 1) lines.push(...templates.letterSeasonOpenings(month));
  for (let month = 1; month <= 12; month += 1) for (const { first, second } of templates.letterValleyNews(month)) lines.push(first, second);
  lines.push(
    ...templates.letterDayCountLines(), ...templates.letterMoodLines(), ...templates.letterElementLines(),
    ...templates.letterQuoteLines(), ...templates.letterQuoteAfterLines(), ...templates.letterClosingQuestions(), templates.letterSignature(),
    ...templates.letterHeavyMoodLines(), ...templates.letterQuietClosings(), ...templates.letterBridgeLines(), ...templates.letterNoQuoteLines(),
    ...templates.letterChatDayLines(), ...templates.letterChatQuoteLines(), ...templates.letterChatQuoteAfterLines(), templates.letterSalutation(),
  );
  return lines;
}

// 行事・宗教の語（73 の 5 章）。手紙の部品・人格（「谷にないもの」の節を除く）・季節のしるしに出てはいけない。
function festivalWords() {
  return /クリスマス|正月|元旦|初詣|バレンタイン|ハロウィン|お盆|七夕|節分|ひな祭り|彼岸|冬至|夏至|花見|月見|神さま|神様|祈り|仏|天使|祭り|年越し|サンタ|誕生日/;
}

describe("端末だけの月の手紙（D-47・kiriLetterLocal）", () => {
  const history = [
    record(3, { event: "海を見た" }),
    record(8, { emoji: "😆", event: "友だちと長く話した。帰り道に月がきれいだった。そのあとも色々考えていて眠れなかったけれど、それもよかった" }),
    record(12, { event: "", intuition: "金木犀の香り" }),
    record(20, { event: "雨の音を聞いていた" }),
  ];

  it("同じ月・同じ記録なら同じ文（シードで安定）", () => {
    expect(composeLocalLetter(history, OCT)).toBe(composeLocalLetter([...history].reverse(), OCT));
  });

  it("谷の季節の書き出し → 記録の事実 → 本人の言葉 → 問い → 署名 の順", () => {
    const letter = composeLocalLetter(history, OCT);
    const paragraphs = letter.split("\n\n");
    expect(templates.letterSeasonOpenings(10).flatMap(variants)).toContain(paragraphs[0]);
    expect(isValleyNews(paragraphs[1], 10)).toBe(true); // 谷の便り（73 の 4-1 案 A）
    expect(factsIndex(paragraphs)).toBe(2);
    expect(paragraphs[2]).toContain("4日");
    expect(paragraphs[2]).toContain("おだやか"); // 3 日選んだ気分
    expect(paragraphs[2]).toMatch(/「水」の(気|巡)|「水」が|「水」だった/); // 壬子の日（暦の巡り。ふつうの月は出す）
    expect(paragraphs[3]).toMatch(/「(海を見た|友だちと長く話した|金木犀の香り|雨の音を聞いていた)」/);
    expect(templates.letterClosingQuestions()).toContain(paragraphs[4]);
    expect(paragraphs[5]).toBe(templates.letterSignature());
    expect(letter.length).toBeLessThanOrEqual(LETTER_MAX_CHARS);
  });

  it("数字は書いた日数だけ（気分・暦の日数は言わない。裁定 1-2 案 A）", () => {
    for (const line of [...templates.letterMoodLines(), ...templates.letterElementLines()]) {
      expect(line).not.toContain("{count}");
      expect(line).not.toMatch(/\d/);
    }
    const paragraphs = composeLocalLetter(history, OCT).split("\n\n");
    expect(paragraphs[factsIndex(paragraphs)].match(/\d+日/g)).toEqual(["4日"]);
  });

  it("記録に無いもの（色・方角・数字）は言わない。2 日に満たない気分と巡りは言わない", () => {
    const sparse = [record(3, { emoji: "😆", dayPillar: "甲子" }), record(4, { emoji: "😢", dayPillar: "丙子" }), record(5, { emoji: "😌", dayPillar: "庚子" })];
    const paragraphs = composeLocalLetter(sparse, OCT).split("\n\n");
    // 書き出し・谷の便りの景色（「色づいて」「色づきの茂み」）と結びの問い（「どんな色」）は記録の事実ではないので、事実と言葉の段落だけを見る
    expect(paragraphs.slice(factsIndex(paragraphs), -2).join("")).not.toMatch(/色|方角|ラッキー/);
    // 気分と暦の文はかならず「」で名前を出すので、事実の段落に「」が無い＝言っていない
    expect(paragraphs[factsIndex(paragraphs)]).not.toMatch(/「/);
  });

  it("寄り添いの日と危機の言葉の日は、その日まるごと引かない（数にだけ入れる）", () => {
    const heavy = [
      record(1, { event: "海を見た" }),
      record(2, { event: "空を見た" }),
      record(3, { event: "森を歩いた" }),
      record(4, { event: "しにたい" }),
      record(5, { event: "寄り添いの日の出来事", support: true }),
      record(5, { event: "同じ日のべつの記録", hour: 23 }),
    ];
    for (let n = 0; n < 6; n += 1) {
      const letter = composeLocalLetter([...heavy, record(10 + n, { event: "" })], OCT);
      expect(letter).not.toContain("しにたい");
      expect(letter).not.toContain("寄り添いの日の出来事");
      expect(letter).not.toContain("同じ日のべつの記録");
    }
  });

  it("書き出しは「年＋月」で回す: 同じ年のとなりの月で、書き出しの番が違う（73 の 4-3）", () => {
    for (const year of [2026, 2027]) {
      const turns = Array.from({ length: 12 }, (_, i) => {
        const month = i + 1;
        const first = composeLocalLetter(monthHistory(year, month), { year, month }).split("\n\n")[0];
        return templates.letterSeasonOpenings(month).findIndex((line) => variants(line).includes(first));
      });
      expect(turns.every((turn) => turn >= 0)).toBe(true);
      turns.forEach((turn, i) => { if (i >= 1) expect(turn).not.toBe(turns[i - 1]); });
    }
  });

  it("結びは同じ年の 12 か月で 1 つも重ならず、となりの月とも重ならない・年が変わると 1 月の結びがずれる・同じ月の書き出しは続く 3 年で重ならない（裁定 1-4）", () => {
    const closingOf = (year, month) => composeLocalLetter(monthHistory(year, month), { year, month }).split("\n\n").at(-2);
    for (const year of [2026, 2027, 2028]) {
      const closings = [];
      for (let month = 1; month <= 12; month += 1) closings.push(closingOf(year, month));
      expect(new Set(closings).size).toBe(12);
      expect(closingOf(year, 12)).not.toBe(closingOf(year + 1, 1));
      expect(closingOf(year, 1)).not.toBe(closingOf(year + 1, 1));
      for (const closing of closings) expect(templates.letterClosingQuestions()).toContain(closing);
    }
    for (let month = 1; month <= 12; month += 1) {
      const openings = [2026, 2027, 2028].map((year) => composeLocalLetter(monthHistory(year, month), { year, month }).split("\n\n")[0]);
      expect(new Set(openings).size).toBe(3);
    }
  });

  it("重い気分が最多の月は数えない・重い日の言葉は引かない・問わずに静かに結ぶ（裁定 1-3）", () => {
    const sad = [
      record(3, { emoji: "😢", event: "祖母の命日だった" }),
      record(9, { emoji: "😢", event: "仕事でミスをして怒られた" }),
      record(15, { emoji: "😰", event: "検査の結果を待っている" }),
      record(18, { emoji: "😌", event: "湯船でぼんやりした" }),
    ];
    for (const month of [1, 4, 10]) {
      const at2 = (day) => new Date(2026, month - 1, day, 21).toISOString();
      const letter = composeLocalLetter(sad.map((r) => ({ ...r, createdAt: at2(Number(r.id.slice(1).split("-")[0])) })), { year: 2026, month });
      const paragraphs = letter.split("\n\n");
      const facts = paragraphs[factsIndex(paragraphs)];
      expect(facts).not.toMatch(/いちばん多く|がいちばん多く並んで|いくつもあった/);
      expect(templates.letterHeavyMoodLines().flatMap((line) => variants(line.replace("{mood}", "悲しい"))).some((line) => facts.includes(line))).toBe(true);
      expect(templates.letterMoodLines().flatMap((line) => variants(line.replace("{mood}", "悲しい"))).some((line) => facts.includes(line))).toBe(false);
      for (const words of ["祖母の命日だった", "仕事でミスをして怒られた", "検査の結果を待っている"]) expect(letter).not.toContain(words);
      // つらい月は暦の文を出さない（73 の 4-7）。擬態語は 2 つまで・静かな語だけ（73 の 3-2）
      expect(letter).not.toMatch(/暦/);
      const sounds = softSoundsBySentence(letter.replace(/「[^」]*」/g, "「」")).flat();
      expect(sounds.length).toBeLessThanOrEqual(2);
      expect(sounds.filter((name) => templates.softSounds().bright.includes(name))).toEqual([]);
      expect(letter).toContain("湯船でぼんやりした");
      expect(templates.letterQuietClosings()).toContain(paragraphs.at(-2));
    }
  });

  it("寄り添いの日があった月は、問わずに静かに結ぶ（裁定 1-3 の 4）", () => {
    const withSupport = [record(1, { event: "海を見た" }), record(2, { event: "空を見た" }), record(3, { event: "森を歩いた" }), record(4, { event: "x", support: true })];
    const paragraphs = composeLocalLetter(withSupport, OCT).split("\n\n");
    expect(templates.letterQuietClosings()).toContain(paragraphs.at(-2));
    expect(templates.letterClosingQuestions()).toContain(composeLocalLetter(withSupport.slice(0, 3), OCT).split("\n\n").at(-2));
  });

  it("手紙に使える日が 3 日に満たない月は作らない", () => {
    expect(composeLocalLetter(history.slice(0, 2), OCT)).toBeNull();
    expect(composeLocalLetter([record(1, { support: true }), record(2, { support: true }), record(3)], OCT)).toBeNull();
  });

  it("本人の言葉: 短ければそのまま・長ければ最初の文・それでも長ければ引かない・占いの言葉と危機の言葉は引かない", () => {
    expect(quotableWords("海を見た")).toBe("海を見た");
    expect(quotableWords("海を見た。")).toBe("海を見た");
    expect(quotableWords("  海を\n見た ")).toBe("海を 見た");
    expect(quotableWords("「海」を見た")).toBe("『海』を見た");
    expect(quotableWords("帰り道に月がきれいだった。そのあとも色々考えていて眠れなかったけれど、それもよかったと思う")).toBe("帰り道に月がきれいだった");
    expect(quotableWords("あ".repeat(41))).toBe("");
    expect(quotableWords("今日の運勢がよかった")).toBe("");
    expect(quotableWords("占いを見た")).toBe("");
    expect(quotableWords("消えたい")).toBe("");
    expect(quotableWords("")).toBe("");
  });

  it("引ける言葉が無ければ、引用の代わりに「引かないときの 1 文」を置く（裁定 1-5）", () => {
    const long = "あ".repeat(41);
    for (const events of [["", "", ""], [long, long, long]]) {
      const letter = composeLocalLetter(events.map((event, i) => record(i + 1, { event })), OCT);
      const paragraphs = letter.split("\n\n");
      expect(paragraphs).toHaveLength(6);
      expect(letter).not.toContain("と書いていたね");
      expect(templates.letterNoQuoteLines().flatMap(variants)).toContain(paragraphs[factsIndex(paragraphs) + 1]);
      // 引用の無い月は、谷の便りが 1 文だけ（73 の 4-2）
      expect(paragraphs[1].match(/。/g)).toHaveLength(1);
    }
  });

  it("事実の段落はつなぎの 1 文から始まる（裁定 1-5）", () => {
    const paragraphs = composeLocalLetter(history, OCT).split("\n\n");
    expect(factsIndex(paragraphs)).toBe(2);
  });

  it("ニックネームがあれば宛名「◯◯へ」から始まる。無ければいままでの並び。危機の言葉・占いの言葉なら入れない（裁定 1-6）", () => {
    expect(composeLocalLetter(history, { ...OCT, nickname: " うさ " }).split("\n\n")[0]).toBe("うさへ");
    const plainLetter = composeLocalLetter(history, OCT);
    expect(composeLocalLetter(history, { ...OCT, nickname: "" })).toBe(plainLetter);
    expect(templates.letterSeasonOpenings(10)).toContain(plainLetter.split("\n\n")[0]);
    expect(composeLocalLetter(history, { ...OCT, nickname: "しにたい" })).toBe(plainLetter);
    expect(composeLocalLetter(history, { ...OCT, nickname: "運勢" })).toBe(plainLetter);
    const long = composeLocalLetter(history, { ...OCT, nickname: "あ".repeat(60) }).split("\n\n")[0];
    expect(long).toBe(`${"あ".repeat(40)}へ`);
  });
});

describe("「Kiriと話す」の会話も端末の中で手紙に取り入れる（D-47 追補）", () => {
  const diary = [
    record(3, { event: "海を見た" }),
    record(8, { event: "空を見た" }),
    record(12, { event: "森を歩いた" }),
    record(20, { emoji: "😢", event: "悲しい日の出来事" }),
    record(22, { event: "寄り添いの日の出来事", support: true }),
  ];
  const say = (day, content, extra = {}) => ({ role: "user", content, at: new Date(2026, 9, day, 22).toISOString(), ...extra });
  const reply = (day, content, extra = {}) => ({ role: "assistant", content, at: new Date(2026, 9, day, 22, 1).toISOString(), ...extra });

  it("拾うのはその月のあなたの発言だけ。Kiri の返事・よその月・時刻の無い古い会話は引かない", () => {
    const chat = [
      { role: "user", content: "時刻の無い古い会話" },
      say(5, "朝からパンを焼いてみた"), reply(5, "Kiriの返事の文"),
      { ...say(5, "先月の話"), at: new Date(2026, 8, 30, 22).toISOString() },
    ];
    const letter = composeLocalLetter(diary, { ...OCT, chat });
    expect(letter).toContain("「朝からパンを焼いてみた」");
    expect(letter).not.toContain("Kiriの返事の文");
    expect(letter).not.toContain("時刻の無い古い会話");
    expect(letter).not.toContain("先月の話");
    expect(templates.letterChatDayLines().flatMap((line) => variants(line.replace("{chatDays}", "1"))).some((line) => letter.includes(line))).toBe(true);
  });

  it("危機の言葉・寄り添いの返事があった日・重い気分の日・日記で寄り添いの日の会話は引かない（その月は静かに結ぶ）", () => {
    const chat = [
      say(6, "しにたい"), say(6, "同じ日の別の発言"),
      say(7, "相談した日の発言"), reply(7, "寄り添いの返事", { support: true }),
      say(20, "悲しい日の会話"),
      say(22, "日記で寄り添いの日の会話"),
      say(24, "今日の運勢はどう"),
    ];
    const letter = composeLocalLetter(diary.slice(0, 3), { ...OCT, chat });
    for (const words of ["しにたい", "同じ日の別の発言", "相談した日の発言", "寄り添いの返事", "今日の運勢はどう"]) expect(letter).not.toContain(words);
    expect(templates.letterQuietClosings()).toContain(letter.split("\n\n").at(-2));
    const withDiary = composeLocalLetter(diary, { ...OCT, chat });
    for (const words of ["悲しい日の会話", "日記で寄り添いの日の会話", "悲しい日の出来事"]) expect(withDiary).not.toContain(words);
  });

  it("会話から引くのは、挨拶・Kiri への質問・短い発言を除いた最初の発言（72-fable-reread B-1）", () => {
    const chat = [say(5, "こんばんは"), say(5, "Kiriは何が好き？"), say(5, "今日は川沿いを歩いて帰った")];
    const letter = composeLocalLetter(diary.slice(0, 3), { ...OCT, chat });
    expect(letter).toContain("「今日は川沿いを歩いて帰った」");
    expect(letter).not.toContain("「こんばんは」");
    expect(letter).not.toContain("何が好き");
  });

  it("挨拶・質問・短い発言だけの日は、会話の言葉を引かない（話した日数には入る）", () => {
    const greetings = ["こんばんは、今日もおつかれさま", "おはよう、よく眠れたよ", "こんにちは、また来てみたよ", "ただいま、いま帰ってきたところ",
      "おやすみなさい、また明日ね", "ねえ、ちょっと聞いてほしいことがある", "Kiri、今夜も話を聞いてくれる", "kiriさん、こんな時間にごめんね",
      "キリ、今日はいい天気だったよ", "きりちゃん、元気にしているかな"];
    const questions = ["今日の空はどんな色だったと思う？", "明日はどんな日になるのかな?"];
    const shorts = ["うん", "ありがとう", "そうだね、うん"];
    const chat = [...greetings, ...questions, ...shorts].map((content) => say(5, content));
    const letter = composeLocalLetter(diary.slice(0, 3), { ...OCT, chat });
    for (const content of [...greetings, ...questions, ...shorts]) expect(letter).not.toContain(`「${content.replace(/[？?]$/, "")}`);
    expect(templates.letterChatDayLines().flatMap((line) => variants(line.replace("{chatDays}", "1"))).some((line) => letter.includes(line))).toBe(true);
    // 8 字ちょうどは引く（7 字は引かない）
    expect(composeLocalLetter(diary.slice(0, 3), { ...OCT, chat: [say(5, "あいうえおかきく")] })).toContain("「あいうえおかきく」");
    expect(composeLocalLetter(diary.slice(0, 3), { ...OCT, chat: [say(5, "あいうえおかき")] })).not.toContain("「あいうえおかき」");
  });

  it("引用は日記と会話で合わせて最大 2 つ・同じ日から 2 つは取らない", () => {
    for (let n = 0; n < 8; n += 1) {
      const chat = [say(3, `三日に話したこと${n}番`), say(8, `八日に話したこと${n}番`), say(12, `十二日に話したこと${n}番`)];
      const letter = composeLocalLetter(diary.slice(0, 3), { ...OCT, chat });
      const quoted = letter.match(/(\d+月\d+日)/g) ?? [];
      expect(quoted.length).toBeLessThanOrEqual(2);
      expect(new Set(quoted).size).toBe(quoted.length);
    }
  });

  it("会話が無い人・読めない会話でも、日記だけで手紙になる（いままでと同じ文）", () => {
    const plainLetter = composeLocalLetter(diary.slice(0, 3), OCT);
    expect(composeLocalLetter(diary.slice(0, 3), { ...OCT, chat: [] })).toBe(plainLetter);
    expect(composeLocalLetter(diary.slice(0, 3), { ...OCT, chat: null })).toBe(plainLetter);
    expect(plainLetter).not.toMatch(/話/);
  });
});

describe("手紙が単調にならない（部品ごとの回し方・1 通の中の言葉）", () => {
  const demoLetters = (year, { chat = true, nickname = "みほん" } = {}) => Array.from({ length: 12 }, (_, i) => {
    const backup = buildReviewDemoBackup({ year, month: i + 1 });
    return composeLocalLetter(backup.history, { year, month: i + 1, nickname, chat: chat ? backup.chat : [] });
  });
  const sentencesOf = (letter) => letter.split("\n\n").slice(1, -1).join("").match(/[^。？]*[。？]/g) ?? [];
  const parts = () => ({
    bridge: templates.letterBridgeLines(), dayCount: templates.letterDayCountLines(), mood: templates.letterMoodLines(),
    heavyMood: templates.letterHeavyMoodLines(), element: templates.letterElementLines(), chatDays: templates.letterChatDayLines(),
    quote: templates.letterQuoteLines(), chatQuote: templates.letterChatQuoteLines(), quoteAfter: templates.letterQuoteAfterLines(),
    chatQuoteAfter: templates.letterChatQuoteAfterLines(),
    noQuote: templates.letterNoQuoteLines(), closing: templates.letterClosingQuestions(), quiet: templates.letterQuietClosings(),
  });
  // 1 つの部品の文が、手紙のどこで使われたか（{名前} は何にでも合う形にして探す）
  const templateUsedIn = (template, letter) => {
    const escaped = variants(template).map((line) => line.replace(/[.*+?^$()|[\]\\]/g, "\\$&").replace(/\\?\{\w+\\?\}/g, "[^。？]*?"));
    return escaped.some((pattern) => new RegExp(pattern).test(letter));
  };

  it("見本の 12 か月（会話あり・なし）で、同じ文を 2 回使う部品が無い", () => {
    for (const options of [{ chat: true }, { chat: false }, { chat: true, nickname: "" }]) {
      for (const year of [2026, 2027]) {
        const letters = demoLetters(year, options);
        for (const [part, list] of Object.entries(parts())) {
          for (const template of list) {
            const months = letters.filter((letter) => templateUsedIn(template, letter)).length;
            expect({ part, template, months }).toEqual({ part, template, months: Math.min(months, 1) });
          }
        }
        // 文そのものでも、12 か月で 2 回出る文が無い（日付の入った文を含めて。見本は毎月同じ記録なので、本人の言葉だけの文は除く）
        const all = letters.flatMap(sentencesOf).filter((sentence) => sentence.replace(/「[^」]*」/g, "").replace(/[。？]/g, "").trim());
        const repeated = all.filter((sentence, i) => all.indexOf(sentence) !== i);
        expect(repeated).toEqual([]);
      }
    }
  });

  it("1 通の中で、同じ言葉が 3 回以上出ない・「あったね」は 1 回まで・となりの文と同じ語尾にならない（本人の言葉は数えない。73 の 4-8）", () => {
    const words = ["霧", "谷", "灯り", "そっと", "静か", "言葉", "届", "夜", "棚", "根もと", "手もと", "葉っぱ", "しまっ", "置い", "読ん", "待っ", "覚え", "ページ", "ゆっくり"];
    const sets = [demoLetters(2026), demoLetters(2027, { chat: false }), demoLetters(2028, { nickname: "" })];
    for (const letter of sets.flat()) {
      const body = letter.split("\n\n").slice(1, -1).join("\n").replace(/「[^」]*」/g, "「」");
      for (const word of words) expect({ word, count: body.split(word).length - 1 }).toEqual({ word, count: Math.min(body.split(word).length - 1, 2) });
      expect(body.split("あったね").length - 1).toBeLessThanOrEqual(1);
      const endings = sentencesOf(letter).map((sentence) => sentence.replace(/」。$/, "」").slice(-3));
      endings.forEach((ending, i) => { if (i >= 1) expect({ i, ending, same: ending === endings[i - 1] }).toEqual({ i, ending, same: false }); });
    }
  });

  it("やわらかな擬態語は 1 通に 3 つまで・1 文に 1 つ・同じ仲間は 1 回（73 の 3-2）", () => {
    const sets = [demoLetters(2026), demoLetters(2027, { chat: false }), demoLetters(2028, { nickname: "" })];
    for (const letter of sets.flat()) {
      const found = softSoundsBySentence(letter.replace(/「[^」]*」/g, "「」"));
      expect(found.every((names) => names.length <= 1)).toBe(true);
      const flat = found.flat();
      expect(flat.length).toBeLessThanOrEqual(3);
      expect(new Set(flat).size).toBe(flat.length);
    }
  });

  it("部品の数: 書き出しは月ごとに 3、ほかは 12 ずつ（1 年で 1 回ずつ回すため）", () => {
    for (const list of Object.values(parts())) expect(list).toHaveLength(12);
    for (const list of Object.values(parts())) expect(new Set(list).size).toBe(12);
  });
});

describe("谷の便り（73 の 4 章・便 3）", () => {
  const sad = (year, month) => [
    { day: 3, emoji: "😢", event: "祖母の命日だった" }, { day: 9, emoji: "😢", event: "仕事でミスをして怒られた" },
    { day: 15, emoji: "😰", event: "検査の結果を待っている" }, { day: 18, emoji: "😌", event: "湯船でぼんやりした" },
  ].map(({ day, emoji, event }) => ({ ...record(day, { emoji, event }), createdAt: new Date(year, month - 1, day, 21).toISOString() }));
  const demo = (year, month, options = {}) => {
    const backup = buildReviewDemoBackup({ year, month });
    return composeLocalLetter(backup.history, { year, month, nickname: "みほん", chat: backup.chat, ...options });
  };

  it("置き場所: before＝書き出しのすぐあと／ps＝署名のあとに「追伸　」／off＝便りなし", () => {
    const before = demo(2026, 10).split("\n\n");
    expect(before[0]).toBe("みほんへ");
    expect(isValleyNews(before[2], 10)).toBe(true);
    expect(factsIndex(before)).toBe(3);
    const ps = demo(2026, 10, { valleyNews: "ps" }).split("\n\n");
    expect(ps.at(-2)).toBe(templates.letterSignature());
    expect(ps.at(-1).startsWith("追伸　")).toBe(true);
    expect(isValleyNews(ps.at(-1).replace("追伸　", ""), 10)).toBe(true);
    expect(factsIndex(ps)).toBe(2);
    const off = demo(2026, 10, { valleyNews: "off" }).split("\n\n");
    expect(factsIndex(off)).toBe(2);
    expect(off.at(-1)).toBe(templates.letterSignature());
    for (let month = 1; month <= 12; month += 1) {
      expect(off.some((paragraph) => isValleyNews(paragraph, month))).toBe(false);
    }
  });

  it("月ごとに 3 話（ハリー・テイル・そのほか）・first だけで文として閉じる・どの月にも calm が 1 つ以上", () => {
    for (let month = 1; month <= 12; month += 1) {
      const stories = templates.letterValleyNews(month);
      expect(stories).toHaveLength(3);
      expect(stories[0].first + stories[0].second).toContain("ハリー");
      expect(stories[1].first + stories[1].second).toContain("テイル");
      for (const { first, second, calm } of stories) {
        expect(first).toMatch(/。$/);
        expect(second).toMatch(/。$/);
        expect(first.match(/。/g)).toHaveLength(1);
        expect(typeof calm).toBe("boolean");
      }
      expect(stories.some((story) => story.calm)).toBe(true);
    }
  });

  it("同じ月の便りは続く 3 年で重ならない・同じ年のとなりの月で主役が替わる", () => {
    const newsOf = (year, month) => composeLocalLetter(monthHistory(year, month), { year, month }).split("\n\n")[1];
    for (let month = 1; month <= 12; month += 1) {
      const firsts = [2026, 2027, 2028].map((year) => newsOf(year, month).match(/[^。]+。/)[0]);
      expect(new Set(firsts).size).toBe(3);
    }
    for (const year of [2026, 2027]) {
      const roles = Array.from({ length: 12 }, (_, i) => {
        const first = newsOf(year, i + 1).match(/[^。]+。/)[0];
        return templates.letterValleyNews(i + 1).findIndex((story) => variants(story.first).includes(first));
      });
      expect(roles.every((role) => role >= 0)).toBe(true);
      roles.forEach((role, i) => { if (i >= 1) expect(role).not.toBe(roles[i - 1]); });
    }
  });

  it("つらい月は 1 文だけ・calm の話だけ。谷の目覚めの伸びはつらい 3 月に出ない", () => {
    for (const year of [2026, 2027, 2028]) {
      for (let month = 1; month <= 12; month += 1) {
        const paragraphs = composeLocalLetter(sad(year, month), { year, month }).split("\n\n");
        expect(templates.letterQuietClosings()).toContain(paragraphs.at(-2));
        expect(paragraphs[1].match(/。/g)).toHaveLength(1);
        const story = templates.letterValleyNews(month).find(({ first }) => variants(first).includes(paragraphs[1]));
        expect(story?.calm).toBe(true);
        expect(paragraphs.join("")).not.toContain("伸び");
      }
    }
  });

  it("引用の無い月・記録の短い月は 1 文だけ。引用がある見本の月は 2 文", () => {
    const july = [2, 14, 28].map((day) => ({ ...record(day, { event: "あ".repeat(41) }), createdAt: new Date(2026, 6, day, 21).toISOString() }));
    expect(composeLocalLetter(july, { year: 2026, month: 7 }).split("\n\n")[1].match(/。/g)).toHaveLength(1);
    // 記録の側が 120 字に満たない月（引用はあるが、気分も暦も言わない短い月）
    const short = [3, 4, 5].map((day, i) => ({ ...record(day, { emoji: ["😆", "🤔", "😴"][i], event: "海", dayPillar: ["甲子", "丙寅", "庚午"][i] }), createdAt: new Date(2026, 5, day, 21).toISOString() }));
    const shortLetter = composeLocalLetter(short, { year: 2026, month: 6 }).split("\n\n");
    const recordChars = Array.from(shortLetter.slice(factsIndex(shortLetter), -2).join("")).length;
    expect(recordChars).toBeLessThan(120);
    expect(shortLetter[1].match(/。/g)).toHaveLength(1);
    for (let month = 1; month <= 12; month += 1) expect(demo(2026, month).split("\n\n")[2].match(/。/g)).toHaveLength(2);
  });

  it("谷の文（書き出し＋便り）は本文の 1/3 まで（見本の 12 か月・いちばん少ない月）", () => {
    const share = (letter, { salutation = false } = {}) => {
      const paragraphs = letter.split("\n\n").slice(salutation ? 1 : 0, -1);
      const valley = Array.from(paragraphs.slice(0, 2).join("")).length;
      return valley / Array.from(paragraphs.join("")).length;
    };
    for (const year of [2026, 2027]) for (let month = 1; month <= 12; month += 1) expect(share(demo(year, month), { salutation: true })).toBeLessThanOrEqual(1 / 3);
    const july = [2, 14, 28].map((day, i) => ({ ...record(day, { emoji: ["😆", "🤔", "😴"][i], event: "久しぶりに実家に帰って、母と台所でとうもろこしをゆでながら、昔の話をたくさんした一日だった", dayPillar: ["甲子", "丙寅", "庚午"][i] }), createdAt: new Date(2026, 6, day, 21).toISOString() }));
    expect(share(composeLocalLetter(july, { year: 2026, month: 7 }))).toBeLessThanOrEqual(1 / 3);
  });

  it("地鳴り・地震・雷・怖い擬音を書かない（73 の 1-4b・3-2・9 章）。谷の伸びは 3 月の 1 話だけで calm でない", () => {
    for (const line of allTemplateLines()) expect(line).not.toMatch(/地鳴り|地震|雷|ごろごろ|ずずん|ぐらぐら|ばりばり|ざあざあ/);
    for (let month = 1; month <= 12; month += 1) {
      const stretch = templates.letterValleyNews(month).filter(({ first, second }) => (first + second).includes("伸び"));
      expect(stretch).toHaveLength(month === 3 ? 1 : 0);
      for (const story of stretch) { expect(story.calm).toBe(false); expect(story.first).toContain("言われている"); }
      for (const line of templates.letterSeasonOpenings(month)) expect(line).not.toContain("伸び");
    }
  });

  it("紫の実は calm・幸運や願いの話にしない・Kiri は実を摘まない・食べない・拾わない（食べるのはハリーだけ）", () => {
    const purple = templates.letterValleyNews(10).find(({ first }) => first.includes("紫"));
    expect(purple.calm).toBe(true);
    for (const line of allTemplateLines()) expect(line).not.toMatch(/幸運|いいことがある|願い|お守り/);
    const eating = allTemplateLines().filter((line) => /摘|食べ|拾/.test(line));
    expect(eating).toEqual(["ハリーは落ちた実をよく食べて、少しまるくなってきたんだ。"]);
  });

  it("ハリーは 12・1・2 月は眠っている（起きて動く文が無い）。4〜10 月に「眠りについた」が無い", () => {
    for (const month of [12, 1, 2]) {
      const lines = [...templates.letterSeasonOpenings(month), ...templates.letterValleyNews(month).flatMap(({ first, second }) => [first, second])];
      for (const line of lines.filter((text) => text.includes("ハリー"))) expect(line).toMatch(/眠|ふとん|目を覚まさ|寝息/);
    }
    for (let month = 4; month <= 10; month += 1) {
      for (const { first, second } of templates.letterValleyNews(month)) expect(first + second).not.toContain("眠りについた");
    }
  });
});

describe("手紙の部品（kiriLetterTemplates.js）の規律", () => {
  it("書き出しは 12 か月それぞれ 3 つ以上、ほかは 3 つ以上、結びは 12 以上", () => {
    for (let month = 1; month <= 12; month += 1) expect(templates.letterSeasonOpenings(month).length).toBeGreaterThanOrEqual(3);
    expect(templates.letterDayCountLines().length).toBeGreaterThanOrEqual(3);
    expect(templates.letterMoodLines().length).toBeGreaterThanOrEqual(3);
    expect(templates.letterElementLines().length).toBeGreaterThanOrEqual(3);
    expect(templates.letterQuoteLines().length).toBeGreaterThanOrEqual(3);
    expect(templates.letterQuoteAfterLines().length).toBeGreaterThanOrEqual(3);
    expect(templates.letterClosingQuestions().length).toBeGreaterThanOrEqual(12);
  });

  it("評価・予言・医療・占いの言葉を使わない", () => {
    const forbidden = /よい月|良い月|悪い月|成長|改善|傾向|きっと|必ず|運勢|占い|吉凶|診断|治療|症状|病気|うつ|大丈夫になる|うまくいく/;
    for (const line of allTemplateLines()) expect(line).not.toMatch(forbidden);
  });

  it("暦の文は 12 文とも「気」か「巡」を含む（「水の日」は曜日に読めるため。73 の 4-7）", () => {
    for (const line of templates.letterElementLines()) expect(line).toMatch(/気|巡/);
  });

  it("行事・宗教の語を使わない（谷に行事・宗教は無い。73 の 5 章）", () => {
    for (const line of allTemplateLines()) expect(line).not.toMatch(festivalWords());
  });

  it("2 字のくり返し（ふわふわ など）は、擬態語として登録してあるか、擬態語でない語の一覧にある（登録漏れを防ぐ。73 の 3 章）", () => {
    const { calm, bright } = templates.softSounds();
    const notSounds = ["ときどき", "だんだん", "それぞれ", "そろそろ", "いろいろ", "んだんだ", "ますます", "まだまだ"];
    for (const line of allTemplateLines()) {
      for (const [word] of line.matchAll(/([ぁ-ん]{2})\1/g)) expect([...calm, ...bright, ...notSounds]).toContain(word);
    }
  });

  it("擬態語の語彙: 静かと明るいが重ならない・大きな音や怖さのある擬音は入れない（73 の 3-2 の 5）", () => {
    const { calm, bright } = templates.softSounds();
    expect(calm.filter((word) => bright.includes(word))).toEqual([]);
    for (const word of [...calm, ...bright]) expect(word).not.toMatch(/ごろごろ|ずずん|ぐらぐら|どん|ばりばり|ざあざあ|ジメジメ|チクチク|トゲトゲ/);
    for (const line of allTemplateLines()) expect(line).not.toMatch(/ごろごろ|ずずん|ぐらぐら|どん(?![なぐ])|ばりばり|ざあざあ|ジメジメ|チクチク|トゲトゲ/);
  });

  it("結びは問いかけ（？かな で終わる）", () => {
    for (const line of templates.letterClosingQuestions()) expect(line).toMatch(/(？|かな。)$/);
  });

  it("静かな結びは問わない・誘わない（？で終わらない）。重い気分の文は数を言わない", () => {
    for (const line of templates.letterQuietClosings()) expect(line).not.toMatch(/[？?]|かな。$/);
    for (const line of templates.letterHeavyMoodLines()) { expect(line).not.toMatch(/\d|\{count\}/); expect(line).toContain("{mood}"); }
    expect(templates.letterHeavyMoodLines().length).toBeGreaterThanOrEqual(3);
    expect(templates.letterQuietClosings().length).toBeGreaterThanOrEqual(3);
  });

  it("各月の書き出しは、その月の名前か季節を含む（取り違え防止）", () => {
    const names = ["一月", "二月", "三月", "四月", "五月", "六月", "七月", "八月", "九月", "十月", "十一月", "十二月"];
    for (let month = 1; month <= 12; month += 1) {
      const lines = templates.letterSeasonOpenings(month);
      expect(lines.some((line) => line.includes(names[month - 1]))).toBe(true);
    }
  });

  it("Web の本番バンドルから消えるよう、モジュール直下は関数だけ", () => {
    for (const file of ["src/lib/kiriLetterTemplates.js", "src/lib/kiriLetterLocal.js"]) {
      const text = readFileSync(join(process.cwd(), file), "utf8");
      const topLevel = text.split("\n").filter((line) => /^(export )?(const|let|var) /.test(line));
      for (const line of topLevel) expect(line).toMatch(/^const [A-Z_]+ = \d+;/);
    }
  });
});

describe("introduceFriends", () => {
  it("はじめて出るところだけ、だれなのかを添える", () => {
    const out = introduceFriends("テイルが数えていた。テイルは跳ねた。ハリーは眠った。ハリーの鼻。");
    expect(out).toBe("友だちのモモンガのテイルが数えていた。テイルは跳ねた。友だちのハリネズミのハリーは眠った。ハリーの鼻。");
  });
  it("名前が無ければそのまま", () => {
    expect(introduceFriends("霧の谷から")).toBe("霧の谷から");
  });
});
