# 04 コードの現状把握（課金「Kiriと話す」まわり）

- 作成: 2026-11-16 夜（コードの現状把握係）
- 基準: ブランチ `agent/premium-20261116`（main=601fc73 と同じコード。このファイル以外は未変更）
- 行番号はこの時点のもの。「推測」と書いたところは実物（実機・RevenueCat）で確かめていない。

---

## 1. 購入〜購読判定〜チャットの流れ（文章の流れ図）

### 1-0. ビルド時に決まること（いちばん外側の壁）
1. `next.config.mjs` → `scripts/lib/nextConfigFor.mjs` の `iapEnvFor()` が `NEXT_PUBLIC_KIRI_IAP` / `NEXT_PUBLIC_KIRI_IAP_MOCK` / `NEXT_PUBLIC_REVENUECAT_IOS_KEY` を必ず `'0'/'1'`/文字列で埋め込む。
   - Web（Workers の `next build`）: 何を渡しても IAP='0'・モック='0'・キー空。
   - iOS（`KIRI_BUILD_TARGET=ios`、`npm run ios:build` が設定）: IAP='1' かつ（公開キー or モック）のときだけ有効。
   - `next dev`（phase-development-server）: IAP='1' かつ MOCK='1' でモック購入。キーは埋め込まない。
2. `scripts/build-ios.mjs` → `scripts/lib/iosBuild.mjs` の `resolveIapBuild()`:
   - キーあり（`appl_` 形式）→ IAP あり。キーなし → 警告して IAP なし（今の挙動。D-31）。`--require-iap` ならキー必須で停止。
   - モックは `--dev` のときだけ。本番ビルドでモックを頼むと停止。
   - 書き出し後 `verifyExport()` が、秘密の名前・値、`api/` の残り、本番向けでは「開発プレビュー」「StoreKit」「Kiriとの対話（プレミアム）」「kiri-iap-mock」を検査。
3. 画面側の定数（`src/components/SpiritualDiary.jsx` 63–68 行）:
   - `IAP_BUILD = NEXT_PUBLIC_KIRI_IAP === '1'`、`CHAT_DEV_PREVIEW = NEXT_PUBLIC_KIRI_CHAT_PREVIEW === '1'`、`CHAT_UI_BUILD = IAP_BUILD || CHAT_DEV_PREVIEW`。
   - これで囲んだ JSX と、そこからしか使わない import は Web 本番のバンドルから消える。

### 1-1. 起動
1. `SpiritualDiary.jsx` 771–787 行の effect: `IAP_BUILD && isIapEnabled()` のときだけ
   `onEntitlementChange` を購読 → `configurePurchases()` → 成功で `setIapActive(true)` → `getEntitlementState()` → `setTalk(state)`。
2. `src/lib/purchases.js` の `createPurchases()`:
   - モック（`createMockBackend`）があればそれ。無ければ `native && apiKey` のときだけ RevenueCat を動的 import（`loadRevenueCat` は `NEXT_PUBLIC_KIRI_IAP==='1'` の分岐の中。Web では import ごと消える）。
   - `configure` 時に `setLogLevel(WARN)`・`configure({apiKey})`・`addCustomerInfoUpdateListener`。失敗したら次の呼び出しでやり直す。例外は外に投げない（無効時はどの関数も「未購読・offering なし」）。
   - 権利の状態 `{ entitled, expiresAt, willRenew, isTrial, managementUrl }` は `stateFrom(customerInfo)` で `entitlements.active.kiri_chat` から作る。

### 1-2. 結果画面 → 入口カード → 購入画面
1. 結果画面（`step === 'result'`）で未購読なら、794–799 行の effect が `getChatOffering()` を 1 回だけ読む（`talkOfferingRequested` ref で 1 回に制限。購読が付くと 789–792 行で解除）。
2. 入口カード（2460–2496 行）: `entryCardView({ entitled, offering, hasLog })` でボタン名と注記を決める。ボタンは `openTalk`（834–837 行）＝購読中ならチャット、未購読なら `openPaywall`。
3. `openPaywall`（828–831 行）は開くたびに `reloadTalkOffering()`（818–822 行）で offering を `undefined`（読み込み中）にしてから読み直す（トライアル適格は変わるため。F-B7）。
4. `getChatOffering()`（purchases.js）: `offerings.current` から商品 ID `com.kugainc.kiri.talk.monthly` かつ `P1M` のパッケージを探す → `priceString`、無料の導入価格なら `checkTrialOrIntroductoryPriceEligibility` で適格判定（判定不能は「通常価格」側）→ `purchaseToken: kiri-offering-<n>` を付けたスナップショットを返し、内部の `acceptedOffering` に「見せたもの＝買うもの」を記録する。
5. `PaywallSheet`（2040–2051 行で描画、`IAP_BUILD && showPaywall`）。

### 1-3. 購入・復元
1. 購入ボタン → `handlePurchase(offering)`（847–855 行）→ `purchaseChat(displayedOffering)`。
   - 表示中スナップショットと `acceptedOffering` の token・productId・priceString が一致しなければ `offering_changed`（E-01/E-02）。
   - 成功で `{ entitled: true, state }`。キャンセル `cancelled: true`、`pending`（承認待ち）、`already_purchased`、`not_reflected`（購入は通ったが customerInfo に権利が未反映）、`failed`。
2. 成功 → `setPurchasePending(true)` → `enterTalkAfterPurchase`（841–845 行）: `talkStateAfterPurchase(getEntitlementState(), outcome)` で状態を作り（読み直し失敗で「権利なし」に戻さない。F-B8）、購入画面を閉じてチャットを開く。
3. 失敗・保留 → `purchaseNotice(outcome)` の文を購入画面に出す。
4. 復元: 購入画面は `handlePaywallRestore`（857–865 行）、設定は `handleSettingsRestore`（873–885 行）。どちらも `restoreNotice()`。
5. 管理: `manageSubscription`（890–892 行）＝ `window.open(managementUrl || https://apps.apple.com/account/subscriptions)`。タップの中で同期に呼ぶ（await を挟まない）。実機での動きは未確認（D-31 受け入れたリスク）。

### 1-4. チャット（送信）
1. `KiriChatPanel.jsx` `send`（65–121 行）:
   文字数チェック（1,200 字）→ 同意（`hasConsent`、v3）→ `getAppUserId()`（RevenueCat の匿名 ID）→ `POST /api/chat`（`chatRequestBody` で直近 12 件・各上限で切って送る。本文以外のフラグは送らない）。
2. サーバー `src/app/api/chat/route.api.js` `handlePost` の判定順:
   ストア準備 → JSON 以外 415 → IP 毎分レート（429 `rate_limited`）→ 本文の上限 → **危機の言葉（`detectCrisis`）なら権利もAIも見ずに固定文＋`support:true`（クォータも消費しない。D-15）** → `checkChatEntitlement`（`src/lib/entitlement.js`）→ キー（`CLAUDE_API_KEY_CHAT` 優先）→ 購読者ごと 1 日 60 通（`USER_DAILY_QUOTA`、429 `user_daily_limit`）→ 全体 1 日 500 通（429 `daily_limit`）→ Anthropic（Haiku 5.5・`max_tokens 2000`・effort low・system = `KIRI_PERSONA + CHAT_MODE + (日記に危機があれば CHAT_ENTRY_CRISIS_GUIDANCE) + SAFETY_GUIDANCE`）→ `{ success, reply }`。
3. 権利判定 `checkChatEntitlement`:
   - 開発プレビュー（`KIRI_CHAT_PREVIEW=1` かつ本番・プレビュー環境でない）なら素通り。
   - ID が `$RCAnonymousID:` ＋32桁16進でなければ 403。`REVENUECAT_SECRET_KEY` が無ければ全員 403（`not_configured`）。
   - Redis キャッシュ `kiri:ent:<HMAC(ID)>`（購読中 600 秒・未購読 60 秒。期限付き active は期限を過ぎたら使わない）→ 無ければ RC REST v1 `GET /subscribers/<id>`（3 秒）→ `kiri_chat` の `expires_date`（null は恒久権利）と `grace_period_expires_date`（名前・位置は**未確認**）の遅い方。
   - RC 障害でキャッシュも無ければ 503 `chat_unavailable`（費用側に倒す）。
4. クライアント側の失敗: `not_entitled` かつ購入直後（`purchasePending` で、まだ一度も成功していない）なら `PURCHASE_REFLECTION_NOTICE`、それ以外は `chatErrorMessage(code)`（Kiri の口調）。`not_entitled` で `onNotEntitled` → `refreshTalkState`（867–871 行）で購読状態を読み直す → 期限切れなら `readOnly` に切り替わる。
5. 成功: 会話を `saveChatHistory` → `flushStorageWrites()`。保存失敗は「保存をもう一度試す」。

---

## 2. 画面のどこに課金の入口・表示があるか（行番号付き）

| 場所 | ファイル・行 | 出る条件 | 中身 |
|---|---|---|---|
| 結果画面の入口カード「Kiriに続けて聞く」 | `SpiritualDiary.jsx` 2460–2496 | `CHAT_UI_BUILD && talkAvailable`（結果画面、振り返りボタンの下、「入力へ戻る」の上） | アバター・見出し・「Kiriと話す（月額）」・説明・主ボタン（`entryCardView.primaryLabel`）・価格の注記・未購読で会話ログがあれば「これまでの会話を読む」・開発プレビュー時の注記（2494 行） |
| 購入画面（下から出るシート） | `PaywallSheet.jsx` 全体、描画は `SpiritualDiary.jsx` 2040–2051 | `IAP_BUILD && showPaywall` | 上から: アバター(65) → 商品名(66) → 「月額の自動更新サブスクリプション」(67) → 約束 2 つ(70–85、`kiriTalkPromises()`、アイコン MessageCircle/BookOpen) → 価格の箱(100–109) → 購入ボタン(110–120、未購読のみ) → 案内(124) → 注意書き(126) → AI 送信の告知(127) → 購入を復元・（購読中なら）サブスクリプションを管理・利用規約・プライバシーポリシー・特商法表記(129–147)。取得失敗時は再読み込みの箱(87–97) |
| チャット欄 | `KiriChatPanel.jsx`、描画は `SpiritualDiary.jsx` 2026–2039 | `CHAT_UI_BUILD && showChat` | 見出し「Kiriに聞く」(145)・AI 生成の注記(153、常時)・読むだけの欄(174–184：`KIRI_TALK_READ_ONLY_NOTE` と「Kiriと話すを始める」→ `onOpenPaywall`)・入力欄(186–190) |
| 設定の「Kiriと話す」欄 | `SpiritualDiary.jsx` 1178–1227（`renderTalkSettings`）、呼び出し 1247 | `IAP_BUILD && iapActive` | 購読中: 状態バッジ（利用中／無料期間中）・次の更新／終了予定の日付・サブスクリプションを管理・購入を復元。未購読: 「いまの状態 使っていません」・購入を復元。案内(1225) |
| 設定モーダルの高さ | `SpiritualDiary.jsx` 1237 | `lockNative || iapActive` で中スクロール | — |
| 法務ページ | `src/app/terms/page.js`、`support/page.js`、`privacy/page.js`、`legal/page.js` | 常時（Web にもある） | 価格の数字は書かない（「アプリ内の購入画面に表示」）。「1日60通」「新しいものから1,000件まで」はテストで定数と結ばれている |

いまは「購読中」であることを示す見た目は、設定の状態バッジ（1197 行の丸枠）と、入口カードのボタン名が「Kiriに聞く」に変わることだけ。チャット欄・結果画面に購読中の印は無い。

---

## 3. 購読者と非購読者で何が違うか

| | 非購読（または期限切れ・解約後） | 購読中（トライアル含む） |
|---|---|---|
| 入口カードの主ボタン | トライアル適格「最初の1週間は無料で試す」／不適格「Kiriと話してみる」→ 購入画面 | 「Kiriに聞く」→ チャット |
| 入口カードの注記 | 「（その後 ）月額¥480・いつでも解約できます」（価格が取れたときだけ） | なし |
| 「これまでの会話を読む」 | 会話ログがあれば出る | 出ない（主ボタンで同じ欄が開く） |
| チャット欄 | `readOnly`: 読むだけ＋「Kiriと話すを始める」 | 送信できる |
| 購入画面 | 購入ボタンあり | 購入ボタンなし・「サブスクリプションを管理」あり（ただし通常の導線では購読中に購入画面は開かない） |
| 設定 | 「使っていません」＋復元 | 状態・更新日・管理・復元 |
| サーバー | 403 `not_entitled`（危機の言葉だけは固定文が返る） | 1 日 60 通まで |
| 無料のまま使えるもの | 入力→読み解き（Sonnet）→結果・履歴・振り返り・バックアップ（どちらも同じ） | 同左 |

有料の価値は今「チャットを送れること」だけ。会話ログの閲覧・保存（1,000 件）は購読と無関係に端末に残る。

---

## 4. キーが無い間の挙動（D-31）

- iOS: `NEXT_PUBLIC_REVENUECAT_IOS_KEY` が無い `ios:build` は IAP='0' で書き出す → `IAP_BUILD=false`・`CHAT_UI_BUILD=false`（プレビューも本番では '0' 固定）→ 入口カード・購入画面・チャット欄・設定の欄は**書き出しに入らない**。今の公開版（D-45）と同じ見た目。
- Web: いつも IAP='0'。購入まわりはバンドルに無い（`check-web-bundle.mjs` が `cf:deploy`/`cf:upload` 前に検査）。
- サーバー: `REVENUECAT_SECRET_KEY` が無ければ全員 403。
- 実行時: IAP='1' でもネイティブでない・キー空なら `isIapEnabled()` は false → `iapActive` は false のまま → 入口カード（`talkAvailable`）も設定欄も出ない。
- 新機能も同じ規律に乗せる: **キーが無いビルドでは見た目も挙動も変わらない**こと。

---

## 5. テストの規律

### 5-1. 禁止語
- `src/lib/__tests__/kiriTalk.test.js` 26 行 `FORBIDDEN = /暗号化|パスワード|占い|無制限|パターン分析|開発プレビュー|StoreKit|プレミアム/`。
  - `kiriTalk.js` の全ビュー関数の戻り値（購入画面・入口・エラー・通知）を検査（216–228 行）。
  - **ファイル丸ごと**（コメントを除いた本文）を検査: `PaywallSheet.jsx`、`KiriChatPanel.jsx`、`kiriTalk.js`（230–233 行）。→ 新しい購入まわりのファイルを作ったら、この `it.each` の配列に足すこと（足さないと規律が効かない）。
  - 注意: 「プレミアム」も禁止。UI 名や変数名に `premium` は英字なので通るが、日本語の「プレミアム」は画面にもコメント以外の文字列にも書けない。
- 購入画面の必須要素（247–254 行）: `KIRI_TALK_NAME`、「月額の自動更新サブスクリプション」、`kiriTalkPromises`、`priceLabel`、「購入を復元」、`href="/terms"`、`href="/privacy"`、`KIRI_TALK_AI_NOTICE`、「サブスクリプションを管理」、`aria-modal="true"` が `PaywallSheet.jsx` のソースに含まれること。→ 購入画面を作り直すときは、これらの文字列を同じファイルに残す（別部品に分けるならテストも直す）。
- 約束は「2 つだけ」（33 行のテスト）。約束を増やすならテストを意図して変える。
- チャット欄に `{KIRI_TALK_AI_GENERATED_NOTE}` が必ずある（262 行）。
- `kiriTalk.js` のモジュール直下は `export const X = "文字列";` と関数だけ（235–239 行）。配列・オブジェクト・テンプレート文字列を直下に置くと、使われていなくても Web バンドルに残る（next 16 で確認済み、とコメント）。

### 5-2. 法務テスト（`src/lib/__tests__/legalPages.test.js`）
- terms/support/privacy/legal に「暗号化」「パスワード」「開発プレビュー」を使わない。
- terms/support/legal に価格の数字（480・¥・○円）を書かず、「アプリ内の購入画面に表示」と書く。
- terms/support の「1日N通まで」は `USER_DAILY_LIMIT_DEFAULT`（=60、`apiGuard.js` 167 行）と一致。
- 会話の保存件数は `MAX_CHAT_MESSAGES`（=1000）と一致、「この端末に、新しいものから1,000件まで残ります」の文。
- privacy: RevenueCat には匿名 ID と取引情報だけ・起動時に送られる・Web では送らない・日記と会話は送らない、Upstash の保存内容（権利 最長10分・日次回数 最長2日）。
- 全法務ページで「占い」「占う」「運勢」「占術」を使わない。
- → 新しい有料機能で「サーバーに何かを置く」「別の事業者に送る」「上限の数字」が増えるなら、法務ページとこのテストを同時に直す必要がある。

### 5-3. Web バンドル検査
- `scripts/lib/webBundle.mjs` の `WEB_BUNDLE_FORBIDDEN`: 「Kiriと話す」「1日60通」「購入を復元」「月額の自動更新」「Kiriに続けて聞く」「解約したあとも」「kiri-iap-mock」「checkTrialOrIntroductoryPriceEligibility」。生の文字と `\uXXXX` の両方で探す。
- 使い方: `node scripts/check-web-bundle.mjs .next/static`（`next build` 直後）。既定は `.open-next/assets/_next/static`。
- → 新しい有料機能の固有の文言（例: 新しい約束の見出し）も、ここに目印を 1 つ足すと「Web に漏れていない」ことを機械で守れる。テストは `scripts/__tests__/webBundle.test.js`（16 行で目印の中身を確認しているので、足したらそちらも）。
- iOS 側は `scripts/lib/iosBuild.mjs` の `PREVIEW_UI_MARKERS`（「開発プレビューでKiriに聞く」「Kiriとの対話（プレミアム）」「StoreKit」は全ファイル）と `PREVIEW_UI_BUNDLE_MARKERS`（「開発プレビュー」「kiri-iap-mock」は `_next/` 内）を本番書き出しで検査。

### 5-4. その他、課金まわりのテスト
- `purchases.test.js`（IAP 無効・ネイティブの各分岐・モック・表示スナップショット境界 E-01/E-02・Proxy を await しない）
- `entitlement.test.js`、`apiRoutes.test.js`（危機→権利→上限の順、ログに本文や ID を出さない）、`nextConfigFor.test.js`、`iosBuild.test.js`
- 確認コマンド: `npm test` / `npm run lint` / `npm run build` / `npm audit --omit=dev`、そして `node scripts/check-web-bundle.mjs .next/static`。

---

## 6. 拡張するときに触るべき場所と、壊しやすい場所

### 触るべき場所
- **文言・出し分け**: `src/lib/kiriTalk.js`（純粋関数。テスト `kiriTalk.test.js`）。約束の追加は `kiriTalkPromises()` と `PaywallSheet.jsx` の `PROMISE_ICONS`（16 行）を一緒に。
- **購入画面の見た目**: `src/components/PaywallSheet.jsx`（`.kiri-paywall-sheet` は `src/app/globals.css`）。
- **購読中の見た目**: 入口カード（`SpiritualDiary.jsx` 2460–2496）、チャット欄の見出し（`KiriChatPanel.jsx` 145）、設定の欄（1178–1227）。
- **新しい有料機能の権利判定（画面）**: `talkEntitled`（815 行）を使う。`talk.entitled` だけを見ると開発プレビューで開かない。
- **新しい有料機能がサーバーで AI を呼ぶ場合**: `/api/chat` と同じ順（危機 → `checkChatEntitlement` → 購読者ごとの上限 → 全体上限 → AI ＋ `SAFETY_GUIDANCE`）。`createUserDailyQuota` は route 名ごとにキーを分けられるか**未確認**（今はチャット専用の 1 本。新しい上限を作るなら apiGuard.js を読んでから）。
- **端末内保存**: 7 章の作法。

### 壊しやすい場所
1. **Web バンドルへの漏れ**: 新しい部品・モジュールを `IAP_BUILD`／`CHAT_UI_BUILD` の分岐の外で使う、またはモジュール直下に配列・オブジェクト（`Object.freeze` 含む）を置くと、Web 本番に購入の文言が残る。`next build` 後に `check-web-bundle.mjs .next/static` で必ず確かめる。
2. **`talkOfferingRequested` と `reloadTalkOffering`**: 1 回だけ読む仕組み。条件を変えると offering の読み込みが無限に走るか、期限切れ後にトライアル表示が残る（F-B7）。
3. **購入の表示スナップショット**（`purchaseToken`・`acceptedOffering`）: 価格表示を作り直すときに `offering` を作り直したり複製して別物を渡すと `offering_changed` になる。`onPurchase?.(offering)` には `getChatOffering()` が返したそのものを渡す。
4. **Capacitor の Proxy**: プラグインのオブジェクトを async 関数から返さない・await しない（永久に待つ）。`purchases.js` は `plugin`（モジュール）を持つ形にしている。
5. **`talkStateAfterPurchase`（F-B8）**: 購入直後の読み直しで「権利なし」に上書きしない仕組み。購入後の演出を足すときに `setTalk(await getEntitlementState())` を直に書くと壊れる。
6. **`purchasePending` と `verifiedPurchase`**: 購入直後の 403 を「反映待ち」と言い分ける仕組み。チャット欄を作り直すときに残す。
7. **`PaywallSheet` の `busyRef`**: 購入中はシートを閉じない（App Store のシート表示中）。22–24 行の空行は名残（中身なし）。
8. **危機対応の順番**: 有料機能でも `detectCrisis` を権利判定より先に。チャット欄の `SupportCard`（170 行）も残す。
9. **法務の数字**: 60 通・1,000 件を変えると法務テストが落ちる（意図した変更なら法務ページも同時に）。
10. **`.next` の共有**: `ios:build` と `next dev`／`cf:build` を同時に走らせない。

---

## 7. 端末内保存の仕組み（D-22）と、新しい保存キーを足すときの作法

### 仕組み
- `src/lib/storage.js`: `initStorage()`（起動時 1 回、非同期）と `getStorage()`（同期の `getItem/setItem/removeItem`）。
  - Web: localStorage（読めなければメモリ。書き込み失敗は overlay に残して失敗キーとして通知）。
  - iOS: 起動時に `NATIVE_STORAGE_KEYS` と Preferences にある全キーをメモリへ読み、書き込みはメモリ（同期）＋ Preferences へ write-through（キーごとに直列・最後の値が勝つ）。
  - 一度きりの移行: `spiritual-diary.migrated.v1` が無ければ、localStorage にある `NATIVE_STORAGE_KEYS` だけを Preferences へ**コピー**（元は消さない）。
  - 完了確認: `flushStorageWrites({ keys })` が失敗キーを `StorageWriteError` で投げる。`retryStorageWrites()` で再試行。状態は `subscribeStorageStatus`。
  - 初期化前の `getStorage()` 書き込みは禁止（ネイティブでは pending に溜まる）。
- 今のキー: `spiritual-diary.history.v1`、`spiritual-diary.profile.v1`、`spiritual-diary.chat.v1`、`kiri-analysis-cache-v1`、`spiritual-diary.consent.v1`、`spiritual-diary.lock.v1`、（`spiritual-diary.history.quarantine.v1`、`spiritual-diary.migrated.v1`）。
- 読み書きは `src/lib/dataIntegrity.js` の `readStoredData(storage, key, { fallback, validate, array, maxItems, keepLast })` と `assertDataWritable(storage, key)`（壊れた原本がある間は上書きしない）。壊れたら `getDataIssues` に出る。
- 会話ログ: `saveChatHistory` は `role`・`content`・`support` だけを保存する（他のフィールドは落ちる）。`validChatMessage` は 1 件の文字数上限と `isSystem !== true` を見る。バックアップ取り込み側（`dataIntegrity.js` 153 行付近）は chat を 1,000 件・`validChatMessage` で検査。

### 新しい保存キーを足す作法
1. キー名は `spiritual-diary.<名前>.v1`。モジュールに `export const XXX_STORAGE_KEY` と load/save/clear の関数を置き、`storage` を引数で受け取る（`chatHistory.js` が手本）。
2. `storage.js` の `NATIVE_STORAGE_KEYS` に足す（足さないと iOS の移行・起動時読み込みの「必ず読む」対象にならない。Preferences にすでにあるキーは読まれるが、localStorage からの移行はされない）。
3. 読むときは `readStoredData` ＋ 検証関数、書くときは `assertDataWritable` → `setItem` → 呼び出し側で `flushStorageWrites({ keys: [KEY] })` を待ってから「保存しました」を出す。失敗と破損原本を隠さない（CLAUDE.md）。
4. 削除の範囲を決める: 記録なら `deleteAll.js` の `clearAllRecords` と `hasAnyRecords` に足し、プライバシーポリシーの削除の記述（法務テスト 126 行）も合わせる。設定なら消さない（同意・ロックと同じ扱い）。
5. バックアップに含めるか決める: 含めるなら `backup.js` の `BACKUP_KEYS`・書き出し・取り込みの検証（`dataIntegrity.js` の backup 検証）・テスト。含めないなら理由を DECISIONS に。
6. 既存データを消さない移行方針を先に決める（CLAUDE.md）。値の形を変えるなら `.v2` の新キーにして旧キーから読み替える。
7. サイズ: iOS Preferences は 1 値ごとに全体を書き直す。会話 1,000 件で最悪約 5.4MB（UserDefaults の約 4MB 警告を超えうる）。大きくなる保存は件数上限を決めること。
8. テスト: `storage.test.js`（ネイティブの読み込み・移行）、新モジュールの単体テスト、`deleteAll`・`backup` のテスト。

---

## 8. Playwright で結果画面と購入シートを AI なしで出す方法

前提: 共用の Playwright MCP は使わない。`/private/tmp/claude-501/-Users-usausagi/b856bdf9-18c1-4d2a-a591-070fa4679c2d/scratchpad/qa/` の `node_modules/playwright`（WebKit）を使い、スクリプトもそのフォルダに置いて `node` で実行する。

### 8-1. dev サーバー（モック購入あり）
```
cd /Users/usausagi/Documents/AI_Playground/spiritual-diary-qa/premium-20261116
NEXT_PUBLIC_KIRI_IAP=1 NEXT_PUBLIC_KIRI_IAP_MOCK=1 npx next dev -p 3931
```
- `nextConfigFor` は dev のときだけ IAP=1・MOCK=1 を通す。モックは Web でも有効（`native` 不要）なので、ブラウザで入口カード・購入画面・設定の欄が出る。
- モックの中身: ¥480・「1週間」の無料トライアル適格・購入で entitled（期限 7 日）。**メモリ上だけなので、ページを読み込み直すと未購読に戻る**。購読中の画面を撮るには、同じページのまま購入ボタンを押す。
- モックの App User ID は `$RCAnonymousID:0000000000000000000000000000c0de`（サーバーの形式に合う）。
- `.env.local` は作業ツリーに無い（`.env.example` のみ）。`/api/analyze`・`/api/chat` はストア未設定で 503 になるので、必ずブラウザ側で route を差し替える。
- 終わったら dev サーバーを止める。`npm run build` と同時に走らせない（`.next` 共有）。

### 8-2. 下ごしらえ（localStorage）
`page.addInitScript` で、読み込み前に次を入れる（同意は v3 でないと同意画面が出る）:
```js
localStorage.setItem('spiritual-diary.profile.v1', JSON.stringify({ nickname: 'テスト', birthDate: '1990-04-15', birthTime: '', gender: '' }));
localStorage.setItem('spiritual-diary.consent.v1', JSON.stringify({ version: 3, acceptedAt: new Date().toISOString() }));
// 「これまでの会話を読む」を出したいときだけ:
// localStorage.setItem('spiritual-diary.chat.v1', JSON.stringify([{ role: 'user', content: '…' }, { role: 'assistant', content: '…' }]));
```
- 誕生日が正しければ起動時は入力画面（`initialStepFor`）。
- `addInitScript` は読み直しのたびに走るので、テスト中に保存された値を上書きしてしまう点に注意（1 回だけにしたいなら `sessionStorage` に印を置いて分岐）。

### 8-3. `/api/analyze` の差し替え（合成の結果）
```js
await page.route('**/api/analyze', (route) => route.fulfill({
  status: 200, contentType: 'application/json',
  body: JSON.stringify({ success: true, data: {
    deepMessage: '霧の谷に、今日は小さな灯りがともっている。…',
    innerMessage: '…', actionAdvice: '…',
    analyzedAt: new Date().toISOString(), support: false,
    themeScores: { work: 62, love: 55, money: 48, health: 70 },
    todayHints: {
      color: { value: '藤色', message: '…', bgColor: '#b9a7d6', textColor: '#1b1530' },
      number: { value: 3, message: '…' }, direction: { value: '東', message: '…' }, distance: { value: '近く', message: '…' },
    },
    saju: {
      birth: { hasBirthTime: false, year: '庚午', month: '庚辰', day: '甲子', hour: null, zodiac: '午' },
      today: { year: '丙午', month: '己亥', day: '甲子', dayDescription: '…', hour: null, hourDescription: null },
      taiun: { available: false, current: null }, note: '',
    },
  } }),
}));
```
- 画面が読むフィールドは上で足りる（`SpiritualDiary.jsx` の `result.*` を grep して確認。`todayHints` 各項目の `value`・`message`、色だけ `bgColor`・`textColor`、`saju.birth/today` は柱の文字列、`taiun` は `available/current/age/pillar`）。`todayHints` の値の型（数字か文字か）は**推測**。崩れたら `src/lib/todayHints.js` の戻り値に合わせる。
- 本物の形がほしいときは過去の手法（`docs/plans/2026-10-10/readability/report.md` 16 行）: サーバーの fetch を差し替え、`api.anthropic.com` 宛てだけ固定文を返して実ルートで 1 回計算させた応答を保存して使う。実 AI は呼ばない。
- 2 回目以降は同じ暦日・同じ入力なら端末キャッシュ（`kiri-analysis-cache-v1`）が使われ、route は呼ばれない。

### 8-4. 結果画面まで
1. `page.goto('http://localhost:3931/')`
2. `page.getByLabel('記録する').fill('今日は海を見た')`
3. `page.getByRole('button', { name: 'Kiriに読み解いてもらう' }).click()`
4. 霧の遷移（setTimeout が 2 段）を待つ: `await page.getByRole('heading', { name: 'Kiriに続けて聞く' }).waitFor()`

### 8-5. 購入シート・購入（モック）・チャット
1. 入口カードのボタン「最初の1週間は無料で試す」を押す → 購入シート（`role=dialog` 相当、見出し `#kiri-paywall-title`「Kiriと話す」）。価格の箱に「月額 ¥480」「最初の1週間は無料・その後は毎月自動で更新」、ボタン「1週間 無料で試す」。
2. 読み込み中・失敗の状態を撮るなら、モックでは `getChatOffering` は即時なので、読み込み中は撮りにくい（**推測**: 状態の撮影は `paywallView(undefined/null)` を使う比較ページの方が早い）。
3. ボタン「1週間 無料で試す」→ モックで entitled → シートが閉じてチャット欄が開く。
4. チャットは route で返す:
```js
await page.route('**/api/chat', (route) => route.fulfill({ status: 200, contentType: 'application/json',
  body: JSON.stringify({ success: true, reply: '……その言葉、霧の向こうで少し光ったよ。どのあたりが気になった？' }) }));
```
   失敗の表示は `{ status: 403, body: { success: false, code: 'not_entitled' } }`、`429 user_daily_limit`、`503 chat_unavailable` など。
5. 購読中の設定の欄: ヘッダーの設定ボタン → 「Kiriと話す」欄に「無料期間中」バッジ・「次の更新 ○月○日」・管理・復元。
6. 未購読の読むだけ欄: 会話ログを入れて読み込み直し → 入口カード「これまでの会話を読む」。
7. 幅は WebKit で 375px と 1280px。スクリーンショットは scratchpad の下へ。

---

## 9. 要点（10 行）

1. 課金は 3 重の壁: ビルド時定数（Web は常に IAP='0'、iOS はキーかモックがあるときだけ）→ 実行時 `isIapEnabled()`/`iapActive` → サーバーの RC 照会（秘密キーが無ければ全員 403）。キーが無い間は今の見た目のまま（D-31）。
2. 流れ: 起動で RC 設定と購読状態 → 結果画面で offering を 1 回読む → 入口カード → 購入シート（開くたびに読み直し）→ 表示スナップショット一致で購入 → 権利が付けばそのままチャット。
3. サーバー `/api/chat` の順は 危機（固定文・権利不要）→ 権利（Redis 10 分/1 分キャッシュ）→ 購読者 60 通/日 → 全体 500 通/日 → Haiku 5.5（`SAFETY_GUIDANCE` 付き）。
4. 課金の表示は 4 か所: 結果画面の入口カード（SpiritualDiary 2460–2496）、購入シート（PaywallSheet）、チャット欄の読むだけ欄（KiriChatPanel 174–184）、設定の欄（1178–1227）。購読中の印は設定のバッジだけで、他は弱い。
5. 有料の価値は今「送信できること」だけ。会話ログの閲覧・保存（1,000 件）は購読と無関係。
6. 禁止語テストは「占い・暗号化・パスワード・無制限・パターン分析・開発プレビュー・StoreKit・プレミアム」で、PaywallSheet/KiriChatPanel/kiriTalk.js はファイル丸ごと検査。新しい購入まわりのファイルはテストの対象配列に足す。
7. `kiriTalk.js` 直下は文字列リテラルと関数だけ（配列・オブジェクトは Web バンドルに残る）。新しい固有文言は `WEB_BUNDLE_FORBIDDEN` に目印を足し、`next build` 後に `check-web-bundle.mjs .next/static`。
8. 壊しやすい所: offering の表示スナップショット、`talkStateAfterPurchase`、`purchasePending`、Capacitor Proxy を await しない、危機対応の順番、法務の数字（60・1,000）。
9. 新しい保存キーは `spiritual-diary.<名>.v1`＋`NATIVE_STORAGE_KEYS` 追加＋`readStoredData`/`assertDataWritable`/`flushStorageWrites`、削除（`clearAllRecords`）とバックアップの扱いと法務の削除記述を同時に決める。
10. 画面確認は `NEXT_PUBLIC_KIRI_IAP=1 NEXT_PUBLIC_KIRI_IAP_MOCK=1 npx next dev -p <番号>`＋localStorage にプロフィールと同意 v3＋`/api/analyze`・`/api/chat` を route で合成応答。モック購読は再読み込みで消えるので同じページで撮る。
