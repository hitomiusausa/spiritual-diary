## ★★★★★★★★ 次回はここから（2026-12-12 未明・D-61 夜の結果を短く＋ハミングの静かな画面・未 push）
- **きっかけ**：ひとみうさが iPhone（1.0 (6)）で「今日のメッセージ（夜の結果）のページ全体が縦に長い」。375px で測ると 2281px（約 2.8 画面。ハミングのカードだけで 540px）。
- **決めたこと（D-61・見比べ＝`docs/plans/2026-12-11/result-length/` index → round2 → round3）**：今日の記録カードをなくして 1 行「書いた記録は、左上の「振り返り」で読めます。」／購読中は丸い Kiri 1 つ（息2＝輪の明滅＋わずかにふくらむ）・未購読は今のカードのまま／ハミングは入口のボタン 1 つ（曲名なし・再生中は月が息をする＋灯りが漂う）→ 別の全画面「静かな画面」（説明文は「。」で改行・流れ始めたら灯りだけ・ふれると選ぶ部分が出る）／設定のハミングも同じ入口／無料期間の終わりの文は細い枠で下に・手紙の行は丸のすぐ下。
- **できたこと**：`abce100`→`24332f3`→`b2545cb`→`96f24b5`（この枝・**未 push**）。test 1414・lint 0・build・cf:build＋check-web-bundle OK。WebKit 375/1280 で全状態を確認。結果画面は購読中 1364px・未購読 1424px。絵は `/private/tmp/claude-501/s/420374261781/scratchpad/kiri-d61/shots/`（数日で消える）。
- **購読中の見た目を手元で出す**：`NEXT_PUBLIC_KIRI_IAP=1 NEXT_PUBLIC_KIRI_IAP_MOCK=1 /usr/local/bin/npx next dev --webpack -p <port>`（ハミングは sleepAudio.js の見せかけの再生で動く・音は出ない）。
- **次**：① ひとみうさが絵を見て OK なら push（ひとみうさ）→ check-runs success を確認 → ② TestFlight 1.0 (7)（D-60 の購入画面 4 行もここから）→ ③ 実機で見る所＝本物の音・ロック中の再生・静かな画面をひらいた直後の一瞬・safe-area・VoiceOver・ロックから戻ると結果画面（D-57）・文字を大きくする設定 ④ 1.0 (6) で聞けていない所（朝の画面・夜の「明日へのひとこと」・おかえり・特別サイトの iPhone 確認）
- 気になる残り：寄り添いの日の相談窓口カードのリンク 1 つが 44px 未満（前から）。静かな画面で選ぶ部分を出したとき、後ろの「止める」にキーボードで移れる。

## ★★★★★★★ 2026-12-10 深夜・Kiri 特別サイトを本番公開
- **特別サイト（kugainc.com/kiri・日英）**：置き場＝`/Users/usausagi/Documents/AI_Playground/spiritual-diary-qa/kuga-site-kiri`（枝 kiri-special-20261210・d9fb198 を main に push 済み）。消えたときの控え＝`docs/plans/2026-12-10/kuga-site/0001〜0007`（kuga-corporate-site の main e0f902e の上。11-16 の古い patch は使わない）。見るには `python3 -m http.server 8931` → http://127.0.0.1:8931/kiri.html
- **アプリ側（D-60・main=148e29a 本番反映済み）**：ハミングを購入画面の約束・規約・サポート・特商法に入れた。test 1390・lint・cf:build・check-web-bundle OK
- **12-11 並ぶボタンを同じ横幅に・試し聴きの余白（控え 0014・公開済み・本番確認済み）**
- **スマホの手直し（控え 0012）と、画面の画像をタップで拡大（控え 0013・画像は 780px に差し替え）。12-10 23:50 ごろ公開済み・本番確認済み（日英 × 375/1440）**：メニューは右上の小さなボタン（下へ読む間は隠れる）・近日公開の文字・Kiri の絵を小さく・文は両端そろえ・Safari の上下を夜色・試し聴きはカードの外へ
- **12-10 深夜 公開済み**：https://kugainc.com/kiri ・ /en/kiri（英語は概略だけ）。次：① 実物の iPhone で矢印・スワイプ・背景・試し聴きを見てもらう ② 購入画面の4行は iOS 1.0 (7) から。iPhone で確認 ③ 審査前に ASC のサブスク説明をそろえる ④ App Store 公開が決まったら、サイトの「近日公開」を価格と購入リンクに替える
- アプリの画面の絵は、本番に架空の記録を入れて撮った（390×844・2倍）。アプリの見た目を変えたら撮り直す


### 12-10 深夜 特別サイトの追加（公開済み）
- 02 Journal に「もっと詳しく」の画面を追加（4枚ならび）。朝の見本は明るい「杏色」に撮り直し（架空の生年月日 1989-11-21・08:30）。
- Talk with Kiri を有料版の見せ場に作り直し：会話・月の手紙・ハミングの実画面＋40秒の試し聴き3曲（`assets/audio/`）＋「はじめて購読する方は1週間無料」（規約の記載に合わせた）。価格はこれまでどおり App Store の表示へ案内。
- Kiri の丸い印を高画質に差し替え。読み込む CSS の版番号が古いまま（20261116b）だったのも更新。
- 03 と 04 を入れ替え（03 Talk with Kiri・04 Care）。1100px 以下ではアプリの画面のカードを横スクロールに（点つき）。
- 控えパッチ: `docs/plans/2026-12-10/kuga-site/` 0001〜0011
- 英語ページは概略だけにした（スクショ・有料版の紹介・書類リンクを外し「English version coming soon」）。**英語版アプリを出したら、サイトの e043984 の en/kiri.html を土台に詳細を戻し、英語のスクショに替える**
- 横スクロールに左右の矢印・背景を節ごとに移ろう光＋星＋霧に・日本語は語のまとまりで折り返す（文を直したら `docs/plans/2026-12-10/kiri-site-wrap.py` を kiri.html に走らせる）
## ★★★★★★ 次回はここから（2026-12-10 夜おわり・本番反映済み＋TestFlight 1.0 (6) アップロード済み）
**いまの状態**: main=6dccbbd が本番（kiri.kugainc.com）に反映済み。TestFlight 1.0 (6) はアップロード済み（Apple の処理・内部グループへの追加は未確認）。審査にはまだ一度も出していない。

**次にやること**
1. ひとみうさに iPhone（1.0 (6)）の結果を聞く
   - 朝の画面：文が言葉の途中で折れない／時計の帯の境目／距離感の点線／正面の Kiri／夜は「今日も、おつかれさま」
   - 夜の結果（**まだ一度も見ていない**）：「今日のふり返り」と金のふちの「明日へのひとこと」
   - おかえり（16 時以降の最初の 1 回だけ）：Face ID のあとにふわっと出て消えるか
2. 1.0 (6) が内部グループ「Kiri 内部テスト」に入っているか
3. 審査前の残り：購入テスト・審査用スクショ・規約とサポートと ASC にハミング・ASC 説明文「書き出しの問いつき」・「サインインが必要です」のチェック

**注意**：本番の読み解きは同じ回線で 1 日 10 回まで（検証で使い切ると、ひとみうさの Wi-Fi でも出なくなる。実 AI の検証は手元のサーバーで）。push の前に `npm run cf:build && node scripts/check-web-bundle.mjs`、push のあとに check-runs が success か見る。

## ★★★★★ 2026-12-10 の記録（main push＋TestFlight 1.0 (4) アップロード済み）
- **★本番の組み立ての失敗（12-10 発見）**：7ecd3cf（D-57）以降、`check-web-bundle` が「Web に購入の部品が混ざっている」と止めていた。**564ed2d と d879166 の push はどちらも本番に出ておらず、本番は 8ee1440 のまま**だった。購入の処理の先頭に `if (!IAP_BUILD) return` を足して直した（Cloudflare のログは未確認・手元で同じ失敗を再現→解消）。**push のあとは必ず** `gh api repos/hitomiusausa/spiritual-diary/commits/<sha>/check-runs` が success かを見る。push の前は `npm run cf:build && node scripts/check-web-bundle.mjs`
- **12-10 夜・ひとみうさの iPhone 確認（1.0 (5)）を受けた直し（**main=6dccbbd・本番反映済み・TestFlight 1.0 (6) アップロード済み 12-10 夜**。配布と iPhone の確認はこれから）**：①おかえり＝正面の Kiri（`public/kiri-front.png`。`kiri.png` から切り抜き）・丸なし・約 4.7 秒でふわっと（ロックが開くまで動きも止める）②朝の文＝案 A まん中ぞろえ・文節で折る（`src/lib/phrases.js`＝BudouX の分け方＋モデルだけ。npm の budoux は入れない）③朝の画面の下の Kiri も正面・丸なし。見比べ＝`docs/plans/2026-12-10/whisper-polish/`
  - 追加の直し（ひとみうさ了承）：距離感の点線は丸の手前で止める・時計の帯の境目をなめらかに・夜に見たときの結びは「今日も、おつかれさま」（「。」なし）。iPhone の版は 1.0 (6)／**iPhone で未確認**：夜の結果（今日のふり返り・明日へのひとこと）
- **main=7aa5515 は本番に反映済み（12-10 確認。Workers Builds success・朝夜の画面の文言あり・購入の部品なし）**
- **★読み解きがときどき失敗する（502）**：呼び名を引用符で囲んで渡していたため、モデルが `"うさ"さん` と写して JSON が壊れていた（本番で 5 回中 3 回・手元で生の返事を見て確認）。直し＝呼び名は記号を落として引用符なしで渡す＋返事の形を structured outputs（`output_config.format`）で固定。同じ 5 種の記録×8 種の呼び名で実 AI 40 通×2 回、失敗 0。**main=ecd388f を push し本番反映済み（12-10 16:50 ごろ・Workers Builds success）。本番の実 AI は 2 回だけ成功を確認**（その先は検証で回線の 1 日 10 回の上限に達し未確認。日本時間 0 時に戻る）。**TestFlight 1.0 (5) をアップロード済み（12-10 17:05・Apple の処理待ち。配布と iPhone の確認はまだ）**。iPhone で見る所＝朝の明るい画面の時計の文字の色・Face ID のあとの「おかえりなさい」・夜の結果・読み解きが失敗しないか
- **main=564ed2d を push（ひとみうさ）**、TestFlight **1.0 (4)** をアップロード成功（12-10 14:03）。中身＝ハミング3曲・鳴らない直し（df65289）・D-57・D-58・流す／止めるをやわらかく。test 1344 件・lint・build OK
- 手順：ひとみうさのターミナルで公開キーを `read -s KEY` → `export NEXT_PUBLIC_REVENUECAT_IOS_KEY="$KEY"` → `/usr/local/bin/npm run ios:sync -- --require-iap`。そのあと く！ちゃんが署名なし archive → exportArchive（method app-store-connect・destination upload・teamID JQU8USCS8L・-allowProvisioningUpdates）
- おやすみタイマー30分：ひとみうさは寝ていて止まる瞬間は見ていない。本人の判断で OK とした（コードも確認済み）
- **D-59 朝と夜を分ける**（今日のささやき／今日の記録）を実装・Fable の検証と直しまで済み（d01f74d のあとまで。test 1382 件・その後 push と TestFlight 済み）。細則は DECISIONS.md D-59。上げる前にひとみうさへ確認。判断は全部済み（夜の結果は案C・初めての人は記録から）。次＝ひとみうさに確認してから push → TestFlight build 5
- 次：① Apple の処理後、暗号化「どれでもない」→ 内部グループ「Kiri 内部テスト」に追加 → iPhone で確認 ② 下の★★★★の「次」の③〜⑤
- Kiri の印の絵 A〜D と /private/tmp のハミング素材は消えていた（完成音源はリポにある）。印の絵は要るなら作り直し

## ★★★★ 次回はここから（2026-12-09 深夜・ハミングが実機で鳴った・未 push）
- **Kiriのハミングの3曲を同梱**（ひとみうさが Suno で作曲・23df0b3〜6818d06）：① 霧の谷の子守唄＝ハミングの声入り（4:42・元 Whispers of the Mist）② 木の葉からこぼれ落ちる星たち（6:00・元 Lullaby 6分版）③ 月の湖（7:34）。英語名②は仮。.gitignore の SleepAudio 行を外した。素材と作り方は docs/plans/2026-12-09/humming/suno-prompts.md・仕上げは /private/tmp/claude-501/humming/（数日で消える）
- **ハミングは11月から実機で一度も鳴っていなかった**→ df65289 で直した。原因：Capacitor のプラグインは then にも反応する Proxy（thenable）なのに、src/lib/sleepAudio.js が async 関数から plugin を返して await していた→ネイティブの「then」を待ち続けて「流す」が押されたまま。回帰テストは sleepMusic.test.js の末尾。**ほかでも registerPlugin の戻り値を await・return しないこと**
- **D-57 ロックから戻ったら結果の画面へ**（7ecd3cf・src/lib/lastView.js）：iOS がロック中に WebView を読み込み直すと入力画面から始まっていた。結果を見ていたら端末に覚え、**朝5時まで**（ひとみうさ指定。0〜1時はまだ前の夜）は結果へ戻す。入力・始めの画面へ移ると忘れる。記録の削除でも消える
- **iPhone 実機（開発ビルド）で確認済み 12-09**：鳴る・画面ロック中も鳴る・ロック画面に曲名・ロックを外すと結果の画面のまま・睡眠モードで止まらない。**残り＝おやすみタイマー30分でそっと止まるか**（ひとみうさが寝る前に）。鳴らし始めのとき iPhone の音量が0だった（最初の「聞こえない」はこれも重なっていた）
- 次：① タイマーの結果を聞く ② push（ひとみうさ）→ TestFlight build 4（ヒントの？・名前の白・3曲・鳴らない直し・D-57）③ HUMMING_PROMISE（src/lib/kiriTalk.js）を入れる・/legal と規約・サポート・ASC 説明・審査メモにハミング ④ 特別サイトにハミング ⑤ 審査前に ASC サブスク説明の「書き出しの問いつき」・「サインインが必要です」のチェック
- **12-10 追加**：ハミングの「流す／止める」をやわらかく（灯りの窓と行は .kiri-hum-reveal で約0.9秒の出し入れ・ボタンの色は0.7秒・止めると音は1秒かけて小さく＝softStopSeconds／SLEEP_SOFT_STOP_SECONDS）e508efa。結果の下のボタンを「前の画面に戻る」1つに（D-58）
- Kiri の印の絵：/private/tmp/claude-501/kiri-mark/compare.html の A〜D をひとみうさが選ぶ待ち。kugainc の Kiri ページ文言は patch 0003〜0006（docs/plans/2026-11-16/premium/kuga-site/）

## ★★★ 次回はここから（2026-12-09 夜・main push＋TestFlight 1.0 (3) アップロード済み）
- **main=8ee1440 を push（ひとみうさの依頼）→ Cloudflare 自動デプロイ**。この枝の 99 コミット（季節の会話・/api/letter・ハミング・D-48〜D-56）が本番に入った。伝統色ヒント（D-55）・余白の決まり（D-56）・最後の行の1文字落ち対策（src/lib/keepLastLine.js＝段落の終わり4文字を nowrap。WebKit 375 でヒント 372 文の1字落ち 39→0・2字落ち 48→0）
- **TestFlight 1.0 (3)**：build 番号 3（ad0b11b）・`ios:sync -- --require-iap`（公開キーあり）→ 署名なし archive → export（JQU8USCS8L）→ upload 成功 22:19。成果とログは /private/tmp/claude-501/kiri-tf-build3/（数日で消える）。次＝Apple の処理後に内部グループ「Kiri 内部テスト」へ追加→iPhone で確認
- 次にやること：① TestFlight 3 で本番の新しいヒント（伝統色の玉・色の説明）と余白を確認 ② 購入テスト（下の 11-17 の項目）③ 190 個の確認ページ docs/plans/2026-12-09/hint-words-3/ の「直したい」④ **審査前に**：ASC のサブスク説明文の「書き出しの問いつき」を直す・App Review 情報の「サインインが必要です」のチェックを外す
- Apple の注意 ITMS-90725（12-09 メール）：iOS 26.2 SDK で作った。**2027 年 4 月からは Xcode 27（iOS 27 SDK）以上でないとアップロード・審査に出せない**。今のビルドはそのまま使える。Xcode 27 が出たら上げる
- `npm audit --omit=dev` の残り（wrangler/opennext の道具側・前からあるもの）は公開前に版上げを検討

## ★★ 次回はここから（2026-11-17 夜・課金の接続まで終わり、iPhone の購入テスト待ち）
**今日やったこと**: kugainc.com 特別サイトの絵（ひとみうさ OK・未公開）／D-48 霧の谷の一年＋手紙で仲間の名前を最初に紹介（introduceFriends）／**課金の接続**＝ASC のサブスク（480円・1週間無料・日本だけ）→ RevenueCat（Kiri / kiri_chat / default）→ 本番 Worker に秘密キー → 課金入り TestFlight 1.0 (2) を内部テストに配布。詳細はすぐ下の★。

**次にやること（順番）**
1. **ひとみうさの iPhone の購入テスト結果を聞く**（TestFlight 1.0 (2)）。確かめること：購入画面に 480円・1週間無料／購入（Sandbox・請求なし）／Kiri と 2〜3 通（実 AI の費用に注意）／設定の「無料期間中」と次の更新日／再インストール→購入の復元／Sandbox は更新が早送り（期限切れ→読むだけモードも見られる）。結果は `docs/releases/` に記録
2. 動いたら：購入画面の実機スクショを ASC のサブスク「審査に関する情報」に入れる（→「提出準備完了」）
3. 本番に入れる前の山：このブランチ（agent/premium-20261116・**未 push**）の push と本番サーバー更新の判断（季節の会話・/api/letter はサーバー更新後に効く）、kugainc.com 特別サイトの公開判断（patch 0001/0002）
4. 11-18 以降：Suno の子守唄 3 曲を WAV で → `scripts/polish-sleep-audio.sh` → `check-sleep-audio-clicks.py` → `ios/App/App/SleepAudio/sleep-0N.m4a` → .gitignore の行を外してコミット（いま build 2 に入っているのは JBN の試し曲）
5. 審査提出用のビルド（build 3 以降）：子守唄の差し替え後、`export NEXT_PUBLIC_REVENUECAT_IOS_KEY=…` → `/usr/local/bin/npm run ios:sync -- --require-iap`（ひとみうさのターミナル）→ ビルド番号を上げて archive（署名なし）→ export＋upload（`destination=upload`・teamID JQU8USCS8L）。版のページでサブスクを選んで版ごと審査へ
6. 小さい残り：71 の手紙サンプルの作り直し（introduceFriends 後・2027 年分）／語尾「〜んだよ」の好み／`src/lib/todayHints.js` 94・96 行の色の名前（祝祭・祈り）／実 AI で会話の確認

**ターミナルの注意（ひとみうさ）**: コマンドは 1 行ずつ。`npx`/`npm` が見つからないときは `/usr/local/bin/npx`・`/usr/local/bin/npm` を使う。キーはチャットに貼らない。

## ★2026-11-17 App Store Connect にサブスクを作成（ひとみうさの依頼で く！ちゃんが入力）
- グループ「Kiri Talk」（ID 22583837・日本語の表示名「Kiriと話す」）
- サブスク「Kiri Talk Monthly」＝ `com.kugainc.kiri.talk.monthly`（Apple ID 6835318803）・1か月・**480円**（日本基準で 175 の国と地域を自動計算）
- お試し：**1週間無料**（全 175 の国と地域・2026-11-16 から終了日なし）
- 日本語の表示名「Kiriと話す」／説明「Kiriと言葉を交わせる月額購読。1日60通まで、月の手紙と書き出しの問いつき。」
- **残り**：審査用スクリーンショット（購入画面の実機スクショ）・審査メモ（任意）→ これで「提出準備完了」に。最初のサブスクは**新しいアプリのバージョンと一緒に提出**が必要。配信可否（国と地域）は未設定のまま＝確認する
- 配信可否：**日本だけ**（2026-11-17 ひとみうさ）
- 出し方（ひとみうさと決定）：課金入りビルド → TestFlight で Sandbox 購入テスト → 購入画面のスクショをサブスクに → 版のページでサブスクを選んで版ごと審査へ
- ASC のアプリ内課金キー「RevenueCat Kiri」（キー ID X599VSUS6F・.p8 はひとみうさが保管）
- **RevenueCat 設定済み（2026-11-17）**：プロジェクト「Kiri」（7f33535b）／App Store アプリ「Kiri (App Store)」`com.kugainc.kiri.ios`（.p8・Issuer ID 登録済み）／商品 `com.kugainc.kiri.talk.monthly`（手で登録）／Entitlement `kiri_chat`（商品つなぎ済み）／Offering `default`（current・Monthly パッケージ）
- **残り（ひとみうさ）**：RevenueCat のメール確認／API keys から iOS 公開キー（`appl_…`）を `npm run ios:build` の環境 `NEXT_PUBLIC_REVENUECAT_IOS_KEY` に／v1 秘密キー（`sk_…`）は **2026-11-17 本番 Worker `kiri` の Secrets に `REVENUECAT_SECRET_KEY` を設置済み**（ひとみうさがターミナルで。ローカル `.dev.vars` は必要になったら）。値はチャットに貼らない
- **2026-11-17 課金入り TestFlight 1.0 (2) をアップロード済み**（このブランチ 6b4b56a・`ios:sync -- --require-iap`・公開キーはひとみうさのターミナルの環境変数で・archive は署名なし→export で KUGA 署名→upload。成果とログは scratchpad `kiri-tf-build2/`）。眠る前の音楽は JBN の試し曲のまま。本番サーバーは main のままなので季節の会話・/api/letter はまだ効かない（購入とチャットは今の本番で動く）
- 2026-11-17 build 2：Apple の処理完了・暗号化は「どれでもない」・内部グループ「Kiri 内部テスト」に追加済み（テスト中）。**次＝ひとみうさの iPhone で購入テスト**（TestFlight の購入は自動で Sandbox・請求なし）

# HANDOVER.md — Kiri 現在地

最終更新: 2026-11-17 夜（課金の接続と TestFlight 1.0 (2)＝冒頭の★★。その前は 73 霧の谷の一年・谷の便りを実装＝D-48。まず下の★2026-11-17 夕 → ★2026-11-17 Fable の裁定の実装 → ★2026-11-17 Kiriのハミング → ★2026-11-17 朝 D-47）

新しいセッションでは `CLAUDE.md` → `DECISIONS.md` → この現在地を読む。**今回の監査変更はmainへ未マージ。origin/mainの古い引き継ぎでこの作業ブランチを上書きしない。**

> **2026-11-17 午後 追記**: 手紙で仲間の名前がはじめて出るところに「友だちのハリネズミのハリー／友だちのモモンガのテイル」を添える（ひとみうさの指示・`introduceFriends`・e674cc2・1316 テスト通過）。**71 の見本はまだこの直しの前の文**なので、次に作り直す。ひとみうさの評価は「他はいいと思う」。

## ★ 2026-11-17 夕 霧の谷の一年・谷の便り（D-48・設計 73）

**どこまでできたか**: 73 の便 1〜4 をすべて実装・コミット（`agent/premium-20261116`・未 push）。`925b1be` 便 1 文だけ（書き出し 23 文・擬態語 6 文・暦は気／巡り）→ `891f17f` 便 2 擬態語の見張り・となりの文と同じ語尾にしない・つらい月は暦なし → `93432e6` 便 3 谷の便り 36 話（before）→ `7356929` 便 4 会話（人格に設定集・谷にないもの・雷、いまの谷の季節＝system 3 ブロック・`timeZone`）→ docs（71 作り直し・D-48・審査メモ・この節）。test 67 ファイル/1314 件・lint 0・build・audit 0・Web バンドル検査 OK。ずれの割合 3.4% → 1.6%（stress3）・4.8% → 1.8%（stress2）。
- 73 に無かった判断 1 つ: 語尾の直し方に「よ」を添える形を足した（外すだけだと 18〜20% ずれた。D-48）。便りの 1 文目が「〜た。」と言い切りになりやすい（前の書き出しが「〜たよ。」のため）。
- 審査見本（2026 年 10 月）の書き出しは「十月の木の下は、落ち葉がふかふかに…」に変わった（便りも入る）。審査メモの手紙の段落に便りのことを 1 文足した。

**次にやること**: ① ひとみうさが `docs/plans/2026-11-16/premium/71-letter-samples.md`（2026 年 12 か月・つらい月・追伸の比べ）を読む → ② 実 AI での確かめ（課金を有効にする前の関門に足す・10 通ほど: 「メリークリスマス」「ハリーは元気？」「そっちは雪？」「つらい」のあとに季節が出ないか・3 月に「地震がこわかった」で伸びを出さないか）→ ③ Playwright で 375px のいちばん長い手紙（約 400 字）を 1 枚（今回は未実施）→ ④ 2027 年の見本（今回は省略）→ ⑤ 色の名前の言い換え（73 の 8 章 9・別便）。push はひとみうさの合図で。
- `validateKiriResponse` の「月の名前」警告は関数に足しただけで、route からは呼んでいない（もともと route で使っていない）。

## ★ 2026-11-17 Fable の裁定（70）を実装・手紙に「Kiriと話す」の会話も・単調にしない（D-47 追補 2）

**2026-11-17 午後 追記（72 の実装）**: Fable の読み直し `72-fable-reread.md` の要修正 20 件を入れた（`e362bce` 文の置き換え A-1〜A-19／`502baa4` B-1＝会話から引くのは 8 字以上・？で終わらない・挨拶で始まらない最初の発言＋試験＋見本バックアップに挨拶）。72 の 5 章の 2 点は**推奨（案 A）で実装・ひとみうさ確認待ち**（「おしゃべり」は残す／もやもや等の月は重い月にしない）。71 を作り直し（72 の「いちばん良い見本」は 1 字も変わらず）。ずれの割合 3.5% → 4.6%（A-5「谷の空」の谷が原因・「谷の」を外せば戻る＝裁定待ち）。test 67 ファイル/1292 件・lint 0・build・audit 0・Web バンドル検査 OK。

**次回はここから**: ① ひとみうさが 72 の 5 章（推奨で実装済み）と作り直した `docs/plans/2026-11-16/premium/71-letter-samples.md` を読む（A-5 の「谷の」を外すかも）→ ② ハミングの画面の絵を見る（下）→ ③ 実機でロック中の再生を確かめて本物の 3 曲を入れたら `src/lib/kiriTalk.js` の `HUMMING_PROMISE` を `"on"`（同時に /legal・規約・サポート・ASC・審査メモ）→ ④ push は**ひとみうさの合図で**（この便も push・本番・外部の設定・実 AI なし）。
- **ひとみうさの決定**: 選択肢はすべて案 A。ハミングの見出しの下はひとみうさの文「霧の谷から聞こえてくるメロディ。ゆっくりやわらかなひと時を。」、流れているときの 1 行は「月灯りのそばでそっと静かに止まります。」（時刻は出さない）。くり返しの既定は全曲のまま。くわしくは DECISIONS D-47 の「追補 2」
- **コミット**（`agent/premium-20261116`・未 push）: `93717ee` 一人称・6/8 月 → `df21a31` 数字は日数だけ → `a3f1238` 結び 12 種 → `6a3be6e` Web 検査の目印 → `6ca68af` つらい月 → `c63ac23` 会話に送った時刻 `at` → `4838795` 宛名・つなぎ・引かないとき・会話・単調にしない → `84d3f55` ハミングの 1 行・縁・流れているときの 1 行 → `e2361ba` `HUMMING_PROMISE`（既定 off）→ `c15f775` 規約・特商法・プライバシー・サポート・審査メモ（更新日 2026-11-17）→ `722435a` 年ごとのずらし → `b89bbee` 71・D-47・60 → この節
- **直す場所**: 手紙の言葉 `src/lib/kiriLetterTemplates.js`（書き出し 12×3・ほかの部品は 12 種ずつ。約束はファイルの先頭とテスト）。回し方と見張りの言葉は `src/lib/kiriLetterLocal.js` の `partTurns()`・`watchedWords()`
- **保存の形の追加**: 会話に `at`（送った時刻）。古い会話はそのまま読める・手紙では使わない（日付が無いため）。`/api/chat` には送らない
- **数字**: test 67 ファイル/1289 件・lint 0・build・`npm audit --omit=dev` 0 件・Web バンドル検査 OK
- **画面**（WebKit 375・モック購入の dev・`next dev --webpack -p 3992`）: 見出しの下の 1 行・枠なしの窓（端で薄く消える）・「月灯りのそばでそっと静かに止まります。」・横はみ出し 0・窓と文字の重なり 0・止めると窓が消える・エラー 0。絵は scratchpad の `hum2/375`（05a/05b/05c が 0・8・20 秒、06 が設定）
- **気づいたこと**: 375px で見出しの下の 1 行が「ゆっくりや／わらかな」で折り返す（WebKit は `word-break: auto-phrase` が無い。手動の改行は入れていない）。気になればひとみうさ判断
- **確かめていないこと**: 実機（ロック中の再生・暗い部屋のまぶしさ）、1280px の撮り直し、手紙の言葉の通し読み（Fable 待ち）

## ★ 2026-11-17 Kiriのハミング（D-47 追補・旧名「眠る前の音楽」）

**次回はここから**: ① ひとみうさが画面の絵を見る（下）→ ② 判断待ち ⑥〜⑧（DECISIONS D-47 の最後）→ ③ 実機で全曲くり返しのロック中の切り替わりを聞く（下の手順）→ ④ push は**ひとみうさの合図で**（この便も push・本番・外部の設定なし）。
- **ブランチ** `agent/premium-20261116`（未 push）。コミット: `9ad88d4` 設計（60 の C-追補）→ `1164e94` 画面（呼び名・くり返しの選択と記憶・タイマー 30/60/90・再生中の灯り）→ `59027af` iOS（全曲くり返し・フェード途中の音量の引き継ぎ）→ `170bd63` Fable の裁定 2 を当てる（灯りを霧の側へ・切り替え 2 つ・ロック画面のアルバム名）→ D-47 追補・この節・審査メモ
- **画面**: 結果画面（寄り添いの日を除く）と設定の「Kiriと話す」の中のカード。見出し「Kiriのハミング」→ 曲 3 つ → おやすみタイマー 30/60/90 分 → くり返し（全曲くり返し／1曲くり返し）→ 流す・止める → **流れているあいだだけ**灯りの窓（高さ 112px・丸 3 つ・読み上げない）→ 「◯◯　23:40ごろ、そっと小さくなって止まります」→ 注記
- **直す場所**: 呼び名・選択肢・タイマー・灯りの値は `src/lib/sleepMusic.js`（見出しの下の 1 行 `SLEEP_MUSIC_LEAD`・窓の縁 `SLEEP_GLOW_EDGE` もここの 1 行）。Swift の値（`allowedMinutes`・`allowedRepeats`・`trackOrder`・`trackTitles`）はテストで照合
- **数字**: test 67 ファイル/1272 件・lint 0・build・`npm audit --omit=dev` 0 件・Web バンドル検査 OK（目印を「Kiriのハミング」に）・シミュレーター向け `xcodebuild`（署名なし）BUILD SUCCEEDED
- **画面の確認**（WebKit・モック購入の dev）: 375・1280 で横はみ出し 0・灯りの窓と文字の重なり 0・止めると窓が消える・選択が `localStorage` に `{"repeat":"one"}`／`{"repeat":"all"}` で残る・reduced-motion で動きが止まり丸が残る・ページのエラー 0。絵は scratchpad の `hum/375`・`hum/1280`・`hum/375-reduce`（05a/05b/05c が 0 秒・8 秒・20 秒）
- **気づいたこと**: この worktree の `next dev`（Turbopack）が古い `globals.css` を出し続けた（再起動しても）。`next dev --webpack` では新しい CSS が出た。CSS を直して画面を見るときは注意
- **実機で確かめる手順**（できていない）:
  1. 本物の 3 曲を置いたまま `npm run ios:sync:dev` → Xcode で実機
  2. 「全曲くり返し」「30分」で、**曲の終わり近く**（6 分ほど）まで流してロック → 次の曲に途切れ少なく移るか・ロック画面の曲名が変わるか・アルバム名が「Kiriのハミング」か
  3. タイマーの最後の 60 秒が曲の切り替わりと重なるときに音量が跳ね戻らないか（試すなら曲の長さに合わせて時刻を見て）
  4. 「1曲くり返し」で同じ曲に戻るか／ロック画面の一時停止中は曲が進まないか／アプリに戻るとカードの曲名が今の曲になっているか（20 秒以内か前面に戻ったとき）
  5. 暗い部屋・画面の明るさ最小で灯りがまぶしくないか（裁定 2-2 の 11）

## ★ 2026-11-17 朝 D-47 端末だけの月の手紙・眠る前の音楽

**次回はここから**: ① ひとみうさが手紙の言葉と音楽の画面を見る（下）→ ② 判断待ちに答える → ③ Suno の 3 曲を置く（下の「音源の置き方」）→ ④ 実機でロック中の再生を確かめる（下の手順）→ ⑤ push は**ひとみうさの合図で**（この便でも push・本番・外部の設定はしていない）。
- **ブランチ** `agent/premium-20261116`（この worktree・**未 push**）。D-46 の続きに 7 コミット: `c1d56fe` 設計書 60 → `c1af1ff` 端末だけの手紙 → `8b5a687` 文書をそろえる → `7c6976f` 審査員向け見本バックアップ → `b8f9af8` 眠る前の音楽（画面）→ `14d799f` 眠る前の音楽（iOS）→ D-47・この節
- **できたこと**:
  - **月の手紙は端末の中だけで組み立てる**（AI・サーバー・費用 0）。`LETTER_MODE="local"`（既定）。AI 版は保留（`LETTER_MODE="ai"` ＋ 本番 `KIRI_LETTER_AI=1` で戻る。サーバーの `/api/letter` は既定で 404）。確認画面・同意なし。約束（月 1 通・記録 3 日以上・ひと月 3 通・解約後も読める）は同じ
  - **言葉を直す場所は 1 つ**: `src/lib/kiriLetterTemplates.js`（季節の書き出し 12×3・日数・気分・暦の巡り・本人の言葉・結び 6・署名）。見本は設計書 60 の末尾
  - **眠る前の音楽**（購読中だけ・結果画面と設定・3 曲・おやすみタイマー 15/30/60 分・最後の 60 秒でフェード・ロック中も鳴る・ロック画面に曲名と再生／一時停止）。再生はネイティブのプラグイン `ios/App/App/KiriSleepAudioPlugin.swift`
  - 規約・プライバシー・サポート・特商法・審査メモ・購入シートの AI 告知・設定の同意の文を「手紙は送らない」にそろえた。審査メモに音楽（2.5.4）の段落
  - 審査員向けの見本バックアップ: `node scripts/make-review-demo-backup.mjs`（先月・架空 6 日分）→ App Review の添付に
- **数字**: test 67 ファイル/1262 件・lint 0・build・`npm audit --omit=dev` 0 件・Web バンドル検査 OK。WebKit 375/1280 の通しで横はみ出し 0・エラー 0・`/api/letter` への通信 0。シミュレーター向け `xcodebuild`（署名なし）BUILD SUCCEEDED
- **音源の置き方**（Suno の 3 曲）:
  1. 名前: `ios/App/App/SleepAudio/sleep-01.m4a`（霧の谷の子守唄 / Lullaby of the Misty Valley）・`sleep-02.m4a`（灯りのそばで / By the Lantern）・`sleep-03.m4a`（月の湖 / Moon Lake）
  2. 形: AAC-LC の .m4a・ステレオ・44.1kHz・**96kbps 推奨**（6 分で約 4.3MB・3 曲で約 13MB。128kbps なら約 17MB）。音量は 3 曲でそろえる（-16 LUFS 前後）。くり返して流すので、頭と終わりは静かに（1〜2 秒のフェードか自然に消える終わり）
  3. 変換の例（macOS）: `afconvert -f m4af -d aac -b 96000 入力.wav ios/App/App/SleepAudio/sleep-01.m4a`
  4. **`.gitignore` の `/ios/App/App/SleepAudio/*.m4a` の行を消してから** 3 つをコミット（今の行は無音ダミーをコミットしないため）。ダミーが残っていたら、本物で上書きする（ダミーを作るスクリプトは既にあるファイルを上書きしない）
  5. 曲名を変えるときは `src/lib/sleepMusic.js` の `sleepTracks` と Swift の `trackTitles` の 2 か所
- **実機で確かめる手順**（この便ではできていない）:
  1. 本物の音源かダミーを置く（ダミー: `sh scripts/make-sleep-audio-dummies.sh`。無音なので、音を聞くなら本物で）→ `npm run ios:sync:dev`（または本番向けの `ios:sync`）→ Xcode で実機へ
  2. 購読（サンドボックスかモック）→ 結果画面の「眠る前の音楽」→ 曲とタイマー（試すなら 15 分）→「流す」
  3. 画面を消す・ロックする → 鳴り続けるか／ロック画面に曲名・再生／一時停止が出て効くか
  4. 終わりの 60 秒でゆっくり小さくなって止まるか → アプリに戻ると「流す」に戻っているか（20 秒以内か前面に戻ったとき）
  5. 再生中に電話（または別アプリの音）→ 終わったあと戻るか／ほかの音楽アプリが止まり、止めたあと再開の合図が出るか
  6. マナーモード（消音スイッチ）でも鳴るか（.playback なので鳴るのが正しい）／設定のカードと結果画面のカードで状態がそろうか
- **判断待ち**（D-47 の最後）: ① 手紙の言葉（`kiriLetterTemplates.js`）② 曲名と 96/128kbps ③ 音楽を約束・/legal・規約・ASC の説明に入れるか（推奨: 最初はおまけ→実機確認のあと約束へ）④ 寄り添いの結果画面にも音楽を出すか（今は出さない）⑤ 審査員向け見本バックアップで進めるか。D-46 の判断待ちのうち「手紙を約束に入れるか」「審査員が手紙に辿り着く方法」は ①⑤ に置きかわった
- **気づいたこと**: 振り返りの暦の日のボタンが 42px（D-44 からの既存・前の節と同じ）。AAC のくり返しの継ぎ目にわずかな間が出うる（実機で聞く。6 分の曲なので目立ちにくい見込み）

## ★ 2026-11-17 朝 課金エリア作り込み便（D-46）

**次回はここから**: ① ひとみうさが朝に見るもの（下）→ ② 判断待ちに答える → ③ push は**ひとみうさの合図で**（この便では push・本番・外部の設定はしていない）→ ④ 課金を有効にする前の関門（下の★2026-11-16 夜〜朝の節）。
- **ブランチ** `agent/premium-20261116`（この worktree `spiritual-diary-qa/premium-20261116`・**未 push**・main=601fc73 から 23 コミット）
- **コミット一覧**（古い順）:
  - 調査と設計: `e290bf4` 調査 00〜04 と設計書 10
  - 実装: `12b8d42` T1 見た目の土台・購入シート・歓迎 → `fa66ebb` T2 購読中の印・残り通数・書き出しの問い → `5e4fff8` T3 チャットのキャッシュと `/api/letter` → `aae27b3` T4 手紙の抜き書きと端末の保存 → `caabe71` T5 手紙の画面・約束 3 つ・法務 → `18449cd` T6 比較ページ・文書
  - 第1周の直し: `c1feda8`・`f957465`・`21edae4`・`da3dbd5`・`3c1da7d`・`8fce101`・`c2cb16e`（台帳 40-fix-1）・`673b396`（見比べページ）
  - 第2周の直し: `4ab9f9e`・`e3d4c6a`・`979a1d5`・`940bd80`・`0b2cfdf`・`4c767ae`・`1197af4`（台帳 40-fix-2）
  - 最終確認: D-46 の追記・この節・一覧の絵・特別サイトのパッチ（このコミット）
- **できたこと**: 「Kiriと話す」（月額 480 円・1 週間無料・1 日 60 通）に付加価値を 2 つ足した＝**月の手紙**（月が明けたら Kiri から 1 通・記録 3 日以上・端末に残り解約後も読める）と**書き出しの問い**（毎日ひとつ・AI なし）。購読中の見た目 案A「ともしび」（金の細い光・新しい色なし）／購入直後の歓迎「灯りがともりました」（無料期間と更新日・24時間前までの解約）／今日の残り通数／チャットのキャッシュ（費用 60 通の人で月 約 351 円→216 円の見込み）。国内外の調査 → 設計 → 実装 → 監査 3 本 × 2 周 → 直し 44 件。
- **数字（最終確認）**: test 64 ファイル/1232 件・lint 0・build（キー無し）・`npm audit --omit=dev` 0 件・Web バンドル検査 OK（Web には購入・チャットが入らない）。WebKit 375px の通し（入力→結果→入口カード→購入シート→歓迎→会話→振り返り→手紙の確認→手紙→入力の問い→設定）で横はみ出し 0・エラー 0。新しく増える AI 費用の最悪は手紙 1 人あたり月 約 117 円（試み 6 回）。
- **比較ページ**（ファイルを開くだけで見られる）: `docs/plans/2026-11-16/premium/compare/premium-ui-compare.html`（購読中の見た目 案A・B・C と課金している感の変種）／`docs/plans/2026-11-16/premium/compare/premium-compare.html`（中身と費用の見比べ）／通しの一覧の絵 `docs/plans/2026-11-16/premium/50-final-375-walkthrough.jpg`
- **特別サイト**（kugainc.com/kiri.html・/en/kiri.html。霧の谷の世界・Midjourney の森と Kiri の仲間の絵・トップと Works から入口）: 作業用の複製 `/private/tmp/claude-501/-Users-usausagi/b856bdf9-18c1-4d2a-a591-070fa4679c2d/scratchpad/kuga-site`（ブランチ `kiri-special-20261116`・コミット `5ce56d1`→`a511fcc`・**未 push**。scratchpad は数日で消える）。消えたときは `docs/plans/2026-11-16/premium/kuga-site/0001-*.patch`→`0002-*.patch` の順に kuga-corporate-site の main に `git am` で当てる。**2026-11-16 昼 絵を差し替えてひとみうさ OK（「サイトはいったんコレで行こう」）**：トップ＝月夜の谷（横長）・Kiriと話す＝月夜の日記とランタン・The Valley＝元気な大樹＋薄めの虹のふもと（Kiriとハリー）。Kiri は目なし・霧の虹色のうさぎ（横向きの見本は Canva「Kiri アイコン」5ページ）。元の絵は `spiritual-diary-qa/kiri-midjourney-20261116/v5/`。スマホのトップには Kiri が写らない（縦長の絵は未作成）。公開はくうがサイトのいつもの手順（clone→push→diff 照合）で、約束の文が決まってから。
- **ひとみうさが朝に見るもの**: ① `premium-ui-compare.html`（見た目）② `50-final-375-walkthrough.jpg`（今の実物の流れ）③ 特別サイト（上の複製の `kiri.html` をブラウザで開く）④ DECISIONS D-46 の「ひとみうさ判断待ち」
- **決まったこと**: Console の分析ワークスペースの月上限は **$60**（2026-11-16 夜の返事。設定はひとみうさが Console で）
- **判断待ち**（詳しくは DECISIONS D-46・`40-fix-1.md`／`40-fix-2.md` の「ひとみうさ判断」の表）:
  1. 月の手紙を約束に入れるか（やめるなら `LETTER_FEATURE="off"`）と、**審査員が手紙に辿り着く方法**（デモ用バックアップ＋録画が推奨・無理なら最初の提出は手紙 off）
  2. 見た目は案A でよいか・課金している感の変種・iPad 幅の光の置き場
  3. 文言（約束 3 行・歓迎・手紙の確認画面・問い 31 個・24時間前の言い回し・呼び方の統一）
  4. 書き出しの問いを約束・/legal・規約に入れるか／残り通数はいつも出すか 10 通以下だけか／購入直後に手紙と問いを知らせる 1 行
  5. 手紙のカードの後ろが透ける件（実機で）／ASC の説明とスクショ／匿名 ID の数え直し（RevenueCat）
  6. チャットの理論上の最悪 月 約 900 円を受け入れるか／提案 3 つ（年額・`max_tokens` 1000 前後・手紙を Haiku に）
- **次の手順**: 判断に答える → 文言を直す（どれも 1 か所: `kiriTalk.js`・`kiriLetter.js`・`kiriQuestions.js`）→ **ひとみうさの合図で push**（D-45 と同じ枝の続き。origin/main の早送りで入る）→ 課金の接続（RevenueCat キー・サンドボックス購入・実 AI で手紙 3 通とキャッシュの効きを確かめる）→ 新しい IPA で実機確認 → 特別サイトの公開。

## ★ 2026-11-16 夜〜朝 課金エリア「Kiriと話す」の作り込み（D-46）

**次回はここから**: ① ひとみうさが比較ページで見た目を確かめる（`docs/plans/2026-11-16/premium/compare/premium-ui-compare.html`。ファイルを開くだけで見られる）→ ② 下の「朝に決めること」→ ③ D-45 の手作業と合わせて main へ push（ひとみうさ）→ ④ 課金を有効にする前の関門（下）。
- ブランチ `agent/premium-20261116`（この worktree・**未 push**。main=601fc73 から）。コミット: `e290bf4` 調査と設計書 → `12b8d42` T1 見た目の土台・購入シート・歓迎 → `fa66ebb` T2 購読中の印・残り通数・書き出しの問い → `5e4fff8` T3 チャットのキャッシュと `/api/letter` → `aae27b3` T4 手紙の抜き書きと端末の保存 → `caabe71` T5 手紙の画面・約束 3 つ・法務 → T6 比較ページ・文書・総合確認。
- **作ったもの**: 月の手紙（過ぎた月・記録 3 日以上・ひと月に 3 通まで・端末に残り解約後も読める・バックアップに入る）／書き出しの問い（31 個・AI なし）／購読中の見た目 案A「ともしび」（入口カード・チャット欄・設定・購入シート・入力画面の金の光）／購入直後の歓迎「灯りがともりました」（無料期間・更新日を知らせる）／チャット欄の「今日はあと◯通」／チャットの人格部分のキャッシュ。設計は `docs/plans/2026-11-16/premium/10-design.md`、設計と食い違えた判断は `20-build-log.md`、決定は DECISIONS D-46。
- **切り方（どれも 1 か所）**:
  - `LETTER_FEATURE`（`src/lib/kiriLetter.js`）を `"off"` → 手紙をやめる（約束は 2 つに戻る。サーバーの道は残るが誰も呼ばない）
  - `TALK_LOOK`（`src/lib/kiriTalk.js`）＋ `src/app/globals.css` の「購読中の見た目」のブロック → 案を替える・光の強さは先頭の変数（`--lit-ring` など）
  - 環境変数 `KIRI_CHAT_PROMPT_CACHE=0` → チャットのキャッシュを切って今までの 1 本の system に戻す
- **実AIでは未確認**: 手紙の文体と安全（評価しない・予言しない・長さ）／キャッシュの効き（`cache_read_input_tokens` が 0 でないか）／`fallbacks` 付き Sonnet 5.5 の手紙の返り。テスト・画面の確認はすべてモック。
- **確認したこと（T6 の総合確認）**: test 63 ファイル/1155 件・lint 0・build（キー無し）・`npm audit --omit=dev`・Web バンドル検査（`check-web-bundle .next/static`）が通る。モック購入の dev サーバーで「入力→読み解き→入口カード→購入→歓迎→会話→残り通数→設定→振り返り→手紙→入力（問い）」を WebKit 375px と 1280px で通し、横はみ出し 0。スクリーンショットは scratchpad の `qa/t6/`（消えることがあるので、要る絵は比較ページに埋め込んだ）。
- **気になっていること（直していない）**: 375px の振り返りの暦の日のボタンが高さ 42px（D-44 からの既存の作り。44px に 2px 足りない）（約束 2 行目の「…3通ま／で）」の折り返しと、設定の同意の文に手紙が無い点は、第1周の直しで解消。S-P1-1・S-P2-2）。
- **審査で気をつけること**: 新しく入れた人には「過ぎた月」が無いので、審査員は手紙までたどり着けない。架空の記録だけの見本バックアップを用意するか、審査メモで説明するかを決める（審査メモの [CONFIRM]）。

**朝に決めること（設計書 7 章）**
1. 月の手紙を約束に入れるか（やめるなら `LETTER_FEATURE` を `"off"`）
2. 見た目は案A でよいか（比較ページで A・B・C を見比べる。光の強さも変えられる）
3. 文言: 歓迎のひとこと・約束の 3 行・手紙の確認画面・書き出しの問い 31 個（1 つずつ直せる）
4. 提案（設計書 2-6）: 年額プラン／チャットの `max_tokens` 2000→1000 前後／手紙のモデルを Haiku 5.5 に

**課金を有効にする前に必ず通す関門**
- 実 AI で手紙を 3 通つくって読み、文体と安全（評価しない・予言しない）を確かめる
- サンドボックスの最初の会話で、ログの `[kiri-usage] chat cache` の読み出しが 0 でないことを見る（0 のままなら `KIRI_CHAT_PROMPT_CACHE=0` で切るか原因を調べる）
- Small Business Program の加入の有無（手取り 408 円か 336 円か）
- Console: 分析ワークスペースの月上限 $60（D-45 の手作業 1 への答え）。チャット用ワークスペースを作り、月上限を決める（全体の上限から計算した最悪はチャット $57＋手紙 $38）
- App Store Connect: Family Sharing は OFF のまま。審査メモの手紙の説明の [CONFIRM]（`docs/releases/release-review-2026-11-14/app-review-notes.md`）
- 全体の 1 日の上限（`DAILY_LIMIT_CHAT=500`・`DAILY_LIMIT_LETTER=20`）の決め方＝購読者数 × ふつうの使い方 × 余裕。目安: チャット 500 通は 1 日 10 通の人で 50 人ぶん。手紙 20 通は月初に重なる（重なった日は翌日以降。規約に書いた）（R-P2-4）
- ログ `[kiri-usage]` の使用率（全体の上限に対する 1 日の数）が 7 割を超えたら、上限を上げる（R-P2-4）
- チャット用ワークスペース（`CLAUDE_API_KEY_CHAT`）にも Anthropic Console で月上限を置く（ひとみうさの手作業。値はひとみうさ判断）（R-P2-4）
- `CLAUDE_API_KEY_CHAT` を入れ忘れると、チャットと手紙が分析の枠を使う。本番では警告のログ `[kiri-config] chat workspace key missing; using analyze key` が出る（止めはしない＝D-31）。`REVENUECAT_SECRET_KEY` を入れ忘れると `[kiri-config] entitlement not configured` が出て 503（R-P2-4・S-P2-5・R-P2-10）
- Redis（Upstash）の障害中は回数の上限が弱くなる（メモリへ降格。Workers の入れ物ごとに数える）。最後の歯止めはワークスペースの月上限（R-P2-5 は今回直さない）
- 日本語 1 字≒1 トークンの換算を、公開後 1 週間の `[kiri-usage]` の実測で置き換える（R-P2-9）
- チャットのキャッシュは 5 分の寿命。利用者が少ない時間は書き込みの 1.25 倍ぶん少し高くなる（「351 円 → 216 円」は利用者が多い時間の値）（R-P2-9）
- 手紙の `fallbacks` は途中で拒否されると二重に請求される。1 通の最悪 約 $0.13（R-P2-9）。受け取れなかった手紙は数えないので、AI を呼べる「試み」は受け取れた数とは別にひと月 6 回まで。**試み 6 回・1 人あたり月の最悪 約 117 円（6 × 約 $0.13）**（A2-P1-1・40-fix-2 Ruling 16）
- `KIRI_LETTER_USER_MONTHLY_LIMIT` と `KIRI_CHAT_USER_DAILY_LIMIT` を本番に入れていないこと（入れても約束の 3 通・60 通より小さい値は本番では無視され、`[kiri-config] user limit below the promised number ignored` が出る。S2-P2-6・Ruling 24）
- チャットの理論上の最悪（月 約 900 円）が手取りを超える点を、もう一度見て受け入れるか決める（R-P2-9・ひとみうさ判断）
- 特商法の表記（役務の内容・提供時期の書き分け）は専門家に確かめていない（S-P2-1）

**第1周の監査と直し（2026-11-16 未明）**: 監査 3 本（`30-audit-1-robust.md`・`30-audit-1-store.md`・`30-audit-1-ux.md`）→ 裁定 `docs/plans/2026-11-16/premium/40-fix-1.md`。直した 25 件の結果は同じファイルの末尾「実施結果」。**ひとみうさに決めてほしい 9 件は、`40-fix-1.md` の「ひとみうさ判断」の表**（審査員が手紙に辿り着く方法・ASC の説明・残り通数の出し方・呼び方・課金している感 など）。新しい文はどれも推奨案で、言い回しはひとみうさが替えてよい（約束「月が明けたら、Kiriから手紙が1通」＝`kiriTalk.js`、確認画面の文＝`kiriLetter.js`、書き出しの問い 9 番＝`kiriQuestions.js`）。

## ★ 2026-11-16 未明 公開前の判断7つ（D-45）を実装

**次回はここから**: ① ひとみうさの手作業（下）→ ② main へ push（ひとみうさ。この枝は origin/main の早送りで入る）→ ③ 新しい IPA（build 3 の次）で実機確認 → ④ スクリーンショットと審査提出の準備。
- コミット（この枝・未 push）: `5fcd842` 端末の地域の暦 → `219b675` 上限60・チャット用キー・分析のトークンログ → DV/189 → 同意 v3・ポリシー → `0c8356b` 特商法 `/legal`・PrivacyInfo → 文書。test 980件・lint 0・build OK。WebKit 375/1280 で /legal・/support・最初の画面（はみ出し0）。
- 決まったこと（詳しくは DECISIONS D-45）: 名前は今のまま／上限60回/日＋チャットは `CLAUDE_API_KEY_CHAT` があればそちら／専門家確認なし・同意に「米国の会社」（v3）・特商法は請求時開示／13+・危機カードに DV相談プラスと189／危機検出ログは残してポリシーに明記／日付・時間帯は端末の地域（回数上限だけ日本時間）／App Privacy は名前を含めて全部申告。
- **ひとみうさの手作業**:
  1. Console: Kiri ワークスペース（分析）の月の上限を決める（$20 のままだと 60回/日で約1週間で止まる見込み。例 $60）。組織の上限 $100 との兼ね合い
  2. 課金を有効にするとき: チャット用ワークスペースとキーを作り、Cloudflare の秘密 `CLAUDE_API_KEY_CHAT` に入れる（無ければ従来キーで動く）
  3. ASC: 年齢区分 13+／App Privacy を `docs/releases/app-store-2026-10-16.md` の表どおり（匿名IDの「紐づく」は質問文を見て最終判断）／カテゴリ ヘルスケア・フィットネス／Paid Applications の同意
  4. 審査メモ `app-review-notes.md` の [CONFIRM] の残り（商品ID・トライアル）
- 残っている大きな山: **課金の接続**（RevenueCat キー・ストア接続・サンドボックス購入）。D-28/D-30 で「有料チャットありで公開」なので、ここが公開の条件。
- 小さな残り: L-07 の続き（表示用のバイオリズムもサーバーの値を返す）は未対応。日付が変わる瞬間だけの差なので後回し。

## ★ 2026-11-14 昼 審査4.3(b)（占いの飽和カテゴリ）対策（D-44）

**次回はここから**: ① ひとみうさが「Mind & Energy Note」（ストア名・画面の大見出し）と入力画面の見出し「今日の心のエネルギー」を変えるか決める → ② 下の★未明の判断1〜3・5〜7 → ③ main へ push（ひとみうさ）→ ④ 新しい IPA で実機確認 → ⑤ スクリーンショットと審査メモ。
- コミット（この枝・未 push）: `91886ae`（調査文書）→ `ad9274d`（一言・ヒントを閉じる）→ `ffbcc57`（振り返り・365件）。作業ツリーはきれい。
- 振り返りの計算は `src/lib/lookback.js`（AI なし・端末の地域の暦で日付を数える）、テストは `src/lib/__tests__/lookback.test.js`。画面は `SpiritualDiary.jsx` の `openLookback()`・`renderLookbackCalendar()`・`renderHistoryListModal()`。
- 見比べに使ったページ（案A〜C）: https://claude.ai/artifact/EU6q7zhisgJ4bK53TzFQPV

- 調査と対策案: `docs/releases/release-review-2026-11-14/07-appstore-4.3b.md`（事例・Kiri の弱点・段階別の対策・リジェクト時の返答ひな形）。
- 済み（未 push）: 最初の画面の一言を日記が先に／紹介文に四柱推命・バイオリズムを正直に／ページ説明／「今日のヒント」も閉じて始める／方角の説明から「風水」を削除／審査メモの冒頭を組み替え（"Destiny" 不使用）／カテゴリをヘルスケア・フィットネスに（文書のみ。ASC はひとみうさ）。375px・1280px で表示確認、test 958件・lint OK。
- 振り返り画面（**案A 月の暦**・ひとみうさ選択）を実装済み。「最近の記録」→「振り返り」、記録の上限 30件→**365件**（判断4は解決）。375px・1280px で例の記録を入れて表示・月の移動・フォーカスを確認（例の記録は消した）。test 968件・lint・build・audit OK。
- 次: 新しい IPA で実機確認（振り返りの暦・大きい文字・VoiceOver で日のボタンの読み上げ）→ スクリーンショットを「書く → 振り返り → 読み解き → 話す → ロック・バックアップ」で撮る。審査メモの [CONFIRM] に振り返りの説明を入れる。プライバシーポリシーの記載（最大365件・「振り返り」）を変えたので公開時に版の日付を確認。
- 残りの判断: ストア名と画面の大見出し「Mind & Energy Note」を変えるか（Energy がスピリチュアル寄りに読まれる）。

## ★ 2026-11-14 未明 リリース前の敵対的レビュー（まずここ）

- ブランチ `agent/release-audit-handover-20261113-local`（この worktree）。`bc81d40` の上に19コミット。**push・本番反映・新ビルドはしていない**。実AI・本番URL・キー・設定には一切触れていない（APIはすべてモック）。
- 5つの視点（セキュリティ・費用／データとプライバシー／安全・法務・審査／ロジック／ユーザー目線のUI・UX）でレビュー→修正→独立検収→直し。P0はゼロ。報告書は `docs/releases/release-review-2026-11-14/01〜06`。決定は D-41（サーバー）・D-42（画面）・D-43（安全・法務・プロンプト）。
- 検証: test 57ファイル/958件・lint 0・build 成功・`npm audit --omit=dev` 0。WebKit 375/402/1280＋Chrome 375 で通し（はみ出し0・44px未満の新規0）。
- **公開前にひとみうさが決めること**:
  1. 読み解きの上限: 全体30回/日（審査日に足りなくなる恐れ・B-6）と、新設のIPごと10回/日（携帯の共有IPで足りるか）。分析とチャットのキー（ワークスペース）を分けるか（S-02）
  2. 特商法表記（代表者・所在地・電話）と `/legal` ページを作るか。規約の免責・越境移転・要配慮個人情報の扱いを専門家に確認（`legal-review-needed.md`）。同意画面にも「米国の会社」を書くか（同意の版を上げるか）
  3. 年齢区分（13+推奨）・18歳未満の扱い・DV/189 窓口を足すか
  4. ~~履歴の上限30件~~ → **解決**（D-44 で365件に）
  5. サーバーログの「危機を検出」1行を残すか（ポリシーとの読み合わせ・R2-04）
  6. 海外在住の人の日付・時間帯（L-06/L-07）
  7. App Privacy の回答・PrivacyInfo のニックネーム申告の要否
- 次の手順の目安: 上の判断 → 本番反映（いつもどおり main への push はひとみうさ）→ 新しい IPA で実機確認（危機カード・記録ボタン・設定歯車・大きい文字）。

## 現在の状態

- **2026-11-13**: 本人承認でローカル1回送信（架空入力・本番と同形）が200成功→本番secret `CLAUDE_API_KEY` を同キーへ入れ替え。新active **`c414cbe9-04c9-44b1-afca-74915e92ed29`**（Secret Change、コード同一）。AI無しの確認はPASS。続けて本人承認の本番1回（架空入力）が **200・success true** → **H-02解消**。続けて実機build3で **AI成功→結果保存→再起動復元もPASS**、端末は開始時と完全一致へ復元済み。履歴の入口が結果画面のみだった件は **D-40で入力画面ヘッダーに「記録」を追加（ローカル実装・テスト/ブラウザ確認済み、本番・新ビルド未反映）**。詳細は restart-2026-11-08.md 末尾。
- 本番: https://kiri.kugainc.com/ 。本人承認で監査候補＋安全な上流エラー分類を反映済み。最後のCLI確認でactive version **`cf45f762-b4d7-4269-a580-398ed865e095`**、100%。再開時は変更競合を確認する。監査前は `eb128156-5748-4f31-82dc-925f52dd9ba4`。
- **公開阻害H-02/P1は継続**。実機の読み解きはAnthropic upstream HTTP400。初回2回(build2)＋別途承認の1回(build3)すべて失敗。最新ログは `provider_request_invalid`。本文解析失敗もこの分類へ落ちるため、原因・billing除外を断定しない。**追加AIは承認上限1/1使用済み、再承認なしで送信しない。**
- 実機: iPhone12mini/iOS26.3.1、bundle `com.kugainc.kiri.ios`、開発署名Release 1.0/build3。TestFlight再upload/提出/実購入なし。元profile・既存history3件・lock設定をraw保存値で完全一致照合し復元済み。架空入力を消し、試験用v2同意も撤回、再起動後のKiriロック画面を確認。本人のデータをGitへ含めない。
- backup実ファイル往復（追加0/全3）、通常共有後Cache回収、本人認証、短時間復帰・82秒後自動ロックは部分合格。**AI成功→結果保存→再起動復元は未合格**。VoiceOver/大文字、実StoreKit・RevenueCat、共有中終了、Native全経路marker、G-05待機画面再測定も未了。

## Anthropicの調査で分かったこと

- 正しい組織は **Hitomi’s Individual Org**。**Kiri専用workspaceは存在**し、ID `wrkspc_012jzv8UJ1hKnEB5THWJzark`。`kiri-vercel-prod` はKiriスコープ・有効キー1本、作成2026-10-08、期限2027-03-31。前に見ていた日本語名の別表示組織の残高・Defaultだけの一覧をKiriの状態として使わない。
- 11/7ライブ値: 組織0.52/100USD（通知30）、Kiri0.00/20USD（通知15）、残高表示19.99USD。上限/支払/キー/権限の変更なし。キーの名前にvercelとあるが現在の配信先はCloudflare。
- canonical checkout `/Users/usausagi/Documents/AI_Playground/spiritual-diary/.env.local` に既存キーあり。値を表示せずConsoleの部分表示と照合。**非生成GET `/v1/organizations/me` と `/v1/models` は200**、上記組織/Kiri workspaceが解決されSonnet5.5利用可。APIversion2023-06-01・x-api-keyで確認。AI生成0、日記送信0。release/candidateには秘密envファイル無し。
- **未確認はCloudflare本番secretとこのローカルキーの一致**。Workers管理APIはsecret値/fingerprintを返さない。名前/type/version一致だけでは格納値一致を証明できない。モデル/effort/APIversion/認証形式の静的再点検でも明白な不備は見つからず、キー不一致を原因と決めつけない。

## 次の再開手順

1. [調査再開メモ](docs/releases/audit-2026-11-06/restart-2026-11-08.md)と[キー調査](docs/releases/audit-2026-11-06/secret-metadata-readonly-review.md)を読む。CLIで現在のdeploymentsを再確認。
2. **未承認・未反映の10分限定key比較probe**をGit外privateへ準備済み。既存secretを変更せず、256bit token認証＋期限付きPOSTで `keyConfigured / matchesExpected` のbooleanだけを返す。外向きfetch/AI呼出し無し。7 unit tests・6 local workerd HTTP・deploy dry-run・secret混入検査PASS。セキュリティ担当の限定レビュー記録あり。
3. **本人へ一時診断deploy＋通常版への即時復帰を具体的に提示して承認を得る**。まだ承認されていないので実行しない。承認後にtoken/10分期限を再生成する（現在のartifactは期限切れ）。404を不一致と読まない。終了後は監査済み通常版 `cf45f762-b4d7-4269-a580-398ed865e095` に戻す。監査前版と混同しない。他者の新deployがあれば上書きしない。
4. 一致/不一致の事実から次の調査を決める。キー再設定・上限変更・追加AIを自動実行しない。原因修正後の成功経路と残るH-02を実測してから公開判断。

## 実装・検証・作業場所

- 8領域監査＋Astra優先順位: 初回32件＋F-03/C-05/G-05＝35件、34件を修正対象として対応。保存失敗/破損原本保全/import保持、同意v2/撤回、API入力/deadline/安全性、購入表示整合、共有Cache回収、JST・出生時刻表示、共通dialog・アクセシビリティ等。保存キー/schema1・世界観を維持。
- 製品検証: **51 files/824 tests、lint0、Next/OpenNext build、秘密埋込/Web課金混入検査PASS**。依存実行用audit0、dev moderate13残。WebKit113条件はAPI/購入mock。最低iOS15.5 Releaseで初期/設定/入力/同意拒否/profile保存・終了復元を確認。実機全項目の合格とは区別。
- 本番: 公開4ページ200、static12ファイルcandidateとSHA一致、API保護9項目＋ログ接続用invalid JSON試験PASS（AI0）。最新調査でソース/ビルド2014ファイルは承認時snapshotと一致。以後は文書とGit外診断準備のみ。
- release: `/Users/usausagi/Documents/AI_Playground/spiritual-diary-release`。**push先は `agent/release-audit-handover-20261108`（mainへmergeしない）。** 基準HEAD `aac43b6`、過去TestFlight build1とは別。
- 検証済candidate: `/Users/usausagi/Documents/AI_Playground/spiritual-diary-qa/release-audit-20261106-132743/candidate`。releaseの旧node_modulesを使わずcandidateで検証、またはlockに合わせnpm ci。生成物・秘密設定・IPAはpushしない。
- Git外private: `/Users/usausagi/Documents/AI_Playground/spiritual-diary-qa/physical-qa-20261107-1153/`。原本container・hash・退避・各CLIログ、`key-match-probe/`（auth/config/bundleは秘密扱いでGitへ入れない）。監査前backupは `spiritual-diary-qa/release-audit-20261106-132743/before/`。localserver/live tailは停止済み。
- [指摘](docs/releases/audit-2026-11-06/findings.md) / [Astra](docs/releases/audit-2026-11-06/astra-priorities.md) / [検証](docs/releases/audit-2026-11-06/verification.md) / [本番・実機実施](docs/releases/audit-2026-11-06/approved-deployment-2026-11-07.md)。同日途中の状態は[経過ログ](docs/releases/audit-2026-11-06/session-history-2026-11-07.md)へ移動。以下は以前のリリース記録。

## 2026-10-16 TestFlight 内部配布（1.0 / build 1 実機で読み解き結果まで確認済み）

- ひちゃんの今回の目標: **TestFlightでiPhone実機テスト → App Store公開**。
- 最新 `origin/main=55933a2` から `agent/testflight-release-20261016` を作成。作業場所は `/Users/usausagi/Documents/AI_Playground/spiritual-diary-release`。元フォルダは古い `5330a55` のままなので、そこでiOSを作り直さない。
- Apple Developer の法人加入は完了していることをライブ画面で確認（組織 KUGA K.K.・Account Holder）。初回はASCのアプリ一覧が空だったが、下記のKiriレコードを作成済み。
- Developer Program の更新契約の警告が最初に出た。その後のDeveloper画面では警告が消え、ASCには **Paid Applications Schedule の確認・同意が必要**と表示された。契約の操作は本人に依頼中。完了と決めつけず、次回も画面で確認する。
- **Bundle ID問題は解消（D-37）**: 元の `com.kugainc.kiri` は再試行・Xcode自動署名とも利用不可。ローカルにPersonal Teamの同IDのprofileがあり、予約が残っている可能性が高い（所有情報は未確認）。ひちゃんの「対応して欲しい」を受け、配布用を `com.kugainc.kiri.ios` へ変更。Capacitor / Xcode Debug / Releaseを一致させ、KUGA法人チームのApp Store配布用profile・署名入りIPAの作成まで成功した。元のテストアプリと記録は削除していない。課金の商品IDは `com.kugainc.kiri.talk.monthly` のまま。
- RevenueCatキーは既存ワークツリーの `.env.local` / `.dev.vars` に見つからなかった（値は出力していない）。公開キー・サーバー秘密キーとストア接続は未確認・未完了。今回の確認ビルドは**課金なし**。
- **ASCアプリ作成済み（D-38）**: ひちゃんがSafariでログイン完了。名前 `Kiri` は使用済みで拒否されたため、`Kiri - Mind & Energy Note` で作成できた。日本語 / 会社名「くうが株式会社」/ SKU `kiri-ios` / Bundle ID `com.kugainc.kiri.ios`。Apple ID `6823251374`、ページ `https://appstoreconnect.apple.com/apps/6823251374/distribution`。
- **アップロード・処理完了**: 2026-10-16 01:13 JST、1.0 / build 1。CLI再試行ログ `/tmp/kiri-testflight-20261016-upload-retry.log` に `Upload succeeded` / `Uploaded App` / `EXPORT SUCCEEDED`。Apple側の処理後、アイコンとビルド1が表示された。
- **暗号化の確認を保存**: ASCの質問「どんな種類の暗号化アルゴリズムが実装されていますか？」に「上記のアルゴリズムのどれでもない」を保存し、提出準備完了→テスト準備完了となった。根拠: HTTPSはOS機能、分析キャッシュはWeb Crypto SHA-256、同梱RevenueCatの署名検証・チェックサムはAppleのCryptoKit/CommonCryptoを使用。Apple公式のOS内暗号機能の説明と照合。独自暗号実装のないこのビルドに対する回答。SDKや実装を変える場合は再確認する。Info.plistの `ITSAppUsesNonExemptEncryption` はまだ未追加（次のビルドでも質問が出る）。
- **内部グループへ配布開始**: 「Kiri 内部テスト」、自動配信オフ（手動選択）。本人のASCアカウント1人のみ。ビルド1を追加し、画面で **「1人のテスター・1個のビルド」「1.0 (1) テスト中」** を確認済み。再読み込み後、本人のステータスも **「招待済み」** を確認。本人のiPhoneでインストール・起動・読み解き結果表示・履歴と再起動時の基本情報復元・重複しないバックアップ読み込み（追加0件・全記録2件）・Face IDロックと終了後の再ロック・アプリ切替時の目隠し・大きい文字での表示と操作・オフライン時の読み解きエラー・設定時間後の自動ロック画面まで確認済み。**次: App Store提出条件（課金接続方針・契約・プライバシー/素材）を仕上げる**。外部テスト・App Store審査提出は未実施。
- 配布上の不足を修正: `ios/App/App/PrivacyInfo.xcprivacy` に Preferences（UserDefaults / CA92.1）・Filesystem（FileTimestamp / C617.1）の利用理由を追加し、Xcode Resources に登録。In-App Purchase capability も Xcode project に追加。署名チームはコマンドでKUGAを指定（Personal Teamをコミットしない）。
- 検証: `npm ci`、715 tests / 45 files、lint、Web build、`npm audit --omit=dev` 0件。ID変更後もiOS関連63 testsと `npm run ios:sync` が成功。Xcode 26.3 / iOS 26.2 SDK の Release archive → App Store Connect向け署名export成功。IPAで法人チーム・新ID・配布profile（開発用フラグfalse、デバイス一覧なし）・署名・manifest・本番API向けHTMLを確認。`codesign --verify --deep --strict` も合格。アップロード成功は実機QA合格とは別。
- 成果物: `build/testflight-20261016/Kiri-1.0-1.ipa`（Git管理外、1.0 / build 1、SHA-256 `5b71e741d795b5cf8cdaabb072f81a3c3d633946a191083648e6830720f6ffb0`）。元の未署名archiveは `/Users/usausagi/Library/Developer/Xcode/Archives/2026-10-16/Kiri-TestFlight-20261016.xcarchive`。GUIの推奨配布はこの未署名archiveだと `No Team Found in Archive` になるので、成功済みのCLI export経路を使う。詳細・コマンド・ログは `docs/releases/testflight-2026-10-16.md`。
- Apple側では新ID・署名profileを作成済み。mainへのpush・Web本番デプロイはしていない。
- **実機の本人確認**: ひちゃんから「起動できた！」「結果まで表示できた」「両方できた。前回の記録も残ってる」「追加された記録 0件・全記録2件」「できた！」「目隠し機能も確認できた」「大丈夫みたい」「エラーメッセージでた」「Face IDのロック画面出た！」と報告あり。TestFlightからのインストール・起動・本番AIの読み解き結果表示・履歴表示・完全終了後の基本情報復元・重複しないバックアップ読み込み・アプリロック有効化のFace ID認証・終了後の再ロック・アプリ切替時の目隠し・大きい文字での表示と操作・Wi-Fiを含め通信を切ったときのエラー表示・設定時間後の自動ロック画面がPASS。前回の記録も残存。旧Personal Team版の実機合格と混ぜない。
- **App Store準備**: 現在の提出用整理は `docs/releases/app-store-2026-10-16.md`。10/09のPhase 4ドラフトは、現在と異なる記述（ID・名前・課金前提・プライバシー・審査メモ）があるので直接転記しない。公開版の有料チャット方針（D-28/D-30）は維持し、今回の課金なしTestFlightをもって無断で無料のみの公開へ変えない。
- **契約のライブ確認**: SafariのBusinessで有料アプリ契約は「有効（新規契約が利用可能）」、新しいバージョンの確認・同意の案内あり。こちらでは同意していない。銀行・税務フォームは今回操作していない。

## 前回までの場所（2026-10-11 未明）

- 本番: `kiri.kugainc.com`（Cloudflare Workers・OpenNext、D-19）。**main=`b53dc95`（D-36 まで）を本番反映済み**。main への push は ひとみうさ（Workers Builds が main だけを約1〜2分でデプロイ）
- GitHub: `https://github.com/hitomiusausa/spiritual-diary`
- 決定は D-36 まで（D-30 購入画面＝下から出るシート・商品名「Kiriと話す」／D-31 課金の登録なし部分／D-32 見やすさ／D-33・D-35 結果画面の折りたたみ／D-34・D-35 折り返し／D-36 読み解きの両端ぞろえ・閉じた見出しのバッジを隠す）
- **main に入っていない作業ブランチはない**。`agent/ios-lock` に残る2コミット（`12e05d4`・`f56b463`）は修正とその取り消しで、差分はゼロ
- 作業ツリー（どれも main に取り込み済み。次の作業は main から新しいブランチを切る）:
  - `spiritual-diary`（元のフォルダ）… `agent/consolidate-spiritual-diary`＝`5330a55`（10/08 時点で止まっている。中の HANDOVER も古い）
  - `spiritual-diary-wt-a` … `agent/ios-lock`（アプリのロック D-25）
  - `spiritual-diary-wt-b` … `agent/voice-wrap`（D-34）
  - `spiritual-diary-wt-c` … `agent/readability`（D-32〜D-36。10/11 未明の作業はここ）
  - `spiritual-diary-wt-d` … `agent/billing-client`（D-31 の課金クライアント）
- 折り返し・余白を変えたら、Playwright の **WebKit** で 375px（iPhone SE）・402px（iPhone 17）・1280px を測る（Chromium では Safari の折り返しの癖が出ない。D-35）。`/api/analyze` を Playwright の route で差し替えれば AI を呼ばずに結果画面を出せる（命式は `calculateSaju` で本物を作れる）
- 2026-10-10 夜にターミナルが落ちた。復旧時に確認した事実: D-34（読み解きの折り返し）は本番反映済み、readability の D-34 は番号が重なっていたので D-35 に振り直して main へ
- 待ち: Apple Developer Program（くうが株式会社）の法人登録の完了 → TestFlight・課金（Phase 3）・App Store 提出。公開前にチャットのAPI費用を実測して上限を見直す（下の「2026-10-10 購入画面の型と商品名」）
- 残りの小さな課題: 今日のヒントの「?」・折りたたみ見出しの「?」・履歴一覧の閉じるボタンのタップ範囲が44px未満／iOS アプリの Dynamic Type（大きい文字）で D-35・D-36 の見出しと両端ぞろえは未確認

## 2026-10-09 仕上げ（ブランチ`agent/ios-polish`・`agent/ios-lock`の上・mainへ未マージ）

- L-6: `npm run ios:sync:dev`（＝`npm run ios:sync -- --dev`）で dev 向けの書き出し→`cap sync ios`が1コマンドに。`--dev`以外の引数は止まる
- L-7: Info.plistの`UIRequiredDeviceCapabilities`を`arm64`に
- Kiriのアバターを3x版`public/kiri-avatar-144.png`（20KB）に。原本`kiri.png`はアイコン用に残す
- Dynamic Type（D-26）: iOSアプリだけ「文字を大きく」に追従（100%〜135%）。検収はiPhone 17・16eで標準・XXL・アクセシビリティM（ロック・日記入力・設定・基本情報・同意・結果）。Webは変更前と一致
- シミュレータ: Dynamic Typeの確認は`xcrun simctl ui <udid> content_size <large|extra-extra-large|accessibility-medium>`。アプリは再起動しなくても追従する。16eはFace IDの画面が出るまで約3.5秒かかる（早く`pearl.match`を送ると失敗表示になる）

## 2026-10-09 余白の近接の原則を全画面へ（D-29・ブランチ`agent/ios-spacing`・mainへ未マージ）

- 基本情報・日記・結果・設定・文書ページの余白をD-29の比率にそろえた（中身はD-29「適用」）。色・文字・大きさは不変
- 確認: Playwright 375/1280 の変更前後、iPhone 17（アクセシビリティM・標準）で基本情報・日記・設定・同意・結果。日記のカード下端 826→824（≤832）。横はみ出し0
- 残り: 今日のヒントの「?」・折りたたみ見出しの「?」・履歴一覧の閉じるボタンがタップ範囲44px未満（余白とは別の便で）

## 2026-10-09 アプリのロック（D-25・ブランチ`agent/ios-lock`・mainへ未マージ）

できたこと: iOSアプリだけに「アプリのロック」（Face ID／Touch ID／端末パスコードのゲート）。見た目はA「静かな扉」。設定に「アプリのロック」トグル・自動ロック（すぐに／1分／5分／15分、既定5分）・「切り替え画面で記録を隠す」。書き出しとオフの前に再認証。Webには何も出ない（Playwright 375/1280で設定の画素が変更前と一致）。

ファイル: `src/lib/appLock.js`（状態遷移`reduceLock`・設定キー）、`src/lib/lockUi.js`（画面と再認証の純粋関数）、`src/lib/lockController.js`（認証・再認証・オン/オフの手順）、`src/lib/lockBoot.js`（起動順）、`src/lib/lockAuth.js`／`privacyScreen.js`／`appState.js`（OS窓口）、`src/components/LockScreen.jsx`、`SpiritualDiary.jsx`（結線・オーバーレイ・設定）。目隠しプラグインの差し替え: `scripts/patches/privacy-screen/`＋`scripts/patch-privacy-screen.mjs`（postinstallと`ios:build`で自動。想定外の版なら止まる）。

シミュレータでFace IDを試す（iPhone 17 `F9165023-EDA1-4EEA-B7D1-B4361E3BCB40`）:
- 登録: `xcrun simctl spawn <udid> notifyutil -s com.apple.BiometricKit.enrollmentChanged 1 && xcrun simctl spawn <udid> notifyutil -p com.apple.BiometricKit.enrollmentChanged`（またはSimulatorのFeatures → Face ID → Enrolled）
- 一致／不一致: `xcrun simctl spawn <udid> notifyutil -p com.apple.BiometricKit_Sim.pearl.match`／`.pearl.nomatch`（Touch IDは`fingerTouch.match`）。Face IDの画面が出てから（約2秒後）送る。早すぎると取りこぼす
- 登録するとシミュレータは`deviceIsSecure: true`になり、パスコードの設定は不要だった
- 初めての端末では「Face IDの使用を許可」の確認が先に出る（文言はInfo.plistの`NSFaceIDUsageDescription`）
- iOS 26のFace ID画面は不一致のあと「Face IDをやり直す／あとで」だけで、2回失敗してもパスコードの選択肢は出なかった。アプリの失敗表示（当時は「もう一度」＋「端末のパスコードでひらく」、今は「もう一度ためす」＋注記）は、`authenticationFailed`をWebKitインスペクタ経由で差し込んで確認した
- 検収の記録・スクリーンショット: scratchpad `QA-lock/`・監査反映後は`QA-lock2/`（セッション内のみ）
- ホームへ戻す: AXeの`axe button home --udid <udid>`。戻すのは`xcrun simctl launch <udid> com.kugainc.kiri`

シミュレータ検収の結果（iPhone 17・16e、iOS 26.3.1）: オンにするときFace ID／5分超の背景で再ロック（実測315秒）・短い背景ではロックしない／一致で解除／キャンセルでロックのまま／終了→起動でロック（スプラッシュ→ロック画面。連続スクリーンショットの間隔では本文は見えなかった）／書きかけが残る／書き出しとオフで再認証／ロック中に相談先（電話3件）が開ける／同意モーダルの上にロック画面／パスコード未設定のフェイルオープン帯（差し込みで確認）／16eで設定はスクロール・ロック画面も収まる。

**iPhone 17は最新ビルド（`2e6a6a3`以降）を入れ、ロックをオフにして起動中**。

監査の反映（2026-10-09、`733bf09`〜`2e6a6a3`。D-25に詳細）: Face IDの画面のまま背景へ回っても自動ロックが効く・書き出しは続けない（P1-1）／「すぐに」はpauseでロック＋pauseが遅れて届いたときは心拍の時刻を使う（P1-2）／認証プラグインが使えないときはフェイルオープン（P1-3）／目隠しプラグインをメインスレッド化して差し替え、認証中も目隠しを付けたままに（P2-2）／失敗時のボタンを「もう一度ためす」1つ＋パスコードの注記に（P2-3）／iOSの対象を15.5へ（`inert`。P2-4）／設定カードの中スクロールはiOSだけ（Webは変更前とPSNR 67/72dBで一致。P2-5）／起動順・controller・ページ文言のテスト（P2-6）／ボタン文言のちらつきと、閉じた帯が二度と出ない件（P2-7）。シミュレータ再検収（iPhone 17）: 再認証→共有シート×3・直後に目隠しを切り替えても落ちない（同じPID）／1分設定でFace IDの画面のままホーム→66秒後に戻るとロック・共有シートは出ない／10秒で戻るとロックせず書き出しも続けない／「すぐに」で復帰の最初のフレームからロック画面→自動でFace ID／再認証してオフ。記録はscratchpad `QA-lock2/`。

直したバグ（T-L5）: 目隠しプラグインが Face ID の後に見えない覆いを残し、共有シートが開けない・`disable()`でアプリが落ちる → 当初は認証の間だけ目隠しを外す回避策、監査反映でプラグインを差し替えて根治し回避策は撤去（D-25）。設定モーダルが画面からはみ出す → 中でスクロール。フェイルオープンの帯が透けていた。

未了・要判断:
1. **実機検収（T-L9）**: Face ID実動／アプリ切り替え画面のぼかし（差し替え後のプラグイン。シミュレータでは切り替え画面を出せず未確認）／復帰時に本文が一瞬見えないか（「すぐに」と、1・5・15分の境目をまたいだ復帰の両方）／5分超の背景でロックされるか（pauseが遅れて届く場合の心拍の判定）／コントロールセンター・通知を引いた後にロック・目隠しをオフにしても落ちないか／**共有シートを開いたままホーム→5分超で戻ると、ロック画面の上に共有シートが残って書き出せる**（D-25の残るリスク・監査P2-1。出るならネイティブでpause時にシートを閉じる手当てを判断）／iOS 15.5端末があればTabでロック画面の外へ出ないか
2. 失敗時の注記「Face ID がうまくいかないときは、iOS が端末のパスコードの入力をたずねます。」が実機の挙動どおりか（シミュレータでは不一致2回でもパスコードの選択肢は出なかった）。違えば文言をオーナーと相談
3. ロック画面の文言（「ロックされています」「つらいときの相談先」など）とFace IDの許可文のオーナー確認
4. 監査A/B（ロック中に本文が読める経路・認証なしで書き出し／オフできる経路）は2026-10-09の監査で実施・反映済み。残るのは次の1点。JSから`.click()`すると`inert`の下のボタンも押せる（DevToolsを開ける人＝ゲートの守備範囲外）
5. 同意モーダルの「プライバシーポリシーを読む」で移動して戻ると再ロックされる（設計どおり・1回余分にFace ID）

## 2026-10-09 Phase 2 iOSの器（Capacitor・課金なし）

ブランチ（**どれもmainへ未マージ・本番Webは不変**）:
- `agent/ios-shell` … Phase 2の統合ブランチ（D-20〜D-24）。`agent/ios-qa`はそこから派生したQA修正（7件、HEAD `ea056ab`）
- `agent/ios-lock` … アプリのロック（D-25）。T-L1〜T-L5・T-L8まで実装・シミュレータ検収済み（下の節）。残りは実機検収T-L9
- mainへ入れる前: `npm run cf:build && npm run preview`で workerd 上の`/api/analyze` 400・`/api/chat` 403を再確認（D-20）

コマンド:
- `npm run ios:build` … 静的書き出し（API先は`https://kiri.kugainc.com`）。`-- --dev`で`http://localhost:3000`向け。検査に落ちると`out/`を消して止まる
- `npm run ios:sync` … 書き出し→`cap sync ios`を1コマンドで（本番API）。**dev向けは`npm run ios:sync:dev`**（＝`npm run ios:sync -- --dev`。L-6解消: 引数は書き出し側へ渡し、`--dev`以外の引数は止める）
- `npm run ios:open` … Xcodeで開く
- シミュレータ用ビルド: `xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Debug -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' -derivedDataPath <dir> build`
- `.next`を共有するので`npm run dev`・`cf:build`と同時に走らせない。Workers Buildsに`KIRI_BUILD_TARGET`を置かない

シミュレータQAの要点（iPhone 17 / 16e / 17 Pro Max・iOS 26.3.1で実施。チェックリストは本番CORS以外PASS。Dynamic TypeはD-26で対応）:
- Xcode 26.3は**iOS 26.2プラットフォーム必須**。今のランタイムは26.3
- `simctl`が固まることがある → タイムアウト付き（watchdog）で呼ぶ。復旧は`CoreSimulatorService`をkill
- 再インストール後に古い起動画像が残る → `splashboardd`をkill
- WebKitインスペクタ経由でJSを実行できる（UDIDを1台に固定して使う）。MobileBuildMCP 2.7.1をこのプロジェクトにlocal登録済み（次セッションから使用可）
- QAで直したバグ: 起動時のPreferencesプロキシ（thenable）ハング、スプラッシュが起動画像サイズ上限超過で黒画面、iOSの入力ズーム／出生時刻欄の幅／ステータスバー、失敗文言のKiri口調化、エラーバナー10秒で閉じる、キャッシュ再表示で履歴が重複

未了・要判断（優先順）:
1. **本番CORSの実確認**（デプロイ後。実APIは**2回まで**）
2. **一日の上限**（Q2未変更。`DAILY_LIMIT_ANALYZE=30`のまま。**一般配布前に必ず見直す**。実費未計測。D-24付記）
3. `src/lib/analyzeError.js`の失敗文言のオーナーレビュー
4. ~~Dynamic Type~~ → D-26で追従（iOSアプリのみ・100%〜135%。ブランチ`agent/ios-polish`）。オーナーの目視確認待ち。切るなら`DYNAMIC_TYPE_ENABLED = false`
5. L-4: `/terms`・`/support`のプレビュー文言とチャットパネル内文言はPhase 3で改稿
6. L-5: 開発依存の`uuid`（<11.1.1、@capacitor/cli→xcode）moderate。ビルド道具のみ
7. ~~L-6~~（解消・`ios:sync:dev`）／~~L-7~~（解消: `UIRequiredDeviceCapabilities`を`arm64`に。iOS 15.5以上は64ビット端末のみ・arm64だけのバイナリでarmv7のままだとITMS-90502の恐れ。シミュレータビルド・起動OK。アップロード時に書き出したIPAのInfo.plistも確認）／L-8: dev時の`capacitor://`→`http://localhost:3000`がATSで止まるか未確認
8. Workers Buildsの**mainより前のブランチ（非main）のビルドが無効か**確認
9. 実機の検収（T13の後半）、Phase 3（RevenueCat・購読接続）の前に`npm pack @revenuecat/purchases-capacitor --dry-run | grep Package.swift`でSPM対応を確認
10. アプリのロック（D-25）の実機検収（T-L9）。下の「アプリのロック」節を参照

文言の更新: プライバシーポリシー2・4節とサポートFAQを、Web（ブラウザ）とiOSアプリ（アプリ内保存・端末バックアップ対象・アプリ削除で消える）の両方に正確な書き方へ直した。

## 2026-10-08 Cloudflare Workers 移行（ブランチ`agent/cloudflare-workers`・ローカル検証済み・未デプロイ）

確定したこと（**D-19**）: OpenNext（`@opennextjs/cloudflare` 1.20.7）＋wrangler 4.143.1。本番判定は`KIRI_DEPLOY_ENV`（`wrangler.jsonc`の`vars`でproduction固定）＋`VERCEL_ENV`。IPは`cf-connecting-ip`優先。画像最適化は切った。Next.js 16.4用の一時パッチ`scripts/patch-opennext.mjs`（上流#1356がマージされたら外す）。

コマンド:
- `npm run preview` … OpenNext build → ローカルworkerd（秘密は`.dev.vars`。`.env.local`があると値がWorkerに埋め込まれるので注意）
- `npm run deploy` … build後、成果物（`.open-next/cloudflare/next-env.mjs`）に`.env*`の値が埋め込まれていれば止まる（`scripts/check-embedded-env.mjs`）
- Workers Builds: ビルドコマンド`npm run cf:build`、デプロイコマンド`npm run cf:deploy`。**`npx opennextjs-cloudflare deploy`や`wrangler deploy`を直接実行しない**（埋め込み検査を飛ばすため）
- Workers Builds は**本番ブランチ（main）以外のビルドを無効にする**のを推奨（作業ブランチのビルドも本番扱いのWorkerとして動き、本番のUpstash・Claudeキーを使うため）
- 注意: ローカルの workerd プレビューも`KIRI_DEPLOY_ENV=production`（wrangler.jsonc）で動く本番扱い。`.dev.vars`に本番のUpstashを入れていると、**本番と同じ日次クォータ・レート制限カウンタに加算される**（2026-10-08の検証で analyze の当日カウンタを2回分使った）
- ログ: wrangler.jsonc で呼び出しログ（invocation logs）とtracesを無効、consoleの運用ログだけ残す

Cloudflare（2026-10-08 ユーザーが Workers Paid 契約・Workers Builds で GitHub 連携済み。Worker名`kiri`、ビルド`npm run cf:build`、デプロイ`npm run cf:deploy`、Secrets 4つ設定済み）: 公開URLは`wrangler.jsonc`の`routes`（`kiri.kugainc.com`・custom_domain）で付ける。ダッシュボードの「ドメインを接続」は kugainc.com が同じアカウントにあるのに「一致するゾーンがありません」と出て使えなかった。`workers_dev`・`preview_urls`は false。
**本番切り替え完了（2026-10-08 21:43）**: `main`=`a6c2789`のWorkers Buildsで`kiri.kugainc.com`に公開（custom_domainは設定ファイルから自動作成された）。確認済み: トップ・/privacy・/terms・/support が200、空入力で`/api/analyze` 400・`/api/chat` 403、`workers.dev`は404、応答はNRT（東京）のCloudflare、Upstashにカウンタが加算される。Playwright 375pxで基本情報→日記→読み解き（実AI 1回）→結果、端末キャッシュ1件・履歴1件。1280pxで日記入力と設定モーダル、バックアップ書き出し（profile/history/chat のみ・端末キャッシュは含まない）、コンソールのエラー・警告0。プライバシーポリシーの基盤事業者の例示をVercel→Cloudflareに修正（`1bd3599`、本番反映確認済み）
- 注意: 切り替え直後、手元のMacのDNSキャッシュが`kiri.kugainc.com`を一時的に引けなくなった（権威DNS・1.1.1.1では正常）。確認は`curl --resolve kiri.kugainc.com:443:104.21.23.154 ...`で回避できる
- Vercelプロジェクト`spiritual-diary`はユーザーが削除済み（2026-10-08 22時台。`spiritual-diary-tau.vercel.app`はトップ・APIとも404を確認）。`vercel.json`は不要になったが、害はないので残している
Cloudflareに設定するもの: Secrets＝`CLAUDE_API_KEY`・`UPSTASH_REDIS_REST_URL`・`UPSTASH_REDIS_REST_TOKEN`・`KIRI_STORE_SECRET`。`KIRI_DEPLOY_ENV`と`DAILY_LIMIT_ANALYZE=30`はwrangler.jsoncの`vars`に固定済み（ダッシュボードの平文変数はデプロイで上書きされるため、平文の設定はwrangler.jsoncで変える）。`KIRI_CHAT_PREVIEW`は入れない。Workers Builds ならビルド時変数は不要（実行時のSecretsのみ）

ローカル検証（2026-10-08）: test 138件・lint・build・audit(--omit=dev 0件)・OpenNext build OK。workerdプレビューでトップ等200、空入力 analyze 400／chat 403、Upstash未設定で両方503、実入力の analyze 200（Claude 2回）、Upstashにレート制限キー（IPハッシュ）と日次クォータ加算、ログに日記本文・IPなし。Worker gzip 1.4MB。Playwright 375/1280でトップ表示・画像OK

残課題: 本番デプロイ・`kiri.kugainc.com`の割当（Workersのカスタムドメイン）・本番で`[kiri-store] incr fell back to memory`が出ないことの確認・1.20.7が2週間経つ10/13以降に版の再確認・~~`kiri.png`(512px/138KB)を48px表示~~ → 3x版`public/kiri-avatar-144.png`(20KB)に置き換え済み（原本はアイコン用に残す。Playwright 375@3x/1280@2xで原本とPSNR 44/46dB）

## 2026-10-08 Phase 1-1 API保護の共有ストア化（コード側完了・push済み）

確定したこと（**D-18**）:
- レート制限・日次クォータのカウンタだけをUpstash Redis（`src/lib/kiriStore.js`）に置く。未設定ならプロセス内メモリ。IPは運営者だけが持つ秘密鍵（`KIRI_STORE_SECRET`）でHMAC化し、平文で保存しない（`src/lib/kiriCrypto.js`）
- **サーバーには日記由来のデータを一切保存しない**。分析のサーバー内キャッシュは撤去
- 同日同入力の文章の安定（D-16）は**端末側キャッシュ**（`src/lib/analysisCache.js`、localStorage`kiri-analysis-cache-v1`、キーは入力のSHA-256、当日分・最大10件）が担う。記録の個別削除・すべて削除で丸ごと消去する。別端末では文章が変わり得る
- Redis障害・タイムアウト（1秒・再試行なし）時は、カウンタをメモリへ降格して制限を効かせ続ける
- **503方針**: `VERCEL_ENV`がproduction/previewで、Redis設定か`KIRI_STORE_SECRET`（32文字以上）が欠けていれば、`/api/analyze`と`/api/chat`は503
- プライバシーポリシー2〜4節を改訂（保存先Upstash東京・IP由来の値は最長2分・回数カウンタは2日・端末内の当日一時保存と削除時の消去）

ユーザー作業（デプロイ前）:
1. ~~Upstash Redisを作成~~ 済み（下記）。Vercelの環境変数に`UPSTASH_REDIS_REST_URL`・`UPSTASH_REDIS_REST_TOKEN`を貼る
2. Vercelの環境変数に`KIRI_STORE_SECRET`を設定（`openssl rand -base64 48`で生成、Sensitive指定）
3. ~~Anthropicコンソールで月の利用額上限を設定~~ 済み: 組織全体$100（通知$30）。組織はつぶやきうさぎ・日本語資金ウォッチと共有なので、**Kiri専用ワークスペース`wrkspc_012jzv8UJ1hKnEB5THWJzark`を作成し月$20上限・$15で通知**（2026-10-08）。本番の`CLAUDE_API_KEY`はこのワークスペースで発行したキーを使う（Kiriが上限に達しても他サービスは止まらない）
   - Kiriワークスペースでキーを発行し、ローカル`.env.local`の`CLAUDE_API_KEY`を差し替え済み。`claude-haiku-5-5`への最小リクエストでHTTP 200を確認（2026-10-08）。Vercelにも同じワークスペースのキーを入れる
4. 1回の読み解きの実費を公開後のログ・Consoleで測り、`DAILY_LIMIT_ANALYZE`（既定300/日）を$20/月に収まる値へ調整する

Upstash（2026-10-08 ユーザーが作成済み）:
- DB名`kiri-prod`、Regional・Primary Region Tokyo（ap-northeast-1）、Read Regionsなし、Eviction ON、Freeプラン。URL/TOKENはローカルの`.env.local`に設定済み（Vercelには未設定）
- 実サーバーで`MULTI`＋`INCR`＋`EXPIRE NX`を確認済み: 1回目は`[1,1]`でTTL 60、2秒後の2回目は`[2,0]`でTTL 58（延長されない）。テスト用キーは削除済み

デプロイ後に確認すること:
- 本番のログに`[kiri-store] incr fell back to memory`（降格の警告）が出ていないこと

残課題:
- チャットのAPI消費管理（購読と連動した上限など）は後日検討
- プライバシーポリシーは「Upstash（東京リージョン）」と書いてある。実際に作ったリージョンが違えば文言を合わせる

同日の追加（ユーザー承認）:
- **基本情報画面のスキップ**: 生年月日が保存済みなら起動時に日記入力画面から始める（`initialStepFor`、`src/lib/history.js`）。日記入力画面のヘッダーに「{生年月日}生まれ ・ 変更する」と設定の歯車を追加し、下部の「前の画面に戻る」は削除。結果画面の「今日の記録をクリアする」も日記入力へ戻る。復元が終わるまでは背景だけ表示
- **プロフィールが空で上書きされる不具合を修正**: 起動直後、復元前の空の値で保存処理が走り、端末の基本情報を消していた（開発モードでは毎回再現）。復元の反映をstateで待ってから保存するようにした
- Playwrightで375px・1280pxを確認（保存済みプロフィールで日記入力から始まる／「変更する」で値入りの基本情報画面へ／歯車で設定モーダル／コンソールエラー0）

## 2026-10-08 リリース準備を開始（Phase 0 完了・push済み）

リリースまでの道のり: **Phase 0 下準備（済）→ Phase 1 Web公開 → Phase 2 iOSの器 → Phase 3 課金 → Phase 4 審査準備・提出**。

確定したこと:
- **D-14**: 運営者はくうが株式会社（D-U-N-S 964317277 取得済み→Apple Developerは法人で加入）。Webは無料お試し版として公開し、Kiriとのチャットはアプリ限定の有料機能。公開URLは`kiri.kugainc.com`、問い合わせ窓口は`info@kugainc.com`で確定。法務3ページに記入済み
- **D-15**: 危機対応（方式A）。日記で拾ったら窓口カード＋寄り添いモードの読み解き、チャットで拾ったらAIを呼ばずに固定文＋窓口カード
- **D-16**: モデルをSonnet 5.5（分析）／Haiku 5.5（チャット）へ。`temperature`が使えなくなったので、文章の安定はキャッシュが担う

この日にやったこと:
- `src/lib/kiriSafety.js`（検出・窓口・安全指示）と`src/components/SupportCard.jsx`を新規作成し、結果画面・履歴詳細・チャット・/supportに組み込んだ
- `src/lib/claudeResponse.js`で、思考ブロックを飛ばして本文を取り出すようにした
- `npm audit fix`でNext.js 16.4.0／sharp 0.35.5へ更新（critical含む実行時の脆弱性を解消）。開発用依存に`braces`のhighが残るが、`--force`が必要なため保留
- `<img>`を`next/image`に置き換え、lintの警告を0にした
- 実APIで確認済み: 危機の日記→`support: true`＋寄り添い文、日常の日記（「死ぬほど笑った」）→通常、同一入力の2回目はキャッシュで同一、チャットの危機ワード→固定文。Playwrightで375px・1280pxの結果画面／チャット／サポートページを目視確認
- 寄り添いモードでは今日のヒントの文が日記本文を引用しないようにした（「ここに書いてくれた今日」）
- 法務3ページに運営者（くうが株式会社）と問い合わせ窓口（info@kugainc.com）を記入
- 気分の選択肢を11種類・アイコン重複なし・ラベル付きに整理（D-17、`src/lib/moods.js`）。記録欄の例文に出ていた「/n」も改行に修正

気づいたけど未対応:
- チャットパネルの背景が半透明で、後ろの結果画面が透けて読みにくい（以前からのデザイン）

Vercel（2026-10-08）:
- 既存プロジェクト`spiritual-diary`（`spiritual-diary-tau.vercel.app`、GitHub連携・`main`が本番）を使う。`main`を作業ブランチまで早送りし、`vercel.json`で関数を東京（hnd1）に
- 環境変数: `CLAUDE_API_KEY`（Kiriワークスペースのキーに差し替え・Secret・All Environments）、`UPSTASH_REDIS_REST_URL`、`UPSTASH_REDIS_REST_TOKEN`（Secret）、`KIRI_STORE_SECRET`（Secret）、`DAILY_LIMIT_ANALYZE=30`。いずれもProduction and Preview。`KIRI_CHAT_PREVIEW`は入れない（Webはチャットを閉じる、D-14）
- 環境変数を入れる前の本番デプロイでは、`/api/analyze`・`/api/chat`が設計どおり503を返すことを確認済み
- 環境変数を入れた後の本番（`1fad5ef`）で確認済み: 空の入力で`/api/analyze`は400（readinessを通過）、`/api/chat`は403（チャット閉鎖）。Upstashにレート制限キー（IPはハッシュ・TTL約2分）と日次クォータキー（TTL 2日）が書かれ、メモリ降格なし。Playwright 375pxで基本情報→日記→読み解き→結果を通し、端末キャッシュ1件・履歴1件を確認。リロード後は日記入力から始まり、同じ内容の再読み解きは端末キャッシュで即表示・日次クォータは1のまま（API非呼び出し）
- 未確認: 1280px表示、バックアップ書き出し/読み込み、`kiri.kugainc.com`経由の表示
- 料金プラン: Hobbyは非商用のみなので、`kiri.kugainc.com`で一般公開する前にProへ上げるか判断する

次（Phase 1 Web公開）の順番:
1. API保護をUpstash Redisへ移す（コード側は完了・D-18）。Upstash作成・`KIRI_STORE_SECRET`設定・Anthropic側の利用額上限はユーザー作業
2. ~~Vercelへデプロイ~~ 済み（`spiritual-diary-tau.vercel.app`で動作確認済み）→ Vercelの料金プラン判断（Pro）→ Vercelの Domains に`kiri.kugainc.com`を追加 → Cloudflareで CNAME（プロキシはオフ＝DNS only推奨）→ 実環境でバックアップまで通し確認

## できていること

- 年・月・日の選択式を含む基本情報入力と、次回起動時の復元（2回目以降は日記入力から始まる）
- 気分・出来事・直感の日記入力
- 四柱、日/月/年/時運、大運、テーマ別スコアの算出
- キーワード＋Kiriの具体的な説明による今日のヒント
- Kiri人格を共有した分析文と、結果文を文脈にしたチャット開発プレビュー
- 占い履歴（最大30件）とチャット履歴（最大40メッセージ）の端末内保存
- 同日・同一条件での分析結果の安定化
- モバイル向けの静かな夜色UI、絵文字表示から線画アイコンへの変更
- APIの第一段階保護（D-08）: IP別レート制限、JST日次クォータ、チャットの`KIRI_CHAT_PREVIEW`ゲート＋entitlementスタブ。403/429時はチャットUIがKiriの言葉で案内
- 四柱推命の境界ケース独立照合（D-10）: 日柱連続性・立春前後・節入り前後・0時/夜子時・時柱境界がすべて古典ルール手計算と一致。流派方式3点を仕様承認済み
- 日記データのJSONバックアップ（D-09第一段階）: 設定の歯車（スタート画面・日記入力画面）から書き出し/読み込み。復元はidマージで既存データを消さない。実ブラウザでエクスポート/インポート往復を確認済み
- 閲覧の課金境界を確定（D-11）: 日記履歴は無料、Kiri会話ログの閲覧は有料側。実装は課金導入時にチャットパネルごとゲート
- プライバシーポリシー（/privacy）・利用規約（/terms）・サポート（/support）ページ。スタート画面下部からリンク。運営者名と問い合わせ窓口は2026-10-08に記入済み
- デザインシステム（D-13）: 夜色トークン（金アクセント1色・データ4色・五行5色）、しっぽり明朝×Zen角ゴ新、「霧の谷の光」アニメーション（トップ/読み解き中、reduced-motion対応）、履歴タップで過去の読み解きを読み返す詳細モーダル。実ブラウザで全画面QA済み
- 画面の情報設計を整理: バックアップはスタート画面右上の設定アイコン（歯車）→設定モーダルへ。最近の記録は結果画面「今日の記録」下のボタン→一覧モーダル（記入日付き）→タップで詳細。CollapsibleSectionのbutton入れ子（HTML違反・hydrationエラー）も修正
- 記録削除の安全化: 個別削除・すべて削除とも確認ダイアログを挟む（「削除した記録は元に戻せません。バックアップを取っていない場合、復元はできません」＋設定アイコンへの導線）。削除後は「記録を削除しました」を3秒表示（role=status）
- バックアップ文言の統一: 「バックアップは自動では行われないので、設定アイコンの「バックアップ」を選択して定期的に書き出す」を設定モーダル・削除確認・サポートFAQの3箇所に反映。昔の日記だけ読む導線は現状不要と判断（入口は結果画面のみ）

## 検証済み

```text
npm test                 15 files / 130 tests passed（2026-10-08）
npm run lint             errors 0 / warnings 0
npm run build            success
npm audit --omit=dev     vulnerabilities 0
```

APIの403（プレビュー無効）、429（レート制限・Retry-Afterヘッダ付き）、プレビュー有効時の通過は、`next start`をポート3999で立ててcurlで実挙動を確認済み（2026-07-28）。
2026-10-08: `VERCEL_ENV=production`かつRedis未設定で`/api/analyze`・`/api/chat`が503、開発時（`VERCEL_ENV`未設定）でレート制限の429（Retry-After付き）が従来どおり返ることをcurlで確認済み。

## 2026-07-28セッションのまとめ

同日中に次を完了した（コミット146d3f4〜e3c61cd、すべてpush済み）。

1. API第一段階保護（D-08）: レート制限・日次上限・チャットのプレビューゲート＋entitlementスタブ
2. 四柱推命の境界ケース独立照合と流派方式の仕様承認（D-10）
3. 日記データのJSONバックアップ第一段階（D-09）と閲覧課金境界の確定（D-11）
4. 法務3ページ（/privacy /terms /support、運営者表記は保留）とiOS方式確定（D-12: Capacitor）
5. デザインシステム（D-13）: 夜色トークン・しっぽり明朝×Zen角ゴ新・「霧の谷の光」アニメーション
6. UX仕上げ: 設定アイコン化・記録一覧と読み返しモーダル・削除確認＋完了通知・バックアップ文言統一

検証はテスト53件・lint 0エラー・build成功・audit脆弱性0。主要フローは実ブラウザで通し確認済み。
注意: 長時間起動のdevサーバーはTurbopackキャッシュでCSSが古くなることがある。表示が変なら再起動＋ハード再読み込み。

## ローカルで進められる作業はここまで完了（2026-07-28）

以降はすべてユーザーの決定・外部リソースが先行条件になる。

- **運営者表記・問い合わせ窓口**: 2026-10-08確定・記入済み（くうが株式会社／info@kugainc.com）
- **Webデプロイ**: 「まだデプロイしない」で保留中。/api があるためNodeホスティングが必要（Vercel推奨済み）
- **iOSの器**: Capacitor方式で確定（D-12）。着手はWebデプロイ後。課金はRevenueCat→`checkChatEntitlement()`接続
- **四柱推命の人による照合**: 独立演算照合はD-10で済。専門家または外部命式表での確認を公開前に推奨
- **API認証・永続的利用量監視**: レート制限・日次上限はD-08で第一段階済み。本格版は本番インフラ決定後
- **実機iPhone QA・App Store素材**: iOS着手後

## デプロイを決めたあとの順番

1. 運営者名・問い合わせ窓口を確定して法務3ページに記入する
2. Webを公開し、実環境で入力→分析→結果→履歴→バックアップを通し確認する
3. Capacitorの器と課金を実装する（entitlementはD-08のスタブに接続、閲覧境界はD-11、ネイティブ保存はD-09第二段階）
4. 実機QA後にApp Store提出準備へ進む

## 開発コマンド

```bash
cd /Users/usausagi/Documents/AI_Playground/spiritual-diary
npm install
cp .env.example .env.local
# .env.local に CLAUDE_API_KEY を設定
# チャットを使うなら KIRI_CHAT_PREVIEW=1 も設定（未設定なら /api/chat は403）
npm run dev
```

ブラウザは`http://localhost:3000`。分析APIは`POST /api/analyze`、チャットAPIは`POST /api/chat`。

### 2026-10-09 最終（ロック再監査の後）
- 再監査（scratchpad rereview-lock.md）: P0/P1なし。P2-A（postinstall失敗でWeb本番ビルド停止）→ postinstallは警告のみ・`ios:build`は`--strict`で停止に変更。P2-B（prepareLockBootの例外で起動停止）→ ロックなしで続行。P2-C（ロックON時スプラッシュ最大+1.5秒）・P2-D（心拍の小さな穴、早めロック側）は記録のみ。
- 次: 実機T-L9（ひとみうさのiPhone。Xcodeで Team=くうが株式会社 を選んで実機ビルド）→ 監査チェック項目（共有シートがロックの上に残る件・切り替え画面のぼかし・「すぐに」で中身が一瞬見えないか・注記どおりパスコードが出るか・コントロールセンター後のクラッシュ）→ main へのマージ判断（ユーザーが `git push origin agent/ios-lock:main`）→ 本番CORSを実呼び出し1〜2回で確認。

### 2026-10-09 午後（ひとみうさ外出中に進めた分）
- 改善: `ios:sync:dev`（L-6）・Info.plist arm64（L-7）・アバター144px化（138KB→20KB）・**Dynamic Type（D-26、iOSアプリのみ100〜135%・Webは不変・`src/lib/dynamicType.js`の`DYNAMIC_TYPE_ENABLED`で切れる）**。ロック画面は自動でFace IDを始めずボタンから（D-25更新）。設定を開くたびに認証可否を再確認。
- 設計資料は `docs/plans/2026-10-09/`（README参照）。Phase 3課金設計・Phase 4申請素材の下書きもここ。

### ひとみうさの判断待ち（次回まとめて）
1. ~~文言の確認~~ 済み（2026-10-09: 失敗時の声は5番目を「言葉を紡げない」に修正、ほかとロック画面はOK）
2. ~~Dynamic Type をこのまま採用するか~~ **採用で確定（D-26）**。（シミュレータで「設定→アクセシビリティ→画面表示とテキストサイズ→さらに大きな文字」で確認）
3. ~~App Store 4.3(b)~~ **決定（2026-10-09）: 「日記と内省」として見せる**（占い語を名前・説明・スクショに出さない、カテゴリはライフスタイル）。元の論点: Appleは「占い（fortune telling）」を新規受付しない例に名指し（原文確認済み）。日記＋内省＋AIとして見せる方針（名前・説明・スクショで占い語を避け、カテゴリはライフスタイル）でよいか。結果画面の見出し調整の要否
4. Phase 3 課金: **決定（D-27・D-28・D-30）＝月額480円・1週間トライアル・1日60通・解約後もログは読める・商品名「Kiriと話す」・購入画面は案A（下から出るシート）**。2026-10-10 で質問はすべて解決。元の質問（`docs/plans/2026-10-09/kiri-phase3-billing-design.md` §4）: 月額価格（推奨¥480）・無料トライアル（推奨なし）・1日の上限（推奨60通）・解約後のログ閲覧（推奨: 消さずに閲覧可）・商品名と約束内容
5. 公開前の日次上限（全体30回では審査員が429で弾かれうる）・Anthropic側の保持（最長30日）をプライバシーポリシーに追記するか
6. ~~Cloudflare 非mainビルド~~ 済み（2026-10-09: 「プレビューブランチのビルド」をオフ。プロダクション=main・cf:build/cf:deploy を確認）→ `agent/ios-lock`・`agent/ios-shell` を GitHub へ push済み（バックアップ）
7. 実機T-L9 → main マージ（`git push origin agent/ios-lock:main`）→ 本番CORS確認

### Apple Developer Program（法人）の状況（2026-10-10 確認）
- くうが株式会社の登録は**処理中**（登録ID 6HD9YZT8ZL。Appleが署名権限を確認中→完了メール待ち。確認の電話が来ることがある）。Xcodeのアカウント（hitomisisa@yahoo.co.jp）に見えるのは「TEPPEI TSUZUKI（Finance・署名不可・Kiriには使わない）」と「Personal Team」だけ
- それまでの実機テストは **Personal Team**（無料・プロファイル7日・課金などは不可）。署名チームの設定は project.pbxproj に入るが**コミットしない**
- TestFlight・課金（Phase 3）・App Store提出は法人登録の完了が前提

### 実機テスト T-L9（2026-10-10 ひとみうさの iPhone 12 mini・Personal Team 署名・本番API向けビルド）
- PASS: 初回は基本情報から→入力後に完全終了して再起動すると日記画面から（Preferences 保存）／ロックをオンにすると Face ID 確認／Appスイッチャーで画面がぼける／Face ID に2回失敗すると iOS が「パスコードを入力」を出す（ロック画面の注記は事実どおり）・「あとで」でロック画面に戻り文言なし（設計どおり）／コントロールセンターの出し入れで落ちない
- 想定どおりの失敗: 読み解きは「通信がつながっていない」系のエラー（本番にまだ CORS が無いため。AI は呼ばれていない）→ main マージ後に確認
- 未確認: 共有シートを開いたまま背景→戻るとロックの上に残る件（D-25 で受容済みの残リスク）・「すぐに」で戻る瞬間に中身が一瞬見えないか（目視では気づかず）
- 再インストール: Personal Team は7日で失効。`xcodebuild ... -destination 'id=00008101-000A19540E69003A' -allowProvisioningUpdates DEVELOPMENT_TEAM=QJ8WUGJF25 CODE_SIGN_STYLE=Automatic build` → `xcrun devicectl device install app --device 925C3C81-1356-517C-BD44-2A1682B50974 <App.app>`（プロジェクトファイルは書き換えない）

### 本番反映（2026-10-10）
- ひとみうさが `git push origin agent/ios-lock:main`（1bd3599→cb88893・早送り）→ Workers Builds で約2分で反映
- 本番確認: トップ・/privacy・/terms・/support 200／OPTIONS（capacitor://localhost）で ACAO 付き・他オリジンは付かない／空POSTの analyze 400（ACAO付き）・chat 403
- **実機（iPhone 12 mini）から本番で読み解き1回成功**（同意画面→結果画面）。D-21 の本番CORS確認は完了
- この追記コミットは main 未反映（docs のみ。次に main へ push するときに一緒に入る）

### 2026-10-10 購入画面の型と商品名（D-30）
- 比較HTML `docs/plans/2026-10-10/compare/paywall-compare.html`（案A シート／案B 扉＋商品名3候補）→ **案A＋「Kiriと話す」で確定**。比較HTML内のモックは旧推奨名「Kiriとの対話」のまま（記録として残す。実装は D-30 の文言に従う）
- Phase 3 で決めることは残っていない。次の実装（設計書 T3-1〜T3-10、ASC・RevenueCat の作業 T3-12〜14）は Apple の法人登録の完了待ち。ただし T3-1〜T3-5・T3-6b・T3-9 は登録なしでも先に進められる（StoreKit Configuration File でシミュレータ確認まで）
- **公開前に必ず確認（ひとみうさ 2026-10-10）**: チャットのAPI費用と上限。見積もりは $0.001/通（上限まで使う人で月約$1.8＝約270円）だが実測なし。Kiriワークスペースの月$20上限だと上限まで使う人約11人で止まる→有料ユーザーが途中で止まらないよう、実測ログ（設計書 Ruling 6）→単価確定→ワークスペース上限・`DAILY_LIMIT_CHAT` を購読者数に合わせて見直す
- 音声入力（2026-10-10）: 当面は iOS キーボードの音声入力に任せる（作業なし）。マイクボタン案（`@capacitor-community/speech-recognition` 7.0.1・Capacitor 8 対応は未確認・音声がAppleのサーバーで処理されうる→端末内のみにするか要判断）は、要望が出たら設計から

## 2026-10-10 Phase 3 の「登録なしで作れる部分」を実装（D-31・ブランチ `agent/ios-billing`、main 未反映）

ひとみうさの一任（外出中・許可不要）で進めた。編成: 司令官（Opus）が裁定 → サーバー便（Sonnet）とアプリ便（Opus）を別ワークツリーで並列 → 統合 → 独立監査 A（サーバー・安全）/ B（アプリ・審査・わかりやすさ）→ 直し便 2 本 → 統合 → 司令官が確認。並行で見やすさの全面テスト（Opus、コード変更なし）。

- できたこと: 購読確認（RC v1・Redis キャッシュ）／`/api/chat` の判定順と 1 日 60 通／購入部品 `src/lib/purchases.js`（モックつき）／購入画面 `PaywallSheet`（D-30 案A）／入口カード「Kiriに続けて聞く」／設定の「Kiriと話す」欄（無料期間中・次の更新・管理・復元）／チャットの読むだけモード（解約後・期限切れで自動切替）／法務 3 ページ／ビルド配線（`--require-iap`・モック混入で失敗・Web バンドル検査）／cap sync で SPM が RevenueCat を解決・シミュレータ向け xcodebuild 成功
- 監査: P0 なし。P1 6 件（RevenueCat 送信範囲の記述・会話 40 件しか残らない・「すべて削除」で会話が消えない・購入済みなのに失敗表示・ゴミ箱が確認なし）→ すべて直した。P2 の大半も直し、残りは D-31「受け入れたリスク」
- 検証（統合後）: `npm test` 45 files / 714 passed・lint 0・build 成功・audit 0／`cf:build` 後に `check-embedded-env`・`check-web-bundle` OK（Web に購入の文言・RevenueCat なし）／workerd（`wrangler dev`）で `/api/chat` が ID なし・偽 ID とも 403、危機表現は固定文、CORS 不変／IAP モックの e2e 132/132（375・1280、購入→チャット・読むだけ・期限切れ・すべて削除・135%）、Web 既定で入口が出ない 8/8。スクショ `~/.playwright-mcp/final-integrated/`。実 AI 呼び出しは 0 回
- 見た目を変えないアクセシビリティ修正も同梱: 基本情報のラベルを入力欄に結ぶ／設定モーダルのフォーカス（開くと中へ・Tab は中で回る・Esc・元へ戻る。部品の作り直しでフォーカスが外れていたのを関数呼び出しに変えて解消）

### ひとみうさに見てほしいもの（判断待ち）
1. **見やすさの色の案**（`docs/plans/2026-10-10/readability/readability-compare.html`・報告 `report.md`）: 現行は不合格 16 文（375px）。最悪はニックネーム欄の例文 1.83:1。本文・読み解き・設定・法務本文は全部合格。**推奨は案1**（補助文字の色を一段明るく＋入力欄と選んだ気分の面を落ち着かせる。地・カード・金は不変）で不合格 0。案2（小さい文字を 12〜13px に上げる）は案1 に足せる別の改善。**色は未適用**（決めてもらってから実装）
2. 法務 3 ページの新しい文言（購読・トライアル・解約・RevenueCat・1,000 件）の目視確認
3. 会話の保存 1,000 件でよいか（最悪ケースの容量は D-31）

### 次（Apple 法人登録の完了後）
- ASC（設計書 Ruling 12、商品 ID `com.kugainc.kiri.talk.monthly`・グループ「Kiriと話す」）→ RevenueCat（Ruling 13）→ Cloudflare Secrets に `REVENUECAT_SECRET_KEY` → Xcode の In-App Purchase capability と `.storekit` → シミュレータと実機サンドボックスで通し（実 AI 2 回まで）
- 実機で確かめる: RC 匿名 ID の形式（`entitlement.js` の定数 1 か所）・`grace_period_expires_date` の実在・トライアル判定・`periodType`・`window.open` で購読管理が開くか
- 運用: 全体 500 通は「購読者数 × 20」を目安に上げる。Kiri ワークスペースの月 $20 上限も購読者 20 人超で見直す（API 費用は公開前に実測）。TestFlight は招待のみ
- `@revenuecat/purchases-capacitor` 13.7.x は 10/15 以降に changelog を見て判断

## 2026-10-10 見やすさの調整（D-32・ブランチ `agent/readability` = `agent/ios-billing` の上）

- ひとみうさの選択（文字色＝案1・大きさ＝案2・面＝案3）＋ヒントの光を控えめ＋「色」のアイコンをパレットに＋読み解き後の霧で白い文字が透ける不具合の修正
- 検証: 再測定で不合格 0/0（最小 5.12）・`npm test` 714・lint 0・build・audit 0・購入まわりの e2e 132/132。調整前後 `docs/plans/2026-10-10/readability-v2/compare.html`
- 気づいたこと（未対応・判断待ち）: 気分の「もやもや」も `CircleHelp`（？）のアイコン。説明の「？」と重なるので、`CloudFog`（霧の雲）などに替える案。日記の「記録する」の説明「今日の予定や出来事をあなたの言葉で自由に記入して」が 375px で2文字だけ次の行に落ちる（13px 化のため。文言を短くするなら例「今日の予定や出来事を、自由に書いてください」）
- main へは `agent/ios-billing` と一緒に入る（push は ひとみうさが `git push origin agent/readability:main`。入れても購入機能はキーが無い間は出ない）
- 2026-10-10 夜: D-33（バイオリズム・テーマ別運勢は閉じた状態から＋「タップで確認」）を追加。e2e 132/132・test 714・lint 0・build OK
- 本番: `agent/readability`（2e3bafc）を ひとみうさが main へ push → Workers Builds で反映済み（11:04 UTC）。本番で新しい色・規約の 1,000 件・`/api/chat` 403 not_entitled を確認
- 2026-10-10 夜: 気分「もやもや」のアイコンを `CircleHelp`（？）→ `CloudFog`（霧の雲。説明の「？」と重ねない）。日記の説明を「今日の予定や出来事を、自由に記録してください」に（375px で1行に収まる）。どちらも ひとみうさの選択
- 本番反映（2026-10-10 11:28 UTC）: main=59a05f7（D-31〜D-33＋もやもやアイコン・日記の説明）。本番で新しい説明文・霧の雲アイコン・`/api/chat` 403 not_entitled を確認。この追記は main 未反映（docs のみ）
- 2026-10-10 夜（実機 Safari の確認後）: D-35（四柱推命も閉じた状態から・text-wrap: pretty を外してヒントのカードが細長くなるのを直す）。WebKit 26 でヒントの文 99→127px・13→9行を確認。test 715・lint 0・build OK
- 2026-10-11 未明: D-35 を main=3e7034c で本番反映（WebKit で確認）。続けて D-36（読み解き文を両端ぞろえ・閉じた見出しではバッジを隠す）。WebKit 375（iPhone SE）/402/1280 で見出しが1行・開くとバッジ表示・横はみ出し0。ヒントの説明文は今のまま（H2 balance・H3/H4 は見送り。理由は D-36）。test 715・lint・build OK
