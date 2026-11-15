'use client';

import { useEffect, useState } from 'react';
import { Mail } from 'lucide-react';
import ModalFrame from '@/components/ModalFrame';
import SupportCard from '@/components/SupportCard';
import { apiUrl } from '@/lib/apiUrl';
import { getStorage, flushStorageWrites, retryStorageWrites } from '@/lib/storage';
import { hasConsent } from '@/lib/consent';
import { createChatRequestSession, withChatAbort } from '@/lib/chatRequest';
import { LETTER_UPSTREAM_TIMEOUT_MS } from '@/lib/inputContract';
import { CRISIS_LETTER_MESSAGE } from '@/lib/kiriSafety';
import { KIRI_TALK_AI_GENERATED_NOTE, shouldRefreshEntitlement, talkLitAttr } from '@/lib/kiriTalk';
import { LETTERS_STORAGE_KEY, loadLetters, saveLetter } from '@/lib/letterStore';
import {
  LETTER_CONFIRM_ACCEPT, LETTER_CONFIRM_BODY, LETTER_CONFIRM_DECLINE, LETTER_CONFIRM_NOTE, LETTER_CONSENT_REVOKED,
  LETTER_SAVE_FAILED, LETTER_WRITING, LETTER_WRITING_CANCEL,
  buildLetterDigest, findLetter, letterCardView, letterConfirmTitle, letterErrorMessage, letterMonthKey, letterOutcome,
  letterRequestBody, letterTitle,
} from '@/lib/kiriLetter';

// サーバーは上流（AI）を最長 LETTER_UPSTREAM_TIMEOUT_MS 待つ。端末はそれより少し長く待ってから打ち切る。
const LETTER_CLIENT_TIMEOUT_MS = LETTER_UPSTREAM_TIMEOUT_MS + 15_000;

// この月はもう一度お願いしても同じ返事になるコード（受け取りのボタンを隠す。閉じて開き直すとまた出る）。
const FINAL_CODES = ['not_entitled', 'user_monthly_limit', 'daily_limit'];

// 振り返り（月の暦）の「この月によく選んだ気分」の下に出す、月の手紙のカード（D-46 2-2・4-5・T5）。
// 出し分けは kiriLetter.js の letterCardView（未購読には受け取りのボタンも誘いも出さない。受け取り済みは読める）。
// 送るまで: 受け取る → 確認（alertdialog）→ 同意の確認 → 抜き書き → /api/letter → 保存（flush を待つ）→ 表示。
// 送受信の型（取りやめ・打ち切り・古い応答を採用しない）はチャット欄と同じ chatRequest.js。
// 購入機能のあるビルドにだけ入れる（SpiritualDiary 側で CHAT_UI_BUILD の内側に置く。Web 本番のバンドルから消える）。
export default function LetterCard({ month, history, letters, entitled, nickname = '', getAppUserId, onLettersChange, onNotEntitled }) {
  const [requests] = useState(() => createChatRequestSession(LETTER_CLIENT_TIMEOUT_MS));
  const [confirming, setConfirming] = useState(null); // 確認画面を出している月 { year, month } | null
  const [sendingKey, setSendingKey] = useState(null); // 書いてもらっている月のキー
  // { key, kind: 'error' | 'support' | 'consent', text, final }。final: この月はもう一度お願いしても同じ（危機・上限・権利なし）なので、受け取りのボタンを隠す。
  const [notice, setNotice] = useState(null);
  const [unsaved, setUnsaved] = useState(null); // 届いたが保存できなかった手紙 { month: key, content }
  const [retrying, setRetrying] = useState(false);

  // 振り返りを閉じたら（このカードが消えたら）送信を取りやめる。
  useEffect(() => () => requests.cancel(), [requests]);

  const key = letterMonthKey(month);
  const view = letterCardView({ history, letters, month, entitled });
  const unsavedHere = unsaved?.month === key && !findLetter(letters, key) ? unsaved : null;
  const noticeHere = notice?.key === key ? notice : null;
  const sendingHere = sendingKey === key;

  const reloadLetters = () => {
    try { onLettersChange?.(loadLetters(getStorage())); } catch { /* 読めないときは今の表示のまま */ }
  };

  const storeLetter = async (monthKey, content) => {
    try {
      saveLetter(getStorage(), { month: monthKey, content });
      await flushStorageWrites({ keys: [LETTERS_STORAGE_KEY] });
      setUnsaved(null);
    } catch {
      setUnsaved({ month: monthKey, content });
    } finally {
      reloadLetters();
    }
  };

  const retrySave = async () => {
    if (!unsaved || retrying) return;
    setRetrying(true);
    try {
      if (!findLetter(loadLetters(getStorage()), unsaved.month)) saveLetter(getStorage(), unsaved);
      await retryStorageWrites();
      await flushStorageWrites({ keys: [LETTERS_STORAGE_KEY] });
      setUnsaved(null);
    } catch {
      // 保存できないまま。届いた手紙は画面に残す。
    } finally {
      reloadLetters();
      setRetrying(false);
    }
  };

  const openConfirm = () => {
    setNotice(null);
    if (!hasConsent(getStorage())) { setNotice({ key, kind: 'consent', text: LETTER_CONSENT_REVOKED }); return; }
    setConfirming(month);
  };

  const cancelSend = () => {
    requests.cancel();
    setSendingKey(null);
  };

  const send = async () => {
    const target = confirming;
    setConfirming(null);
    if (!target) return;
    const targetKey = letterMonthKey(target);
    // 確認画面のあいだに同意を取り消していたら送らない。
    if (!hasConsent(getStorage())) { setNotice({ key: targetKey, kind: 'consent', text: LETTER_CONSENT_REVOKED }); return; }
    const digest = buildLetterDigest(history, { ...target, nickname });
    if (!digest) { setNotice({ key: targetKey, kind: 'error', text: letterErrorMessage(undefined) }); return; }
    const request = requests.begin();
    setNotice(null);
    setSendingKey(targetKey);
    try {
      const appUserId = getAppUserId ? await withChatAbort(getAppUserId(), request.signal) : null;
      if (!request.current()) return;
      const response = await withChatAbort(fetch(apiUrl('/api/letter'), {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: request.signal,
        body: JSON.stringify(letterRequestBody({ digest, appUserId })),
      }), request.signal);
      const data = await withChatAbort(response.json().catch(() => null), request.signal);
      if (!request.current()) return;
      const outcome = letterOutcome(response.ok, data);
      if (outcome.kind === 'support') {
        setNotice({ key: targetKey, kind: 'support', text: CRISIS_LETTER_MESSAGE, final: true });
      } else if (outcome.kind === 'error') {
        setNotice({ key: targetKey, kind: 'error', text: letterErrorMessage(outcome.code), final: FINAL_CODES.includes(outcome.code) });
        if (shouldRefreshEntitlement(outcome.code)) onNotEntitled?.();
      } else {
        await storeLetter(targetKey, outcome.content);
      }
    } catch {
      // 取りやめ（current でなくなる）は何も出さない。待ち時間の打ち切り・通信の失敗は「そのほか」の文。
      if (request.current()) setNotice({ key: targetKey, kind: 'error', text: letterErrorMessage(undefined) });
    } finally {
      request.finish();
      if (request.current()) setSendingKey(null);
    }
  };

  const renderLetter = (title, content) => (
    <>
      <h3 className="flex items-center gap-2 font-display text-sm font-bold text-kiri-gold">
        <Mail className="w-4 h-4 shrink-0" strokeWidth={1.6} aria-hidden="true" />{title}
      </h3>
      <p className="kiri-voice text-sm text-kiri-text whitespace-pre-line">{content}</p>
      <p className="text-[0.75rem] leading-relaxed text-kiri-lilac-ink">{KIRI_TALK_AI_GENERATED_NOTE}</p>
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
        {noticeHere?.final ? null : sendingHere ? (
          <div className="flex flex-wrap items-center justify-between gap-2" role="status">
            <p className="flex items-center gap-2 text-sm text-kiri-fog">
              <span className="kiri-ember inline-block w-1.5 h-1.5 shrink-0 rounded-full bg-kiri-gold" aria-hidden="true" />
              {LETTER_WRITING}
            </p>
            <button type="button" onClick={cancelSend} className="min-h-11 px-3 -mr-3 text-xs text-kiri-lilac-ink hover:text-white underline underline-offset-2">
              {LETTER_WRITING_CANCEL}
            </button>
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
  } else if (view?.mode === 'current') {
    body = (
      <p className="flex items-start gap-2 text-xs leading-relaxed text-kiri-lilac-ink">
        <Mail className="w-3.5 h-3.5 shrink-0 mt-0.5 text-kiri-gold" strokeWidth={1.6} aria-hidden="true" />{view.note}
      </p>
    );
  }

  if (!body && !noticeHere) return null;
  const card = view?.mode !== 'current';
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
          <button type="button" onClick={retrySave} disabled={retrying} className="min-h-11 rounded-full border border-white/15 px-4 text-xs text-kiri-fog hover:bg-white/10 disabled:opacity-50">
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
            <p id="kiri-letter-confirm-body" className="text-sm text-kiri-lilac-ink leading-relaxed">{LETTER_CONFIRM_BODY}</p>
            <p className="text-xs text-kiri-lilac-ink leading-relaxed mt-2 mb-4">{LETTER_CONFIRM_NOTE}</p>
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
