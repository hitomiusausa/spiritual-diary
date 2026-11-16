// 審査員向けの見本バックアップを書き出す（D-47・設計書 60 B-5）。中身はすべて架空。
//   node scripts/make-review-demo-backup.mjs [YYYY-MM] [出力先]
//   既定の月は実行した日の先月（審査の日に「過ぎた月」になるように、提出の直前に作る）。
//   既定の出力先は今いるフォルダの kiri-review-demo-YYYY-MM.json。App Review の添付（Attachment）で渡す。
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { buildReviewDemoBackup, demoMonth } from "./lib/reviewDemo.mjs";

const target = demoMonth(process.argv[2]);
const key = `${target.year}-${String(target.month).padStart(2, "0")}`;
const out = resolve(process.argv[3] ?? `kiri-review-demo-${key}.json`);
writeFileSync(out, `${JSON.stringify(buildReviewDemoBackup(target), null, 2)}\n`);
console.log(`[review-demo] ${key} の見本バックアップ（架空の記録 6 日分・会話 2 日分）: ${out}`);
