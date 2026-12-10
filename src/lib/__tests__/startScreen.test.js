import { describe, expect, it } from "vitest";
import { daySlot, isDrafting, screenAtBoot, screenOnReturn } from "../startScreen";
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

describe("記録がまだ 1 件も無い人", () => {
  it("朝でも記録の画面から始める", () => {
    expect(screenAtBoot({ hasProfile: true, hasRecords: false, now: MORNING, timeZone })).toBe("input");
    expect(screenAtBoot({ hasProfile: false, hasRecords: false, now: MORNING, timeZone })).toBe("start");
    expect(screenOnReturn({ step: "input", seenSlot: "x", hasRecords: false, now: MORNING, timeZone })).toBe("input");
    expect(screenOnReturn({ step: "whisper", seenSlot: daySlot(MORNING, timeZone), hasRecords: false, now: MORNING, timeZone })).toBeNull();
  });
});

describe("アプリへ戻ったとき（D-59）", () => {
  const go = ({ seen, now, ...rest }) => screenOnReturn({ timeZone, seenSlot: daySlot(seen, timeZone), now, ...rest });
  it("区切り（Kiri の日・朝夜）が同じなら、自分で移った画面も結果もそのまま", () => {
    for (const step of ["whisper", "input", "result"]) {
      expect(go({ step, seen: MORNING, now: at("11T15:59") })).toBeNull();
      expect(go({ step, seen: NIGHT, now: at("12T04:59") })).toBeNull();
    }
  });
  it("区切りをまたいだら、朝はささやき・夜は記録へ（見ていた画面が同じでも新しい日として）", () => {
    for (const step of ["whisper", "input", "result"]) {
      expect(go({ step, seen: MORNING, now: at("11T16:00") })).toBe("input");
      expect(go({ step, seen: NIGHT, now: at("12T05:00") })).toBe("whisper");
      expect(go({ step, seen: NIGHT, now: at("12T20:00") })).toBe("input");
    }
  });
  it("書きかけ（保存できていない結果も）・何かを開いている間・読み解き中・はじめの画面は替えない", () => {
    expect(go({ step: "input", drafting: true, seen: NIGHT, now: at("12T08:00") })).toBeNull();
    expect(go({ step: "result", drafting: true, seen: NIGHT, now: at("12T08:00") })).toBeNull();
    expect(go({ step: "whisper", busy: true, seen: MORNING, now: NIGHT })).toBeNull();
    for (const step of ["loading", "start", "boot"]) expect(go({ step, seen: MORNING, now: NIGHT })).toBeNull();
  });
  it("地域の時計で数える", () => {
    const now = new Date("2026-12-11T12:00:00Z");
    expect(screenOnReturn({ step: "input", seenSlot: "x", now, timeZone: "America/New_York" })).toBe("whisper");
    expect(screenOnReturn({ step: "input", seenSlot: "x", now, timeZone: "Asia/Kathmandu" })).toBe("input");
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
