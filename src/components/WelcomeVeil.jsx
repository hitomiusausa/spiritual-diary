'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import { WELCOME_FADE_MS, WELCOME_SHOW_MS } from '@/lib/welcome';

// 夜、最初に開いたときだけ出る「おかえりなさい」（D-59）。2 秒ほどでふわっと消えて記録の画面になる。触れるとすぐ進む。
export default function WelcomeVeil({ onDone }) {
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    const timer = setTimeout(leaving ? onDone : () => setLeaving(true), leaving ? WELCOME_FADE_MS : WELCOME_SHOW_MS);
    return () => clearTimeout(timer);
  }, [leaving, onDone]);

  return (
    <div className={`kiri-welcome kiri-shell${leaving ? ' kiri-welcome-leave' : ''}`} onClick={() => setLeaving(true)} data-kiri-welcome>
      <div role="status" className="kiri-welcome-words">
        <Image src="/kiri-side.png" alt="" width={112} height={112} className="kiri-side w-28 h-28 rounded-full" priority />
        <p className="font-display text-[1.375rem] font-bold text-white tracking-[0.03em] mt-4">おかえりなさい。</p>
        <p className="kiri-voice text-kiri-fog mt-1">ここで、ひと息ついてね。</p>
      </div>
    </div>
  );
}
