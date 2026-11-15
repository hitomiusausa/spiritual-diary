# 課金エリア作り込み便（2026-11-16 夜〜朝）— 共通ブリーフ

## ひとみうさの依頼（要約）
- 課金エリア（「Kiriと話す」月額サブスク）をしっかり作り込みたい。お金にしたいサービス。
- UI は「課金していることがわかる、素敵な感じ」に。
- 今の有料価値は「Kiriと話せる（1日60通まで）」だけ。ほかに付けられる付加価値があれば入れたい。
- 国内外のサービスを調査して検討・実装。監査と改善を複数回。堅牢さと Kiri らしさの両方。
- 出来上がったら kugainc.com で見られる特別サイトも。
- 審美的な最終判断はひとみうさ。チームは選択肢と根拠を出し、推奨案を実装しておく（比較ページで見比べられるように）。

## 場所
- 作業ツリー: `/Users/usausagi/Documents/AI_Playground/spiritual-diary-qa/premium-20261116`（ブランチ `agent/premium-20261116`、main=601fc73 から）
- 文書の置き場: `docs/plans/2026-11-16/premium/`
- 先に読む: `CLAUDE.md` → `DECISIONS.md`（とくに D-25, D-26, D-27, D-28, D-29, D-30, D-31, D-44, D-45）→ `HANDOVER.md` 冒頭
- 課金の設計書: `docs/plans/2026-10-09/kiri-phase3-billing-design.md`、購入画面の比較: `docs/plans/2026-10-10/compare/paywall-compare.html`
- 課金まわりのコード: `src/components/PaywallSheet.jsx`, `src/components/KiriChatPanel.jsx`, `src/lib/purchases.js`, `src/lib/entitlement.js`, `src/lib/kiriTalk.js`, `src/lib/chatRequest.js`, `src/lib/chatHistory.js`, `src/app/api/chat/route.api.js`, `src/lib/apiGuard.js`, 画面本体 `src/components/SpiritualDiary.jsx`
- 世界観・人格: `src/lib/kiriPersonality.js`、デザイン: D-13（夜色・低彩度・薄い境界線・Lucide アイコン・絵文字は画面に出さない）

## 守ること（破ったら差し戻し）
- **main への push・本番デプロイ・TestFlight・App Store Connect / RevenueCat / Cloudflare / Anthropic Console の設定変更はしない。** 実 AI は呼ばない（テストはモック）。秘密の値を読まない・出さない。
- サーバーに日記由来のデータを保存しない（D-18）。新しい有料機能も端末内保存が原則。
- 危機対応（`kiriSafety.js`）は有料機能でも先に効く。AI 呼び出しには `SAFETY_GUIDANCE`。
- App Store 3.1.1/3.1.2: 有料のデジタル機能はアプリ内課金のみ。購入画面に価格・期間・自動更新・解約方法・規約/ポリシー。約束できないこと（無制限、未実装の機能）を書かない。占い・診断の断定や医療的な言い回しはしない（D-27, D-44）。
- 「占い」「暗号化」「パスワード」「無制限」「パターン分析」は購入画面の文言に使わない（既存テストの規律）。
- Web では課金を出さない（D-24・`scripts/check-web-bundle.mjs`）。キーが無い間は今の挙動（D-31）。
- 費用: 1 回の読み解き最大約 $0.1（Sonnet 5.5）、チャットは Haiku 5.5。月 $480/人の売上に対して AI 費用が見合うこと。新機能の 1 人あたり月額の最悪費用を見積もる。
- ファイルの削除は自分が作ったファイルだけ・パスを 1 つずつ指定して行う。ワイルドカードの一括削除と作業ツリー外の削除は禁止。スクリーンショット等の一時ファイルは `/private/tmp/claude-501/-Users-usausagi/b856bdf9-18c1-4d2a-a591-070fa4679c2d/scratchpad/` の下に置く。
- 画面確認: Playwright は `/private/tmp/claude-501/-Users-usausagi/b856bdf9-18c1-4d2a-a591-070fa4679c2d/scratchpad/qa/` に入っている（`node_modules/playwright`、WebKit あり）。スクリプトはそのフォルダに置いて `node` で実行する。WebKit で 375px と 1280px。dev サーバーは作業ツリーで `npx next dev -p <空いている番号>`、終わったら止める。共用の Playwright MCP ブラウザは別作業が使っているので使わない。
- コミットはこのブランチに小さく刻む。末尾に `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`。
- 変更後の確認: `npm test` / `npm run lint` / `npm run build` / `npm audit --omit=dev`。
- 利用者向けの文言は日本語・やわらかく、Kiri らしく（少し神秘的・温かい・断定しない）。

## 見た目の仕様（ひとみうさの追加指示 2026-11-16 夜「色合いとフォントと余白などは仕様に従ってね」）
- 色・フォント・余白・文字の大きさは**既存の仕様に従う。新しい色や書体を勝手に足さない。**
  - 色と書体: DECISIONS D-13（夜色トークン・明朝×角ゴ・霧の光）、文字色の専用トークンは D-32。トークンの実体は `src/app/globals.css`（`--color-kiri-*` など）。必ずここにあるトークン／クラスを使う。
  - 余白: D-29（近接の原則・まとまりの比率）
  - 文字の大きさと Dynamic Type: D-26・D-32
- 「課金している感」は、新色ではなく既存トークン（金 `kiri-gold` など）の使い方・光・境界線・バッジ・演出で出す。どうしても足したいトークンがあれば設計書で理由を書き、比較ページで案として見せるだけにする。
- kugainc.com の特別サイトは、くうが株式会社サイトの既存の書体・色・余白に合わせつつ、Kiri の部分はアプリの D-13 のトークンの色を写して使う。
- 画像: Midjourney で作った森の世界と Kiri の仲間の絵が `/private/tmp/claude-501/-Users-usausagi/b856bdf9-18c1-4d2a-a591-070fa4679c2d/scratchpad/midjourney/` に置かれることがある（作成済み。おすすめは同フォルダの README.md）。特別サイトではそこにあるものを優先して使ってよい（無ければ CSS/SVG）。アプリ本体には入れない（審査・容量の判断はひとみうさ）。
