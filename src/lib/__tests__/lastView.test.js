import { describe, expect, it } from "vitest";
import { LAST_VIEW_STORAGE_KEY, clearLastView, loadLastView, saveLastView, viewDayKey } from "../lastView.js";

const store = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m }; };
const TZ = "Asia/Tokyo";
const at = (s) => new Date(`${s}+09:00`);
const view = { result: { deepMessage: "こんばんは", timestamp: at("2026-12-09T22:00:00") }, entry: { emoji: "calm", event: "散歩" } };

describe("lastView（ロックから戻ったら同じ夜の結果へ・D-57）", () => {
  it("朝5時までは前の日あつかい", () => {
    expect(viewDayKey(at("2026-12-10T04:59:00"), TZ)).toBe("2026-12-09");
    expect(viewDayKey(at("2026-12-10T05:00:00"), TZ)).toBe("2026-12-10");
  });
  it("同じ夜（22時→翌1時）なら結果と記録を戻す。timestamp は Date に戻る", () => {
    const s = store();
    saveLastView(s, view, at("2026-12-09T22:00:00"), TZ);
    const got = loadLastView(s, at("2026-12-10T01:30:00"), TZ);
    expect(got.result.deepMessage).toBe("こんばんは");
    expect(got.result.timestamp).toBeInstanceOf(Date);
    expect(got.entry.event).toBe("散歩");
  });
  it("朝5時を過ぎたら戻さず、消す", () => {
    const s = store();
    saveLastView(s, view, at("2026-12-09T22:00:00"), TZ);
    expect(loadLastView(s, at("2026-12-10T05:10:00"), TZ)).toBeNull();
    expect(s.m.has(LAST_VIEW_STORAGE_KEY)).toBe(false);
  });
  it("朝に見た結果は、昼までは戻し、夜（16 時から）は戻さない（D-59）", () => {
    const s = store();
    saveLastView(s, view, at("2026-12-10T08:00:00"), TZ);
    expect(loadLastView(s, at("2026-12-10T15:59:00"), TZ)?.entry.event).toBe("散歩");
    expect(loadLastView(s, at("2026-12-10T16:00:00"), TZ)).toBeNull();
  });
  it("壊れたものは消す・clearLastView で消える", () => {
    const s = store();
    s.setItem(LAST_VIEW_STORAGE_KEY, "{oops");
    expect(loadLastView(s, at("2026-12-09T23:00:00"), TZ)).toBeNull();
    saveLastView(s, view, at("2026-12-09T22:00:00"), TZ);
    clearLastView(s);
    expect(loadLastView(s, at("2026-12-09T23:00:00"), TZ)).toBeNull();
  });
});
