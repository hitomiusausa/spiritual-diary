// 月の手紙の端末の保存（D-46 2-2）。キー spiritual-diary.letters.v1。画面の文言は置かない（kiriLetter.js 側）。
// 形: [{ month: "2026-10", content, createdAt }]（月の古い順）。最大 36 通・1 通 1,200 字・同じ月は 1 通。
// 読むときは readStoredData＋validLetter、書くときは assertDataWritable（壊れた原本がある間は上書きしない）。
// 保存の完了は、呼び出し側が flushStorageWrites({ keys: [LETTERS_STORAGE_KEY] }) を待ってから伝える。
import {
  MAX_LETTERS, assertDataWritable, clearDataIssue, getDataIssues, readStoredData, reportDataIssue, validLetter,
} from "./dataIntegrity";
import { LETTER_MAX_CHARS } from "./inputContract";

export const LETTERS_STORAGE_KEY = "spiritual-diary.letters.v1";
export { MAX_LETTERS };

const byMonth = (a, b) => (a.month < b.month ? -1 : a.month > b.month ? 1 : 0);

// 同じ月が重なっていたら、先にあった 1 通を表示に使う（端末に残ったものが正。書き直さない）。
function uniqueByMonth(letters) {
  const seen = new Set();
  return letters.filter((letter) => {
    if (seen.has(letter.month)) return false;
    seen.add(letter.month);
    return true;
  });
}

export function loadLetters(storage) {
  const letters = readStoredData(storage, LETTERS_STORAGE_KEY, {
    fallback: [], validate: validLetter, array: true, maxItems: MAX_LETTERS, keepLast: true,
  });
  const unique = uniqueByMonth(letters);
  // 同じ月が 2 通ある原本は壊れているとみなし、上書きを止める（黙って 1 通を捨てない）。
  if (unique.length !== letters.length) reportDataIssue(storage, LETTERS_STORAGE_KEY);
  return unique.sort(byMonth);
}

// 1 通を保存する。同じ月がもうあれば書かずにそのまま（added: false）。
// 37 通目になるときは、いちばん古い月から落とす（新しい手紙が最も古い月なら、その手紙が入らない＝added: false）。
export function saveLetter(storage, { month, content, createdAt = new Date().toISOString() } = {}) {
  const text = typeof content === "string" ? content.trim().slice(0, LETTER_MAX_CHARS) : "";
  const letter = { month, content: text, createdAt };
  if (!validLetter(letter)) throw new TypeError("invalid letter");
  const existing = loadLetters(storage);
  assertDataWritable(storage, LETTERS_STORAGE_KEY);
  if (existing.some((item) => item.month === letter.month)) return { letters: existing, added: false };
  const letters = [...existing, letter].sort(byMonth).slice(-MAX_LETTERS);
  const added = letters.includes(letter);
  if (!added) return { letters: existing, added: false };
  storage?.setItem(LETTERS_STORAGE_KEY, JSON.stringify(letters));
  return { letters, added: true };
}

export function clearLetters(storage) {
  storage?.removeItem(LETTERS_STORAGE_KEY);
  clearDataIssue(storage, LETTERS_STORAGE_KEY);
  return [];
}

// 「すべて削除」に辿り着けるか。読める手紙があるか、読めない原本が残っているとき。
export function hasStoredLetters(storage) {
  return loadLetters(storage).length > 0 || getDataIssues(storage).some(({ key }) => key === LETTERS_STORAGE_KEY);
}

// バックアップの取り込み: 端末に無い月だけ足す。端末の手紙は置きかえず、押し出しもしない（空き枠だけ）。
// 空き枠より多いときは新しい月から入れる。
export function planLetterMerge(existing, imported) {
  const have = new Set(existing.map((letter) => letter.month));
  const candidates = uniqueByMonth(imported).filter((letter) => !have.has(letter.month)).sort(byMonth).reverse();
  const capacity = Math.max(0, MAX_LETTERS - existing.length);
  const admitted = candidates.slice(0, capacity);
  return {
    letters: [...existing, ...admitted].sort(byMonth),
    lettersAdded: admitted.length,
    lettersSkipped: candidates.length - admitted.length,
  };
}
