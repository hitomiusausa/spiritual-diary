'use client';

import { ChevronRight, Moon } from 'lucide-react';
import { SLEEP_MUSIC_TITLE, sleepEntryView } from '@/lib/sleepMusic';
import { useSleepStatus } from '@/lib/useSleepStatus';

// Kiriのハミングの入口のボタン（D-61・2026-12-11 ひとみうさ。見比べ docs/plans/2026-12-11/result-length/round3.html の並A・
// round2.html の「動あ＋動い」）。結果画面（丸い Kiri の下）と設定に置き、押すと静かな画面（HummingScreen）がひらく。
// 高さ 48px・曲名は出さない。流れているあいだは、月がゆっくり息をする（7 秒）＋ボタンの中を灯りがごく薄く漂う。
// 動きと濃さは globals.css の「Kiriのハミングの入口（D-61）」のブロック。reduced-motion では止めて金の小さな点を残す。
// 購入機能のあるビルドにだけ入れる（SpiritualDiary 側で CHAT_UI_BUILD の内側に置く。Web 本番のバンドルから消える）。
export default function HummingEntry({ onOpen }) {
  const { audio, status } = useSleepStatus();
  if (!audio.available) return null;
  const view = sleepEntryView(status.playing);
  return (
    <button
      type="button"
      data-kiri-hum-entry
      data-playing={view.playing ? 'true' : 'false'}
      aria-label={view.ariaLabel}
      onClick={(event) => { event.currentTarget.focus(); onOpen(); }}
      className="kiri-hum-entry relative w-full min-h-12 flex items-center gap-2 overflow-hidden rounded-xl pl-4 pr-3 text-left"
    >
      <span className="kiri-hum-entry-glow" aria-hidden="true">
        <i className="bg-kiri-lilac" />
        <i className="bg-kiri-gold" />
        <i className="bg-kiri-rain" />
      </span>
      <span className="kiri-hum-entry-moon relative inline-flex shrink-0 text-kiri-gold" aria-hidden="true">
        <Moon className="relative w-4 h-4" strokeWidth={1.6} />
      </span>
      <span className="relative whitespace-nowrap font-display text-base font-bold text-kiri-gold">{SLEEP_MUSIC_TITLE}</span>
      <span className="flex-1" aria-hidden="true" />
      <span className="kiri-hum-entry-dot relative" aria-hidden="true" />
      <ChevronRight className="relative w-4 h-4 shrink-0 text-kiri-lilac-ink" aria-hidden="true" />
    </button>
  );
}
