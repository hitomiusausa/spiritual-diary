// 気分の唯一の定義。値(value)は履歴・バックアップ・分析キャッシュとの互換のため絵文字のまま保つ。
// 画面には絵文字を出さず、UI側で icon 名を Lucide アイコンに対応させて表示する（D-17）。
// bonus はテーマ別スコアへの気分補正（route.js で 0.3 倍して加算される）。

export const MOODS = [
  { value: "😆", label: "うれしい", today: "うれしい今日", icon: "Laugh", bonus: 0.20 },
  { value: "🥰", label: "愛おしい", today: "愛おしい今日", icon: "Heart", bonus: 0.18 },
  { value: "😌", label: "おだやか", today: "おだやかな今日", icon: "Leaf", bonus: 0.12 },
  { value: "✨", label: "わくわく", today: "わくわくした今日", icon: "Sparkles", bonus: 0.15 },
  { value: "🎵", label: "るんるん", today: "るんるんの今日", icon: "Music", bonus: 0.16 },
  { value: "☀️", label: "元気", today: "元気な今日", icon: "Sun", bonus: 0.08 },
  { value: "😴", label: "ねむい", today: "ねむい今日", icon: "Moon", bonus: -0.05 },
  { value: "😰", label: "不安", today: "不安な今日", icon: "CloudRain", bonus: -0.12 },
  { value: "😢", label: "悲しい", today: "悲しい今日", icon: "Droplet", bonus: -0.18 },
  { value: "😤", label: "イライラ", today: "イライラした今日", icon: "Angry", bonus: -0.15 },
  { value: "🤔", label: "もやもや", today: "もやもやした今日", icon: "CloudFog", bonus: -0.05 },
  { value: "😮", label: "ふつう", today: "ふつうの今日", icon: "Meh", bonus: 0 },
];

export const DEFAULT_MOOD = "😌";

// 選択肢から外した旧い気分。過去の履歴・バックアップの表示と、旧値で届いた分析の補正に使う。
const LEGACY_MOODS = {
  "❤️": { label: "愛", today: "愛のある今日", icon: "Heart", bonus: 0.20 },
  "💓": { label: "ときめき", today: "ときめきのある今日", icon: "Heart", bonus: 0.20 },
  "😊": { label: "にこにこ", today: "にこにこした今日", icon: "Smile", bonus: 0.12 },
  "🌈": { label: "希望", today: "希望のある今日", icon: "Star", bonus: 0.12 },
  "⭐": { label: "きらきら", today: "きらきらした今日", icon: "Star", bonus: 0.12 },
  "😋": { label: "満足", today: "満足した今日", icon: "Smile", bonus: 0.08 },
  "💚": { label: "のびのび", today: "のびのびした今日", icon: "Heart", bonus: 0.08 },
  "💙": { label: "すっきり", today: "すっきりした今日", icon: "Heart", bonus: 0.08 },
  "💤": { label: "つかれた", today: "つかれた今日", icon: "Moon", bonus: -0.05 },
  "😔": { label: "落ちこみ", today: "落ちこんだ今日", icon: "Frown", bonus: -0.12 },
  "🌧️": { label: "ゆううつ", today: "ゆううつな今日", icon: "Cloud", bonus: -0.12 },
  "😭": { label: "号泣", today: "たくさん泣いた今日", icon: "Frown", bonus: -0.18 },
  "😠": { label: "怒り", today: "怒りを感じた今日", icon: "Angry", bonus: -0.15 },
};

export function findMood(value) {
  return MOODS.find((mood) => mood.value === value) || LEGACY_MOODS[value] || null;
}

export function moodBonus(value) {
  return findMood(value)?.bonus ?? 0;
}

// 今日のヒントの文で、書いた文章の代わりに使う「気分＋今日」（例: おだやかな今日）。分からない気分は「今日」。
export function moodTodayPhrase(value) {
  return findMood(value)?.today ?? "今日";
}

export function moodLabel(value) {
  return findMood(value)?.label ?? "";
}
