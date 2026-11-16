# 60 設計書 — 端末だけの月の手紙・眠る前の音楽（2026-11-17 朝・D-47）

ひとみうさの決定（2026-11-17 朝）:
- A. 購読中の見た目は案A「ともしび」で確定（済）
- B. 月の手紙は「API を使わないならやりたい」→ AI を使わず、端末の中だけで組み立てる手紙に作り替える
- B'（追加）. AI の手紙は今後使うかもしれないので「保留アイディア」。AI 版のコード（`/api/letter`・サーバーの回数・確認画面）は消さずに残し、スイッチで切り替えられる形に。既定は端末だけ
- C. 新しい有料の付加価値「眠る前の音楽」: Suno で作るインストの子守唄 3 曲をアプリに同梱。おやすみタイマー付き。画面を消しても（ロック中も）鳴り続ける

守ること（00-brief）は前の便と同じ。push・本番・外部サービスの設定変更・実 AI 呼び出しはしない。色・書体・余白は D-13 / D-26 / D-29 / D-32 のトークンだけ。

---

## B. 端末だけの月の手紙

### B-1. スイッチ（2 段）

| どこ | 名前 | 既定 | 意味 |
|---|---|---|---|
| 端末 `src/lib/kiriLetter.js` | `LETTER_FEATURE` | `"on"` | 手紙そのものを出すか（前の便のまま。`"off"` で約束は 2 つに戻る） |
| 端末 `src/lib/kiriLetter.js` | `LETTER_MODE` | `"local"` | `"local"`＝端末で組み立てる／`"ai"`＝前の便の AI 版（確認画面→`/api/letter`） |
| サーバー 環境変数 | `KIRI_LETTER_AI` | 無し（＝閉じる） | `"1"` のときだけ `/api/letter` が動く。無ければ **ストアも権利も AI も見ずに 404 `letter_ai_off`** |

- 判断: サーバーのルートは**消さずに閉じる**。端末が呼ばなくても、ルートが開いていれば誰かが直接叩いて AI 費用を使えるため。閉じ方は環境変数（本番の `wrangler.jsonc` には足さない＝閉じたまま）。
- AI 版を戻す手順（B-6）は 2 か所を開けるだけ。テストは環境変数を立てて今の AI 版の試験をそのまま回す（`apiRoutes.test.js` の先頭で `KIRI_LETTER_AI=1`）。閉じたときの 404 の試験を 1 本足す。

### B-2. 手紙の組み立て（`LETTER_MODE="local"`）

並び（どれも端末の記録にあるものだけ。無いものは言わない）:

1. **谷の季節の書き出し**（12 か月 × 3 種）。その月の霧の谷の景色を 1〜2 文。
2. **その月の記録から拾う**（事実だけ・評価しない）
   - 書いた日数（その月に記録がある日の数。寄り添いの日も数には入れるが、中身には触れない）
   - いちばん多く選んだ気分（寄り添い・危機の言葉の日を除いた日から。2 日以上のときだけ「◯日」と数も言う。良し悪しは付けない）
   - 読み解いた日の暦の巡り（記録に残っている `result.saju.today.day` の日の柱の五行。いちばん多いものが 2 日以上のときだけ）。**色・方角・数字のヒントは履歴に保存されていない**（`toHistoryRecord` が持たない）ので使わない。作り直して言うと「履歴に実在するものだけ」に反するため。
3. **あなたの言葉を 1 つそのまま返す**（例「10月20日、あなたは『海を見た』と書いていたね。」）
   - 候補: 手紙に使える日（寄り添いの日と危機の言葉の日は**その日まるごと**外す＝前の便の `usableDaysOf` と同じ）の「出来事」→「直感」
   - 改行と連続空白を 1 つの空白に。全体が 40 字（コードポイント）以内ならそのまま、長ければ最初の文（。！？まで）が 40 字以内のときだけその文。どちらも無理なら引かない（途中で切って意味を変えない）
   - 引く直前にもう一度 `detectCrisis` で確かめる。「占い・運勢・吉凶・◯◯運」を含む言葉は引かない（AI 版の手紙の規律と同じ）
   - 「」を含む言葉は『』に置きかえて入れ子にしない
   - 引ける言葉が無ければ、この段落ごと出さない
4. **問いかけの結び**（6 種）。答えを急がない小さな問い。
5. **署名** 「霧の谷から　Kiri」

- 書かないこと: 月の評価（よい月・悪い月・成長・改善・傾向）、来月の予言・約束、医療・診断の言い回し、「占い」「運勢」。テストで全組み合わせを検査する。
- **安定**: 部品の選び方はシードつき（`todayHints.js` の `stablePicker`・FNV-1a）。シード＝月のキー＋手紙に使える日（日付・気分・出来事・直感）。同じ月・同じ記録なら同じ文。記録が増えれば変わりうるが、受け取った手紙は書き直さない（端末に残ったものが正）。
- 長さ: 200〜400 字ほど。`LETTER_MAX_CHARS`（1,200 字）に収まる。
- 文の部品は **1 つのファイル `src/lib/kiriLetterTemplates.js`** に集める（ひとみうさが直しやすく）。`{dayCount}` のような穴あきの文で書き、組み立ては `src/lib/kiriLetterLocal.js`。Web のバンドルから消えるよう、部品は関数の中の配列で返す（モジュールの直下に配列を置かない＝ kiriTalk.js と同じ約束）。

### B-3. 画面と回数（local）

- 振り返りの過ぎた月の手紙のカード: 「◯月の手紙を受け取る」を押す → **確認画面なし**でその場で組み立てて保存（flush を待つ）→ 表示。何も送らないので AI 送信の同意も見ない。
- 「Kiriが手紙を書いています…」の待ちは作らない（実際に待たないものを待たせない）。
- 約束はそのまま: 月が明けたら 1 通・記録 3 日以上・**ひと月に 3 通まで**・解約後も読める・書き直しなし。
  - ひと月 3 通は、端末に残っている手紙の `createdAt` を**端末の地域の暦の今月**で数える（サーバーの回数は使わない）。新しい保存の場所は足さない。
  - 「すべて削除」で数え直しになる（手紙も消えるので、得はしない）。
- 手紙の下の注記: AI 版の「Kiriの言葉はAIがつくる読みものです…」は事実と違うので、local では「この手紙は、あなたの記録からこの端末の中で組み立てています。未来を約束するものではありません。」
- 寄り添いのあと（`supportRecent`）にボタンと誘いを隠す規律は前のまま。

### B-4. 文書をいまの動きにそろえる（local が既定）

「手紙のために AI へ送る」記述を外し、「端末の中で組み立てる・どこにも送らない」に:
- 購入シートの AI 送信の告知（`talkAiNotice`）→ 対話だけの文
- プライバシーポリシー（手紙の送信の段落・同意の段落・要配慮の段落・サーバーの回数・Anthropic の利用目的）
- 規約（手紙の項目・受け取れない場合・AI 送信の 1 行）
- サポート（Q. 月の手紙とは）
- 特商法（役務の内容の「日本時間」→ 端末の暦）
- 審査メモ（手紙の段落）
- AI 版の文（確認画面・送る項目）はコードに残す（`LETTER_MODE="ai"` でだけ使う）。戻すときは文書も戻す（B-6）。

### B-5. 審査員が手紙を見る方法（提案）

新しく入れた端末には「過ぎた月」が無いので、そのままでは手紙に辿り着けない。
- **提案（実装した）**: 架空の記録だけの**見本バックアップ**を作るスクリプト `node scripts/make-review-demo-backup.mjs [YYYY-MM]`（既定は実行した日の先月・6 日分・架空のニックネーム「みほん」）。審査メモに「設定 → バックアップを読み込む → 振り返りで先月 → 受け取る」と書き、ファイルは App Review の添付（Attachment）で渡す。手紙は端末で組み立てるので、AI もサーバーも要らない＝審査員の手元で毎回同じ手紙が出る。
- 予備: 画面の録画（購読 → 振り返り → 手紙）。
- 採否はひとみうさ判断（前の便の判断待ち 1 の答えになる）。

### B-6. AI 版を戻すとき（保留アイディア）

- **保留の理由**: 費用。1 通 約 $0.13（Sonnet 5.5・`fallbacks` で二重請求の最悪）× 試み 6 回で 1 人あたり月の最悪 約 117 円。480 円（手取り 336〜408 円）の中でチャットの最悪（月 約 900 円）とあわせると重い。端末版なら 0 円。ほかに、送信の確認画面・同意・プライバシーの記述が増える重さ、実 AI での文体と安全の確認が未了なこと。
- 戻す手順:
  1. `src/lib/kiriLetter.js` の `LETTER_MODE` を `"ai"`
  2. 本番の環境変数に `KIRI_LETTER_AI=1`（`wrangler.jsonc` の vars か Cloudflare の設定。ひとみうさの作業）
  3. 文書を AI 版に戻す（このコミットの前＝`c8179a8` の privacy / terms / support / legal / 審査メモ / `KIRI_TALK_AI_NOTICE`）
  4. 前の便の関門（実 AI で 3 通・`fallbacks`・全体の上限）を通す
- 端末版と AI 版で手紙の保存の形は同じ（`spiritual-diary.letters.v1`）。切り替えても受け取った手紙はそのまま読める。

---

## C. 眠る前の音楽

### C-1. 何を作るか

- 購読中（と無料トライアル中）だけ使える。Suno で作るインストの子守唄 3 曲をアプリに同梱（通信なし・AI なし・費用 0 円）。
- 曲名（仮）: 「霧の谷の子守唄」（Lullaby of the Misty Valley）「灯りのそばで」（By the Lantern）「月の湖」（Moon Lake）。1 曲 約 6 分（Suno で 6:00）
- おやすみタイマー 15 / 30 / 60 分（既定 30 分）。終わりの 60 秒でゆっくり小さくなって止まる。
- 画面を消しても・ロック中も鳴り続ける。ロック画面とコントロールセンターに曲名が出て、再生／一時停止ができる。
- 置き場所: ① 日記を書き終えた後（結果画面の入口カードの下）② 設定の「Kiriと話す」の中（購読中だけ）。
  - 寄り添いの結果画面（`result.support`）では結果画面に出さない（重い日には次の誘いを置かない＝前の便の規律と同じ。設定からは使える）。ひとみうさが「そういう日こそ」と思うなら 1 行で戻せる。
- Web には出さない（D-24。`CHAT_UI_BUILD` の内側。Web バンドル検査の目印に「眠る前の音楽」を足す）。

### C-2. 再生の仕組み — ネイティブの小さなプラグイン（調べた根拠）

WKWebView の中の `<audio>` では足りない:
- iOS の Safari / WKWebView では `volume` を JavaScript から変えられない（Apple「Safari HTML5 Audio and Video Guide — Device-Specific Considerations」: "The volume property is not settable in JavaScript. Reading the volume property always returns 1."）→ フェードができない。
- Web Audio の `GainNode` でのフェードは、ロック中・バックグラウンドで WebContent の処理が止まる懸念があり、公式に保証された記述が見つからない（推測で頼らない）。JS のタイマーもバックグラウンドで止まりうるので、**タイマーもネイティブ側で持つ**。

採用: アプリの中に Swift の小さな Capacitor プラグイン `KiriSleepAudio`（Capacitor 公式「Custom Native iOS Code」の型: `CAPPlugin, CAPBridgedPlugin` を作り、`CAPBridgeViewController` を継いだ画面の `capacitorDidLoad()` で `bridge?.registerPluginInstance(...)`。Context7 で確認）。
- 再生: `AVAudioPlayer`（`numberOfLoops = -1` で曲をくり返す）
- フェード: `AVAudioPlayer.setVolume(_:fadeDuration:)`（Apple のドキュメント「Changes the audio player's volume over a duration of time.」iOS 10 以降）
- バックグラウンド・ロック中: `AVAudioSession` の category を `.playback` にし、Info.plist の `UIBackgroundModes` に `audio`（Apple の `AVAudioSession.Category.playback` の説明: "your app audio continues with the Silent switch set to silent or when the screen locks. ... To continue playing audio when your app transitions to the background (for example, when the screen locks), add the audio value to the UIBackgroundModes key"）
  - category は**再生を始めるときに**設定・有効化し、止めたら `setActive(false, options: .notifyOthersOnDeactivation)`。起動時には触らない（アプリを開いただけでほかのアプリの音を止めない）。
  - `.playback` の既定はほかの音と混ざらない（眠る前の音楽を主役にする）。
- ロック画面: `MPNowPlayingInfoCenter`（曲名・「Kiri」）と `MPRemoteCommandCenter`（play / pause / togglePlayPause）。Media Session API（JS）はネイティブで鳴らすので使わない。
- 中断（電話など）: `AVAudioSession.interruptionNotification` で一時停止を状態に反映し、終わって `.shouldResume` なら再開。
- おやすみタイマー: ネイティブの `DispatchWorkItem`（main）で「終わりの 60 秒前にフェード開始 → 60 秒後に停止」。止まったら `notifyListeners("stateChange")`。画面側は前面に戻ったとき（`visibilitychange`）と 20 秒おきに `getStatus()` で読み直す（バックグラウンド中の知らせを取りこぼしても表示がずれない）。
- プラグインの窓口: `play({ track, minutes })`／`stop()`／`getStatus()` → `{ playing, paused, track, minutes, endsAt }`（`endsAt` は止まる予定の時刻・ミリ秒。`minutes` は結果画面と設定のカードでタイマーの表示をそろえるため）。
- ネイティブが無い（Web・開発のモック）ときは、開発のモック購入（`NEXT_PUBLIC_KIRI_IAP_MOCK=1`）のときだけ、音を出さない見せかけの再生（状態だけ）で画面を確かめられる。それ以外の Web では何もしない（そもそも出ない）。

### C-3. 音源の置き場所と形

- 置き場所: **`ios/App/App/SleepAudio/`**（Xcode のフォルダ参照＝青いフォルダ。中のファイルがそのまま `App.app/SleepAudio/` に入る）。
  - `public/audio/` は使わない: `public/` は Web（Workers）にも出て、課金の中身が Web から取れてしまう（D-24）。iOS の書き出し `out/` にも入れない（`cap copy` は `ios/App/App/public` を作り直すだけで、`SleepAudio/` は触らない）。
- ファイル名（固定。画面の曲名とは `src/lib/sleepMusic.js` で結ぶ）:
  - `sleep-01.m4a` …「霧の谷の子守唄」
  - `sleep-02.m4a` …「灯りのそばで」
  - `sleep-03.m4a` …「月の湖」
- 形式: **AAC-LC の .m4a・ステレオ・44.1kHz・96kbps（おすすめ）**、長さ 約 6 分（Suno の 6:00）。
  - おすすめを 96kbps にした理由: 静かな器楽の子守唄は高い音の細かさが少なく、AAC 96kbps のステレオで聞き分けにくい。眠る前に小さな音で、多くはスピーカーかイヤホンで流すもの。128kbps との差は 3 曲で 約 4MB。耳で比べて気になれば 128kbps に上げる（コードは形式だけを見るので、どちらでも動く）。
  - くり返して流すので、**頭と終わりを静かに**（それぞれ 1〜2 秒のフェード、または継ぎ目が自然な曲）。AAC は先頭に短い無音（エンコーダーの遅れ）が入ることがあり、継ぎ目にわずかな間が出うる（実機で聞いて確かめる）。気になれば、曲の終わりをゆっくり消えるように作れば目立たない。
  - 音量は 3 曲でそろえる（-16 LUFS 前後が目安。小さめで眠りを邪魔しない）。
- ダミー（動作確認用・無音 10 秒）: `scripts/make-sleep-audio-dummies.sh` が `afconvert`（macOS 標準）で 3 つ作る。**`.gitignore` で `ios/App/App/SleepAudio/*.m4a` を外してあり、ダミーはコミットされない。本物を入れるときにこの行を消す**（HANDOVER に書く）。

### C-4. 容量（1 曲 約 6 分 × 3 曲）

| ビットレート | 1 曲（6 分） | 3 曲 |
|---|---|---|
| AAC 96kbps（おすすめ） | 約 4.3MB | **約 13MB** |
| AAC 128kbps | 約 5.8MB | 約 17MB |

- 計算: 96,000 bit/s × 360 秒 ÷ 8 ≒ 4.32MB（容器の分を足しても 4.4MB 前後）。
- AAC はもう圧縮されているので、App Store の配信サイズもほぼ同じだけ増える。今のアプリに約 13MB 足される見込み（ひとみうさ判断: 96 か 128 か）。

### C-5. 審査（2.5.4）

ガイドライン 2.5.4: "Multitasking apps may only use background services for their intended purposes: VoIP, audio playback, location, task completion, local notifications, etc." → バックグラウンドの `audio` は**実際に音を鳴らしているあいだだけ**使う（音楽を流していないときは session を有効にしない・止めたら無効にする）。審査メモに「Background audio is used only to keep the bedtime music playing while the screen is locked; the sleep timer fades it out and stops it」と、辿り着き方（購読 → 結果画面か設定の「眠る前の音楽」）を書く。

### C-6. 購入画面の約束・/legal・規約（提案。今回は書かない）

- 今回の実装は**約束を増やさない**（購入シートの 3 行・/legal・規約・サポートは音楽に触れない。設定の「購読中にできること」も足さない）。
- 提案（ひとみうさ判断）:
  - (a) 約束に 4 行目「眠る前の音楽（3曲・おやすみタイマー）」を足す。購入の後押しにはなるが、3 曲は少なく見えうる。曲が揃い、実機でロック中の再生を確かめてから
  - (b) 約束は 3 行のまま、購入シートの下に小さく「ほかに、眠る前の音楽も」
  - (c) 何も書かず、購読した人へのおまけ（気づく人は気づく）
  - 推奨は (c) で出し、実機確認のあと (a)。約束に入れるなら /legal の役務の内容・規約の「Kiriと話す」の項目・ASC の説明にも足す。
- プライバシーポリシー: 送るもの・保存するものは増えない（再生の状態も保存しない）ので、変更なし。

### C-7. 画面（D-13・D-26・D-29・D-32）

- カード `SleepMusicCard`: 見出し「眠る前の音楽」（Lucide `Moon`）／曲 3 つ（`Music` アイコン・選ぶボタン・`aria-pressed`）／タイマー 15・30・60 分（選ぶボタン）／「流す」（`Play`）・流れているときは「止める」（`Square`）／流れているときの 1 行（2026-11-17 に「月灯りのそばでそっと静かに止まります。」へ。曲名も止まる時刻も出さない＝C-追補-9）／小さな注記「画面を消しても流れつづけます」
- 色・枠は既存のトークンだけ（`kiri-gold`・`kiri-fog`・`kiri-lilac-ink`・`border-white/10` など）。ボタンの高さは 44px 以上（`min-h-11`）。大きい文字（D-26）で曲名が折り返してもよいように縦に積む。
- 動き: 流れているときの小さな点 `kiri-ember`（既存。`prefers-reduced-motion` で止まる）だけ。
- 未購読には出さない（結果画面にも設定にも）。鍵のついたカードで誘わない（D-46 Ruling 3）。

### C-8. 確かめられないこと（実機の手順は HANDOVER）

ロック中の再生・フェード・ロック画面の操作・電話での中断・Xcode のビルドそのもの（この便では Xcode のビルドはしない）。

---

## 実装の順（小さくコミット）

1. この設計書
2. 手紙: `LETTER_MODE`・`kiriLetterTemplates.js`・`kiriLetterLocal.js`・配達の local の道・カード・サーバーの閉じ方・テスト
3. 手紙: 文書（privacy / terms / support / legal / 審査メモ / 購入シートの告知）
4. 見本バックアップのスクリプト
5. 音楽: `sleepMusic.js`・`sleepAudio.js`・`SleepMusicCard`・置き場所 2 つ・Web バンドルの目印・テスト
6. 音楽: iOS のプラグイン・Info.plist・Xcode のプロジェクト・ダミーのスクリプト・`.gitignore`
7. DECISIONS D-47・HANDOVER・審査メモ

---

## 実施結果（2026-11-17 朝）

- コミット: `c1d56fe` 設計書 → `c1af1ff` 端末だけの手紙 → `8b5a687` 文書をそろえる → `7c6976f` 見本バックアップ → `b8f9af8` 眠る前の音楽（画面）→ `14d799f` 眠る前の音楽（iOS）→ D-47・引き継ぎ
- 確認: test 67 ファイル/1262 件・lint 0・build（キー無し）・`npm audit --omit=dev` 0 件・Web バンドル検査 OK（`.next/static` に音楽も端末の手紙も入らない。iOS の書き出し `out/` には入る・音源は `out/` に入らない）
- iOS: `npm run ios:sync:dev`（モック購入）→ シミュレーター向け `xcodebuild`（署名なし）で **BUILD SUCCEEDED**。`App.app/SleepAudio/` にダミー 3 つ、`Info.plist` に `UIBackgroundModes = audio` が入ることを確かめた。シミュレーターでの再生・実機のロック中の再生は確かめていない（HANDOVER の手順）
- 画面（WebKit 375・1280・モック購入の dev）: 未購読では音楽のカードが出ない／購読後に結果画面と設定に出る／「月の湖・15分」で流す→「11:31ごろ、そっと小さくなって止まります」→設定のカードも同じ状態（タイマーの表示も 15 分）→止める／振り返りの「10月の手紙を受け取る」で確認画面なしにその場で手紙→`/api/letter` への通信 0・横はみ出し 0・ページのエラー 0。絵は scratchpad の `d47/375`・`d47/1280`
- 見本の手紙（実物）: **70 の裁定とひとみうさの決定（2026-11-17）を当てたあとの実物に差し替えた**。見本バックアップ（2026年10月・会話あり・宛名あり）。ほかの月・つらい月・会話なしの月の全文は `71-letter-samples.md`。

> みほんへ
>
> 木の葉が色づいて、霧の中に赤や黄色がにじんだ十月だったね。
>
> 霧の薄い日には、あなたのいるほうが、少し明るく見えた気がするよ。この月、あなたは6日ぶんの言葉を、ここに置いていってくれたね。「おだやか」の印が、ページのあちこちで目に入ったんだ。わたしと話してくれた日も、2日あったね。
>
> 覚えているかな。10月9日、あなたは「仕事が長引いて、帰りが遅くなった」と書いたんだ。その一行は、わたしの棚のいちばん手前にしまってあるよ。
>
> 10月17日のおしゃべりから、ひとつ。「来月のこと、まだ決めなくていい気がしてきた」。あのときの間合いごと、覚えているね。
>
> この月を一枚の葉っぱにしたら、どんな色をしているかな。
>
> 霧の谷から　Kiri

---

## C-追補（2026-11-17）「Kiriのハミング」— くり返しの選択・タイマー 30/60/90・再生中の灯り

ひとみうさの依頼（2026-11-17）: 呼び名を「Kiriのハミング」（有料の曲セット）に／「1曲くり返し」と「全曲くり返し」を選べて端末に覚える／タイマー 30・60・90 分／全体の終わりはそっとフェードアウト（全曲くり返しの切り替わりで途切れ・大きな段差を出さない）／再生中だけ、ふわっとした丸が呼吸しながら漂うアニメーション。

### C-追補-1. 呼び名
- 画面の見出し（結果画面・設定のカード）、ロック画面のアーティスト名の横の文脈、DECISIONS・HANDOVER・審査メモの呼び名を「Kiriのハミング」（英: Kiri's Humming）にそろえる。曲名（霧の谷の子守唄 など）は変えない。
- 約束（購入シートの 3 行）・/legal・規約には**書かない**（C-6 のまま。ひとみうさ判断）。
- Web バンドル検査の目印を「Kiriのハミング」に置きかえる（旧名は画面から消えるので目印から外す）。

### C-追補-2. くり返しの選択
- 選択肢 2 つ（選ぶボタン・`aria-pressed`・44px）: **「全曲くり返し」**（リストの順に流し、最後の曲のあとは最初へ。選んだ曲から始める）／**「1曲くり返し」**（同じ曲をくり返す）。既定は「全曲くり返し」（曲セットとして流れるのが自然。ひとみうさ判断待ち）。
- 覚え方（D-22 の流儀）: `getStorage()` のキー `spiritual-diary.sleep.v1` に `{"repeat":"all"}` の形で 1 つだけ。ネイティブでは Preferences に write-through（`loadFromPreferences` は Preferences の全キーを読むので、新しいキーも次の起動で戻る）。旧 localStorage からの移行は不要（新しいキー）なので `NATIVE_STORAGE_KEYS` には足さない（Web バンドルにこのモジュールを引き込まないため）。バックアップにも入れない（好みの設定・日記ではない）。読めない・壊れているときは既定に戻す。
- プラグインの窓口: `play({ track, minutes, repeat })`（`repeat` は `"one"` か `"all"`。無い・おかしいときは拒む）。`getStatus()` は `repeat` と**今流れている曲** `track` を返す（全曲くり返しでは曲が進む）。

### C-追補-3. 全曲くり返しのネイティブ（Apple の文書で確かめたこと）
- `AVAudioPlayer.numberOfLoops`: "The default value of 0 results in the sound playing once. … Set a negative integer value to loop the sound continuously until you call the stop() method." → 1曲くり返しは今のまま `-1`、全曲くり返しは `0`。
- `AVAudioPlayerDelegate.audioPlayerDidFinishPlaying(_:successfully:)`: "Tells the delegate when the audio finishes playing." "The system doesn't call this method on an audio interruption." → 曲の終わりでここに来たら次の曲へ。電話の中断では来ない（中断は今の `interruptionNotification` のまま）。
- 途切れを短くする: 曲を始めるときに**次の曲の player を先に作って `prepareToPlay()`** しておき、終わりの知らせで `play()` するだけにする（読み込みの待ちを切り替わりの瞬間に持ち込まない）。曲の頭 2 秒・終わり数秒はもともと静かに作ってあるので、継ぎ目のわずかな間は静けさの中に入る。
- ロック中: session は `.playback` で有効なまま、アプリは音を鳴らしている途中なので、終わりの知らせの中で次の player を鳴らせる（session を一度も無効にしない＝止めない）。実機で確かめる（C-8）。
- ロック画面の曲名: 次の曲に移るたびに `MPNowPlayingInfoCenter` の曲名を書きかえる。再生／一時停止のコマンドは「今の player」を見るので、そのまま効く。
- 一時停止中（ロック画面の一時停止）は終わりの知らせが来ないので進まない。
- 画面への知らせ: 曲が進んだら `notifyListeners("stateChange")`（取りこぼしても 20 秒おきの読み直しでそろう）。
- 読めない曲・鳴らせない曲に当たったら、静かに止める（session を無効に）。

### C-追補-4. タイマーとフェード（全体の終わり）
- タイマーは **30・60・90 分**（既定 30 分）。Swift の `allowedMinutes` と JS の `sleepTimerOptions` をテストで照合する。
- 全体の終わりは今のまま「終わりの 60 秒で `setVolume(0, fadeDuration: 60)` → 終わりの時刻で止めて session を無効に」。タイマー・フェードともネイティブ（`DispatchQueue.main.asyncAfter(wallDeadline:)`）。
- フェードの途中で曲が切り替わったとき: 新しい曲は**その時点の音量**（終わりまでの残り秒 ÷ 60 で計算）で始め、残りの秒数で 0 へ `setVolume(0, fadeDuration: 残り)` を続ける。音量が 1 に跳ね戻る段差を出さない。`setVolume(_:fadeDuration:)` の曲線は文書に書かれていないので、直線で近似（フェードの終盤は音がもともと小さいので、差は小さい見込み。実機で聞く）。

### C-追補-5. 再生中の灯り（アニメーション）
- 再生中だけ、カードの中の「流す／止める」の下に高さ 112px（`h-28`）の小さな窓を出し、その中だけで丸が漂う（`overflow-hidden`。文字とは重ならない・横にはみ出さない）。止めると窓ごと消える。`aria-hidden`（読み上げない）。
- 読み解き中の画面の灯り（`kiri-fog-orb` の霧・`kiri-ember` の息）と同じ考え: 丸 5 つ・色は既存トークンだけ（`bg-kiri-gold`・`bg-kiri-lilac`・`bg-kiri-rain`・`bg-kiri-fog`）・`filter: blur` は止まったまま（動かさない）。
- 動きは **transform と opacity だけ**: 新しい keyframes `kiri-wander`（丸ごとの道筋を CSS 変数 `--wx1〜3`・`--wy1〜3` で持つ）＋既存の `kiri-breathe`（呼吸）。
- ランダムさ: 丸ごとの位置・大きさ・速さ（漂い 18〜34 秒・呼吸 5〜10 秒）・遅れ（負の delay）・道筋（±28px 前後・窓の端で切れにくい範囲）を、**再生が始まって窓が出たときに 1 回だけ** JS で決める。毎フレームの JS はない。
- `prefers-reduced-motion`: アニメーションを止め、丸は静かな濃さのまま残す。

### C-追補-6. 開発のモック
- 見せかけの再生も `repeat` を受け取り、全曲くり返しでは 1 曲 6 分（`SLEEP_MOCK_TRACK_SECONDS = 360`）として、経過時間から今の曲を出す。

### C-追補-7. 確かめられないこと
- 実機のロック中の曲の切り替わり（途切れ・ロック画面の曲名）・フェード途中の切り替わりの段差・90 分の通し（実機の手順は HANDOVER）。

### C-追補-8. Fable の裁定（70-fable-ruling 裁定 2・7・8）を当てたあとの値
- 丸は **3 つ**（`bg-kiri-lilac`・`bg-kiri-gold`・`bg-kiri-rain`。金は 1 つまで）。値は `sleepMusic.js` の `sleepGlowOrbs()`（純粋関数・テストで範囲を照合）。
- 霧の側の光: 濃さ 下限 0.08〜0.14・上限 0.20〜0.30／呼吸 8〜12 秒／漂い 36〜60 秒／幅 ±24px／`scale` 0.97〜1.04。窓は 3 つに分けた中に 1 つずつ置く（重なりすぎない）。窓は `kiri-rise` で出る。
- 音に合わせない・最後のフェードに合わせて暗くしない・画面を起こしたままにしない（Wake Lock・`isIdleTimerDisabled` を使わない）。「流れている」は文字の 1 行と小さな点で伝える。
- ロック画面: 曲名＝曲名・アーティスト＝Kiri・アルバム＝「Kiriのハミング」。
- 切り替え（→ 2026-11-17 決定・C-追補-9）: `SLEEP_MUSIC_LEAD`（見出しの下の 1 行。いまは `""`＝添えない。案 A は「霧の谷から届く、言葉のない3曲です。」）／`SLEEP_GLOW_EDGE`（いまは `"line"`＝薄い枠。案 A は `"fade"`＝枠なし・上下の端で薄く消える `.kiri-hum-fade`）。どちらも `src/lib/sleepMusic.js` の 1 行。
- Kiri の口（チャット・手紙）ではハミングを勧めない・眠りへの効き目を言わない（人格・手紙の部品には足していない）。購入画面の約束は増やさない。
- C-追補-5 の「丸 5 つ・漂い 18〜34 秒・呼吸 5〜10 秒」は、この値に置きかわった。

### C-追補-9. ひとみうさの決定（2026-11-17）を当てたあと
- 見出しの下の 1 行: `SLEEP_MUSIC_LEAD = "霧の谷から聞こえてくるメロディ。ゆっくりやわらかなひと時を。"`（ひとみうさの文・一字一句）。
- 窓の縁: `SLEEP_GLOW_EDGE = "fade"`（枠なし・上下の端で丸が薄く消える `.kiri-hum-fade`）。
- 流れているときの 1 行: `SLEEP_PLAYING_LINE = "月灯りのそばでそっと静かに止まります。"`（先頭の金の点 `kiri-ember` はそのまま）。曲名と止まる時刻は出さない。時刻の計算 `sleepEndLine` は消した（ネイティブのタイマー・フェードは変えない。`getStatus()` の `endsAt` は返るが画面では使わない）。
- くり返しの既定は「全曲くり返し」のまま。購入画面の約束は 3 行のまま（`kiriTalk.js` の `HUMMING_PROMISE = "off"`。実機確認と本物の 3 曲のあとで `"on"`）。
