import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// 朝と夜の画面（D-59）の配線を、画面のソースで固定する（Fable の検証 2026-12-10：壊しても通るテストの穴をふさぐ）。
const read = (file) => readFileSync(join(process.cwd(), file), "utf8");
const diary = read("src/components/SpiritualDiary.jsx");
const whisper = read("src/components/WhisperScreen.jsx");
const veil = read("src/components/WelcomeVeil.jsx");

describe("つらい記録のあとの朝（D-15）", () => {
  it("記録・いまの結果・書きかけのどれかがつらければ、やさしい朝にする", () => {
    expect(diary).toContain("gentle={Boolean(history[0]?.result?.support || result?.support) || entryNeedsSupport(entry)}");
  });
  it("相談窓口の入口を出し、数字（もっと詳しく）は丸ごと出さず、結びを変える", () => {
    expect(whisper).toMatch(/\{gentle && \(\s*<details[\s\S]{0,700}<SupportCard compact \/>/);
    expect(whisper).toMatch(/\{!gentle && \(\s*<div className="mt-4">[\s\S]{0,900}<Details /);
    expect(whisper).toContain("withoutNumber={gentle}");
    expect(read("src/components/HintLamps.jsx")).toContain("withoutNumber ? HINT_KEYS.filter(({ key }) => key !== 'number')");
    expect(whisper.match(/<Details /g)).toHaveLength(1);
    expect(whisper).toContain("gentle ? '今日も、ここにいるね。' : dayPart(now, timeZone) === 'evening' ? '今日も、おつかれさま' : 'よい一日を過ごしてね。'");
  });
});

describe("アプリへ戻ったとき", () => {
  it("書きかけ・保存できていない記録・開いているものを守る", () => {
    expect(diary).toContain("drafting: entryIsDraft || storageStatus.failedKeys.length > 0, busy: somethingOpen, now");
  });
});

describe("おかえり", () => {
  it("ロックのあいだは時間を進めず、うしろは操作させない", () => {
    expect(diary).toContain("<WelcomeVeil paused={lockState.locked || lockLeaving} onStart={startWelcome} onDone={endWelcome} />");
    expect(diary).toContain("<div inert={welcoming} className={`min-h-screen kiri-shell p-4 pb-20${inputGlow");
    expect(veil).toMatch(/if \(!paused\) onStart\(\);/);
    expect(veil).toMatch(/if \(paused\) return undefined;\s*const fade[^\n]*\s*const timer/);
    // ふわっと出る動きも、ロックが開くまで始めない
    expect(veil).toContain("paused ? ' kiri-welcome-paused' : ''");
  });
});

describe("Kiri の1日", () => {
  it("端末のバイオリズムも、その日の正午で数える", () => {
    expect(diary).toContain("calculateBiorhythm(birthDate, kiriDayNoon(now, timeZone), timeZone)");
  });
  it("真夜中を過ぎた記録の時刻に「翌」を付ける", () => {
    expect(diary).toMatch(/getHours\(\) < KIRI_DAY_START_HOUR \? `翌\$\{clock\}` : clock/);
  });
});

describe("夜の読み解き（案C）", () => {
  it("つらい記録では「明日」を見出しにしない", () => {
    expect(diary).toMatch(/function lastWordTitle\(result\) \{\s*if \(result\.support\) return 'いまのあなたへ';/);
    expect(diary).toContain("{lastWordTitle(result)}");
  });
  it("予言に読める見出し（エネルギー・アドバイス）を残さない", () => {
    expect(diary).not.toMatch(/Kiriが映す|Kiriからのアドバイス|直感から読み取った/);
  });
});
