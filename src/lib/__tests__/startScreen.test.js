import { describe, expect, it } from "vitest";
import { isDrafting, screenAtBoot, screenOnReturn } from "../startScreen";
import { WELCOME_STORAGE_KEY, markWelcomed, shouldWelcome } from "../welcome";

const timeZone = "Asia/Tokyo";
const at = (text) => new Date(`2026-12-${text}:00+09:00`);
const MORNING = at("11T08:00"), NIGHT = at("11T21:00");

describe("起動したときの画面（D-59）", () => {
  it.each([
    [{ hasProfile: false }, "start", "start"],
    [{ hasProfile: true }, "whisper", "input"],
    [{ hasProfile: true, hasDraft: true }, "input", "input"],
    [{ hasProfile: true, lastView: {} }, "result", "result"],
  ])("%j → 朝 %s・夜 %s", (state, morning, night) => {
    expect(screenAtBoot({ ...state, now: MORNING, timeZone })).toBe(morning);
    expect(screenAtBoot({ ...state, now: NIGHT, timeZone })).toBe(night);
  });
});

describe("アプリへ戻ったとき（D-59）", () => {
  const go = (state) => screenOnReturn({ timeZone, ...state });
  it("時間に合う画面へ替える。合っていれば替えない", () => {
    expect(go({ step: "whisper", now: NIGHT })).toBe("input");
    expect(go({ step: "input", now: MORNING })).toBe("whisper");
    expect(go({ step: "whisper", now: MORNING })).toBeNull();
    expect(go({ step: "input", now: NIGHT })).toBeNull();
  });
  it("書きかけ・何かを開いている間・読み解き中・はじめの画面は替えない", () => {
    expect(go({ step: "input", drafting: true, now: MORNING })).toBeNull();
    expect(go({ step: "whisper", busy: true, now: NIGHT })).toBeNull();
    for (const step of ["loading", "start", "boot"]) expect(go({ step, now: NIGHT })).toBeNull();
  });
  it("結果は同じ夜のあいだ残し、朝になったら・朝の結果は夜になったら離れる", () => {
    expect(go({ step: "result", resultAt: NIGHT, now: at("12T04:30") })).toBeNull();
    expect(go({ step: "result", resultAt: NIGHT, now: at("12T05:30") })).toBe("whisper");
    expect(go({ step: "result", resultAt: NIGHT, now: at("12T20:00") })).toBe("input");
    expect(go({ step: "result", resultAt: MORNING, now: at("11T15:00") })).toBeNull();
    expect(go({ step: "result", resultAt: MORNING, now: NIGHT })).toBe("input");
  });
});

describe("書きかけの見分け", () => {
  const written = { emoji: "😌", event: "散歩した", intuition: "" };
  it("空はちがう・気分だけでも書きかけ・記録になった文は書きかけではない", () => {
    expect(isDrafting({ emoji: "", event: "  ", intuition: "" })).toBe(false);
    expect(isDrafting({ emoji: "😌", event: "", intuition: "" })).toBe(true);
    expect(isDrafting(written, null)).toBe(true);
    expect(isDrafting(written, { entry: written })).toBe(false);
    expect(isDrafting({ ...written, event: "散歩した。つづき" }, { entry: written })).toBe(true);
  });
});

describe("おかえりなさい", () => {
  const store = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };
  it("夜だけ・Kiri の1日に1回（真夜中を過ぎても2回目は出さない）", () => {
    const s = store();
    expect(shouldWelcome(s, MORNING, timeZone)).toBe(false);
    expect(shouldWelcome(s, NIGHT, timeZone)).toBe(true);
    markWelcomed(s, NIGHT, timeZone);
    expect(s.getItem(WELCOME_STORAGE_KEY)).toBe("2026-12-11");
    expect(shouldWelcome(s, at("12T01:00"), timeZone)).toBe(false);
    expect(shouldWelcome(s, at("12T18:00"), timeZone)).toBe(true);
  });
  it("端末の保存が使えないときは出さない（毎回出るのを防ぐ）", () => {
    expect(shouldWelcome({ getItem() { throw new Error("x"); } }, NIGHT, timeZone)).toBe(false);
  });
});
