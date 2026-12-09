'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { BookOpen, Mail, MessageCircle, Music, RotateCw, X } from 'lucide-react';
import ModalFrame from '@/components/ModalFrame';
import { KIRI_TALK_NAME, TALK_LOOK, kiriTalkPromises, paywallView, talkAiNotice, talkLitAttr } from '@/lib/kiriTalk';

// 購入画面「Kiriと話す」（D-30 案A: 結果画面の上に下から出るシート）。
// 上から: アバター → 商品名と「月額の自動更新サブスクリプション」→ 約束3つ（手紙の切り替えが off なら2つ）→ 価格の箱（月額をいちばん大きく）→ ボタン →
// 注意書き → AI 送信の告知（Ruling 7）→ 購入を復元・利用規約・プライバシーポリシー（購読中はサブスクリプションを管理も）。
// 価格は StoreKit の文字列（offering.priceString）。ここに数字を書かない。
// offering: undefined（読み込み中）／null（取れなかった）／{ priceString, productId, trial }
// onPurchase / onRestore: Promise<string | null>（画面に出す案内。null なら何も出さない）を返す。
// 見た目（D-46 案A「ともしび」）: 上辺に金の細い光の線、アバターに「ともる前の輪」。購読中に開いたときは輪がともる。
// 実体は globals.css の「購読中の見た目」のブロック（data-kiri-look / data-kiri-lit）。
const PROMISE_ICONS = { talk: MessageCircle, letter: Mail, humming: Music, keep: BookOpen };

export default function PaywallSheet({ open, offering, entitled = false, onPurchase, onRestore, onRetry, onManage, onClose }) {
  const [busy, setBusy] = useState(null); // null | 'purchase' | 'restore'
  const [notice, setNotice] = useState(null);
  const busyRef = useRef(busy);

  if (!open) return null;

  const view = paywallView(offering);

  const close = () => {
    if (busyRef.current === 'purchase') return; // App Store の購入シートが出ている間は閉じない
    onClose?.();
  };

  const run = async (kind, action) => {
    if (busyRef.current || !action) return;
    busyRef.current = kind;
    setBusy(kind);
    setNotice(null);
    try {
      setNotice((await action()) || null);
    } finally {
      busyRef.current = null;
      setBusy(null);
    }
  };

  return (
    <ModalFrame aria-modal="true" className="fixed inset-0 z-[60] flex items-end justify-center" onClose={close} initialFocus="[data-kiri-paywall-close]" aria-labelledby="kiri-paywall-title" aria-describedby="kiri-paywall-kind">
      <div className="absolute inset-0 bg-black/60" onClick={close} aria-hidden="true" />
      <div
        data-kiri-look={TALK_LOOK}
        data-kiri-lit={talkLitAttr(entitled)}
        className="kiri-paywall-sheet kiri-rise relative w-full max-w-md max-h-[calc(100dvh-env(safe-area-inset-top)-0.75rem)] overflow-y-auto overscroll-contain rounded-t-3xl border-t border-kiri-gold/25 px-6 pt-2.5 pb-[calc(1.75rem+env(safe-area-inset-bottom))]"
      >
        <span className="kiri-lit-topline" aria-hidden="true" />
        <div className="mx-auto mb-2.5 h-1.5 w-10 rounded-full bg-kiri-fog/30" aria-hidden="true" />
        <button
          data-kiri-paywall-close
          type="button"
          onClick={close}
          aria-label="閉じる"
          className="absolute top-2 right-2 w-11 h-11 grid place-items-center rounded-full text-kiri-lilac-ink hover:text-white hover:bg-white/10"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>

        <div className="flex flex-col items-center text-center mt-1.5">
          <Image src="/kiri-avatar-144.png" alt="" width={72} height={72} className="kiri-dt-paywall-avatar kiri-lit-avatar w-[4.5rem] h-[4.5rem] rounded-full border border-kiri-gold/25 object-cover" />
          <h2 id="kiri-paywall-title" className="kiri-dt-paywall-title font-display text-[1.375rem] tracking-wider text-kiri-text mt-3">{KIRI_TALK_NAME}</h2>
          <p id="kiri-paywall-kind" className="text-[0.8125rem] text-kiri-lilac-ink mt-1">月額の自動更新サブスクリプション</p>
        </div>

        {/* 大きい文字では約束の説明の行を隠し、アバターと余白を詰める（S-P2-8・A1-08）。
            ただし手紙の約束（keepDetail）の説明は条件なので隠さない（S2-P1-1・Ruling 22）。
            価格・期間・自動更新・解約方法・規約とポリシーのリンクは隠さない（3.1.2）。説明と同じ中身は規約にある。 */}
        <ul className="kiri-dt-paywall-gap mt-5 space-y-3">
          {kiriTalkPromises().map((promise) => {
            const Icon = PROMISE_ICONS[promise.icon] ?? MessageCircle;
            return (
              <li key={promise.title} className="flex items-start gap-3">
                <span className="w-8 h-8 shrink-0 grid place-items-center rounded-full border border-kiri-gold/25 text-kiri-gold" aria-hidden="true">
                  <Icon className="w-4 h-4" strokeWidth={1.6} />
                </span>
                <div className="min-w-0">
                  <p className="text-[0.9375rem] font-medium leading-normal text-kiri-text">{promise.title}</p>
                  <p className={`${promise.keepDetail ? '' : 'kiri-dt-promise-detail '}text-xs leading-relaxed text-kiri-lilac-ink mt-1`}>{promise.detail}</p>
                </div>
              </li>
            );
          })}
        </ul>

        {view.status === 'error' ? (
          <div className="mt-5 rounded-2xl border border-white/15 bg-white/[0.03] px-4 py-4 text-center" role="status">
            <p className="text-sm leading-relaxed text-kiri-fog">いまは購入の情報を読み込めませんでした。通信の状態を確かめて、もう一度お試しください。</p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-3 inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-kiri-gold/60 px-5 text-sm font-medium text-kiri-gold hover:bg-kiri-gold/10"
            >
              <RotateCw className="w-4 h-4" aria-hidden="true" />再読み込み
            </button>
          </div>
        ) : (
          <>
            <div className="kiri-dt-paywall-gap mt-5 rounded-2xl border border-kiri-gold/50 bg-kiri-gold/[0.06] px-4 py-3.5 text-center" aria-busy={view.status === 'loading'}>
              {view.status === 'loading' ? (
                <p className="text-sm text-kiri-fog py-2">価格を読み込んでいます…</p>
              ) : (
                <>
                  <p className="text-[1.625rem] font-bold leading-tight tracking-wide text-kiri-text">{view.priceLabel}</p>
                  <p className="text-[0.8125rem] text-kiri-fog mt-1">{view.priceSub}</p>
                </>
              )}
            </div>
            {!entitled && (
              <button
                type="button"
                onClick={() => run('purchase', () => onPurchase?.(offering))}
                disabled={view.status !== 'ready' || busy !== null}
                aria-busy={busy === 'purchase'}
                className="mt-4 w-full min-h-[3.25rem] rounded-full bg-kiri-gold px-4 text-base font-bold tracking-wider text-kiri-night disabled:opacity-60"
              >
                {busy === 'purchase' ? '手続きしています…' : (view.ctaLabel ?? '準備しています…')}
              </button>
            )}
          </>
        )}

        {notice && <div className="mt-3 text-center" role="status"><p className="text-sm leading-relaxed text-kiri-gold">{notice}</p>{onRetry && <button type="button" onClick={onRetry} disabled={busy !== null} className="min-h-11 text-sm text-kiri-gold underline">価格を再読み込み</button>}</div>}

        {view.fine && <p className="mt-3 text-center text-[0.75rem] leading-relaxed text-kiri-lilac-ink">{view.fine}</p>}
        <p className="mt-1 text-center text-[0.75rem] leading-relaxed text-kiri-lilac-ink">{talkAiNotice()}</p>

        <div className="mt-2 flex flex-wrap justify-center gap-x-1">
          <button
            type="button"
            onClick={() => run('restore', onRestore)}
            disabled={busy !== null}
            aria-busy={busy === 'restore'}
            className="min-h-11 px-2 text-xs text-kiri-gold underline underline-offset-4 disabled:opacity-60"
          >
            {busy === 'restore' ? '確認しています…' : '購入を復元'}
          </button>
          {entitled && onManage && (
            <button type="button" onClick={onManage} className="min-h-11 px-2 text-xs text-kiri-gold underline underline-offset-4">
              サブスクリプションを管理
            </button>
          )}
          <Link href="/terms" className="inline-flex min-h-11 items-center px-2 text-xs text-kiri-gold underline underline-offset-4">利用規約</Link>
          <Link href="/privacy" className="inline-flex min-h-11 items-center px-2 text-xs text-kiri-gold underline underline-offset-4">プライバシーポリシー</Link>
          <Link href="/legal" className="inline-flex min-h-11 items-center px-2 text-xs text-kiri-gold underline underline-offset-4">特商法表記</Link>
        </div>
      </div>
    </ModalFrame>
  );
}
