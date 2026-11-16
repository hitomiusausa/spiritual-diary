import { saveChatHistory } from "@/lib/chatHistory";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { createLetterDelivery } from "@/lib/letterDelivery";
import { createMemoryStorage } from "@/lib/storage";
import { recordConsent } from "@/lib/consent";
import { LETTERS_STORAGE_KEY, loadLetters } from "@/lib/letterStore";
import { clearAllRecords } from "@/lib/deleteAll";
import { LETTER_CONSENT_REVOKED, LETTER_UNUSABLE_TODAY, letterErrorMessage } from "@/lib/kiriLetter";

// 端末の地域の暦で数えるので、テストの日時も端末の地域の時刻で作る。
const at = (day) => new Date(2026, 9, day, 12).toISOString();
const history = [1, 2, 3].map((day) => ({ id: `r${day}`, createdAt: at(day), entry: { emoji: "😌", event: `出来事${day}`, intuition: "風" }, result: {} }));
const OCT = { year: 2026, month: 10 };
const LETTER = "霧の谷では、朝の白さが少しずつ長くなってきました。";

function deferred() {
  let resolve;
  const promise = new Promise((r) => { resolve = r; });
  return { promise, resolve };
}

function setup({ flush = async () => {}, response } = {}) {
  const storage = createMemoryStorage();
  recordConsent(storage);
  const gate = deferred();
  const fetchImpl = vi.fn(async () => {
    await gate.promise;
    return response ?? new Response(JSON.stringify({ success: true, letter: LETTER, quota: { used: 1, limit: 3 } }));
  });
  const delivery = createLetterDelivery({ storage: () => storage, flush, retryWrites: async () => {}, fetchImpl, timeoutMs: 60_000, mode: "ai" });
  return { storage, delivery, fetchImpl, release: () => gate.resolve() };
}

describe("letterDelivery（手紙の送信をカードの寿命から切り離す。D-46 Ruling 1・2）", () => {
  it("カードが消えても（購読する人がいなくても）、届いた手紙は保存まで進む", async () => {
    const { storage, delivery, release } = setup();
    const unsubscribe = delivery.subscribe(() => {});
    const sending = delivery.send({ target: OCT, history });
    expect(delivery.getSnapshot().sendingKey).toBe("2026-10");
    unsubscribe(); // カードを閉じた
    release();
    await sending;
    expect(loadLetters(storage).map((letter) => letter.month)).toEqual(["2026-10"]);
    expect(delivery.getSnapshot().sendingKey).toBeNull();
    expect(delivery.getSnapshot().savedCount).toBe(1);
  });

  it("開き直すと、送信中の表示が続いている（状態は入れ物の中）", async () => {
    const { delivery, release } = setup();
    const sending = delivery.send({ target: OCT, history });
    // 新しいカードは同じ入れ物を読む
    expect(delivery.getSnapshot().sendingKey).toBe("2026-10");
    const listener = vi.fn();
    delivery.subscribe(listener);
    release();
    await sending;
    expect(listener).toHaveBeenCalled();
    expect(delivery.getSnapshot().sendingKey).toBeNull();
  });

  it("保存に失敗した手紙は入れ物に残り、開き直しても見える。もう一度試すと保存できる", async () => {
    let fail = true;
    const { storage, delivery, release } = setup({ flush: async () => { if (fail) throw new Error("write failed"); } });
    release();
    await delivery.send({ target: OCT, history });
    expect(delivery.getSnapshot().unsaved).toEqual({ month: "2026-10", content: LETTER });
    fail = false;
    await delivery.retrySave();
    expect(delivery.getSnapshot().unsaved).toBeNull();
    expect(loadLetters(storage)).toHaveLength(1);
  });

  it("同じ時に 2 通目は送らない（送信中のキーで止める）", async () => {
    const { delivery, fetchImpl, release } = setup();
    const first = delivery.send({ target: OCT, history });
    await delivery.send({ target: OCT, history });
    release();
    await first;
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("「すべて削除」（reset）のあとに、送信中だった手紙が書き込まれない", async () => {
    const { storage, delivery, release } = setup();
    const sending = delivery.send({ target: OCT, history });
    await Promise.resolve();
    delivery.reset();
    clearAllRecords(storage);
    release();
    await sending;
    expect(storage.getItem(LETTERS_STORAGE_KEY)).toBeNull();
    expect(delivery.getSnapshot()).toMatchObject({ sendingKey: null, notice: null, unsaved: null });
  });

  it("「すべて削除」で、保存できなかった手紙も捨てる", async () => {
    const { delivery, release } = setup({ flush: async () => { throw new Error("write failed"); } });
    release();
    await delivery.send({ target: OCT, history });
    expect(delivery.getSnapshot().unsaved).not.toBeNull();
    delivery.reset();
    expect(delivery.getSnapshot().unsaved).toBeNull();
  });

  it("not_entitled のときだけ購読状態の取り直しを呼ぶ。chat_unavailable では呼ばない", async () => {
    for (const [code, calls] of [["not_entitled", 1], ["chat_unavailable", 0]]) {
      const { delivery, release } = setup({ response: new Response(JSON.stringify({ success: false, code }), { status: code === "not_entitled" ? 403 : 503 }) });
      const onNotEntitled = vi.fn();
      release();
      await delivery.send({ target: OCT, history, onNotEntitled });
      expect(onNotEntitled).toHaveBeenCalledTimes(calls);
      expect(delivery.getSnapshot().notice?.kind).toBe("error");
    }
  });

  it("うまく書けない（upstream_unusable）が同じ月で 2 回続いたら、今日はボタンを隠す。1 回目はボタンが残る（Ruling 16）", async () => {
    const storage = createMemoryStorage();
    recordConsent(storage);
    let code = "upstream_unusable";
    const fetchImpl = vi.fn(async () => (code
      ? new Response(JSON.stringify({ success: false, code }), { status: 502 })
      : new Response(JSON.stringify({ success: true, letter: LETTER }))));
    const delivery = createLetterDelivery({ storage: () => storage, flush: async () => {}, retryWrites: async () => {}, fetchImpl, timeoutMs: 60_000, mode: "ai" });
    await delivery.send({ target: OCT, history });
    expect(delivery.getSnapshot().notice).toEqual({ key: "2026-10", kind: "error", text: letterErrorMessage("upstream_unusable"), final: false });
    await delivery.send({ target: OCT, history });
    expect(delivery.getSnapshot().notice).toEqual({ key: "2026-10", kind: "error", text: LETTER_UNUSABLE_TODAY, final: true });
    // 別の月は別に数える
    await delivery.send({ target: { year: 2026, month: 9 }, history: history.map((r) => ({ ...r, createdAt: new Date(2026, 8, Number(r.id.slice(1)), 12).toISOString() })) });
    expect(delivery.getSnapshot().notice.final).toBe(false);
    // reset で数えた回数は消える
    delivery.reset();
    await delivery.send({ target: OCT, history });
    expect(delivery.getSnapshot().notice.final).toBe(false);
    // 成功で消える
    code = null;
    await delivery.send({ target: OCT, history });
    code = "upstream_unusable";
    storage.removeItem?.(LETTERS_STORAGE_KEY);
    await delivery.send({ target: OCT, history });
    expect(delivery.getSnapshot().notice.final).toBe(false);
  });

  it("同意が取り消されていたら送らない", async () => {
    const storage = createMemoryStorage();
    const fetchImpl = vi.fn();
    const delivery = createLetterDelivery({ storage: () => storage, fetchImpl, mode: "ai" });
    await delivery.send({ target: OCT, history });
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(delivery.getSnapshot().notice).toEqual({ key: "2026-10", kind: "consent", text: LETTER_CONSENT_REVOKED });
  });
});

describe("letterDelivery 端末版（LETTER_MODE=\"local\"・D-47）", () => {
  const NOV = new Date(2026, 10, 5, 9);
  function localSetup({ flush = async () => {} } = {}) {
    const storage = createMemoryStorage(); // 同意なし（端末版は何も送らないので同意を見ない）
    const fetchImpl = vi.fn();
    const delivery = createLetterDelivery({ storage: () => storage, flush, retryWrites: async () => {}, fetchImpl, mode: "local", now: () => NOV });
    return { storage, delivery, fetchImpl };
  }

  it("通信せず、同意が無くても、その場で組み立てて保存する", async () => {
    const { storage, delivery, fetchImpl } = localSetup();
    await delivery.send({ target: OCT, history });
    expect(fetchImpl).not.toHaveBeenCalled();
    const letters = loadLetters(storage);
    expect(letters.map((letter) => letter.month)).toEqual(["2026-10"]);
    expect(letters[0].content).toContain("霧の谷から");
    expect(delivery.getSnapshot().sendingKey).toBeNull();
    expect(delivery.getSnapshot().notice).toBeNull();
  });

  it("宛名（ニックネーム）と、端末に残る会話のあなたの発言も使って組み立てる（何も送らない。D-47 追補）", async () => {
    const { storage, delivery, fetchImpl } = localSetup();
    saveChatHistory(storage, [
      { role: "user", content: "朝からパンを焼いてみた", at: new Date(2026, 9, 5, 22).toISOString() },
      { role: "assistant", content: "Kiriの返事", at: new Date(2026, 9, 5, 22, 1).toISOString() },
    ]);
    await delivery.send({ target: OCT, history, nickname: "うさ" });
    expect(fetchImpl).not.toHaveBeenCalled();
    const content = loadLetters(storage)[0].content;
    expect(content.startsWith("うさへ\n\n")).toBe(true);
    expect(content).toContain("「朝からパンを焼いてみた」");
    expect(content).not.toContain("Kiriの返事");
  });

  it("端末の今月にもう 3 通受け取っていたら、4 通目は作らない（ひと月 3 通の約束）", async () => {
    const { storage, delivery } = localSetup();
    const thisMonth = new Date(2026, 10, 2, 9).toISOString();
    storage.setItem(LETTERS_STORAGE_KEY, JSON.stringify(["2026-07", "2026-08", "2026-09"].map((month) => ({ month, content: "手紙", createdAt: thisMonth }))));
    await delivery.send({ target: OCT, history });
    expect(loadLetters(storage).map((letter) => letter.month)).not.toContain("2026-10");
    expect(delivery.getSnapshot().notice).toEqual({ key: "2026-10", kind: "error", text: letterErrorMessage("user_monthly_limit"), final: true });
  });

  it("先月までに受け取った手紙は、今月の数に入れない", async () => {
    const { storage, delivery } = localSetup();
    const lastMonth = new Date(2026, 9, 20, 9).toISOString();
    storage.setItem(LETTERS_STORAGE_KEY, JSON.stringify(["2026-07", "2026-08", "2026-09"].map((month) => ({ month, content: "手紙", createdAt: lastMonth }))));
    await delivery.send({ target: OCT, history });
    expect(loadLetters(storage).map((letter) => letter.month)).toContain("2026-10");
  });

  it("手紙に使える日が足りない月は作らず、そのほかの文を出す", async () => {
    const { storage, delivery } = localSetup();
    await delivery.send({ target: OCT, history: history.slice(0, 2) });
    expect(loadLetters(storage)).toEqual([]);
    expect(delivery.getSnapshot().notice.text).toBe(letterErrorMessage(undefined));
  });

  it("保存に失敗したら、組み立てた手紙は入れ物に残り、もう一度試せる", async () => {
    let fail = true;
    const { storage, delivery } = localSetup({ flush: async () => { if (fail) throw new Error("write failed"); } });
    await delivery.send({ target: OCT, history });
    expect(delivery.getSnapshot().unsaved?.month).toBe("2026-10");
    fail = false;
    await delivery.retrySave();
    expect(loadLetters(storage)).toHaveLength(1);
  });
});

describe("LetterCard と letterDelivery の置き方", () => {
  const strip = (text) => text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "").replace(/\{\/\*[\s\S]*?\*\/\}/g, "");
  const card = strip(readFileSync(join(process.cwd(), "src/components/LetterCard.jsx"), "utf8"));
  const delivery = strip(readFileSync(join(process.cwd(), "src/lib/letterDelivery.js"), "utf8"));

  it("カードは useSyncExternalStore で入れ物を読み、アンマウントで取りやめない。取りやめのボタンは無い", () => {
    expect(card).toContain("useSyncExternalStore(delivery.subscribe");
    expect(card).not.toContain("requests.cancel()");
    expect(card).not.toContain("LETTER_WRITING_CANCEL");
    expect(card).toContain("LETTER_WRITING_CLOSE_NOTE");
  });

  it("Web の本番バンドルから消えるよう、モジュール直下は関数と null だけ", () => {
    const topLevel = delivery.split("\n").filter((line) => /^(export )?(const|let|var) /.test(line));
    for (const line of topLevel) expect(line).toMatch(/^let \w+ = null;$/);
  });
});
