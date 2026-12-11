'use client';

// Kiriのハミングの状態（再生中か・曲・タイマー・くり返し・終わる時刻）を読むフック（D-61）。
// 結果画面・設定の入口のボタン（HummingEntry）と静かな画面（HummingScreen）で同じ読み方を共有する。
// 開いたとき・前面に戻ったとき・SLEEP_STATUS_POLL_MS おきに読み直し（タイマーで止まったことを拾う）、
// どこかで流す・止めると窓口（sleepAudio の subscribe）から知らせが来る。
// 注意: Capacitor のプラグイン（thenable の Proxy）はここで触らない。窓口 getSleepAudio() の getStatus() は
// ふつうのオブジェクトを返す（src/lib/sleepAudio.js・sleepMusic.test.js 末尾の回帰テスト）。
import { useEffect, useState } from 'react';
import { getSleepAudio, stoppedSleepStatus } from './sleepAudio';
import { SLEEP_STATUS_POLL_MS } from './sleepMusic';

// 最後に読んだ状態。新しく開いた画面（静かな画面など）が、最初の読み直しまで「止まっている」形を一瞬出さないように使う。
let lastKnown = null;

export function useSleepStatus() {
  const [audio] = useState(getSleepAudio);
  const [status, setStatusState] = useState(() => lastKnown ?? stoppedSleepStatus());
  const setStatus = (next) => { lastKnown = next; setStatusState(next); };

  useEffect(() => {
    if (!audio.available) return undefined;
    let alive = true;
    const refresh = () => { audio.getStatus().then((next) => { lastKnown = next; if (alive) setStatusState(next); }); };
    refresh();
    const timer = setInterval(() => { if (document.visibilityState === 'visible') refresh(); }, SLEEP_STATUS_POLL_MS);
    const onVisible = () => { if (document.visibilityState === 'visible') refresh(); };
    document.addEventListener('visibilitychange', onVisible);
    const unsubscribe = audio.subscribe((next) => { lastKnown = next; if (alive) setStatusState(next); });
    return () => { alive = false; clearInterval(timer); document.removeEventListener('visibilitychange', onVisible); unsubscribe(); };
  }, [audio]);

  return { audio, status, setStatus };
}
