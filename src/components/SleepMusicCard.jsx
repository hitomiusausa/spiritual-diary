'use client';

import { useEffect, useState } from 'react';
import { Moon, Music, Play, Square } from 'lucide-react';
import { getSleepAudio } from '@/lib/sleepAudio';
import {
  SLEEP_MUSIC_NOTE, SLEEP_MUSIC_TITLE, SLEEP_PLAY_LABEL, SLEEP_STATUS_POLL_MS, SLEEP_STOP_LABEL, SLEEP_TIMER_LABEL,
  defaultSleepMinutes, sleepEndLine, sleepErrorMessage, sleepTimerOptions, sleepTrackOf, sleepTracks,
} from '@/lib/sleepMusic';

// 眠る前の音楽（D-47・設計書 60 C-7）。購読中だけ、結果画面（日記を書き終えた後）と設定に置く（出し分けは呼ぶ側の showSleepMusic）。
// 再生・タイマー・フェードはネイティブ側（KiriSleepAudio）。ここは選ぶ・流す・止める・状態を読むだけ。
// 色・枠は既存のトークンだけ（D-13・D-32）。ボタンは 44px 以上（min-h-11）。動きは流れているときの点（kiri-ember。reduced-motion で止まる）だけ。
// 購入機能のあるビルドにだけ入れる（SpiritualDiary 側で CHAT_UI_BUILD の内側に置く。Web 本番のバンドルから消える）。
export default function SleepMusicCard({ framed = true }) {
  const [audio] = useState(getSleepAudio);
  const [track, setTrack] = useState(() => sleepTracks()[0].id);
  const [minutes, setMinutes] = useState(defaultSleepMinutes);
  const [status, setStatus] = useState({ playing: false, track: null, minutes: null, endsAt: null });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // 開いたとき・前面に戻ったとき・20 秒おきに、ネイティブの状態を読み直す（タイマーで止まったことを拾う）。
  useEffect(() => {
    if (!audio.available) return undefined;
    let alive = true;
    const refresh = () => { audio.getStatus().then((next) => { if (alive) setStatus(next); }); };
    refresh();
    const timer = setInterval(() => { if (document.visibilityState === 'visible') refresh(); }, SLEEP_STATUS_POLL_MS);
    const onVisible = () => { if (document.visibilityState === 'visible') refresh(); };
    document.addEventListener('visibilitychange', onVisible);
    const unsubscribe = audio.subscribe((next) => { if (alive) setStatus(next); });
    return () => { alive = false; clearInterval(timer); document.removeEventListener('visibilitychange', onVisible); unsubscribe(); };
  }, [audio]);

  if (!audio.available) return null;

  const playing = status.playing;
  const playingTrack = playing ? sleepTrackOf(status.track) : null;

  const toggle = async () => {
    if (busy) return;
    setBusy(true);
    setError('');
    const result = playing ? await audio.stop() : await audio.play({ track, minutes });
    if (result.ok) setStatus(result.status);
    else setError(sleepErrorMessage(result.code));
    setBusy(false);
  };

  const choiceClass = (selected) => `min-h-11 rounded-lg border px-3 text-sm transition-colors disabled:opacity-60 ${
    selected ? 'border-kiri-gold/60 bg-kiri-gold/10 text-kiri-gold' : 'border-white/10 text-kiri-fog hover:bg-white/10'
  }`;

  return (
    <section
      aria-labelledby="kiri-sleep-title"
      data-kiri-sleep
      className={framed ? 'kiri-card-strong rounded-xl p-4 space-y-3' : 'space-y-3'}
    >
      <h3 id="kiri-sleep-title" className="flex items-center gap-2 font-display text-base font-bold text-kiri-gold">
        <Moon className="w-4 h-4 shrink-0" strokeWidth={1.6} aria-hidden="true" />{SLEEP_MUSIC_TITLE}
      </h3>

      <div role="group" aria-label="曲" className="grid gap-2">
        {sleepTracks().map((item) => {
          const selected = playing ? status.track === item.id : track === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={selected}
              disabled={playing || busy}
              onClick={() => setTrack(item.id)}
              className={`${choiceClass(selected)} flex items-center gap-2 text-left`}
            >
              <Music className="w-4 h-4 shrink-0" strokeWidth={1.6} aria-hidden="true" />
              <span className="min-w-0">{item.title}</span>
            </button>
          );
        })}
      </div>

      <div>
        <p id="kiri-sleep-timer" className="text-xs text-kiri-lilac-ink mb-1.5">{SLEEP_TIMER_LABEL}</p>
        <div role="group" aria-labelledby="kiri-sleep-timer" className="grid grid-cols-3 gap-2">
          {sleepTimerOptions().map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={(playing ? status.minutes : minutes) === option}
              disabled={playing || busy}
              onClick={() => setMinutes(option)}
              className={choiceClass((playing ? status.minutes : minutes) === option)}
            >
              {option}分
            </button>
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={toggle}
        disabled={busy}
        aria-busy={busy}
        className={playing
          ? 'w-full min-h-11 flex items-center justify-center gap-2 rounded-full border border-white/15 px-4 text-sm text-kiri-fog hover:bg-white/10 disabled:opacity-60'
          : 'w-full min-h-11 flex items-center justify-center gap-2 rounded-full bg-kiri-gold px-4 text-sm font-bold tracking-wider text-kiri-night hover:brightness-105 disabled:opacity-60'}
      >
        {playing
          ? <><Square className="w-4 h-4 shrink-0" strokeWidth={1.6} aria-hidden="true" />{SLEEP_STOP_LABEL}</>
          : <><Play className="w-4 h-4 shrink-0" strokeWidth={1.6} aria-hidden="true" />{SLEEP_PLAY_LABEL}</>}
      </button>

      <div role="status" className="space-y-1">
        {playing && playingTrack && (
          <p className="flex items-start gap-2 text-sm leading-relaxed text-kiri-fog">
            <span className="kiri-ember inline-block w-1.5 h-1.5 shrink-0 mt-[0.6em] rounded-full bg-kiri-gold" aria-hidden="true" />
            <span className="min-w-0">{playingTrack.title}　{sleepEndLine(status.endsAt)}</span>
          </p>
        )}
        {error && <p className="kiri-voice text-sm text-kiri-fog">{error}</p>}
      </div>
      <p className="text-xs leading-relaxed text-kiri-lilac-ink">{SLEEP_MUSIC_NOTE}</p>
    </section>
  );
}
