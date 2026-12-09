import { createElement } from 'react';

// Kiri の文の「最後の行に1文字だけ落ちる」を防ぐ（くうがの改行の原則 4・2026-12-09）。
// AI の文は長さも画面幅も毎回ちがうので、測らずに「行の終わりの数文字」を折れない1つのかたまりにする。
// 折れるときは数文字ごといっしょに次の行へ行くので、最後の行が1〜2文字にならない。
export const KEEP_TAIL_CHARS = 4; // 最後の行に最低これだけ残す
export const KEEP_MIN_LINE = 12; // これより短い行は1行に収まるので触らない

function glue(line, key) {
  const chars = Array.from(line);
  if (chars.length < KEEP_MIN_LINE) return [line];
  const head = chars.slice(0, -KEEP_TAIL_CHARS).join('');
  const tail = chars.slice(-KEEP_TAIL_CHARS).join('');
  return [head, createElement('span', { key, className: 'whitespace-nowrap' }, tail)];
}

// 改行（\n）の前ごとと、end が true なら文の終わりで、終わりの数文字をくっつける。
export function keepLastLine(text, { end = true, keyPrefix = 'k' } = {}) {
  if (typeof text !== 'string' || !text) return text;
  const lines = text.split('\n');
  const out = [];
  lines.forEach((line, index) => {
    const isLast = index === lines.length - 1;
    if (!isLast || end) out.push(...glue(line, `${keyPrefix}-${index}`));
    else out.push(line);
    if (!isLast) out.push('\n');
  });
  return out;
}
