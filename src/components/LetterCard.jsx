'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { keepLastLine } from '@/lib/keepLastLine';
import { Mail } from 'lucide-react';
import ModalFrame from '@/components/ModalFrame';
import SupportCard from '@/components/SupportCard';
import { getStorage } from '@/lib/storage';
import { hasConsent } from '@/lib/consent';
import { KIRI_TALK_AI_GENERATED_NOTE, talkLitAttr } from '@/lib/kiriTalk';
import { loadLetters } from '@/lib/letterStore';
import { getLetterDelivery } from '@/lib/letterDelivery';
import {
  LETTER_LOCAL_NOTE, letterUsesAi,
  LETTER_CONFIRM_ACCEPT, LETTER_CONFIRM_DECLINE, LETTER_CONSENT_REVOKED,
  LETTER_SAVE_FAILED, LETTER_WRITING, LETTER_WRITING_CLOSE_NOTE,
  findLetter, letterCardView, letterConfirmNote, letterConfirmParagraphs, letterConfirmTitle, letterMonthKey, letterTitle,
} from '@/lib/kiriLetter';

// 振り返り（月の暦）の「この月によく選んだ気分」の下に出す、月の手紙のカード（D-46 2-2・4-5・T5）。
// 出し分けは kiriLetter.js の letterCardView（未購読には受け取りのボタンも誘いも出さない。受け取り済みは読める）。
// 端末版（LETTER_MODE="local"・既定・D-47）: 受け取る → その場で組み立てる → 保存（flush を待つ）→ 表示。何も送らないので確認画面も同意も無い。
// AI 版（"ai"・保留中）: 受け取る → 確認（alertdialog）→ 同意の確認 → 抜き書き → /api/letter → 保存（flush を待つ）→ 表示。
// 送信・保存・状態はカードの外（letterDelivery.js）に持つ（D-46 Ruling 1・2）。カードを閉じても、届いた手紙は保存まで進む。
// 取りやめのボタンは置かない（押しても費用と回数は使われ、手紙だけ捨てられていたため）。
// 購入機能のあるビルドにだけ入れる（SpiritualDiary 側で CHAT_UI_BUILD の内側に置く。Web 本番のバンドルから消える）。
export default function LetterCard({ month, history, letters, entitled, supportRecent = false, nickname = '', getAppUserId, onLettersChange, onNotEntitled }) {
  const [delivery] = useState(getLetterDelivery);
  const { sendingKey, notice, unsaved, retrying, savedCount } = useSyncExternalStore(delivery.subscribe, delivery.getSnapshot, delivery.getSnapshot);
  const [confirming, setConfirming] = useState(null); // 確認画面を出している月 { year, month } | null

  // 開き直したとき（マウント時）と、保存が終わった知らせのたびに、端末の手紙を読み直す（閉じている間に届いた手紙を拾う）。
  useEffect(() => {
    try { onLettersChange?.(loadLetters(getStorage())); } catch { /* 読めないときは今の表示のまま */ }
  }, [savedCount, onLettersChange]);

  const key = letterMonthKey(month);
  const view = letterCardView({ history, letters, month, entitled, supportRecent });
  const unsavedHere = unsaved?.month === key && !findLetter(letters, key) ? unsaved : null;
  const noticeHere = notice?.key === key ? notice : null;
  const sendingHere = sendingKey === key;

  const aiMode = letterUsesAi();

  const openConfirm = () => {
    delivery.setNotice(null);
    if (!aiMode) { delivery.send({ target: month, history, nickname }); return; }
    if (!hasConsent(getStorage())) { delivery.setNotice({ key, kind: 'consent', text: LETTER_CONSENT_REVOKED }); return; }
    setConfirming(month);
  };

  const send = () => {
    const target = confirming;
    setConfirming(null);
    if (!target) return;
    delivery.send({ target, history, nickname, getAppUserId, onNotEntitled });
  };

  const renderLetter = (title, content) => (
    <>
      <h3 className="flex items-center gap-2 font-display text-sm font-bold text-kiri-gold">
        <Mail className="w-4 h-4 shrink-0" strokeWidth={1.6} aria-hidden="true" />{title}
      </h3>
      <p className="kiri-voice text-sm text-kiri-text whitespace-pre-line">{keepLastLine(content)}</p>
      <p className="text-[0.75rem] leading-relaxed text-kiri-lilac-ink">{aiMode ? KIRI_TALK_AI_GENERATED_NOTE : LETTER_LOCAL_NOTE}</p>
    </>
  );

  let body = null;
  if (view?.mode === 'received') {
    body = renderLetter(view.title, view.content);
  } else if (unsavedHere) {
    body = renderLetter(letterTitle(month), unsavedHere.content);
  } else if (view?.mode === 'available') {
    body = (
      <>
        <h3 className="flex items-center gap-2 font-display text-sm font-bold text-kiri-gold">
          <Mail className="w-4 h-4 shrink-0" strokeWidth={1.6} aria-hidden="true" />{view.title}
        </h3>
        {noticeHere?.final ? null : sendingHere && aiMode ? (
          <div className="space-y-1" role="status">
            <p className="flex items-center gap-2 text-sm text-kiri-fog">
              <span className="kiri-ember inline-block w-1.5 h-1.5 shrink-0 rounded-full bg-kiri-gold" aria-hidden="true" />
              {LETTER_WRITING}
            </p>
            <p className="text-xs leading-relaxed text-kiri-lilac-ink">{LETTER_WRITING_CLOSE_NOTE}</p>
          </div>
        ) : (
          <button
            type="button"
            onClick={(event) => { event.currentTarget.focus(); openConfirm(); }}
            disabled={Boolean(sendingKey)}
            className="w-full min-h-11 rounded-full border border-kiri-gold/50 px-4 text-sm font-bold text-kiri-gold hover:bg-kiri-gold/10 disabled:opacity-50 transition-colors"
          >
            {view.buttonLabel}
          </button>
        )}
      </>
    );
  } else if (view?.mode === 'current' || view?.mode === 'too_few') {
    body = (
      <p className="flex items-start gap-2 text-xs leading-relaxed text-kiri-lilac-ink">
        <Mail className="w-3.5 h-3.5 shrink-0 mt-0.5 text-kiri-gold" strokeWidth={1.6} aria-hidden="true" />{view.note}
      </p>
    );
  }

  if (!body && !noticeHere) return null;
  // 今月の 1 行と、記録が足りない月の 1 行は枠なし（A1-05）。
  const card = view?.mode !== 'current' && view?.mode !== 'too_few';
  return (
    <section
      aria-label={view?.mode === 'received' || unsavedHere ? letterTitle(month) : '月の手紙'}
      data-kiri-lit={card ? talkLitAttr(entitled) : undefined}
      className={card ? 'kiri-lit-card relative rounded-xl border border-kiri-gold/25 bg-black/15 p-4 space-y-3' : 'space-y-3'}
    >
      {card && <span className="kiri-lit-topline" aria-hidden="true" />}
      {body}
      {unsavedHere && (
        <div className="space-y-2" role="status">
          <p className="text-xs leading-relaxed text-kiri-gold">{LETTER_SAVE_FAILED}</p>
          <button type="button" onClick={() => delivery.retrySave()} disabled={retrying} className="min-h-11 rounded-full border border-white/15 px-4 text-xs text-kiri-fog hover:bg-white/10 disabled:opacity-50">
            保存をもう一度試す
          </button>
        </div>
      )}
      {noticeHere && (
        <div className="space-y-3" role="status">
          <p className="kiri-voice text-sm text-kiri-fog">{noticeHere.text}</p>
          {noticeHere.kind === 'support' && <SupportCard compact />}
        </div>
      )}
      {confirming && (
        <ModalFrame
          onClose={() => setConfirming(null)}
          initialFocus="[data-letter-decline]"
          className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 pt-[calc(1rem+env(safe-area-inset-top))] pb-[calc(1rem+env(safe-area-inset-bottom))]"
          onClick={() => setConfirming(null)}
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="kiri-letter-confirm-title"
          aria-describedby="kiri-letter-confirm-body"
        >
          <div className="kiri-card-strong kiri-dialog-card rounded-2xl w-full max-w-sm max-h-full overflow-y-auto p-6 kiri-rise" onClick={(e) => e.stopPropagation()}>
            <h3 id="kiri-letter-confirm-title" className="font-display text-lg font-bold text-white mb-2">{letterConfirmTitle(confirming)}</h3>
            <div id="kiri-letter-confirm-body" className="space-y-2 text-sm text-kiri-lilac-ink leading-relaxed">
              {letterConfirmParagraphs().map((text) => <p key={text}>{text}</p>)}
            </div>
            <p className="text-xs text-kiri-lilac-ink leading-relaxed mt-2">{letterConfirmNote()}</p>
            <p className="mb-3">
              <Link href="/privacy" className="inline-flex min-h-11 items-center text-xs text-kiri-gold underline underline-offset-4">プライバシーポリシー</Link>
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                data-letter-decline
                onClick={() => setConfirming(null)}
                className="flex-1 min-h-11 bg-white/[0.055] hover:bg-white/20 text-white py-2.5 rounded-lg text-sm font-medium transition-colors"
              >
                {LETTER_CONFIRM_DECLINE}
              </button>
              <button
                type="button"
                onClick={send}
                className="flex-1 min-h-11 bg-kiri-gold text-kiri-night py-2.5 rounded-lg text-sm font-bold hover:brightness-105 transition"
              >
                {LETTER_CONFIRM_ACCEPT}
              </button>
            </div>
          </div>
        </ModalFrame>
      )}
    </section>
  );
}
