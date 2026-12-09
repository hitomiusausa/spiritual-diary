import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it, expect } from "vitest";
import { DISTANCE_VALUES, distanceLevel } from "@/lib/todayHints";
import { ELEMENT_COLORS, hintElementColor, DIRECTION_ANGLES, HINT_KEYS } from "@/components/HintLamps";

const read = (file) => readFileSync(join(process.cwd(), file), "utf8");

describe("今日のヒント「4つの灯り」（D-54）", () => {
  it("距離感の言葉から段階（5＝近い〜1＝離れる）を引ける。知らない言葉はまん中", () => {
    expect(distanceLevel("ぴったり寄り添う")).toBe(5);
    expect(distanceLevel("遠くから見守る")).toBe(2);
    expect(distanceLevel("何もしない距離")).toBe(1);
    expect(distanceLevel("知らない言葉")).toBe(3);
    for (const [level, values] of Object.entries(DISTANCE_VALUES)) {
      for (const value of values) expect(distanceLevel(value)).toBe(Number(level));
    }
  });

  it("色のしるしは五行の色。値は globals.css の @theme と同じ", () => {
    const css = read("src/app/globals.css");
    for (const [element, hex] of Object.entries(ELEMENT_COLORS)) {
      expect(css).toContain(`--color-kiri-${element}: ${hex};`);
    }
    expect(hintElementColor("bg-kiri-fire")).toBe(ELEMENT_COLORS.fire);
    expect(hintElementColor(undefined)).toBe(ELEMENT_COLORS.water);
  });

  it("方角は8つに針の向きがあり、中央だけ針なし。4つの灯りの順は 色・数字・方角・距離感", () => {
    expect(Object.keys(DIRECTION_ANGLES)).toHaveLength(8);
    expect(DIRECTION_ANGLES["中央"]).toBeUndefined();
    expect(HINT_KEYS.map((k) => k.label)).toEqual(["色", "数字", "方角", "距離感"]);
  });

  it("結果画面は灯りを使い、値を色の文字にしない（色はしるしの中だけ。D-52）", () => {
    const diary = read("src/components/SpiritualDiary.jsx");
    const lamps = read("src/components/HintLamps.jsx");
    expect(diary).toContain("<HintLamps hints={result.todayHints}");
    expect(diary).not.toContain("const HintItem");
    expect(lamps).toContain('role="tablist"');
    expect(lamps).toContain("font-display text-xl font-bold text-white");
  });
});
