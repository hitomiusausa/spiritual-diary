'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import { WELCOME_FADE_MS, WELCOME_QUICK_MS, WELCOME_SHOW_MS } from '@/lib/welcome';

const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// 夜、最初に開いたときだけ出る「おかえりなさい」（D-59）。Kiri、言葉の順にふわっと出て、ゆっくり消えて記録の画面になる。
// 触れるとすぐ進む。paused（ロック画面が出ている）あいだは、下に敷いておくだけで時間も動きも進めない。
export default function WelcomeVeil({ paused = false, onStart, onDone }) {
  const [leaving, setLeaving] = useState(null); // null / 'slow' / 'quick'
  useEffect(() => { if (!paused) onStart(); }, [paused, onStart]);
  useEffect(() => {
    if (paused) return undefined;
    const fade = leaving === 'quick' ? WELCOME_QUICK_MS : WELCOME_FADE_MS;
    const timer = setTimeout(leaving ? onDone : () => setLeaving(reduceMotion() ? 'quick' : 'slow'), leaving ? fade : WELCOME_SHOW_MS);
    return () => clearTimeout(timer);
  }, [paused, leaving, onDone]);

  const state = leaving === 'quick' ? ' kiri-welcome-quick' : leaving ? ' kiri-welcome-leave' : '';
  return (
    <div className={`kiri-welcome kiri-shell${state}${paused ? ' kiri-welcome-paused' : ''}`} onClick={() => (leaving ? onDone() : setLeaving('quick'))} data-kiri-welcome>
      <div role="status" className="kiri-welcome-all">
        <Image src="/kiri-front.png" alt="" width={156} height={382} className="kiri-welcome-kiri h-[8.5rem] w-auto" priority />
        <div className="kiri-welcome-words">
          <p className="font-display text-[1.375rem] font-bold text-white tracking-[0.03em] mt-4">おかえりなさい。</p>
          <p className="kiri-voice text-kiri-fog mt-1">ここで、ひと息ついてね。</p>
        </div>
      </div>
    </div>
  );
}
