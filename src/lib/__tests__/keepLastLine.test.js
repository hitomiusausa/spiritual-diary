import { describe, expect, it } from 'vitest';
import { keepLastLine, KEEP_TAIL_CHARS } from '../keepLastLine.js';

const text = (parts) => parts.map((p) => (typeof p === 'string' ? p : p.props.children)).join('');
const glued = (parts) => parts.filter((p) => typeof p !== 'string').map((p) => p.props.children);

describe('keepLastLine（最後の行に1文字だけ落とさない）', () => {
  it('文の終わりの数文字を1つのかたまりにし、文字は変えない', () => {
    const s = '今日は少しだけ、自分にやさしくしてみるのはどうかな。';
    const parts = keepLastLine(s);
    expect(text(parts)).toBe(s);
    expect(glued(parts)).toEqual([Array.from(s).slice(-KEEP_TAIL_CHARS).join('')]);
    expect(parts.at(-1).props.className).toBe('whitespace-nowrap');
  });
  it('改行ごとに、それぞれの行の終わりをくっつける', () => {
    const s = 'ひとつめの段落は、ここで終わります。\nふたつめの段落も、ここで終わります。';
    const parts = keepLastLine(s);
    expect(text(parts)).toBe(s);
    expect(glued(parts)).toEqual(['ります。', 'ります。']);
  });
  it('短い行・空・文字列以外はそのまま', () => {
    expect(keepLastLine('短い文。')).toEqual(['短い文。']);
    expect(keepLastLine('')).toBe('');
    expect(keepLastLine(null)).toBe(null);
  });
  it('end: false なら最後の行（あとに強調が続く文）はくっつけない', () => {
    const s = 'この文のあとに強調の言葉が続きます、';
    expect(glued(keepLastLine(s, { end: false }))).toEqual([]);
  });
  it('絵文字などの2単位の文字を割らない', () => {
    const s = 'あいうえおかきくけこさしす𠮷野家';
    expect(text(keepLastLine(s))).toBe(s);
    expect(glued(keepLastLine(s))).toEqual(['す𠮷野家']);
  });
});
