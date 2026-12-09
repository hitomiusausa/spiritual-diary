'use client';

// 今日の気分を選ぶ所（D-51・ひとみうさ 2026-12-09。見本は docs/plans/2026-12-09/mood-pick/index.html）。
// - 開いたときは何も選ばれていない。12 個は画面のまんなかより少し上に置く（.kiri-mood-stage）
// - 選ぶと、そのアイコンだけがすーっと上へ動き（約 1.1 秒）、その間にほかの 11 個と見出しがふわっと消える（約 0.8 秒）
// - 止まったら見出し「今日の気分」・気分の名前・「気分を選びなおす」が出て、親の「記録する」がゆっくり上がってくる
// - 止まったあと、アイコン・輪・名前がふんわり明滅する（.kiri-mood-breathe。始まりは止まったときの見た目と同じ）
// - 視差効果を減らす設定では動かさず、明滅もしない
// 動きは画面の外に重ねた分身（position: fixed）で行う。React の画面は選んだ時点で切り替え、本物の輪は分身が着くまで隠す。
import { useLayoutEffect, useRef, useState } from 'react';
import { MOODS, findMood } from '@/lib/moods';

// 動きの長さ（ms）。見本で決めた値（ひとみうさ 2026-12-09）。
const MOOD_FLIGHT_MS = 1100;
const MOOD_FADE_MS = 800;
const MOOD_TITLE_FADE_MS = 450;
const MOOD_REVEAL_MS = 700;
const MOOD_BREATHE_DELAY_MS = 600;
const MOOD_FLIGHT_EASING = 'cubic-bezier(.45,.05,.25,1)';
const MOOD_FADE_EASING = 'cubic-bezier(.4,0,.6,1)';

const reducedMotion = () => typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
const center = (rect) => ({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });

// 画面の上に重ねる分身（触れない・読み上げない）。
function overlayClone(node, rect, zIndex) {
  const clone = node.cloneNode(true);
  clone.removeAttribute('id');
  clone.setAttribute('aria-hidden', 'true');
  clone.removeAttribute('role');
  clone.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
  clone.querySelectorAll('button').forEach((el) => { el.tabIndex = -1; });
  Object.assign(clone.style, {
    position: 'fixed', left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`,
    margin: '0', pointerEvents: 'none', zIndex: String(zIndex),
  });
  document.body.appendChild(clone);
  return clone;
}

// onPick(value, { animated }): animated のときは、親は「記録する」を隠しておき、onLand で出す（欄の ref はこの部品の後に付くため、ここでは隠せない）。
export default function MoodPicker({ value, choosing, onPick, onChoose, onLand, renderIcon }) {
  const picked = Boolean(value) && !choosing;
  const gridRef = useRef(null);
  const titleRef = useRef(null);
  const ringRef = useRef(null);
  const labelRef = useRef(null);
  const againRef = useRef(null);
  const flight = useRef(null);
  const [breathing, setBreathing] = useState(true);

  const pick = (mood, button) => {
    if (flight.current) return;
    if (!reducedMotion() && gridRef.current && titleRef.current) {
      const icon = button.querySelector('svg');
      const from = (icon || button).getBoundingClientRect();
      // ほかの 11 個（選んだ所は空ける）と見出しの分身を、もとの場所でふわっと消す
      const ghost = overlayClone(gridRef.current, gridRef.current.getBoundingClientRect(), 40);
      ghost.querySelectorAll('button').forEach((el) => { if (el.dataset.mood === mood.value) el.style.visibility = 'hidden'; });
      ghost.animate(
        [{ opacity: 1, transform: 'none', filter: 'none' }, { opacity: 0, transform: 'scale(.94)', filter: 'blur(2px)' }],
        { duration: MOOD_FADE_MS, easing: MOOD_FADE_EASING, fill: 'forwards' },
      ).finished.then(() => ghost.remove(), () => ghost.remove());
      const title = overlayClone(titleRef.current, titleRef.current.getBoundingClientRect(), 40);
      title.animate([{ opacity: 1 }, { opacity: 0 }], { duration: MOOD_TITLE_FADE_MS, easing: 'ease', fill: 'forwards' })
        .finished.then(() => title.remove(), () => title.remove());
      flight.current = { from };
      setBreathing(false);
      onPick(mood.value, { animated: true });
      return;
    }
    onPick(mood.value, { animated: false });
  };

  // 画面が「選んだあと」に切り替わった直後（描画の前）に、本物の輪の場所を測って分身を飛ばす
  useLayoutEffect(() => {
    const current = flight.current;
    if (!current || !picked || !ringRef.current) return undefined;
    const ring = ringRef.current;
    const to = ring.getBoundingClientRect();
    const iconTo = ring.querySelector('svg')?.getBoundingClientRect() || to;
    const from = center(current.from);
    const land = center(to);
    const scale = current.from.width / iconTo.width;
    const fadeIns = [titleRef.current, labelRef.current, againRef.current].filter(Boolean);
    fadeIns.forEach((el) => { el.style.opacity = '0'; });
    // 分身は本物を隠す前に作る（後だと隠した状態まで写して、分身も見えなくなる）
    const flyer = overlayClone(ring, to, 41);
    flyer.style.height = `${to.height}px`;
    ring.style.visibility = 'hidden';
    let done = false;
    const land_ = () => {
      if (done) return;
      done = true;
      flyer.remove();
      ring.style.visibility = '';
      fadeIns.forEach((el) => { el.style.opacity = ''; });
      flight.current = null;
      titleRef.current?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500 });
      labelRef.current?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500 });
      againRef.current?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: 100, fill: 'backwards' });
      onLand?.({ duration: MOOD_REVEAL_MS, delay: 100, easing: 'cubic-bezier(.25,.1,.25,1)' });
      window.setTimeout(() => setBreathing(true), MOOD_BREATHE_DELAY_MS);
      // 押したボタンは消えたので、読み上げとキーボードの位置を選んだ気分の輪へ（スクロールさせない）
      ring.focus({ preventScroll: true });
    };
    flyer.animate(
      [
        { transform: `translate(${from.x - land.x}px, ${from.y - land.y}px) scale(${scale})`, boxShadow: '0 0 0 0 rgba(232,201,142,0)', background: 'transparent', offset: 0 },
        { boxShadow: '0 0 0 1px rgba(232,201,142,.15)', offset: 0.55 },
        { transform: 'none' },
      ],
      { duration: MOOD_FLIGHT_MS, easing: MOOD_FLIGHT_EASING },
    ).finished.then(land_, land_);
    return () => { if (!done) land_(); };
  }, [picked, value, onLand]);

  // 選びなおすときは、いま選んでいる気分のボタンへ読み上げとキーボードの位置を移す
  const wasPicked = useRef(picked);
  useLayoutEffect(() => {
    if (wasPicked.current && !picked) gridRef.current?.querySelector(`[data-mood="${value}"]`)?.focus({ preventScroll: true });
    wasPicked.current = picked;
  }, [picked, value]);

  const choose = () => {
    setBreathing(false);
    onChoose();
  };

  if (picked) {
    const mood = findMood(value);
    return (
      <div className={`flex flex-col items-center gap-1 pt-1${breathing ? ' kiri-mood-breathe' : ''}`}>
        <p ref={titleRef} className="text-white text-sm font-medium">今日の気分</p>
        <button
          ref={ringRef}
          type="button"
          onClick={choose}
          aria-label={`今日の気分: ${mood?.label || ''}。気分を選びなおす`}
          className="kiri-mood-ring w-[72px] h-[72px] rounded-full flex items-center justify-center text-kiri-gold"
        >
          {renderIcon(value, 'w-[34px] h-[34px]')}
        </button>
        {/* 気分の名前はまんなか、「気分を選びなおす」は同じ行の右はし（縦を詰めて、下の「Kiriに読み解いてもらう」まで見えやすく。ひとみうさ 2026-12-09） */}
        <div className="kiri-mood-label-row relative w-full flex items-center justify-center min-h-[44px]">
          <span ref={labelRef} className="kiri-mood-label text-[0.95rem] font-bold text-kiri-gold" aria-hidden="true">{mood?.label}</span>
          <button
            ref={againRef}
            type="button"
            onClick={choose}
            className="kiri-mood-again absolute right-0 top-1/2 -translate-y-1/2 min-h-[44px] px-2 text-xs text-kiri-lilac-ink underline underline-offset-4 hover:text-white transition-colors"
          >
            気分を選びなおす
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="kiri-mood-stage">
      <p ref={titleRef} className="block text-white text-[0.95rem] mb-3 font-medium text-center">今日の気分を選んでください</p>
      <div ref={gridRef} className="grid grid-cols-4 sm:grid-cols-6 gap-2" role="group" aria-label="今日の気分">
        {MOODS.map((mood) => (
          <button
            key={mood.value}
            type="button"
            data-mood={mood.value}
            aria-label={`気分: ${mood.label}`}
            aria-pressed={value === mood.value}
            onClick={(event) => pick(mood, event.currentTarget)}
            className={`flex flex-col items-center gap-1 py-2.5 rounded-xl transition-colors text-kiri-fog ${value === mood.value ? 'bg-kiri-lilac/25 text-kiri-gold ring-1 ring-kiri-gold/70' : 'bg-white/[0.055] hover:bg-white/20'}`}
          >
            {renderIcon(mood.value, 'w-7 h-7')}
            <span className="text-[0.8125rem] leading-none">{mood.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
