# App Review notes (draft, 2026-11-14)

- Source: adversarial safety/legal/App Store review (B-1, B-2, B-6), building on `docs/releases/app-store-2026-10-16.md`.
- D-27: describe the app honestly as a journal with reflective readings. Do not write "NOT a fortune-telling app".
- D-44 (4.3(b)): lead with journaling, look-back, safety and on-device storage. Do not use the word "Destiny". Screenshots: write → look back → Kiri's reflection → chat → lock/backup; do not show the hint (color/number/direction) or score sections. Category: Health & Fitness. If rejected, reply with the template in `07-appstore-4.3b.md` §6.
- Before submitting, confirm the items marked [CONFIRM] against the actual build and App Store Connect.

---

## Notes for the reviewer (paste into App Store Connect)

```text
Kiri is a Japanese-language journaling app for mood and daily reflection. Users write about their day (events, feelings and intuitions), keep their entries privately on the device, and look back on them in the Look Back (振り返り) screen: a monthly calendar that shows the mood chosen on each day, the moods chosen most often that month, and the entries of the selected day. Kiri, an AI companion, responds to each entry with a short, gentle reflection that helps the user notice patterns in their own words.

To shape the tone of these reflections, the app uses two traditional rhythm systems as a lens: a biorhythm cycle and the East Asian sexagenary calendar (known as Four Pillars). They appear only in collapsed "details" sections of the result screen. Kiri does not make predictions, and its words are not medical, financial or legal advice. The app states in the chat panel and in the Terms that Kiri's words are AI-generated.

No account or sign-in is required for the diary. The UI is bundled in the app. Native features include persistent on-device storage, backup export through the iOS share sheet, backup import, haptics, and App Lock with iOS authentication. A privacy screen can hide the app's content in the app switcher.

To test the diary: enter a nickname and a birth date (birth time and gender are optional), record a short daily event, and tap the reading button. Before the first AI request, a consent dialog explains the transfer to Anthropic (United States) through our server. Declining does not send the entry. Consent can be withdrawn in Settings.

Safety features: if an entry or chat message contains expressions of self-harm or suicidal thoughts, the app shows Japanese crisis hotlines (services listed by the Ministry of Health, Labour and Welfare, including lines for people under 18) before any reading, switches the AI reading to a gentle supportive mode, and does not call the AI for that chat message. The Terms state that the app is not an emergency service.

Subscription "Kiriと話す" (free chat with Kiri, iOS only): [CONFIRM product ID com.kugainc.kiri.talk.monthly and trial] The diary and readings remain free. To test in the sandbox: open a reading result, tap the chat entry, purchase (a one-week free trial is offered to first-time subscribers), send a message, then use "Restore Purchases" in Settings. Chat is limited to 60 messages per day (resets at midnight JST). After the subscription ends, past conversations remain readable on the device but new messages cannot be sent.

[CONFIRM monthly letter wording against the build; remove this paragraph if LETTER_FEATURE is "off". This text is for LETTER_MODE "local" (D-47).] Subscribers can also receive a monthly letter from Kiri. The letter is composed entirely on the device from the user's own entries for that month (number of days written, the most chosen mood, the calendar of the days read, and one short phrase the user wrote) and from the "Kiriと話す" chat history kept on the device (the number of days the user chatted and at most one short phrase the user typed; Kiri's AI replies are never quoted); nothing is sent to AI or to our server, and no AI is used for the letter. Days with a support notice, words expressing distress or a heavy mood are never quoted, in entries or in chat. Without chat history the letter is composed from the entries alone. The letter also opens with a short seasonal note from Kiri's fictional valley (fixed text written in advance, chosen by the month; no AI). One letter per past month with entries on 3 or more days, available after the month ends; up to 3 letters per month (device calendar). The letter is stored only on the device, stays readable after the subscription ends, and is included in the backup. To see a letter right away: a new install has no past month, so please use the attached demo backup (fictional entries and a short fictional chat only): Settings → バックアップ → 読み込む → choose the file → Look Back (振り返り) → go to the previous month → tap "(month)の手紙を受け取る" (e.g. 10月の手紙を受け取る). [CONFIRM attach the file made by `node scripts/make-review-demo-backup.mjs` just before submitting (it uses the previous month).]

Subscribers can also play "Kiriのハミング" (Kiri's Humming): three lullabies bundled in the app (no network; one of them has soft wordless humming), with a sleep timer of 30, 60 or 90 minutes and a choice of repeating one track or all three in order. Tap the "Kiriのハミング" button on the reading result screen (or in Settings → Kiriと話す) to open a quiet full screen, choose a track and tap "流す". While it plays, the track choices are tucked away; tap the glow to show them again (they cannot be changed until the music is stopped). Closing the screen with "戻る" keeps the music playing. While it plays, a line reads "月灯りのそばでそっと静かに止まります。" (no clock time is shown; the sleep timer runs natively). The app declares the "audio" background mode only so that this music keeps playing while the screen is locked (guideline 2.5.4). The audio session is activated only while the music is playing; the sleep timer fades the music out over the last 60 seconds, stops it and deactivates the session. The track title appears on the Lock Screen with play/pause controls; when repeating all tracks, the next track starts when one ends and the title updates. No other background work is done.

A network connection is required for a new AI reading. The server has request and daily usage limits; please contact info@kugainc.com if a limit prevents testing.

Privacy policy: https://kiri.kugainc.com/privacy
Terms: https://kiri.kugainc.com/terms
Support: https://kiri.kugainc.com/support
Legal notice (特定商取引法に基づく表記): https://kiri.kugainc.com/legal
```

## Before submitting (owner checklist)

- [CONFIRM] The global analysis limit is now 60/day (`DAILY_LIMIT_ANALYZE: "60"`, D-45) and 10/day per IP. Around the review date, raise the Kiri workspace spend cap if needed so the reviewer is not blocked (B-6).
- [DECIDED D-45] Age rating: **13+**. Still check the questionnaire items. Was: 13+ or higher is recommended (diary free text, low mood, AI conversation). Check the current questionnaire items about AI and wellness in App Store Connect (B-5).
- [CONFIRM] App Privacy answers follow the table in `docs/releases/app-store-2026-10-16.md`「App Privacy の回答（D-45）」 and match `ios/App/App/PrivacyInfo.xcprivacy` (B-7).
- [DONE D-45] 特商法 page is `/legal` (linked from the start screen and the paywall). Disclosure of representative, address and phone is "on request".
- [CONFIRM] Put the EULA / Terms link in the App Store description.
- [CONFIRM] Monthly letter (D-46): before enabling billing, generate 3 letters with the real AI and read them (no evaluation, no prediction, 300-500 characters). Check that the paywall shows 3 promises and that the reviewer can reach a letter (a past month with entries on 3+ days). If the letter is turned off (`LETTER_FEATURE = "off"`), delete the letter paragraph above.
- [CONFIRM] Monthly letter: entries are written for "today", so the reviewer cannot create a past month on a fresh install. Decide whether to prepare a demo backup (fictional entries only, no personal data) or to explain it in the notes. The paywall promise says the letter arrives "after the month ends", which matches this.
- [CONFIRM] If the letter or the writing prompts appear in the App Store screenshots or description, the wording must match the paywall (3.1.2) and must not promise anything the build does not do.
