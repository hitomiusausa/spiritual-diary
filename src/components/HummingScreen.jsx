'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, Music, Play, Square } from 'lucide-react';
import ModalFrame from '@/components/ModalFrame';
import { getStorage } from '@/lib/storage';
import {
  SLEEP_BACK_LABEL, SLEEP_CHOICES_HINT, SLEEP_CHOICES_TOGGLE_LABEL, SLEEP_GLOW_EDGE, SLEEP_GLOW_IDLE_HEIGHT_PX, SLEEP_GLOW_IDLE_SCALE,
  SLEEP_GLOW_PLAYING_HEIGHT_PX, SLEEP_GLOW_PLAYING_SCALE, SLEEP_MUSIC_NOTE, SLEEP_MUSIC_TITLE, SLEEP_PLAY_LABEL, SLEEP_PLAYING_CHOICES_NOTE,
  SLEEP_PLAYING_LINE, SLEEP_REPEAT_LABEL, SLEEP_REVEAL_MS, SLEEP_STOP_LABEL, SLEEP_TIMER_LABEL,
  defaultSleepMinutes, defaultSleepRepeat, loadSleepRepeat, saveSleepRepeat, sleepErrorMessage, sleepGlowOrbs, sleepMusicLeadLines,
  sleepRepeatOptions, sleepTimerOptions, sleepTrackOf, sleepTracks,
} from '@/lib/sleepMusic';
import { useSleepStatus } from '@/lib/useSleepStatus';

// 灯りの窓（設計書 60 C-追補-5・70-fable-ruling 裁定 2-2。D-61 で大きい窓に）。丸の値は sleepGlowOrbs（窓が出たときに 1 回だけ決める）。
// 動きは CSS（kiri-wander の transform ＋ kiri-breathe の opacity）だけ。毎フレームの JS はない。画面を起こしたままにしない（Wake Lock は使わない）。
function HummingGlow({ scale, height, dim = false }) {
  const [orbs] = useState(() => sleepGlowOrbs(Math.random, { scale, dim }));
  return (
    <div
      data-kiri-hum-glow
      data-edge={SLEEP_GLOW_EDGE}
      aria-hidden="true"
      style={{ height }}
      className={`relative w-full overflow-hidden rounded-lg ${SLEEP_GLOW_EDGE === 'fade' ? 'kiri-hum-fade kiri-hum-fade-wide' : 'border border-white/5'}`}
    >
      {orbs.map((orb) => <div key={orb.key} className={`kiri-hum-orb ${orb.color}`} style={orb.style} />)}
    </div>
  );
}

// Kiriのハミングの静かな画面（D-61・2026-12-11 ひとみうさ。見比べ docs/plans/2026-12-11/result-length/index.html の Q3 b・c）。
// 結果画面・設定の入口のボタン（HummingEntry）から開く全画面。夜色の地・左上に「戻る」・まん中上に見出し。
// 流す前: 説明（文ごとに改行）→ 灯りの窓（弱め）→ 曲・おやすみタイマー・くり返し → 流す → 注記。
// 流れているとき: 選ぶ部分はしまい、灯り（大きい窓）・曲名・止まる 1 行・止めるだけ。灯りの窓（ボタン）にふれると選ぶ部分が
// 下から出る（今と同じく、流れているあいだは押せない）。もう一度ふれるとしまう。
// 「戻る」・Escape で閉じても音は鳴りつづける（ネイティブ側。ここは選ぶ・流す・止める・状態を読むだけ）。
// 重なり: ModalFrame（dialog の最上位）。設定の上から開いても、閉じるとフォーカスは押した入口のボタンへ戻る。ロック中は ModalFrame が閉じて保留する。
// 色・枠は既存のトークンだけ（D-13・D-32）。押せるものは 44px 以上。購入機能のあるビルドにだけ入れる（CHAT_UI_BUILD の内側）。
export default function HummingScreen({ onClose }) {
  const { audio, status, setStatus } = useSleepStatus();
  const [track, setTrack] = useState(() => sleepTracks()[0].id);
  const [minutes, setMinutes] = useState(defaultSleepMinutes);
  // くり返しの選択は端末に覚える（D-22・C-追補-2）。初期化前などで読めないときは既定。
  const [repeat, setRepeat] = useState(() => {
    try { return loadSleepRepeat(getStorage()); } catch { return defaultSleepRepeat(); }
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  // 流れているときに選ぶ部分を出しているか
  const [expanded, setExpanded] = useState(false);
  const toggleRef = useRef(null);

  const playing = status.playing;
  // 止めたあと、灯りと曲名が消え終わるまで（SLEEP_REVEAL_MS）流れているときの形を残す。曲名も最後のものを残す
  const [lingering, setLingering] = useState(false);
  const [wasPlaying, setWasPlaying] = useState(playing);
  const [lastTrackId, setLastTrackId] = useState(status.track);
  if (wasPlaying !== playing) {
    setWasPlaying(playing);
    setLingering(!playing);
    if (!playing) setExpanded(false);
  }
  if (status.track && status.track !== lastTrackId) setLastTrackId(status.track);
  useEffect(() => {
    if (!lingering) return undefined;
    const timer = setTimeout(() => setLingering(false), SLEEP_REVEAL_MS);
    return () => clearTimeout(timer);
  }, [lingering]);

  const shown = playing || lingering;
  // 流す前⇔流れているときで形が入れかわると、押したボタンが消えてフォーカスが外れる。そのときは新しい形の「流す／止める」へ
  // （返事待ちのあいだは新しいボタンが disabled で受け取れないので、busy が解けたときにもう一度確かめる）
  useEffect(() => {
    const active = document.activeElement;
    if (!busy && (!active || active === document.body || active.tagName === 'DIALOG')) toggleRef.current?.focus({ preventScroll: true });
  }, [shown, busy]);

  if (!audio.available) return null;

  const toggle = async () => {
    if (busy) return;
    setBusy(true);
    setError('');
    const result = playing ? await audio.stop() : await audio.play({ track, minutes, repeat });
    if (result.ok) setStatus(result.status);
    else setError(sleepErrorMessage(result.code));
    setBusy(false);
  };

  const chooseRepeat = (next) => {
    setRepeat(next);
    try { saveSleepRepeat(getStorage(), next); } catch { /* 覚えられなくても、この場の選択は効く */ }
  };
  const shownRepeat = playing && status.repeat ? status.repeat : repeat;

  const choiceClass = (selected) => `min-h-11 rounded-lg border px-3 text-sm transition-[color,background-color,border-color,opacity] duration-500 ease-out motion-reduce:transition-none disabled:opacity-60 ${
    selected ? 'border-kiri-gold/60 bg-kiri-gold/10 text-kiri-gold' : 'border-white/10 text-kiri-fog hover:bg-white/10'
  }`;

  // 曲・おやすみタイマー・くり返し。流れているあいだ（disabled）は今と同じく押せない見た目で、流れている曲・分・くり返しを示す
  const renderChoices = (disabled) => (
    <div className="space-y-3">
      <div role="group" aria-label="曲" className="grid gap-2">
        {sleepTracks().map((item) => {
          const selected = playing ? status.track === item.id : track === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={selected}
              disabled={disabled}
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
        <p className="text-xs text-kiri-lilac-ink mb-2">{SLEEP_TIMER_LABEL}</p>
        <div role="group" aria-label={SLEEP_TIMER_LABEL} className="grid grid-cols-3 gap-2">
          {sleepTimerOptions().map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={(playing ? status.minutes : minutes) === option}
              disabled={disabled}
              onClick={() => setMinutes(option)}
              className={choiceClass((playing ? status.minutes : minutes) === option)}
            >
              {option}分
            </button>
          ))}
        </div>
      </div>
      <div>
        <p className="text-xs text-kiri-lilac-ink mb-2">{SLEEP_REPEAT_LABEL}</p>
        <div role="group" aria-label={SLEEP_REPEAT_LABEL} className="grid grid-cols-2 gap-2">
          {sleepRepeatOptions().map((option) => (
            <button
              key={option.id}
              type="button"
              aria-pressed={shownRepeat === option.id}
              disabled={disabled}
              onClick={() => chooseRepeat(option.id)}
              className={choiceClass(shownRepeat === option.id)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  // 流す⇔止めるは、色と枠をゆっくり入れ替える（押した直後の返事待ちでは薄くしない＝ちらつかせない）
  const renderToggle = (wide, ref = undefined) => (
    <button
      ref={ref}
      type="button"
      onClick={toggle}
      disabled={busy}
      aria-busy={busy}
      className={`${wide ? 'w-full' : 'min-w-[180px]'} min-h-11 inline-flex items-center justify-center gap-2 rounded-full border px-5 text-sm tracking-wider transition-[color,background-color,border-color] duration-700 ease-out motion-reduce:transition-none ${playing
        ? 'border-white/15 bg-transparent text-kiri-fog hover:bg-white/10'
        : 'border-kiri-gold bg-kiri-gold font-bold text-kiri-night hover:brightness-105'}`}
    >
      {playing
        ? <><Square className="w-4 h-4 shrink-0" strokeWidth={1.6} aria-hidden="true" />{SLEEP_STOP_LABEL}</>
        : <><Play className="w-4 h-4 shrink-0" strokeWidth={1.6} aria-hidden="true" />{SLEEP_PLAY_LABEL}</>}
    </button>
  );

  const errorLine = <div role="status">{error && <p className="kiri-voice mt-3 text-sm text-kiri-fog">{error}</p>}</div>;

  return (
    <ModalFrame
      onClose={onClose}
      aria-labelledby="kiri-hum-screen-title"
      initialFocus="[data-kiri-hum-back]"
      data-kiri-hum-screen
      className="kiri-shell fixed inset-0 z-[60] overflow-y-auto overscroll-contain p-0"
    >
      <div className="relative mx-auto flex min-h-full w-full max-w-md flex-col px-4 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
        <div className="relative flex h-13 shrink-0 items-center justify-center">
          <button
            type="button"
            data-kiri-hum-back
            className="min-h-11 min-w-11 absolute left-0 top-1 -ml-1.5 inline-flex items-center gap-0.5 rounded-lg px-1.5 text-sm text-kiri-lilac-ink hover:text-white"
            onClick={onClose}
          >
            <ChevronLeft className="w-5 h-5 shrink-0" aria-hidden="true" />{SLEEP_BACK_LABEL}
          </button>
          <h2 id="kiri-hum-screen-title" className="font-display text-base font-bold text-kiri-gold">{SLEEP_MUSIC_TITLE}</h2>
        </div>

        {shown ? (
          <>
            <div className={`kiri-rise flex flex-1 flex-col items-center justify-center pb-10 text-center transition-opacity duration-500 motion-reduce:transition-none ${expanded ? 'opacity-35' : ''}`}>
              {/* 灯りの窓がふれる所。キーボード・VoiceOver でも同じ操作ができるようボタンにする */}
              <button
                type="button"
                aria-expanded={expanded}
                aria-controls="kiri-hum-sheet"
                aria-label={SLEEP_CHOICES_TOGGLE_LABEL}
                onClick={() => setExpanded((open) => !open)}
                className={`kiri-hum-glow-toggle block w-full rounded-lg ${playing ? '' : 'kiri-hum-fading'}`}
              >
                <HummingGlow scale={SLEEP_GLOW_PLAYING_SCALE} height={SLEEP_GLOW_PLAYING_HEIGHT_PX} />
              </button>
              <div role="status" className="w-full">
                <div className="kiri-hum-reveal" data-open={playing ? 'true' : 'false'} aria-hidden={!playing}>
                  <div>
                    <p className="mt-2 font-display text-lg font-semibold tracking-wider text-white">{sleepTrackOf(lastTrackId)?.title}</p>
                    <p className="mt-1 inline-flex items-start gap-2 text-sm leading-relaxed text-kiri-fog">
                      <span className="kiri-ember inline-block w-1.5 h-1.5 shrink-0 mt-[0.6em] rounded-full bg-kiri-gold" aria-hidden="true" />
                      <span className="min-w-0">{SLEEP_PLAYING_LINE}</span>
                    </p>
                  </div>
                </div>
              </div>
              <div className="mt-6">{renderToggle(false, toggleRef)}</div>
              {errorLine}
            </div>
            <p aria-hidden="true" className={`pb-4 text-center text-xs text-kiri-lilac-ink/70 transition-opacity duration-500 motion-reduce:transition-none ${expanded || !playing ? 'opacity-0' : ''}`}>{SLEEP_CHOICES_HINT}</p>
            <div id="kiri-hum-sheet" className="kiri-hum-sheet" data-open={expanded ? 'true' : 'false'} inert={!expanded} aria-hidden={!expanded}>
              {renderChoices(true)}
              <div className="mt-4">{renderToggle(true)}</div>
              <p className="mt-3 text-xs leading-relaxed text-kiri-lilac-ink">{SLEEP_PLAYING_CHOICES_NOTE}</p>
            </div>
          </>
        ) : (
          <div className="kiri-rise pb-6">
            <p className="mt-1 text-center text-sm leading-relaxed text-kiri-fog">
              {sleepMusicLeadLines().map((line) => <span key={line} className="block">{line}</span>)}
            </p>
            <div className="mt-4">
              <HummingGlow scale={SLEEP_GLOW_IDLE_SCALE} height={SLEEP_GLOW_IDLE_HEIGHT_PX} dim />
            </div>
            <div className="mt-4">{renderChoices(busy)}</div>
            <div className="mt-4">{renderToggle(true, toggleRef)}</div>
            {errorLine}
            <p className="mt-3 text-xs leading-relaxed text-kiri-lilac-ink">{SLEEP_MUSIC_NOTE}</p>
          </div>
        )}
      </div>
    </ModalFrame>
  );
}
