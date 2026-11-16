// 審査員が月の手紙を見るための見本バックアップ（D-47・設計書 60 B-5）。純粋関数だけを置く。
// 中身はすべて架空。実在の人の記録は入れない。端末の地域がどこでも同じ日に見えるよう、時刻は UTC の正午。
// 手紙は端末の中で組み立てるので（LETTER_MODE="local"）、読み込めば審査員の手元で毎回同じ手紙が出る。

const DEMO_DAYS = [
  { day: 3, emoji: "😌", event: "朝、窓を開けたら金木犀の香りがした", intuition: "ゆっくりでいい", inner: "香りに気づけた朝は、それだけで少し深呼吸ができるね。" },
  { day: 6, emoji: "☀️", event: "久しぶりに友だちとお昼を食べた", intuition: "話すと軽くなる", inner: "笑った時間のあとは、霧も少し薄くなるよ。" },
  { day: 9, emoji: "😴", event: "仕事が長引いて、帰りが遅くなった", intuition: "", inner: "遅い帰り道でも、ここに書けたことを覚えておくね。" },
  { day: 13, emoji: "😌", event: "海を見た", intuition: "波の音", inner: "波の音は、あなたの呼吸の速さに似ていたかもしれないね。" },
  { day: 17, emoji: "🤔", event: "来月の予定を考えていた", intuition: "決めなくてもいい", inner: "決めない時間も、ちゃんと何かを育てているよ。" },
  { day: 21, emoji: "😌", event: "雨の音を聞きながら本を読んだ", intuition: "静か", inner: "雨の日の静けさは、谷の霧とよく似ているね。" },
];

// 「Kiriと話す」の会話の見本（架空）。手紙はあなたの発言だけを引き（Kiri の返事は引かない）、話した日の数を添える（D-47 追補）。
const DEMO_CHAT = [
  // 会話は挨拶で始まることが多い。手紙は挨拶・質問・短い発言を引かない（72-fable-reread B-1）ので、見本にも 1 つ入れておく
  { day: 6, role: "user", content: "こんばんは、Kiri" },
  { day: 6, role: "assistant", content: "こんばんは。今夜の霧は、やわらかいよ。" },
  { day: 6, role: "user", content: "友だちと話したら、肩の力が少し抜けた" },
  { day: 6, role: "assistant", content: "話したあとの軽さは、霧が少し薄くなる朝に似ているね。どんな話をしたの？" },
  { day: 6, role: "user", content: "昔の旅行のこと。また行きたいねって" },
  { day: 6, role: "assistant", content: "行きたい場所がひとつあると、道のむこうに小さな灯りが見えるね。" },
  { day: 17, role: "user", content: "来月のこと、まだ決めなくていい気がしてきた" },
  { day: 17, role: "assistant", content: "決めないで置いておく時間も、谷ではちゃんと流れているよ。" },
];

function pad2(value) {
  return String(value).padStart(2, "0");
}

// "YYYY-MM" を { year, month } に。無ければ now の先月。
export function demoMonth(arg, now = new Date()) {
  if (arg) {
    const match = /^(\d{4})-(\d{2})$/.exec(arg);
    if (!match || Number(match[2]) < 1 || Number(match[2]) > 12) throw new Error(`月は YYYY-MM で指定してください: ${arg}`);
    return { year: Number(match[1]), month: Number(match[2]) };
  }
  const index = now.getFullYear() * 12 + now.getMonth() - 1;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

export function buildReviewDemoBackup({ year, month }, exportedAt = new Date()) {
  const history = DEMO_DAYS.map(({ day, emoji, event, intuition, inner }) => ({
    id: `review-demo-${year}${pad2(month)}${pad2(day)}`,
    createdAt: `${year}-${pad2(month)}-${pad2(day)}T12:00:00.000Z`,
    userProfile: { birthDate: "1990-04-01", birthTime: "", gender: "", nickname: "みほん" },
    entry: { emoji, mood: "", type: "past", event, intuition },
    result: { deepMessage: "", innerMessage: inner, actionAdvice: "", themeScores: null, support: false, saju: null },
  })).reverse(); // 履歴は新しい順
  return {
    app: "spiritual-diary",
    schemaVersion: 1,
    exportedAt: exportedAt.toISOString(),
    profile: { nickname: "みほん", birthDate: "1990-04-01", birthTime: "", gender: "" },
    history,
    chat: DEMO_CHAT.map(({ day, role, content }, index) => ({
      role, content, at: `${year}-${pad2(month)}-${pad2(day)}T13:${pad2(index)}:00.000Z`,
    })),
    letters: [],
  };
}
