'use client';

import { useId, useRef, useState } from 'react';
import { HelpCircle } from 'lucide-react';
import { distanceLevel } from '@/lib/todayHints';
import { keepLastLine } from '@/lib/keepLastLine';

// 今日のヒント「4つの灯り」（D-54・案1）。
// 上に4つの「しるし」を横一列。押したものだけ、下の淡い塗りの中に値と Kiri の文が出る。
// 色の決まり（D-52）：色はしるしの絵の中だけ。値は白、項目名は薄紫、選んでいるしるしは金のふち。

export const HINT_KEYS = Object.freeze([
  Object.freeze({ key: 'color', label: '色' }),
  Object.freeze({ key: 'number', label: '数字' }),
  Object.freeze({ key: 'direction', label: '方角' }),
  Object.freeze({ key: 'distance', label: '距離感' }),
]);

// 方角 → 針の向き（北が上、時計回りの角度）。中央は針を出さない
export const DIRECTION_ANGLES = Object.freeze({ 北: 0, 北東: 45, 東: 90, 南東: 135, 南: 180, 南西: 225, 西: 270, 北西: 315 });

// 羅針の北の点の赤（低い彩度の夜色に合う、やわらかな赤）
export const NORTH_RED = '#e0786f';

// 距離感の段階（5＝いちばん近い）→ 2つの点のあいだ（viewBox 44 の中の長さ）
const DISTANCE_GAPS = Object.freeze({ 1: 22, 2: 16, 3: 11, 4: 6, 5: 2 });

// 色のしるし：その日の五行の色の丸（'bg-kiri-fire' → 火の色）。
// globals.css の @theme の五行の色と同じ値（SVG のグラデーションは CSS の変数を読めなかったので、値で持つ）
export const ELEMENT_COLORS = Object.freeze({ wood: '#8fbf9f', fire: '#d9a180', earth: '#d3b98a', metal: '#c9c4bd', water: '#94aed6' });
export function hintElementColor(bgColor) {
  const match = /^bg-kiri-(wood|fire|earth|metal|water)$/.exec(bgColor ?? '');
  return ELEMENT_COLORS[match ? match[1] : 'water'];
}

// 伝統色の日は、その色のカラーコードで塗る（D-55）。古い記録は五行の色
// 色を白・黒に寄せる（0〜1）。SVG のグラデーションは不透明な色だけで作る
// （半透明の白を重ねると、下の夜色が透けて灰色やベージュのしみに見えた。12-09）
function mixHex(hex, target, amount) {
  const from = hex.slice(1).match(/../g).map((part) => parseInt(part, 16));
  return `#${from.map((value) => Math.round(value + (target - value) * amount).toString(16).padStart(2, '0')).join('')}`;
}

function ColorGlyph({ bgColor, hex, id }) {
  const color = /^#[0-9a-fA-F]{6}$/.test(hex ?? '') ? hex : hintElementColor(bgColor);
  // ふちは なめらかな円（水彩のゆらぎのフィルターは、iPhone で縁がガタガタに見えたのでやめた。12-09）
  return (
    <svg viewBox="0 0 44 44" aria-hidden="true">
      <defs>
        <radialGradient id={`${id}-g`} cx="0.38" cy="0.34" r="0.75">
          <stop offset="0" stopColor={mixHex(color, 255, 0.28)} />
          <stop offset="0.55" stopColor={color} />
          <stop offset="1" stopColor={mixHex(color, 0, 0.12)} />
        </radialGradient>
      </defs>
      <circle cx="22" cy="22" r="12.5" fill={`url(#${id}-g)`} />
    </svg>
  );
}

function CompassGlyph({ direction }) {
  const angle = DIRECTION_ANGLES[direction];
  return (
    <svg viewBox="0 0 44 44" aria-hidden="true">
      {[0, 90, 180, 270].map((t) => (
        // 北だけ赤い点（どこが北か、ひと目でわかるように。D-54）
        <circle key={t} cx="22" cy="6.5" r={t ? 0.9 : 1.8} fill={t ? 'rgba(214, 203, 231, 0.5)' : NORTH_RED} transform={`rotate(${t} 22 22)`} />
      ))}
      {angle === undefined ? (
        <>
          <circle cx="22" cy="22" r="4" fill="#fff" />
          <circle cx="22" cy="22" r="8" fill="none" stroke="rgba(255, 255, 255, 0.5)" />
        </>
      ) : (
        <>
          <g transform={`rotate(${angle} 22 22)`}>
            <path d="M22 8 L26.5 22 L22 25 L17.5 22Z" fill="#fff" />
            <path d="M22 36 L25 22 L22 19.5 L19 22Z" fill="rgba(214, 203, 231, 0.3)" />
          </g>
          <circle cx="22" cy="22" r="1.8" fill="#20182b" />
        </>
      )}
    </svg>
  );
}

function DistanceGlyph({ value }) {
  const gap = DISTANCE_GAPS[distanceLevel(value)];
  return (
    <svg viewBox="0 0 44 44" aria-hidden="true">
      <line x1="8" y1="22" x2="36" y2="22" stroke="rgba(214, 203, 231, 0.3)" strokeDasharray="1.5 2.5" />
      <circle cx={22 - gap / 2 - 4} cy="22" r="4" fill="#fff" />
      <circle cx={22 + gap / 2 + 4} cy="22" r="4" fill="none" stroke="#fff" strokeWidth="1.3" />
    </svg>
  );
}

function Glyph({ hintKey, hint, id }) {
  return (
    <span className="kiri-hint-glyph" aria-hidden="true">
      {hintKey === 'color' && <ColorGlyph bgColor={hint.bgColor} hex={hint.hex} id={id} />}
      {hintKey === 'number' && <span className="kiri-hint-numeral font-display">{hint.value}</span>}
      {hintKey === 'direction' && <CompassGlyph direction={hint.value} />}
      {hintKey === 'distance' && <DistanceGlyph value={hint.value} />}
    </span>
  );
}

// 画面に出す値。方角の「中央」は「まんなか」と出す（記録の中身は「中央」のまま。D-55）
export function hintDisplayValue(key, hint) {
  if (key === 'direction' && hint?.value === '中央') return 'まんなか';
  return String(hint?.value ?? '');
}

// 色の札は「◯◯は、〜のこと。」（伝統色の意味）と、そのあとの文を段に分けて読みやすくする（D-55）
export function voiceParts(key, hint) {
  const text = String(hint?.message ?? '').split('\n')[0];
  const intro = `${hint?.value}は、${hint?.note}のこと。`;
  if (key === 'color' && hint?.note && text.startsWith(intro) && text.length > intro.length) return [intro, text.slice(intro.length)];
  return [text];
}

export default function HintLamps({ hints, onInfoClick }) {
  const [selected, setSelected] = useState(0);
  const tabRefs = useRef([]);
  const baseId = useId().replace(/:/g, '');
  const current = HINT_KEYS[selected];
  const hint = hints[current.key];

  // ←→ で灯りを移る（タブの作法）
  const onKeyDown = (event) => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = (selected + step + HINT_KEYS.length) % HINT_KEYS.length;
    setSelected(next);
    tabRefs.current[next]?.focus();
  };

  return (
    <div>
      <div className="kiri-dt-hint-grid grid grid-cols-4 gap-1.5" role="tablist" aria-label="今日のヒント" onKeyDown={onKeyDown}>
        {HINT_KEYS.map(({ key, label }, index) => (
          <button
            key={key}
            ref={(el) => { tabRefs.current[index] = el; }}
            type="button"
            role="tab"
            id={`${baseId}-tab-${key}`}
            aria-selected={index === selected}
            aria-controls={`${baseId}-panel`}
            aria-label={`${label}：${hintDisplayValue(key, hints[key])}`}
            tabIndex={index === selected ? 0 : -1}
            onClick={() => setSelected(index)}
            className="kiri-hint-lamp flex flex-col items-center gap-2 rounded-xl py-2 transition-colors"
          >
            <Glyph hintKey={key} hint={hints[key]} id={`${baseId}-${key}`} />
            <span className="kiri-hint-lamp-label text-xs text-kiri-lilac-ink tracking-[0.04em]">{label}</span>
          </button>
        ))}
      </div>

      <div
        key={current.key}
        id={`${baseId}-panel`}
        role="tabpanel"
        aria-labelledby={`${baseId}-tab-${current.key}`}
        className="kiri-hint-reading kiri-question-panel mt-3 rounded-xl p-4"
      >
        <div className="flex items-start gap-2">
          <div className="min-w-0">
            <p className="text-xs text-kiri-lilac-ink tracking-[0.08em]">{current.label}</p>
            <p className="kiri-hint-value font-display text-xl font-bold text-white tracking-[0.03em] leading-snug mt-0.5 mb-2">
              {hintDisplayValue(current.key, hint)}
              {hint.kana && <span className="kiri-hint-kana font-sans text-sm font-medium text-kiri-lilac-ink tracking-normal ml-0.5">（{hint.kana}）</span>}
            </p>
          </div>
          <button
            type="button"
            aria-label={`${current.label}の説明`}
            onClick={(event) => { event.currentTarget.focus(); onInfoClick(current.key); }}
            className="kiri-hit ml-auto mt-1 shrink-0 text-kiri-lilac-ink hover:text-kiri-gold transition-colors"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
        </div>
        {voiceParts(current.key, hint).map((part, index) => (
          <p key={index} className={`kiri-voice text-white${index ? ' mt-2' : ''}`}>{keepLastLine(part)}</p>
        ))}
      </div>
    </div>
  );
}
