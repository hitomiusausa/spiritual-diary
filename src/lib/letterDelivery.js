// 月の手紙の送信・保存・状態を、手紙のカード（LetterCard）の寿命から切り離して持つ（D-46 Ruling 1・2）。
// カードが消えても（振り返りを閉じても）、届いた手紙は saveLetter → flush まで進める。
// 状態は 1 つの入れ物に置き、subscribe で知らせる（LetterCard は useSyncExternalStore で読む）。
// 「すべて削除」では reset() で送信中の依頼を取りやめ、保存できなかった手紙も捨てる（削除のあとに書き込まない）。
// Web の本番ではこのモジュールは使われず、バンドルから消える（D-24）。消えるように、モジュールの直下には
// 関数と null だけを置く（kiriLetter.js と同じ約束）。
import { apiUrl } from "./apiUrl";
import { createChatRequestSession, withChatAbort } from "./chatRequest";
import { hasConsent } from "./consent";
import { LETTER_UPSTREAM_TIMEOUT_MS } from "./inputContract";
import { CRISIS_LETTER_MESSAGE } from "./kiriSafety";
import { shouldRefreshEntitlement } from "./kiriTalk";
import {
  LETTER_CONSENT_REVOKED, LETTER_MODE, LETTER_UNUSABLE_TODAY, buildLetterDigest, findLetter, letterErrorMessage, letterMonthKey,
  letterMonthlyLimit, letterOutcome, letterRequestBody, letterUsesAi, lettersReceivedThisMonth,
} from "./kiriLetter";
import { composeLocalLetter } from "./kiriLetterLocal";
import { loadChatHistory } from "./chatHistory";
import { LETTERS_STORAGE_KEY, loadLetters, saveLetter } from "./letterStore";
import { flushStorageWrites, getStorage, retryStorageWrites } from "./storage";

// サーバーは上流（AI）を最長 LETTER_UPSTREAM_TIMEOUT_MS 待つ。端末はそれより少し長く待ってから打ち切る（今のまま）。
export function letterClientTimeoutMs() {
  return LETTER_UPSTREAM_TIMEOUT_MS + 15_000;
}

// この月はもう一度お願いしても同じ返事になるコード（受け取りのボタンを隠す。開き直すとまた出る）。
function isFinalCode(code) {
  return code === "not_entitled" || code === "user_monthly_limit" || code === "daily_limit";
}

// 同じ月で「うまく書けない」（upstream_unusable）が続いたら、今日はその月の受け取りのボタンを隠す回数（Ruling 16）。
function unusableStreakLimit() {
  return 2;
}

function emptyState() {
  // sendingKey: 書いてもらっている月のキー
  // notice: { key, kind: 'error' | 'support' | 'consent', text, final }
  // unsaved: 届いたが保存できなかった手紙 { month: key, content }
  // savedCount: 保存が終わるたびに増える（カードが手紙を読み直す合図）
  return { sendingKey: null, notice: null, unsaved: null, retrying: false, savedCount: 0 };
}

// deps はテストで差し替える（既定は端末の本物）。
export function createLetterDelivery({
  storage = getStorage,
  flush = flushStorageWrites,
  retryWrites = retryStorageWrites,
  fetchImpl = (...args) => fetch(...args),
  timeoutMs = letterClientTimeoutMs(),
  mode = LETTER_MODE,
  now = () => new Date(),
} = {}) {
  const requests = createChatRequestSession(timeoutMs);
  const listeners = new Set();
  let state = emptyState();
  // 月のキーごとの upstream_unusable の続いた回数。保存しない（入れ物の中だけ）。成功・ほかの返事・reset で消える。
  const unusableStreak = new Map();

  const update = (patch) => {
    state = { ...state, ...patch };
    for (const listener of listeners) listener();
  };

  async function storeLetter(monthKey, content) {
    try {
      saveLetter(storage(), { month: monthKey, content });
      await flush({ keys: [LETTERS_STORAGE_KEY] });
      update({ unsaved: null, savedCount: state.savedCount + 1 });
    } catch {
      update({ unsaved: { month: monthKey, content }, savedCount: state.savedCount + 1 });
    }
  }

  return {
    getSnapshot: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },

    setNotice(notice) {
      update({ notice });
    },

    // target: { year, month }。同じ時に 2 通目は送らない（入れ物の送信中のキーで止める）。
    // 端末版（LETTER_MODE="local"・D-47）は何も送らない: 同意も見ず、その場で組み立てて保存する。
    async send({ target, history, nickname = "", getAppUserId, onNotEntitled } = {}) {
      if (!target || state.sendingKey) return;
      const targetKey = letterMonthKey(target);
      if (!letterUsesAi(mode)) {
        update({ notice: null, sendingKey: targetKey });
        try {
          const stored = loadLetters(storage());
          if (findLetter(stored, targetKey)) { update({ savedCount: state.savedCount + 1 }); return; }
          if (lettersReceivedThisMonth(stored, now()) >= letterMonthlyLimit()) {
            update({ notice: { key: targetKey, kind: "error", text: letterErrorMessage("user_monthly_limit"), final: true } });
            return;
          }
          // 会話の履歴も端末の中で読むだけ（送らない）。読めなければ日記だけで組み立てる。
          let chat = [];
          try { chat = loadChatHistory(storage()); } catch { chat = []; }
          const content = composeLocalLetter(history, { ...target, nickname, chat });
          if (!content) { update({ notice: { key: targetKey, kind: "error", text: letterErrorMessage(undefined) } }); return; }
          await storeLetter(targetKey, content);
        } catch {
          update({ notice: { key: targetKey, kind: "error", text: letterErrorMessage(undefined) } });
        } finally {
          update({ sendingKey: null });
        }
        return;
      }
      // 確認画面のあいだに同意を取り消していたら送らない。
      if (!hasConsent(storage())) { update({ notice: { key: targetKey, kind: "consent", text: LETTER_CONSENT_REVOKED } }); return; }
      const digest = buildLetterDigest(history, { ...target, nickname });
      if (!digest) { update({ notice: { key: targetKey, kind: "error", text: letterErrorMessage(undefined) } }); return; }
      const request = requests.begin();
      update({ notice: null, sendingKey: targetKey });
      try {
        const appUserId = getAppUserId ? await withChatAbort(getAppUserId(), request.signal) : null;
        if (!request.current()) return;
        const response = await withChatAbort(fetchImpl(apiUrl("/api/letter"), {
          method: "POST", headers: { "Content-Type": "application/json" }, signal: request.signal,
          body: JSON.stringify(letterRequestBody({ digest, appUserId })),
        }), request.signal);
        const data = await withChatAbort(response.json().catch(() => null), request.signal);
        if (!request.current()) return;
        const outcome = letterOutcome(response.ok, data);
        const streak = outcome.kind === "error" && outcome.code === "upstream_unusable" ? (unusableStreak.get(targetKey) ?? 0) + 1 : 0;
        if (streak) unusableStreak.set(targetKey, streak);
        else unusableStreak.delete(targetKey);
        if (outcome.kind === "support") {
          update({ notice: { key: targetKey, kind: "support", text: CRISIS_LETTER_MESSAGE, final: true } });
        } else if (streak >= unusableStreakLimit()) {
          // 同じ月で続けてうまく書けなかった。今日はボタンを隠す（開き直すとまた出る。明日またお願いできる）。
          update({ notice: { key: targetKey, kind: "error", text: LETTER_UNUSABLE_TODAY, final: true } });
        } else if (outcome.kind === "error") {
          update({ notice: { key: targetKey, kind: "error", text: letterErrorMessage(outcome.code), final: isFinalCode(outcome.code) } });
          if (shouldRefreshEntitlement(outcome.code)) onNotEntitled?.();
        } else {
          // current() を確かめた直後に同期で保存する（あいだに「すべて削除」が入らない）。
          await storeLetter(targetKey, outcome.content);
        }
      } catch {
        // 取りやめ（current でなくなる）は何も出さない。待ち時間の打ち切り・通信の失敗は「そのほか」の文。
        if (request.current()) update({ notice: { key: targetKey, kind: "error", text: letterErrorMessage(undefined) } });
      } finally {
        request.finish();
        if (request.current()) update({ sendingKey: null });
      }
    },

    async retrySave() {
      const target = state.unsaved;
      if (!target || state.retrying) return;
      update({ retrying: true });
      try {
        if (!findLetter(loadLetters(storage()), target.month)) saveLetter(storage(), target);
        await retryWrites();
        await flush({ keys: [LETTERS_STORAGE_KEY] });
        // 待っているあいだに「すべて削除」されていたら、その結果を上書きしない。
        if (state.unsaved === target) update({ unsaved: null });
      } catch {
        // 保存できないまま。届いた手紙は画面に残す。
      } finally {
        update({ retrying: false, savedCount: state.savedCount + 1 });
      }
    },

    // 「すべて削除」: 送信中の依頼を取りやめ、保存できなかった手紙とお知らせも捨てる。
    reset() {
      requests.cancel();
      unusableStreak.clear();
      update({ ...emptyState(), savedCount: state.savedCount + 1 });
    },
  };
}

let shared = null;

// アプリの中で 1 つだけの入れ物（カードを開き直しても同じものを読む）。
export function getLetterDelivery() {
  shared ??= createLetterDelivery();
  return shared;
}

// 「すべて削除」から呼ぶ。まだ一度も使っていなければ何もしない。
export function resetLetterDelivery() {
  shared?.reset();
}
