'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import { ChevronDown, HelpCircle, History, Moon, Phone, Settings } from 'lucide-react';
import HintLamps from '@/components/HintLamps';
import SupportCard from '@/components/SupportCard';
import { getDayDescription } from '@/lib/todayHints';
import { deviceTimeZone } from '@/lib/localTime';
import { kiriDayKey, dayPart } from '@/lib/kiriDay';

// 朝の「今日のささやき」（D-59）。基本情報と日付だけで、端末の中で作る（AI もサーバーも使わない）。
// 色は「夜明け」。この画面の中だけ、globals.css の .kiri-dawn の変数で替える。

// 「12月11日 金曜日」
export function whisperDateLabel(dayKey) {
  const date = new Date(`${dayKey}T12:00:00Z`);
  const format = (options) => new Intl.DateTimeFormat('ja-JP', { timeZone: 'UTC', ...options }).format(date);
  return `${format({ month: 'long', day: 'numeric' })} ${format({ weekday: 'long' })}`;
}

function DetailCard({ title, onInfo, children }) {
  return (
    <section className="kiri-dawn-card rounded-xl p-4">
      <div className="flex items-center gap-2 mb-2">
        <h2 className="font-display text-base font-bold">{title}</h2>
        {onInfo && (
          <button type="button" aria-label={`${title}の説明`} onClick={(event) => { event.currentTarget.focus(); onInfo(); }} className="kiri-hit kiri-dawn-sub">
            <HelpCircle className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
      </div>
      {children}
    </section>
  );
}

// label の下に棒（fill は 0〜100）。値は文字でも出す（色だけに頼らない）
function Bar({ label, value, fill = value, color }) {
  return (
    <div>
      <div className="flex items-baseline justify-between text-sm"><span>{label}</span><span>{value}%</span></div>
      <div className="kiri-dawn-track mt-1" aria-hidden="true"><span className={color} style={{ width: `${fill}%` }} /></div>
    </div>
  );
}

function Pillars({ items }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {items.map(([label, value]) => (
        <div key={label} className="kiri-dawn-cell rounded-lg p-2">
          <p className="text-xs kiri-dawn-sub">{label}</p>
          <p className="font-display text-lg font-bold">{value}</p>
        </div>
      ))}
    </div>
  );
}

function Details({ day, onInfo }) {
  const { biorhythm, saju, themeScores } = day;
  const { birth, today, taiun } = saju;
  const toFill = (value) => (value + 100) / 2;
  return (
    <>
      <DetailCard title="バイオリズム" onInfo={() => onInfo('bio')}>
        <div className="space-y-3">
          <Bar label="身体" value={biorhythm.p} fill={toFill(biorhythm.p)} color="bg-kiri-leaf" />
          <Bar label="感情" value={biorhythm.e} fill={toFill(biorhythm.e)} color="bg-kiri-rain" />
          <Bar label="知性" value={biorhythm.i} fill={toFill(biorhythm.i)} color="bg-kiri-lilac" />
        </div>
      </DetailCard>
      <DetailCard title="四柱推命" onInfo={() => onInfo('saju')}>
        <div className="space-y-4">
          <div>
            <h3 className="text-xs kiri-dawn-sub mb-2">今日の巡り</h3>
            <Pillars items={[['日運（今日）', today.day], ['月運（今月）', today.month], ['年運（今年）', today.year], ...(taiun?.available && taiun.current && Number.isFinite(taiun.age) ? [[`大運（${taiun.age}歳〜）`, taiun.pillar]] : [])]} />
            <p className="text-sm mt-2">{getDayDescription(today.day, day.dayKey)}</p>
          </div>
          <div>
            <h3 className="text-xs kiri-dawn-sub mb-2">あなたの本命</h3>
            <Pillars items={[['年柱', birth.year], ['月柱', birth.month], ['日柱（最重要）', birth.day], ['時柱', birth.hasBirthTime ? birth.hour : '未入力']]} />
          </div>
        </div>
      </DetailCard>
      <DetailCard title="テーマ別のめやす" onInfo={() => onInfo('theme')}>
        <div className="space-y-3">
          <Bar label="恋愛・人間関係" value={themeScores.love} color="bg-kiri-rose" />
          <Bar label="お金との向き合い方" value={themeScores.money} color="bg-kiri-gold" />
          <Bar label="仕事・学び" value={themeScores.work} color="bg-kiri-rain" />
          <Bar label="からだのリズム" value={themeScores.health} color="bg-kiri-leaf" />
        </div>
      </DetailCard>
    </>
  );
}

// gentle＝つらい記録のあと、次の記録を書くまで（D-15）。数字を出さず、相談窓口を先に置く。
export default function WhisperScreen({ profile, now, gentle = false, onRecord, onLookback, onSettings, onInfo }) {
  const timeZone = deviceTimeZone();
  const dayKey = kiriDayKey(now, timeZone);
  const { nickname, birthDate, birthTime, gender } = profile;
  // 夜にのぞいたときは、一日の終わりの言葉にする
  const closing = gentle ? '今日も、ここにいるね。' : dayPart(now, timeZone) === 'evening' ? '今日も、おつかれさま' : 'よい一日を過ごしてね。';
  const [day, setDay] = useState(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);

  // 暦の計算（lunar-javascript）は大きいので、この画面を出すときに読み込む
  useEffect(() => {
    let cancelled = false;
    Promise.all([import('@/lib/todayWhisper'), import('@/lib/phrases')])
      .then(([{ calculateKiriDay }, { splitPhrases }]) => {
        if (cancelled) return;
        // dayKey の正午（UTC）から計算し直すのではなく、出した時刻をそのまま渡す（日付の決まりは kiriDay.js だけに置く）
        setDay({ ...calculateKiriDay({ birthDate, birthTime, gender, now, timeZone }), splitPhrases });
        setFailed(false);
      })
      .catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
    // now は同じ日の中で変わっても結果が同じなので、日付（dayKey）が変わったときだけ計算する
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dayKey, birthDate, birthTime, gender, timeZone]);

  return (
    <div className="kiri-dawn min-h-screen p-4 pb-12" data-kiri-whisper>
      <div className="kiri-dawn-mist" aria-hidden="true"><span /><span /><span /></div>
      <div className="max-w-md mx-auto">
        <header className="text-center mb-6 pt-2 relative kiri-dt-header">
          <button type="button" aria-label="振り返り" onClick={(event) => { event.currentTarget.focus(); onLookback(); }} className="kiri-hit kiri-dawn-sub absolute top-0 left-0 inline-flex flex-col items-center gap-0.5 text-xs leading-none px-1 py-1 rounded-lg">
            <History className="w-5 h-5" aria-hidden="true" />
            <span aria-hidden="true">振り返り</span>
          </button>
          <button type="button" aria-label="設定" onClick={(event) => { event.currentTarget.focus(); onSettings(); }} className="kiri-hit kiri-dawn-sub absolute top-0 right-0 p-1.5 rounded-full">
            <Settings className="w-5 h-5" aria-hidden="true" />
          </button>
          <h1 className="font-display text-xl font-bold mb-1">今日のささやき</h1>
          {nickname && <p className="text-sm font-medium">{nickname}さん</p>}
          <p className="kiri-dawn-sub text-xs mt-1">{whisperDateLabel(dayKey)}</p>
        </header>

        {/* つらい記録のあとの朝。窓口の一覧は長いので、入口だけをいちばん上に置き、触れたら開く（D-15・D-59） */}
        {gentle && (
          <details className="kiri-dawn-support mb-6">
            <summary className="kiri-dawn-card rounded-xl px-4 min-h-12 flex items-center gap-3 font-medium">
              <Phone className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span className="flex-1 text-sm">つらいときに頼れる相談窓口</span>
              <ChevronDown className="w-5 h-5 shrink-0" aria-hidden="true" />
            </summary>
            <div className="rounded-xl bg-kiri-night mt-2"><SupportCard compact /></div>
          </details>
        )}

        {day && (
          <div className="kiri-dawn-in">
            <HintLamps key={gentle ? 'gentle' : 'all'} hints={day.todayHints} splitPhrases={day.splitPhrases} withoutNumber={gentle} onInfoClick={(key) => onInfo(key)} />
            {!gentle && (
              <div className="mt-4">
                <button type="button" aria-expanded={open} aria-controls="kiri-whisper-detail" onClick={() => setOpen(!open)} className="kiri-dawn-more mx-auto flex items-center justify-center gap-2 min-h-11 px-5 rounded-full text-[0.9375rem] font-medium">
                  {open ? '閉じる' : 'もっと詳しく'}
                  <ChevronDown className="w-[18px] h-[18px]" aria-hidden="true" />
                </button>
                <div id="kiri-whisper-detail" hidden={!open} className="mt-4 space-y-3">{open && <Details day={day} onInfo={onInfo} />}</div>
              </div>
            )}
          </div>
        )}
        {failed && <p role="alert" className="text-center text-sm py-12">今日のささやきを読み込めませんでした。アプリを開きなおしてみてください。</p>}

        {(day || failed) && (
          <footer className="mt-6">
            <div className="flex items-center justify-center gap-3">
              <Image src="/kiri-front.png" alt="" width={156} height={382} className="kiri-front-small shrink-0 h-14 w-auto" />
              <p className="kiri-voice">{closing}</p>
            </div>
            <button type="button" onClick={onRecord} className="kiri-dawn-link mx-auto mt-4 flex items-center justify-center gap-2 min-h-11 px-4 text-[0.9375rem]">
              <Moon className="w-[18px] h-[18px]" strokeWidth={1.6} aria-hidden="true" />
              <span className="underline underline-offset-4">今日の記録をつける</span>
            </button>
          </footer>
        )}
      </div>
    </div>
  );
}
