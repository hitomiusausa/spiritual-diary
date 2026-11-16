import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
  SLEEP_FADE_SECONDS, defaultSleepMinutes, showSleepMusic, sleepEndLine, sleepErrorMessage, sleepTimerOptions, sleepTracks, validSleepRequest,
} from "@/lib/sleepMusic";
import { createSleepAudio } from "@/lib/sleepAudio";

const read = (path) => readFileSync(join(process.cwd(), path), "utf8");

describe("眠る前の音楽の曲とタイマー（D-47・設計書 60 C）", () => {
  it("曲は 3 つ（ファイル名 sleep-01〜03・曲名は仮）", () => {
    expect(sleepTracks().map((track) => track.id)).toEqual(["sleep-01", "sleep-02", "sleep-03"]);
    expect(sleepTracks().map((track) => track.title)).toEqual(["霧の谷の子守唄", "灯りのそばで", "月の湖"]);
    expect(sleepTracks().map((track) => track.titleEn)).toEqual(["Lullaby of the Misty Valley", "By the Lantern", "Moon Lake"]);
  });

  it("タイマーは 15・30・60 分（既定 30 分）。それ以外は受け付けない", () => {
    expect(sleepTimerOptions()).toEqual([15, 30, 60]);
    expect(defaultSleepMinutes()).toBe(30);
    expect(validSleepRequest({ track: "sleep-01", minutes: 30 })).toBe(true);
    expect(validSleepRequest({ track: "sleep-01", minutes: 45 })).toBe(false);
    expect(validSleepRequest({ track: "sleep-09", minutes: 30 })).toBe(false);
  });

  it("終わる時刻の 1 行（端末の時刻）", () => {
    expect(sleepEndLine(new Date(2026, 10, 17, 23, 5).getTime())).toBe("23:05ごろ、そっと小さくなって止まります");
    expect(sleepEndLine(null)).toBe("");
  });

  it("未購読には出さない。寄り添いの結果画面には出さない（設定には出す）", () => {
    expect(showSleepMusic({ entitled: false, available: true, place: "result" })).toBe(false);
    expect(showSleepMusic({ entitled: true, available: true, place: "result" })).toBe(true);
    expect(showSleepMusic({ entitled: true, available: true, place: "result", support: true })).toBe(false);
    expect(showSleepMusic({ entitled: true, available: true, place: "settings", support: true })).toBe(true);
  });

  it("エラーの文は Kiri の口調", () => {
    expect(sleepErrorMessage("missing_audio")).toContain("まだ届いていない");
    expect(sleepErrorMessage("x")).toContain("少ししてから");
  });

  it("フェードの秒数はネイティブ（Swift）と同じ", () => {
    expect(read("ios/App/App/KiriSleepAudioPlugin.swift")).toContain(`fadeSeconds: TimeInterval = ${SLEEP_FADE_SECONDS}`);
  });

  it("Web の本番バンドルから消えるよう、モジュール直下は数・文字列・関数（と null）だけ", () => {
    for (const file of ["src/lib/sleepMusic.js", "src/lib/sleepAudio.js"]) {
      const topLevel = read(file).split("\n").filter((line) => /^(export )?(const|let|var) /.test(line));
      for (const line of topLevel) expect(line).toMatch(/^(export const [A-Z_]+ = ("[^"]*"|[\d_]+);|let \w+ = null;|const stopped = \(\) => .*)$/);
    }
  });
});

describe("再生の窓口 sleepAudio", () => {
  it("ネイティブもモックも無ければ使えない", async () => {
    const audio = createSleepAudio({ native: false, mock: false });
    expect(audio.available).toBe(false);
    expect(await audio.play({ track: "sleep-01", minutes: 30 })).toEqual({ ok: false, code: "unavailable" });
  });

  it("ネイティブでは KiriSleepAudio を registerPlugin で呼び、状態をそろえる", async () => {
    const plugin = {
      play: vi.fn(async () => ({ playing: true, track: "sleep-02", minutes: 15, endsAt: 1_000 })),
      stop: vi.fn(async () => ({})),
      getStatus: vi.fn(async () => ({ playing: false })),
    };
    const registerPlugin = vi.fn(() => plugin);
    const audio = createSleepAudio({ native: true, loadCore: async () => ({ registerPlugin }) });
    const listener = vi.fn();
    audio.subscribe(listener);
    expect(await audio.play({ track: "sleep-02", minutes: 15 })).toEqual({ ok: true, status: { playing: true, track: "sleep-02", minutes: 15, endsAt: 1_000 } });
    expect(registerPlugin).toHaveBeenCalledWith("KiriSleepAudio");
    expect(plugin.play).toHaveBeenCalledWith({ track: "sleep-02", minutes: 15 });
    expect(listener).toHaveBeenCalledWith({ playing: true, track: "sleep-02", minutes: 15, endsAt: 1_000 });
    expect(await audio.getStatus()).toEqual({ playing: false, track: null, minutes: null, endsAt: null });
    expect((await audio.stop()).status.playing).toBe(false);
  });

  it("おかしな依頼はネイティブに渡さない", async () => {
    const plugin = { play: vi.fn() };
    const audio = createSleepAudio({ native: true, loadCore: async () => ({ registerPlugin: () => plugin }) });
    expect((await audio.play({ track: "sleep-01", minutes: 999 })).ok).toBe(false);
    expect(plugin.play).not.toHaveBeenCalled();
  });

  it("音源が無いときは missing_audio を返す", async () => {
    const plugin = { play: vi.fn(async () => { const error = new Error("missing"); error.code = "missing_audio"; throw error; }) };
    const audio = createSleepAudio({ native: true, loadCore: async () => ({ registerPlugin: () => plugin }) });
    expect(await audio.play({ track: "sleep-03", minutes: 60 })).toEqual({ ok: false, code: "missing_audio" });
  });

  it("開発のモック: 音を出さず、終わる時刻を過ぎたら止まったことにする", async () => {
    let now = 0;
    const audio = createSleepAudio({ native: false, mock: true, now: () => now });
    await audio.play({ track: "sleep-01", minutes: 15 });
    expect((await audio.getStatus()).playing).toBe(true);
    now = 15 * 60_000;
    expect((await audio.getStatus()).playing).toBe(false);
  });
});
