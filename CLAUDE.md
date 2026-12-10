# CLAUDE.md — Kiri / spiritual-diary 開発前提

このファイルには、セッションをまたいでも変わらない前提だけを書く。現在の進捗は`HANDOVER.md`、設計判断の履歴は`DECISIONS.md`を読む。

## プロダクト

- `spiritual-diary`がKiriサービスの正規本体。旧`Documents/AI_Playground/kiri-chat`は自由チャット人格を検証した別プロトタイプ。
- 基本体験は「基本情報 → 日記 → 四柱推命とバイオリズム → Kiriの読み解き → 履歴保存」。Kiriとの自由チャットは有料オプション。
- Kiriは、やわらかく温かく、少し神秘的。ただし、色・数字・方角などの具体的な手がかりと、記録に結びつく説明を両方出す。
- 占いは断定・脅しを避け、医療・金融・法的判断をしない。AI出力を事実や専門的診断として扱わない。

## 実装ルール

- 命式計算の基準は`src/lib/saju.js`と`docs/SAJU_SPEC.md`。計算ロジックをUIやAIプロンプトに重複させない。
- 同じKiriの1日（朝5時区切り・利用者の端末の地域の時刻。D-45・D-59、`src/lib/kiriDay.js`）・同一入力では結果を安定させる。ヒントのシードと端末側の分析キャッシュ（`src/lib/analysisCache.js`）を壊さない（5.5世代のモデルは`temperature`指定不可のため、文章の安定はキャッシュが担う。D-16）。サーバーには日記由来のデータを保存しない（D-18）。
- 危機対応は`src/lib/kiriSafety.js`に集約する。AI呼び出しには`SAFETY_GUIDANCE`を必ず含め、入力本文はログに残さない（D-15）。
- APIキーなどの秘密情報をクライアントへ出さない。APIエラーは詳細を返さない。
- 無料結果と有料チャットを混同させない。購入処理や購読状態が未接続なら、開発プレビューと明示する。
- 履歴はWebではlocalStorage、iOSではCapacitor Preferencesへ保存する（D-22）。同期メモリ窓口の更新と永続化完了は別。保存・復元・削除等の完了表示は対象キーのflushを確認し、失敗と破損原本を隠さない。保存仕様を変更するときは、既存データを消さない移行方針を先に決める。
- UIは低彩度の夜色、余白、薄い境界線を中心にする。例外は朝の「今日のささやき」だけで、夜明けの明るい色にする（D-59）。絵文字を画面表示に使わず、Lucideアイコンを優先する。

## 変更前後の確認

```bash
npm test
npm run lint
npm run build
npm audit --omit=dev
```

大きな変更では、入力→分析→結果→チャット→履歴の一連の動作を実ブラウザでも確認する。作業完了時は`HANDOVER.md`を更新し、必要なら`docs/PROJECT_STATUS.md`も同期する。

## 重要な参照先

- `HANDOVER.md`: 次回の最初に読む現在地
- `DECISIONS.md`: 確定した設計判断と理由
- `docs/SAJU_SPEC.md`: 四柱推命の採用基準と限界
- `docs/DECISION_INPUT_MAP.md`: 入力が結果へ与える影響
- `docs/HANDOFF-2026-07-28.md`: 詳細な引き継ぎ記録
