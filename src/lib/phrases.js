// 日本語の文を、折ってよいまとまり（文節）に分ける。くうがの改行の原則 1〜4（語の途中で折らない）。
// BudouX 0.10.5（Google LLC・Apache License 2.0）の分け方を、画面に要る部分だけ書き直したもの。
// 本体の npm は HTML の道具（linkedom など）まで付いてくるので入れない。約 23KB のモデルが付くので、動的に読み込む。
import { model } from "./budouxJaModel";

const TOTAL = Object.values(model).flatMap((group) => Object.values(group)).reduce((sum, value) => sum + value, 0);
// 特徴の名前 → 区切りの候補（文字 i の前）から見た範囲 [始まり, 終わり)
const WINDOWS = Object.entries({
  UW1: [-3, -2], UW2: [-2, -1], UW3: [-1, 0], UW4: [0, 1], UW5: [1, 2], UW6: [2, 3],
  BW1: [-2, 0], BW2: [-1, 1], BW3: [0, 2],
  TW1: [-3, 0], TW2: [-2, 1], TW3: [-1, 2], TW4: [0, 3],
});
const MIN_LAST_CHARS = 4; // 最後のまとまりがこれより短ければ、前とくっつける（最後の行が 1〜2 文字にならない）

export function splitPhrases(text) {
  const chars = Array.from(String(text ?? ""));
  if (!chars.length) return [];
  const out = [chars[0]];
  for (let i = 1; i < chars.length; i += 1) {
    let score = -TOTAL;
    for (const [name, [from, to]] of WINDOWS) {
      if (i + from < 0 || i + to > chars.length) continue;
      score += 2 * (model[name]?.[chars.slice(i + from, i + to).join("")] ?? 0);
    }
    if (score > 0) out.push(chars[i]);
    else out[out.length - 1] += chars[i];
  }
  if (out.length > 1 && Array.from(out.at(-1)).length < MIN_LAST_CHARS) out.push(out.splice(-2).join(""));
  return out;
}
