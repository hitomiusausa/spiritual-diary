import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  LETTER_CARD_TITLE, LETTER_CONFIRM_ACCEPT, LETTER_CONFIRM_DECLINE,
  LETTER_CONSENT_REVOKED, LETTER_FEATURE, LETTER_SAVE_FAILED, LETTER_UNUSABLE_TODAY, LETTER_WRITING, LETTER_WRITING_CLOSE_NOTE,
  letterConfirmParagraphs, letterConfirmNote, letterTooFewNote,
  buildLetterDigest, entryLetterMonth, findLetter, latestWaitingMonth, letterConfirmTitle, letterCurrentMonthNote,
  letterEligibility, letterErrorMessage, letterFeatureOn, letterMonthKey, letterReceiveLabel, letterTitle,
  letterWaitingLine, parseLetterMonth, letterCardView, letterMonthlyLimit, letterOutcome, letterRequestBody,
} from "@/lib/kiriLetter";
import { LETTER_USER_MONTHLY_LIMIT_DEFAULT } from "@/lib/apiGuard";
import { CRISIS_LETTER_MESSAGE } from "@/lib/kiriSafety";

// 端末の地域の暦で数えるので、テストの日時も端末の地域の時刻で作る（TZ に依らない）。
const at = (year, month, day, hour = 12, minute = 0) => new Date(year, month - 1, day, hour, minute).toISOString();
let seq = 0;
const rec = (createdAt, entry = {}, result = {}) => ({
  id: `r${seq += 1}`, createdAt, entry: { emoji: "😌", event: "海を見た", intuition: "風", ...entry }, result,
});
const octDays = (count, extra = {}) => Array.from({ length: count }, (_, i) => rec(at(2026, 10, i + 1), { event: `出来事${i + 1}`, ...extra }));
const OCT = { year: 2026, month: 10 };
const NOW = new Date(2026, 10, 16, 12); // 2026-11-16 端末の地域

describe("月のキー", () => {
  it("YYYY-MM の形で行き来する", () => {
    expect(letterMonthKey({ year: 2026, month: 3 })).toBe("2026-03");
    expect(parseLetterMonth("2026-03")).toEqual({ year: 2026, month: 3 });
    expect(parseLetterMonth("2026-13")).toBeNull();
    expect(parseLetterMonth("2026-3")).toBeNull();
  });
});

describe("buildLetterDigest（抜き書きのきまり）", () => {
  it("手紙に使える日が 3 日に満たなければ null", () => {
    expect(buildLetterDigest(octDays(2), OCT)).toBeNull();
    expect(buildLetterDigest([], OCT)).toBeNull();
    expect(buildLetterDigest(octDays(3), OCT)).not.toBeNull();
  });

  it("サーバーが受け取る形（month・nickname・dayCount・topMoods・days）で、日付順", () => {
    const history = [...octDays(3)].reverse();
    const digest = buildLetterDigest(history, { ...OCT, nickname: "  うさ  " });
    expect(Object.keys(digest).sort()).toEqual(["dayCount", "days", "month", "nickname", "topMoods"]);
    expect(digest.month).toBe("2026-10");
    expect(digest.nickname).toBe("うさ");
    expect(digest.dayCount).toBe(3);
    expect(digest.days.map((d) => d.day)).toEqual(["2026-10-01", "2026-10-02", "2026-10-03"]);
    expect(Object.keys(digest.days[0]).sort()).toEqual(["day", "event", "intuition", "kiriLine", "mood"]);
    expect(digest.days[0]).toMatchObject({ mood: "おだやか", event: "出来事1", intuition: "風" });
  });

  it("その月の外の記録は入らない", () => {
    const history = [...octDays(3), rec(at(2026, 9, 30)), rec(at(2026, 11, 1))];
    expect(buildLetterDigest(history, OCT).days.map((d) => d.day)).toEqual(["2026-10-01", "2026-10-02", "2026-10-03"]);
  });

  it("同じ日に複数あれば、いちばん新しい記録の 1 件", () => {
    const history = [
      rec(at(2026, 10, 1, 8), { event: "朝" }), rec(at(2026, 10, 1, 21), { event: "夜" }), rec(at(2026, 10, 1, 13), { event: "昼" }),
      rec(at(2026, 10, 2)), rec(at(2026, 10, 3)),
    ];
    const digest = buildLetterDigest(history, OCT);
    expect(digest.days).toHaveLength(3);
    expect(digest.days[0].event).toBe("夜");
  });

  it("出来事 160 字・直感 80 字・Kiri のひとこと 60 字・気分 12 字で切る（前後の空白は除く）", () => {
    const long = "あ".repeat(500);
    const history = octDays(3, { event: `  ${long}`, intuition: long });
    history[0].result = { innerMessage: `${"い".repeat(59)}。続き` };
    const digest = buildLetterDigest(history, OCT);
    for (const day of digest.days) {
      expect(day.event).toHaveLength(160);
      expect(day.intuition).toHaveLength(80);
      expect(day.mood.length).toBeLessThanOrEqual(12);
      expect(day.kiriLine.length).toBeLessThanOrEqual(60);
    }
    expect(digest.days[0].kiriLine).toBe(`${"い".repeat(59)}。`);
  });

  it("Kiri のひとことは kiriLineOf と同じ（最初の一文・長すぎる文は送らない）", () => {
    const history = octDays(3);
    history[0].result = { innerMessage: "霧が晴れていく。ゆっくりでいい。" };
    history[1].result = { innerMessage: `${"う".repeat(70)}。` };
    const digest = buildLetterDigest(history, OCT);
    expect(digest.days[0].kiriLine).toBe("霧が晴れていく。");
    expect(digest.days[1].kiriLine).toBe("");
  });

  it("21 日以上は 20 日に（最初と最後を含め等間隔・毎回同じ結果）", () => {
    const history = octDays(31);
    const first = buildLetterDigest(history, OCT);
    const second = buildLetterDigest([...history].reverse(), OCT);
    expect(first.days).toHaveLength(20);
    expect(first.dayCount).toBe(31);
    expect(first.days[0].day).toBe("2026-10-01");
    expect(first.days[19].day).toBe("2026-10-31");
    expect(first).toEqual(second);
    const picked = first.days.map((d) => Number(d.day.slice(-2)));
    expect(new Set(picked).size).toBe(20);
    for (let i = 1; i < picked.length; i += 1) {
      const gap = picked[i] - picked[i - 1];
      expect(gap === 1 || gap === 2).toBe(true);
    }
  });

  it("ちょうど 20 日ならそのまま全部", () => {
    expect(buildLetterDigest(octDays(20), OCT).days).toHaveLength(20);
  });

  it("寄り添いの案内が出た日は、その日まるごと入らない", () => {
    const history = [...octDays(4)];
    history.push(rec(at(2026, 10, 2, 22), { event: "夜はおだやか" }));
    history[1].result = { support: true };
    const digest = buildLetterDigest(history, OCT);
    expect(digest.days.map((d) => d.day)).toEqual(["2026-10-01", "2026-10-03", "2026-10-04"]);
    expect(JSON.stringify(digest)).not.toContain("出来事2");
    expect(JSON.stringify(digest)).not.toContain("夜はおだやか");
  });

  it("危機の言葉を含む記録の日は入らない（出来事・直感・Kiri のひとこと）", () => {
    const history = octDays(6);
    history[0].entry.event = "もう死にたい";
    history[1].entry.intuition = "消えたい";
    history[2].result = { innerMessage: "死にたいと書いたあなたへ。" };
    const digest = buildLetterDigest(history, OCT);
    expect(digest.days.map((d) => d.day)).toEqual(["2026-10-04", "2026-10-05", "2026-10-06"]);
    expect(digest.dayCount).toBe(3);
  });

  it("抜いた結果 3 日に満たなければ null", () => {
    const history = octDays(3);
    history[0].result = { support: true };
    expect(buildLetterDigest(history, OCT)).toBeNull();
  });

  it("気分・出来事・直感のどれも無い記録は使わない（同じ日の古い記録があればそちら）", () => {
    const history = [
      rec(at(2026, 10, 1, 9), { event: "朝のこと" }),
      { id: "empty", createdAt: at(2026, 10, 1, 20), entry: {}, result: {} },
      rec(at(2026, 10, 2)), rec(at(2026, 10, 3)),
    ];
    expect(buildLetterDigest(history, OCT).days[0].event).toBe("朝のこと");
  });

  it("生年月日・命式・会話・記録の id は送らない", () => {
    const history = octDays(3).map((r) => ({ ...r, userProfile: { birthDate: "1990-04-15" }, result: { saju: { day: "甲子" } } }));
    const text = JSON.stringify(buildLetterDigest(history, OCT));
    for (const word of ["1990-04-15", "甲子", "birthDate", "saju", '"id"', "r1"]) expect(text).not.toContain(word);
  });

  it("よく選んだ気分は 3 つまで・数だけ（多い順）", () => {
    const moods = ["😆", "😆", "😆", "😢", "😢", "😴", "🤔"];
    const history = moods.map((emoji, i) => rec(at(2026, 10, i + 1), { emoji }));
    expect(buildLetterDigest(history, OCT).topMoods).toEqual([
      { label: "うれしい", count: 3 }, { label: "悲しい", count: 2 }, { label: "ねむい", count: 1 },
    ]);
  });

  it("合計は約 6,200 字までに収まる", () => {
    const long = "あ".repeat(2000);
    const history = Array.from({ length: 31 }, (_, i) => rec(at(2026, 10, i + 1), { event: long, intuition: long }, { innerMessage: `${"い".repeat(59)}。` }));
    const digest = buildLetterDigest(history, OCT);
    const chars = digest.days.reduce((sum, d) => sum + d.mood.length + d.event.length + d.intuition.length + d.kiriLine.length, 0);
    expect(chars).toBeLessThanOrEqual(6200);
  });

  it("おかしな月は null", () => {
    expect(buildLetterDigest(octDays(3), { year: 2026, month: 13 })).toBeNull();
    expect(buildLetterDigest(octDays(3))).toBeNull();
  });
});

describe("letterEligibility・latestWaitingMonth", () => {
  const letters = [{ month: "2026-10", content: "手紙", createdAt: at(2026, 11, 2) }];

  it("受け取り済み／今月／来月以降／日数不足／受け取れる", () => {
    expect(letterEligibility(octDays(3), letters, OCT, NOW)).toBe("received");
    expect(letterEligibility(octDays(3), [], OCT, NOW)).toBe("available");
    expect(letterEligibility(octDays(2), [], OCT, NOW)).toBe("too_few");
    expect(letterEligibility([], [], { year: 2026, month: 11 }, NOW)).toBe("current");
    expect(letterEligibility([], [], { year: 2026, month: 12 }, NOW)).toBe("future");
  });

  it("受け取り済みの手紙は、記録が消えても受け取り済み（読める）", () => {
    expect(letterEligibility([], letters, OCT, NOW)).toBe("received");
    expect(findLetter(letters, "2026-10")?.content).toBe("手紙");
    expect(findLetter(letters, "2026-09")).toBeNull();
  });

  it("今月は記録が多くても受け取れない", () => {
    const nov = Array.from({ length: 5 }, (_, i) => rec(at(2026, 11, i + 1)));
    expect(letterEligibility(nov, [], { year: 2026, month: 11 }, NOW)).toBe("current");
  });

  it("12 か月以内で、受け取れるいちばん新しい月", () => {
    const sep = Array.from({ length: 3 }, (_, i) => rec(at(2026, 9, i + 1)));
    const history = [...octDays(3), ...sep];
    expect(latestWaitingMonth(history, [], NOW)).toEqual({ year: 2026, month: 10 });
    expect(latestWaitingMonth(history, letters, NOW)).toEqual({ year: 2026, month: 9 });
    expect(latestWaitingMonth(octDays(2), [], NOW)).toBeNull();
  });

  it("年をまたいで数え、12 か月より前は見ない", () => {
    const nov2025 = Array.from({ length: 3 }, (_, i) => rec(at(2025, 11, i + 1)));
    const oct2025 = Array.from({ length: 3 }, (_, i) => rec(at(2025, 10, i + 1)));
    expect(latestWaitingMonth(nov2025, [], NOW)).toEqual({ year: 2025, month: 11 });
    expect(latestWaitingMonth(oct2025, [], NOW)).toBeNull();
    const jan = new Date(2027, 0, 5);
    expect(latestWaitingMonth(Array.from({ length: 3 }, (_, i) => rec(at(2026, 12, i + 1))), [], jan)).toEqual({ year: 2026, month: 12 });
  });
});

describe("文言", () => {
  const FORBIDDEN = /暗号化|パスワード|占い|無制限|パターン分析|開発プレビュー|StoreKit|プレミアム|運勢|吉凶/;
  const all = [
    LETTER_CARD_TITLE, LETTER_CONFIRM_ACCEPT, ...letterConfirmParagraphs(), LETTER_CONFIRM_DECLINE, letterConfirmNote(),
    LETTER_CONSENT_REVOKED, LETTER_SAVE_FAILED, LETTER_UNUSABLE_TODAY, LETTER_WRITING, LETTER_WRITING_CLOSE_NOTE, letterTooFewNote(),
    letterReceiveLabel(OCT), letterCurrentMonthNote(OCT), letterTitle(OCT), letterConfirmTitle(OCT), letterWaitingLine(OCT),
    ...["not_entitled", "user_monthly_limit", "daily_limit", "chat_unavailable", "x"].map(letterErrorMessage),
  ];

  it("設計書 4-5 の文", () => {
    expect(LETTER_CARD_TITLE).toBe("Kiriからの手紙");
    expect(letterReceiveLabel(OCT)).toBe("10月の手紙を受け取る");
    expect(letterCurrentMonthNote({ year: 2026, month: 11 })).toBe("11月の手紙は、月が明けたら受け取れます。");
    expect(letterTitle(OCT)).toBe("10月の手紙");
    expect(letterConfirmTitle(OCT)).toBe("10月の手紙をお願いしますか？");
    const body = letterConfirmParagraphs().join("");
    expect(letterConfirmParagraphs()).toHaveLength(3);
    expect(body).toContain("Anthropic社のAI（Claude）");
    expect(body).toContain("くうが株式会社のサーバーを経由して");
    expect(body).toContain("寄り添いの案内が出た日と、つらい気持ちを表す言葉のある日の記録は送りません");
    expect(body).toContain("運営者のサーバーには保存しません");
    expect(body).toContain("通常30日以内に削除");
    // 例外があることも書く（Ruling 23）
    expect(letterConfirmParagraphs()[2]).toMatch(/Anthropic社では、通常30日以内に削除されます（例外はプライバシーポリシーをご覧ください）。$/);
    expect(body).toContain("例外");
    expect(body).toContain("最大20日分");
    expect(letterConfirmNote()).toBe("手紙は、1つの月に1通です。お願いできるのは、ひと月に3通まで。受け取った手紙は、この端末に残ります。");
    // アプリを閉じると届かないことがあるので、開いたままにしてと書く（Ruling 20）。
    expect(LETTER_WRITING_CLOSE_NOTE).toBe("この画面を閉じても、届いたら残しておくね。アプリは開いたままにしていてね。");
    expect(LETTER_UNUSABLE_TODAY).toBe("……この月の手紙は、今日はうまく書けないみたい。また明日、お願いしてみて。");
    expect(LETTER_SAVE_FAILED).toContain("アプリを閉じる前に");
    expect(letterTooFewNote()).toBe("記録が3日以上ある月に、手紙を書けるよ。");
  });

  it("確認画面の文は、抜き書きの項目と一致する（項目が増えたら落ちる。S-P1-3）", () => {
    const digest = buildLetterDigest(octDays(3), { ...OCT, nickname: "うさ" });
    // 抜き書きの項目 → 確認画面で知らせる語。項目を足したら、ここと letterConfirmParagraphs を両方直す。
    const DIGEST_FIELDS = { month: "この月の記録", nickname: "ニックネーム", dayCount: "書いた日数", topMoods: "よく選んだ気分の数", days: "日ごとの" };
    const DAY_FIELDS = { day: "日ごとの", mood: "気分", event: "出来事", intuition: "直感", kiriLine: "Kiriのひとこと" };
    expect(Object.keys(digest).sort()).toEqual(Object.keys(DIGEST_FIELDS).sort());
    expect(Object.keys(digest.days[0]).sort()).toEqual(Object.keys(DAY_FIELDS).sort());
    expect(Object.keys(digest.topMoods[0]).sort()).toEqual(["count", "label"]);
    const body = letterConfirmParagraphs().join("");
    for (const word of [...Object.values(DIGEST_FIELDS), ...Object.values(DAY_FIELDS)]) expect(body).toContain(word);
  });

  it("エラーコードごとに Kiri の口調で出し分け、知らないコードは「そのほか」", () => {
    expect(letterErrorMessage("not_entitled")).toContain("『Kiriと話す』");
    expect(letterErrorMessage("user_monthly_limit")).toContain("月が変わったら");
    expect(letterErrorMessage("daily_limit")).toContain("また明日");
    expect(letterErrorMessage("chat_unavailable")).toBe(letterErrorMessage(undefined));
    expect(CRISIS_LETTER_MESSAGE).toContain("手紙より先に");
  });

  it("禁止語が無い", () => {
    for (const text of all) expect(text).not.toMatch(FORBIDDEN);
  });

  it("切り替えの初期値は on", () => {
    expect(LETTER_FEATURE).toBe("on");
    expect(letterFeatureOn()).toBe(true);
  });

  it("Web の本番バンドルから消えるよう、モジュール直下は文字列リテラルと関数だけ", () => {
    const source = readFileSync(join(process.cwd(), "src/lib/kiriLetter.js"), "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    const topLevel = source.split("\n").filter((line) => /^(export )?(const|let|var) /.test(line));
    expect(topLevel.length).toBeGreaterThan(0);
    for (const line of topLevel) expect(line).toMatch(/^(export )?const \w+ = "[^"`$]*";$/);
  });
});

// T5: 画面の出し分け・送る形・返事の読み方（D-46 4-5・Ruling 3）

describe("letterCardView（振り返りの手紙のカード）", () => {
  const letters = [{ month: "2026-10", content: "霧の朝に。", createdAt: at(2026, 11, 2) }];

  it("受け取り済みは、購読していなくても読める", () => {
    for (const entitled of [true, false]) {
      expect(letterCardView({ history: [], letters, month: OCT, entitled, now: NOW }))
        .toEqual({ mode: "received", title: "10月の手紙", content: "霧の朝に。" });
    }
  });

  it("未購読には受け取りのボタンも誘いも出さない", () => {
    expect(letterCardView({ history: octDays(3), letters: [], month: OCT, entitled: false, now: NOW })).toBeNull();
    expect(letterCardView({ history: [], letters: [], month: { year: 2026, month: 11 }, entitled: false, now: NOW })).toBeNull();
  });

  it("購読中: 過ぎた月は受け取りのボタン、今月は「月が明けたら」、日数不足と来月以降は何も出さない", () => {
    expect(letterCardView({ history: octDays(3), letters: [], month: OCT, entitled: true, now: NOW }))
      .toEqual({ mode: "available", title: "Kiriからの手紙", buttonLabel: "10月の手紙を受け取る" });
    expect(letterCardView({ history: [], letters: [], month: { year: 2026, month: 11 }, entitled: true, now: NOW }))
      .toEqual({ mode: "current", note: "11月の手紙は、月が明けたら受け取れます。" });
    expect(letterCardView({ history: [], letters: [], month: { year: 2026, month: 12 }, entitled: true, now: NOW })).toBeNull();
  });

  it("購読中で、記録が 1〜2 日の過ぎた月には「記録が3日以上ある月に…」の 1 行（A1-05）。未購読・記録 0 日には出さない", () => {
    const note = { mode: "too_few", note: "記録が3日以上ある月に、手紙を書けるよ。" };
    expect(letterCardView({ history: octDays(2), letters: [], month: OCT, entitled: true, now: NOW })).toEqual(note);
    expect(letterCardView({ history: octDays(1), letters: [], month: OCT, entitled: true, now: NOW })).toEqual(note);
    expect(letterCardView({ history: octDays(2), letters: [], month: OCT, entitled: false, now: NOW })).toBeNull();
    expect(letterCardView({ history: [], letters: [], month: OCT, entitled: true, now: NOW })).toBeNull();
    // 寄り添いの日だけの月（手紙に使える日が 0 日）にも出さない。
    const supportOnly = octDays(2).map((record) => ({ ...record, result: { support: true } }));
    expect(letterCardView({ history: supportOnly, letters: [], month: OCT, entitled: true, now: NOW })).toBeNull();
  });

  it("寄り添いの日のあと（supportRecent）は、受け取りのボタンと記録不足の 1 行を出さない。受け取り済みと今月の 1 行はそのまま（Ruling 19）", () => {
    expect(letterCardView({ history: octDays(3), letters: [], month: OCT, entitled: true, now: NOW, supportRecent: true })).toBeNull();
    expect(letterCardView({ history: octDays(2), letters: [], month: OCT, entitled: true, now: NOW, supportRecent: true })).toBeNull();
    expect(letterCardView({ history: [], letters, month: OCT, entitled: true, now: NOW, supportRecent: true }))
      .toEqual({ mode: "received", title: "10月の手紙", content: "霧の朝に。" });
    expect(letterCardView({ history: [], letters: [], month: { year: 2026, month: 11 }, entitled: true, now: NOW, supportRecent: true }))
      .toEqual({ mode: "current", note: "11月の手紙は、月が明けたら受け取れます。" });
    // 既定は false（今までどおり）
    expect(letterCardView({ history: octDays(3), letters: [], month: OCT, entitled: true, now: NOW }).mode).toBe("available");
  });

  it("切り替えが off なら何も出さない", () => {
    expect(letterCardView({ history: octDays(3), letters, month: OCT, entitled: true, now: NOW, feature: "off" })).toBeNull();
    expect(letterCardView({ history: octDays(3), letters: [], month: OCT, entitled: true, now: NOW, feature: "off" })).toBeNull();
  });
});

describe("entryLetterMonth（入口カードの手紙の 1 行。R-P2-2）", () => {
  it("購読中で受け取れる月があれば、その月。寄り添いの結果画面・未購読・off では出さない", () => {
    expect(entryLetterMonth({ entitled: true, support: false, history: octDays(3), letters: [], now: NOW })).toEqual(OCT);
    expect(entryLetterMonth({ entitled: true, support: true, history: octDays(3), letters: [], now: NOW })).toBeNull();
    expect(entryLetterMonth({ entitled: false, support: false, history: octDays(3), letters: [], now: NOW })).toBeNull();
    expect(entryLetterMonth({ entitled: true, support: false, history: octDays(3), letters: [], now: NOW, feature: "off" })).toBeNull();
  });
});

describe("letterRequestBody・letterOutcome（/api/letter とのやりとり）", () => {
  const digest = buildLetterDigest(octDays(3), { ...OCT, nickname: "うさ" });

  it("送るのは抜き書きと匿名の ID だけ", () => {
    expect(letterRequestBody({ digest, appUserId: "$RCAnonymousID:abc" })).toEqual({ appUserId: "$RCAnonymousID:abc", digest });
    expect(letterRequestBody({ digest, appUserId: null })).toEqual({ digest });
  });

  it("手紙・危機・失敗を読み分ける", () => {
    expect(letterOutcome(true, { success: true, letter: "  霧の谷から。  ", quota: { used: 1, limit: 3 } }))
      .toEqual({ kind: "letter", content: "霧の谷から。" });
    expect(letterOutcome(true, { success: true, support: true, letter: null })).toEqual({ kind: "support" });
    expect(letterOutcome(false, { success: false, code: "user_monthly_limit" })).toEqual({ kind: "error", code: "user_monthly_limit" });
    expect(letterOutcome(true, { success: true, letter: "   " })).toEqual({ kind: "error", code: undefined });
    expect(letterOutcome(true, null)).toEqual({ kind: "error", code: undefined });
    expect(letterOutcome(false, { success: true, letter: "x" })).toEqual({ kind: "error", code: undefined });
  });
});

describe("ひと月の上限の数字", () => {
  it("画面の数字はサーバーの LETTER_USER_MONTHLY_LIMIT_DEFAULT と同じ", () => {
    expect(letterMonthlyLimit()).toBe(LETTER_USER_MONTHLY_LIMIT_DEFAULT);
    expect(letterConfirmNote()).toContain(`ひと月に${LETTER_USER_MONTHLY_LIMIT_DEFAULT}通まで`);
  });
});
