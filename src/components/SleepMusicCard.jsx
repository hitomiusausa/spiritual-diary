'use client';

import { useEffect, useState } from 'react';
import { Moon, Music, Play, Square } from 'lucide-react';
import { getSleepAudio } from '@/lib/sleepAudio';
import { getStorage } from '@/lib/storage';
import {
  SLEEP_GLOW_EDGE, SLEEP_MUSIC_LEAD, SLEEP_MUSIC_NOTE, SLEEP_MUSIC_TITLE, SLEEP_PLAY_LABEL, SLEEP_PLAYING_LINE, SLEEP_REPEAT_LABEL, SLEEP_STATUS_POLL_MS, SLEEP_STOP_LABEL, SLEEP_TIMER_LABEL,
  defaultSleepMinutes, defaultSleepRepeat, loadSleepRepeat, saveSleepRepeat, sleepErrorMessage, sleepRepeatOptions,
  sleepGlowOrbs, sleepTimerOptions, sleepTracks,
} from '@/lib/sleepMusic';

// 再生中の灯り（設計書 60 C-追補-5・70-fable-ruling 裁定 2-2）。丸の値は sleepMusic.js の sleepGlowOrbs（窓が出たときに 1 回だけ決める）。
// 動きは CSS（kiri-wander の transform ＋ kiri-breathe の opacity）だけ。毎フレームの JS はない。画面を起こしたままにしない（Wake Lock は使わない）。
// 灯りの窓と再生中の行を出し入れする長さ（ミリ秒）。globals.css の .kiri-hum-reveal と合わせる。
const SLEEP_REVEAL_MS = 900;

function HummingGlow() {
  const [orbs] = useState(() => sleepGlowOrbs());
  return (
    <div
      data-kiri-hum-glow
      data-edge={SLEEP_GLOW_EDGE}
      aria-hidden="true"
      className={`relative h-28 overflow-hidden rounded-lg ${SLEEP_GLOW_EDGE === 'fade' ? 'kiri-hum-fade' : 'border border-white/5'}`}
    >
      {orbs.map((orb) => <div key={orb.key} className={`kiri-hum-orb ${orb.color}`} style={orb.style} />)}
    </div>
  );
}

// Kiriのハミング（旧名「眠る前の音楽」。D-47・設計書 60 C-7・C-追補）。購読中だけ、結果画面（日記を書き終えた後）と設定に置く（出し分けは呼ぶ側の showSleepMusic）。
// 再生・タイマー・フェードはネイティブ側（KiriSleepAudio）。ここは選ぶ・流す・止める・状態を読むだけ。
// 色・枠は既存のトークンだけ（D-13・D-32）。ボタンは 44px 以上（min-h-11）。動きは流れているときの点（kiri-ember）と、流れているときだけ出る灯りの窓（HummingGlow）。どちらも reduced-motion で止まる。
// 購入機能のあるビルドにだけ入れる（SpiritualDiary 側で CHAT_UI_BUILD の内側に置く。Web 本番のバンドルから消える）。
export default function SleepMusicCard({ framed = true }) {
  const [audio] = useState(getSleepAudio);
  const [track, setTrack] = useState(() => sleepTracks()[0].id);
  const [minutes, setMinutes] = useState(defaultSleepMinutes);
  // くり返しの選択は端末に覚える（D-22・C-追補-2）。初期化前などで読めないときは既定。
  const [repeat, setRepeat] = useState(() => {
    try { return loadSleepRepeat(getStorage()); } catch { return defaultSleepRepeat(); }
  });
  const [status, setStatus] = useState({ playing: false, track: null, minutes: null, repeat: null, endsAt: null });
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

  // 止めたあと、灯りが消え終わるまで中身を残す（SLEEP_REVEAL_MS は globals.css の .kiri-hum-reveal と同じ長さ）
  const [lingering, setLingering] = useState(false);
  const [wasPlaying, setWasPlaying] = useState(status.playing);
  if (wasPlaying !== status.playing) {
    setWasPlaying(status.playing);
    setLingering(!status.playing);
  }
  useEffect(() => {
    if (!lingering) return undefined;
    const timer = setTimeout(() => setLingering(false), SLEEP_REVEAL_MS);
    return () => clearTimeout(timer);
  }, [lingering]);

  if (!audio.available) return null;

  const playing = status.playing;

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

  return (
    <section
      aria-labelledby="kiri-sleep-title"
      data-kiri-sleep
      className={framed ? 'kiri-card-strong rounded-xl p-4 space-y-3' : 'space-y-3'}
    >
      <h3 id="kiri-sleep-title" className="flex items-center gap-2 font-display text-base font-bold text-kiri-gold">
        <Moon className="w-4 h-4 shrink-0" strokeWidth={1.6} aria-hidden="true" />{SLEEP_MUSIC_TITLE}
      </h3>
      {SLEEP_MUSIC_LEAD && <p className="-mt-1 text-sm leading-relaxed text-kiri-fog">{SLEEP_MUSIC_LEAD}</p>}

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
        <p id="kiri-sleep-timer" className="text-xs text-kiri-lilac-ink mb-2">{SLEEP_TIMER_LABEL}</p>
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

      <div>
        <p id="kiri-sleep-repeat" className="text-xs text-kiri-lilac-ink mb-2">{SLEEP_REPEAT_LABEL}</p>
        <div role="group" aria-labelledby="kiri-sleep-repeat" className="grid grid-cols-2 gap-2">
          {sleepRepeatOptions().map((option) => (
            <button
              key={option.id}
              type="button"
              aria-pressed={shownRepeat === option.id}
              disabled={playing || busy}
              onClick={() => chooseRepeat(option.id)}
              className={choiceClass(shownRepeat === option.id)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={toggle}
        disabled={busy}
        aria-busy={busy}
        // 流す⇔止めるは、色と枠をゆっくり入れ替える（押した直後の返事待ちでは薄くしない＝ちらつかせない）
        className={`w-full min-h-11 flex items-center justify-center gap-2 rounded-full border px-4 text-sm tracking-wider transition-[color,background-color,border-color] duration-700 ease-out motion-reduce:transition-none ${playing
          ? 'border-white/15 bg-transparent text-kiri-fog hover:bg-white/10'
          : 'border-kiri-gold bg-kiri-gold font-bold text-kiri-night hover:brightness-105'}`}
      >
        {playing
          ? <><Square className="w-4 h-4 shrink-0" strokeWidth={1.6} aria-hidden="true" />{SLEEP_STOP_LABEL}</>
          : <><Play className="w-4 h-4 shrink-0" strokeWidth={1.6} aria-hidden="true" />{SLEEP_PLAY_LABEL}</>}
      </button>

      {/* 灯りの窓と「流れています」の行は、高さと濃さをゆっくり変えて出し入れする（kiri-hum-reveal）。止めたあとも消え終わるまで残す */}
      <div role="status" className="space-y-1">
        <div className="kiri-hum-reveal" data-open={playing ? 'true' : 'false'} aria-hidden={!playing}>
          <div>
            {(playing || lingering) && (
              <div className="space-y-3">
                <HummingGlow />
                <p className="flex items-start gap-2 text-sm leading-relaxed text-kiri-fog">
                  <span className="kiri-ember inline-block w-1.5 h-1.5 shrink-0 mt-[0.6em] rounded-full bg-kiri-gold" aria-hidden="true" />
                  <span className="min-w-0">{SLEEP_PLAYING_LINE}</span>
                </p>
              </div>
            )}
          </div>
        </div>
        {error && <p className="kiri-voice text-sm text-kiri-fog">{error}</p>}
      </div>
      <p className="text-xs leading-relaxed text-kiri-lilac-ink">{SLEEP_MUSIC_NOTE}</p>
    </section>
  );
}
