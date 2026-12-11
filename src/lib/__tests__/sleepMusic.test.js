import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
  SLEEP_FADE_SECONDS, SLEEP_SOFT_STOP_SECONDS, SLEEP_GLOW_EDGE, SLEEP_MOCK_TRACK_SECONDS, SLEEP_MUSIC_LEAD, SLEEP_PLAYING_LINE, SLEEP_MUSIC_TITLE, SLEEP_PREFS_STORAGE_KEY, defaultSleepMinutes, defaultSleepRepeat,
  loadSleepRepeat, nextSleepTrackId, sleepGlowOrbs, saveSleepRepeat, showSleepMusic, sleepErrorMessage, sleepRepeatOptions,
  sleepTimerOptions, sleepTracks, validSleepRequest,
  SLEEP_CHOICES_HINT, SLEEP_CHOICES_TOGGLE_LABEL, SLEEP_PLAYING_CHOICES_NOTE, SLEEP_BACK_LABEL, SLEEP_REVEAL_MS,
  SLEEP_GLOW_IDLE_SCALE, SLEEP_GLOW_PLAYING_SCALE, SLEEP_GLOW_IDLE_HEIGHT_PX, SLEEP_GLOW_PLAYING_HEIGHT_PX, SLEEP_GLOW_BLUR_PX,
  SLEEP_GLOW_DIM_MIN_RATIO, SLEEP_GLOW_DIM_MAX_RATIO, sleepEntryView, sleepMusicLeadLines,
} from "@/lib/sleepMusic";
import { stoppedSleepStatus } from "@/lib/sleepAudio";
import { createMemoryStorage } from "@/lib/storage";
import { createSleepAudio } from "@/lib/sleepAudio";

const read = (path) => readFileSync(join(process.cwd(), path), "utf8");

describe("Kiriのハミングの曲とタイマー（D-47・設計書 60 C・C-追補）", () => {
  it("呼び名は「Kiriのハミング」", () => {
    expect(SLEEP_MUSIC_TITLE).toBe("Kiriのハミング");
  });

  it("曲は 3 つ（ファイル名 sleep-01〜03・曲名は仮）", () => {
    expect(sleepTracks().map((track) => track.id)).toEqual(["sleep-01", "sleep-02", "sleep-03"]);
    expect(sleepTracks().map((track) => track.title)).toEqual(["霧の谷の子守唄", "木の葉からこぼれ落ちる星たち", "月の湖"]);
    expect(sleepTracks().map((track) => track.titleEn)).toEqual(["Lullaby of the Misty Valley", "Stars Falling Through the Leaves", "Moon Lake"]);
  });

  it("タイマーは 30・60・90 分（既定 30 分）。それ以外は受け付けない", () => {
    expect(sleepTimerOptions()).toEqual([30, 60, 90]);
    expect(defaultSleepMinutes()).toBe(30);
    expect(validSleepRequest({ track: "sleep-01", minutes: 90, repeat: "all" })).toBe(true);
    expect(validSleepRequest({ track: "sleep-01", minutes: 15, repeat: "all" })).toBe(false);
    expect(validSleepRequest({ track: "sleep-01", minutes: 45, repeat: "one" })).toBe(false);
    expect(validSleepRequest({ track: "sleep-09", minutes: 30, repeat: "one" })).toBe(false);
  });

  it("くり返しは「全曲くり返し」「1曲くり返し」（既定は全曲）。無い・おかしい依頼は受け付けない", () => {
    expect(sleepRepeatOptions()).toEqual([{ id: "all", label: "全曲くり返し" }, { id: "one", label: "1曲くり返し" }]);
    expect(defaultSleepRepeat()).toBe("all");
    expect(validSleepRequest({ track: "sleep-01", minutes: 30 })).toBe(false);
    expect(validSleepRequest({ track: "sleep-01", minutes: 30, repeat: "shuffle" })).toBe(false);
  });

  it("全曲くり返しはリストの順に進み、最後のあとは最初へ", () => {
    expect(nextSleepTrackId("sleep-01")).toBe("sleep-02");
    expect(nextSleepTrackId("sleep-02")).toBe("sleep-03");
    expect(nextSleepTrackId("sleep-03")).toBe("sleep-01");
  });

  it("くり返しの選択を端末に覚える（D-22）。壊れていれば既定", () => {
    const storage = createMemoryStorage();
    expect(loadSleepRepeat(storage)).toBe("all");
    expect(saveSleepRepeat(storage, "one")).toBe(true);
    expect(storage.getItem(SLEEP_PREFS_STORAGE_KEY)).toBe('{"repeat":"one"}');
    expect(loadSleepRepeat(storage)).toBe("one");
    expect(saveSleepRepeat(storage, "x")).toBe(false);
    expect(loadSleepRepeat(storage)).toBe("one");
    storage.setItem(SLEEP_PREFS_STORAGE_KEY, "{broken");
    expect(loadSleepRepeat(storage)).toBe("all");
    expect(loadSleepRepeat(null)).toBe("all");
    expect(saveSleepRepeat({ setItem: () => { throw new Error("full"); } }, "one")).toBe(false);
  });

  it("流れているときの 1 行はひとみうさの文のまま・止まる時刻は出さない（2026-11-17）", () => {
    expect(SLEEP_PLAYING_LINE).toBe("月灯りのそばでそっと静かに止まります。");
    const screen = read("src/components/HummingScreen.jsx");
    expect(screen).toContain("{SLEEP_PLAYING_LINE}");
    expect(screen).not.toMatch(/endsAt\)|ごろ/);
    expect(read("src/lib/sleepMusic.js")).not.toMatch(/sleepEndLine|ごろ、/);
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

  it("フェードの秒数・タイマー・くり返し・曲の順はネイティブ（Swift）と同じ", () => {
    const swift = read("ios/App/App/KiriSleepAudioPlugin.swift");
    expect(swift).toContain(`fadeSeconds: TimeInterval = ${SLEEP_FADE_SECONDS}`);
    expect(swift).toContain(`softStopSeconds: TimeInterval = ${SLEEP_SOFT_STOP_SECONDS}`);
    expect(swift).toContain(`allowedMinutes: Set<Int> = [${sleepTimerOptions().join(", ")}]`);
    expect(swift).toContain(`allowedRepeats: Set<String> = [${sleepRepeatOptions().map((o) => `"${o.id}"`).reverse().join(", ")}]`);
    expect(swift).toContain(`trackOrder = [${sleepTracks().map((t) => `"${t.id}"`).join(", ")}]`);
    for (const track of sleepTracks()) expect(swift).toContain(`"${track.id}": "${track.title}"`);
  });

  it("全曲くり返しは delegate の終わりの知らせで次の曲へ（numberOfLoops 0）、1曲くり返しは -1", () => {
    const swift = read("ios/App/App/KiriSleepAudioPlugin.swift");
    expect(swift).toContain('numberOfLoops = repeatMode == "all" ? 0 : -1');
    expect(swift).toContain("extension KiriSleepAudioPlugin: AVAudioPlayerDelegate");
    expect(swift).toContain("audioPlayerDidFinishPlaying(_ finished: AVAudioPlayer, successfully flag: Bool)");
    expect(swift).toMatch(/setNowPlaying\(title: title\)\s*\n\s*prepareNext\(after: nextId\)/);
  });

  it("Web の本番バンドルから消えるよう、モジュール直下は数・文字列・関数（と null）だけ", () => {
    for (const file of ["src/lib/sleepMusic.js", "src/lib/sleepAudio.js"]) {
      const topLevel = read(file).split("\n").filter((line) => /^(export )?(const|let|var) /.test(line));
      for (const line of topLevel) expect(line).toMatch(/^(export const [A-Z_]+ = ("[^"]*"|[\d_.]+);|let \w+ = null;|const stopped = \(\) => .*)$/);
    }
  });
});

describe("再生の窓口 sleepAudio", () => {
  it("ネイティブもモックも無ければ使えない", async () => {
    const audio = createSleepAudio({ native: false, mock: false });
    expect(audio.available).toBe(false);
    expect(await audio.play({ track: "sleep-01", minutes: 30, repeat: "all" })).toEqual({ ok: false, code: "unavailable" });
  });

  it("ネイティブでは KiriSleepAudio を registerPlugin で呼び、状態をそろえる", async () => {
    const plugin = {
      play: vi.fn(async () => ({ playing: true, track: "sleep-02", minutes: 30, repeat: "one", endsAt: 1_000 })),
      stop: vi.fn(async () => ({})),
      getStatus: vi.fn(async () => ({ playing: false })),
    };
    const registerPlugin = vi.fn(() => plugin);
    const audio = createSleepAudio({ native: true, loadCore: async () => ({ registerPlugin }) });
    const listener = vi.fn();
    audio.subscribe(listener);
    expect(await audio.play({ track: "sleep-02", minutes: 30, repeat: "one" })).toEqual({ ok: true, status: { playing: true, track: "sleep-02", minutes: 30, repeat: "one", endsAt: 1_000 } });
    expect(registerPlugin).toHaveBeenCalledWith("KiriSleepAudio");
    expect(plugin.play).toHaveBeenCalledWith({ track: "sleep-02", minutes: 30, repeat: "one" });
    expect(listener).toHaveBeenCalledWith({ playing: true, track: "sleep-02", minutes: 30, repeat: "one", endsAt: 1_000 });
    expect(await audio.getStatus()).toEqual({ playing: false, track: null, minutes: null, repeat: null, endsAt: null });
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
    expect(await audio.play({ track: "sleep-03", minutes: 60, repeat: "all" })).toEqual({ ok: false, code: "missing_audio" });
  });

  it("開発のモック: 音を出さず、終わる時刻を過ぎたら止まったことにする", async () => {
    let now = 0;
    const audio = createSleepAudio({ native: false, mock: true, now: () => now });
    await audio.play({ track: "sleep-01", minutes: 30, repeat: "one" });
    expect((await audio.getStatus()).playing).toBe(true);
    now = 20 * 60_000;
    expect((await audio.getStatus()).track).toBe("sleep-01");
    now = 30 * 60_000;
    expect((await audio.getStatus()).playing).toBe(false);
  });

  it("開発のモック: 全曲くり返しでは経過時間で曲が進み、最後のあとは最初へ", async () => {
    let now = 0;
    const audio = createSleepAudio({ native: false, mock: true, now: () => now });
    await audio.play({ track: "sleep-02", minutes: 30, repeat: "all" });
    const track = async () => (await audio.getStatus()).track;
    expect(await track()).toBe("sleep-02");
    now = SLEEP_MOCK_TRACK_SECONDS * 1000;
    expect(await track()).toBe("sleep-03");
    now = SLEEP_MOCK_TRACK_SECONDS * 2000 + 5;
    expect(await track()).toBe("sleep-01");
    expect((await audio.getStatus()).repeat).toBe("all");
  });
});

describe("再生中の灯り（C-追補-5）", () => {
  it("動きは transform と opacity だけ・reduced-motion では止めて丸を残す", () => {
    const css = read("src/app/globals.css");
    const wander = css.match(/@keyframes kiri-wander \{([\s\S]*?)\n\}/)[1];
    for (const prop of wander.match(/[a-z-]+(?=\s*:)/g)) expect(prop).toBe("transform");
    const reduced = css.match(/@media \(prefers-reduced-motion: reduce\) \{\n  \.kiri-fog-orb,[\s\S]*?\n\}/)[0];
    expect(reduced).toMatch(/\.kiri-hum-orb \{\s*animation: none;/);
    expect(reduced).toMatch(/\.kiri-hum-orb \{\s*opacity: var\(--fog-min/);
  });

  it("丸は 3 つ・金は 1 つまで・既存トークンの色・霧の側の暗さと遅さ（70-fable-ruling 裁定 2-2）", () => {
    for (const random of [() => 0, () => 0.999, Math.random]) {
      const orbs = sleepGlowOrbs(random);
      expect(orbs).toHaveLength(3);
      expect(orbs.filter((orb) => orb.color === "bg-kiri-gold")).toHaveLength(1);
      for (const orb of orbs) {
        expect(["bg-kiri-gold", "bg-kiri-lilac", "bg-kiri-rain", "bg-kiri-fog"]).toContain(orb.color);
        const st = orb.style;
        expect(st["--fog-max"]).toBeLessThanOrEqual(0.3);
        expect(st["--fog-min"]).toBeGreaterThanOrEqual(0.08);
        expect(st["--fog-min"]).toBeLessThanOrEqual(0.14);
        expect(parseFloat(st["--breathe"])).toBeGreaterThanOrEqual(8);
        expect(parseFloat(st["--breathe"])).toBeLessThanOrEqual(12);
        expect(parseFloat(st["--wander"])).toBeGreaterThanOrEqual(36);
        expect(parseFloat(st["--wander"])).toBeLessThanOrEqual(60);
        for (const key of ["--wx1", "--wy1", "--wx2", "--wy2", "--wx3", "--wy3"]) expect(Math.abs(parseInt(st[key], 10))).toBeLessThanOrEqual(24);
      }
    }
  });

  it("見出しの下の 1 行はひとみうさの文・窓の縁は枠なしで端が薄く消える（2026-11-17 決定）。効き目や Kiri の勧めの言葉を使わない", () => {
    expect(SLEEP_MUSIC_LEAD).toBe("霧の谷から聞こえてくるメロディ。ゆっくりやわらかなひと時を。");
    expect(["line", "fade"]).toContain(SLEEP_GLOW_EDGE);
    expect(SLEEP_GLOW_EDGE).toBe("fade");
    const text = read("src/lib/sleepMusic.js").split("\n").filter((line) => !line.trim().startsWith("//")).join("\n");
    for (const word of ["よく眠れ", "リラックス", "癒やし", "癒し", "睡眠の質", "聴いてみて"]) expect(text).not.toContain(word);
  });
});

// Capacitor のプラグインは then も含めどの名前でもメソッドを返す Proxy（thenable）。
// 返り値として await すると止まる（2026-12-09 実機で「流す」が戻らなかった）。同じ形の偽物で確かめる。
describe("createSleepAudio（Capacitor のプラグイン Proxy）", () => {
  it("then に反応するプラグインでも、play・getStatus・stop が戻ってくる", async () => {
    const calls = [];
    const fakePlugin = new Proxy({}, {
      get(_, prop) {
        return (...args) => {
          calls.push(String(prop));
          if (prop === "then") return new Promise(() => {}); // ネイティブに無い呼び出しは返事が来ない
          if (prop === "play") return Promise.resolve({ playing: true, track: args[0].track, minutes: args[0].minutes, repeat: args[0].repeat, endsAt: 1 });
          return Promise.resolve({ playing: false });
        };
      },
    });
    const { createSleepAudio } = await import("../sleepAudio.js");
    const audio = createSleepAudio({ native: true, loadCore: async () => ({ registerPlugin: () => fakePlugin }) });
    const withTimeout = (p) => Promise.race([p, new Promise((_, reject) => setTimeout(() => reject(new Error("hung")), 500))]);
    const played = await withTimeout(audio.play({ track: "sleep-01", minutes: 30, repeat: "all" }));
    expect(played.ok).toBe(true);
    expect(played.status.playing).toBe(true);
    await withTimeout(audio.getStatus());
    await withTimeout(audio.stop());
    expect(calls).not.toContain("then");
  });
});

// D-61 夜の結果を短くする・ハミングを静かな画面へ（2026-12-11・見比べ docs/plans/2026-12-11/result-length/）
describe("ハミングの入口と静かな画面（D-61）", () => {
  it("説明文は「。」でかならず改行して 2 行（文ごとに block で出す）", () => {
    const lines = sleepMusicLeadLines();
    expect(lines).toEqual(["霧の谷から聞こえてくるメロディ。", "ゆっくりやわらかなひと時を。"]);
    expect(lines.join("")).toBe(SLEEP_MUSIC_LEAD);
    for (const line of lines) expect(line.endsWith("。")).toBe(true);
    expect(sleepMusicLeadLines("")).toEqual([]);
    expect(sleepMusicLeadLines("ひとつめ。ふたつめ")).toEqual(["ひとつめ。", "ふたつめ"]);
    const screen = read("src/components/HummingScreen.jsx");
    expect(screen).toMatch(/sleepMusicLeadLines\(\)\.map\(\(line\) => <span key=\{line\} className="block">\{line\}<\/span>\)/);
    expect(screen).not.toContain("{SLEEP_MUSIC_LEAD}");
  });

  it("入口のボタンの読み上げ：流れているときは「（流れています）」を足す。曲名は出さない", () => {
    expect(sleepEntryView(false)).toEqual({ ariaLabel: "Kiriのハミング", playing: false });
    expect(sleepEntryView(true)).toEqual({ ariaLabel: "Kiriのハミング（流れています）", playing: true });
    const entry = read("src/components/HummingEntry.jsx");
    expect(entry).toContain("aria-label={view.ariaLabel}");
    expect(entry).not.toMatch(/sleepTrackOf|status\.track/);
  });

  it("静かな画面の文言（ふれると出る案内・しまう／出すボタン・流れているときの注記）", () => {
    expect(SLEEP_BACK_LABEL).toBe("戻る");
    expect(SLEEP_CHOICES_HINT).toBe("画面にふれると、曲やタイマーが出ます");
    expect(SLEEP_CHOICES_TOGGLE_LABEL).toBe("曲とタイマーを見る");
    expect(SLEEP_PLAYING_CHOICES_NOTE).toBe("流れているあいだは、止めてから選び直せます。");
    for (const text of [SLEEP_CHOICES_HINT, SLEEP_CHOICES_TOGGLE_LABEL, SLEEP_PLAYING_CHOICES_NOTE]) {
      for (const word of ["よく眠れ", "リラックス", "癒やし", "癒し", "睡眠の質"]) expect(text).not.toContain(word);
    }
  });

  it("大きい窓の灯り：丸の大きさと揺れ幅を広げる（流す前 1.8 倍・弱め／流れているとき 2.4 倍）。濃さの上限は今のまま 0.30", () => {
    expect([SLEEP_GLOW_IDLE_SCALE, SLEEP_GLOW_PLAYING_SCALE]).toEqual([1.8, 2.4]);
    expect([SLEEP_GLOW_IDLE_HEIGHT_PX, SLEEP_GLOW_PLAYING_HEIGHT_PX]).toEqual([220, 330]);
    expect([SLEEP_GLOW_DIM_MIN_RATIO, SLEEP_GLOW_DIM_MAX_RATIO]).toEqual([0.8, 0.6]);
    for (const random of [() => 0, () => 0.999, Math.random]) {
      const base = sleepGlowOrbs(random);
      expect(base.every((orb) => orb.style.filter === `blur(${SLEEP_GLOW_BLUR_PX}px)`)).toBe(true);
      const big = sleepGlowOrbs(random, { scale: SLEEP_GLOW_PLAYING_SCALE });
      const dim = sleepGlowOrbs(random, { scale: SLEEP_GLOW_IDLE_SCALE, dim: true });
      for (const orb of big) {
        expect(orb.style.width).toBeLessThanOrEqual(Math.round(72 * SLEEP_GLOW_PLAYING_SCALE));
        expect(orb.style.width).toBeGreaterThanOrEqual(Math.round(44 * SLEEP_GLOW_PLAYING_SCALE));
        for (const key of ["--wx1", "--wy1", "--wx2", "--wy2", "--wx3", "--wy3"]) expect(Math.abs(parseInt(orb.style[key], 10))).toBeLessThanOrEqual(Math.round(24 * SLEEP_GLOW_PLAYING_SCALE));
        expect(orb.style["--fog-max"]).toBeLessThanOrEqual(0.3);
        expect(orb.style.filter).toBe(`blur(${Math.round(SLEEP_GLOW_BLUR_PX * Math.sqrt(SLEEP_GLOW_PLAYING_SCALE))}px)`);
      }
      for (const orb of dim) {
        expect(orb.style["--fog-max"]).toBeLessThanOrEqual(0.18);
        expect(orb.style["--fog-min"]).toBeLessThanOrEqual(0.12);
      }
      expect(big.filter((orb) => orb.color === "bg-kiri-gold")).toHaveLength(1);
    }
  });

  it("出し入れの長さは 1 か所（sleepMusic.js）。globals.css の .kiri-hum-reveal の長さに収まる", () => {
    expect(SLEEP_REVEAL_MS).toBe(900);
    const css = read("src/app/globals.css");
    const reveal = css.match(/\.kiri-hum-reveal\[data-open="true"\] \{[\s\S]*?\}/)[0];
    const longest = Math.max(...[...reveal.matchAll(/(\d+)ms(?: ease-[a-z-]+)?(?: (\d+)ms)?/g)].map((m) => Number(m[1]) + Number(m[2] ?? 0)));
    expect(longest).toBeLessThanOrEqual(SLEEP_REVEAL_MS);
  });

  it("状態（再生中か・曲・残り）は共通のフックで読み、入口と静かな画面で共有する", () => {
    const hook = read("src/lib/useSleepStatus.js");
    expect(hook).toContain("SLEEP_STATUS_POLL_MS");
    expect(hook).toContain("visibilitychange");
    expect(hook).toContain("audio.subscribe(");
    expect(hook).toContain("getSleepAudio");
    // Capacitor のプラグイン（thenable）を await・return しない。窓口 sleepAudio の getStatus（ふつうのオブジェクト）だけを読む
    expect(hook).not.toMatch(/registerPlugin|@capacitor\/core/);
    for (const file of ["src/components/HummingEntry.jsx", "src/components/HummingScreen.jsx"]) {
      expect(read(file)).toContain("useSleepStatus()");
      expect(read(file)).not.toMatch(/setInterval|registerPlugin/);
    }
    expect(stoppedSleepStatus()).toEqual({ playing: false, track: null, minutes: null, repeat: null, endsAt: null });
  });

  it("旧カード（SleepMusicCard）は消した", () => {
    expect(() => read("src/components/SleepMusicCard.jsx")).toThrow();
  });
});

describe("静かな画面（HummingScreen・D-61）", () => {
  const screen = read("src/components/HummingScreen.jsx");

  it("全画面の dialog（ModalFrame）・見出しで名前を付ける・戻るは 44px 以上・はじめのフォーカスは戻る", () => {
    expect(screen).toMatch(/<ModalFrame[\s\S]*?aria-labelledby="kiri-hum-screen-title"/);
    expect(screen).toContain('id="kiri-hum-screen-title"');
    expect(screen).toContain('initialFocus="[data-kiri-hum-back]"');
    expect(screen).toMatch(/data-kiri-hum-back[\s\S]{0,200}min-h-11 min-w-11/);
    expect(screen).toContain("env(safe-area-inset-top)");
    expect(screen).toContain("env(safe-area-inset-bottom)");
  });

  it("流れているときは灯り・曲名・止まる 1 行・止めるだけ。ふれる所はボタン（aria-expanded）で選ぶ部分を出し入れする", () => {
    expect(screen).toContain("{SLEEP_PLAYING_LINE}");
    expect(screen).not.toMatch(/endsAt\)|ごろ/);
    expect(screen).toMatch(/aria-expanded=\{expanded\}/);
    expect(screen).toMatch(/aria-controls="kiri-hum-sheet"/);
    expect(screen).toMatch(/id="kiri-hum-sheet"[\s\S]{0,200}inert=\{!expanded\}/);
    expect(screen).toContain("{SLEEP_CHOICES_HINT}");
  });

  it("流す／止めるで形が入れかわっても、フォーカスは新しい「流す／止める」へ（返事待ちが解けてから。12-11 キーボードで確認）", () => {
    expect(screen).toMatch(/if \(!busy && \(!active \|\| active === document\.body \|\| active\.tagName === 'DIALOG'\)\) toggleRef\.current\?\.focus\(\{ preventScroll: true \}\);\s*\}, \[shown, busy\]\);/);
  });

  it("大きい窓は左右の端も薄く消す（丸が窓の端で切れて縦の線に見えないように）", () => {
    expect(screen).toContain("kiri-hum-fade kiri-hum-fade-wide");
    expect(read("src/app/globals.css")).toMatch(/\.kiri-hum-fade\.kiri-hum-fade-wide \{[\s\S]*?mask-composite: intersect;/);
  });

  it("流れているあいだは今と同じく選び直せない（押せない見た目）", () => {
    expect(screen).toMatch(/disabled=\{disabled\}/);
    expect(screen).toContain("renderChoices(true)");
    expect(screen).toContain("{SLEEP_PLAYING_CHOICES_NOTE}");
  });

  it("止めたあとは .kiri-hum-reveal で消え終わるまで残す（softStop と合わせてやわらかく）", () => {
    expect(screen).toMatch(/className="kiri-hum-reveal" data-open=\{playing \? 'true' : 'false'\} aria-hidden=\{!playing\}/);
    expect(screen).toContain("SLEEP_REVEAL_MS");
    expect(screen).toMatch(/data-kiri-hum-glow\s+data-edge=\{SLEEP_GLOW_EDGE\}\s+aria-hidden="true"/);
    expect(screen).not.toMatch(/requestAnimationFrame|wakeLock/);
  });
});

describe("入口のボタン（HummingEntry・D-61）", () => {
  const entry = read("src/components/HummingEntry.jsx");
  const css = read("src/app/globals.css");

  it("高さ 48px・月のアイコン＋「Kiriのハミング」＋右矢印。押すと静かな画面（onOpen）", () => {
    expect(entry).toContain("min-h-12");
    expect(entry).toContain("{SLEEP_MUSIC_TITLE}");
    expect(entry).toMatch(/<Moon /);
    expect(entry).toMatch(/<ChevronRight /);
    expect(entry).toMatch(/onClick=\{\(event\) => \{ event\.currentTarget\.focus\(\); onOpen\(\); \}\}/);
    expect(entry).toContain("data-playing={view.playing ? 'true' : 'false'}");
  });

  it("再生中の動きは transform と opacity だけ（月の息 7 秒・灯りは濃さ最大 0.18）。reduced-motion では止めて金の点を残す", () => {
    const block = css.match(/\/\* Kiriのハミングの入口（D-61[\s\S]*?\/\* Kiriのハミングの入口ここまで \*\//)[0];
    expect(block).toMatch(/--hum-moon-breath: 7s;/);
    for (const frames of block.matchAll(/@keyframes [\w-]+ \{([\s\S]*?)\n\}/g)) {
      for (const prop of frames[1].match(/[a-z-]+(?=\s*:)/g)) expect(["transform", "opacity"]).toContain(prop);
    }
    for (const max of block.matchAll(/--fog-max: ([\d.]+)/g)) expect(Number(max[1])).toBeLessThanOrEqual(0.18);
    const reduced = block.match(/@media \(prefers-reduced-motion: reduce\) \{[\s\S]*?\n\}/)[0];
    expect(reduced).toContain("animation: none");
    expect(reduced).toMatch(/\.kiri-hum-entry-dot \{\s*display: inline-block;/);
  });
});
