import { describe, it, expect, beforeEach } from "vitest";
import {
  BACKUP_SCHEMA_VERSION,
  buildBackup,
  parseBackup,
  mergeHistories,
  applyBackup,
} from "../backup";
import { HISTORY_STORAGE_KEY, PROFILE_STORAGE_KEY, MAX_HISTORY_ITEMS } from "../history";
import { CHAT_HISTORY_STORAGE_KEY } from "../chatHistory";
import { LETTERS_STORAGE_KEY } from "../letterStore";

function memoryStorage(initial = {}) {
  const store = new Map(Object.entries(initial));
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key),
  };
}

const record = (id, createdAt) => ({
  id,
  createdAt,
  userProfile: { birthDate: "1999-06-07" },
  entry: { event: `event-${id}` },
  result: { deepMessage: "m" },
});

describe("buildBackup", () => {
  it("3キーの内容とスキーマバージョンを含む", () => {
    const storage = memoryStorage({
      [HISTORY_STORAGE_KEY]: JSON.stringify([record("a", "2026-07-01T00:00:00.000Z")]),
      [PROFILE_STORAGE_KEY]: JSON.stringify({ nickname: "うさ", birthDate: "1999-06-07", birthTime: "", gender: "" }),
      [CHAT_HISTORY_STORAGE_KEY]: JSON.stringify([{ role: "user", content: "こんにちは" }]),
    });
    const backup = buildBackup(storage);
    expect(backup.app).toBe("spiritual-diary");
    expect(backup.schemaVersion).toBe(BACKUP_SCHEMA_VERSION);
    expect(typeof backup.exportedAt).toBe("string");
    expect(backup.history).toHaveLength(1);
    expect(backup.profile?.nickname).toBe("うさ");
    expect(backup.chat).toHaveLength(1);
  });

  it("データがなくても空の形で成立する", () => {
    const backup = buildBackup(memoryStorage());
    expect(backup.history).toEqual([]);
    expect(backup.profile).toBeNull();
    expect(backup.chat).toEqual([]);
  });
});

describe("parseBackup", () => {
  it("buildBackupの出力を受け入れる(往復)", () => {
    const storage = memoryStorage({
      [HISTORY_STORAGE_KEY]: JSON.stringify([record("a", "2026-07-01T00:00:00.000Z")]),
    });
    const parsed = parseBackup(JSON.stringify(buildBackup(storage)));
    expect(parsed.history).toHaveLength(1);
  });

  it("JSONでない入力を拒否する", () => {
    expect(() => parseBackup("not json")).toThrow();
  });

  it("他アプリ・バージョン不明のJSONを拒否する", () => {
    expect(() => parseBackup(JSON.stringify({ app: "other", schemaVersion: 1 }))).toThrow();
    expect(() => parseBackup(JSON.stringify({ app: "spiritual-diary", schemaVersion: 999 }))).toThrow();
  });

  it("壊れた履歴はファイル全体を変更前に拒否する", () => {
    expect(() => parseBackup(JSON.stringify({
      app: "spiritual-diary",
      schemaVersion: 1,
      history: [record("a", "2026-07-01T00:00:00.000Z"), { createdAt: "x" }, null],
      profile: null,
      chat: [],
    }))).toThrow();
  });
});

describe("mergeHistories", () => {
  it("idで重複排除し、既存を優先する", () => {
    const existing = [{ ...record("a", "2026-07-02T00:00:00.000Z"), entry: { event: "existing" } }];
    const imported = [{ ...record("a", "2026-07-02T00:00:00.000Z"), entry: { event: "imported" } }, record("b", "2026-07-01T00:00:00.000Z")];
    const merged = mergeHistories(existing, imported);
    expect(merged).toHaveLength(2);
    expect(merged.find((item) => item.id === "a").entry.event).toBe("existing");
  });

  it("createdAt降順に並べ、上限で切る", () => {
    // 既存と取り込みを合わせると上限を20件こえる。取り込みのほうが古い日付
    const day = (offset) => new Date(Date.UTC(2026, 10, 1) - offset * 86400000).toISOString();
    const existing = Array.from({ length: MAX_HISTORY_ITEMS - 10 }, (_, i) => record(`e${i}`, day(i)));
    const imported = Array.from({ length: 30 }, (_, i) => record(`i${i}`, day(MAX_HISTORY_ITEMS + i)));
    const merged = mergeHistories(existing, imported);
    expect(merged).toHaveLength(MAX_HISTORY_ITEMS);
    expect(merged[0].createdAt >= merged[1].createdAt).toBe(true);
    // 既存は必ず残る(古いインポート分から切られる)
    expect(merged.filter((item) => item.id.startsWith("e"))).toHaveLength(MAX_HISTORY_ITEMS - 10);
  });
});

describe("applyBackup", () => {
  let storage;
  beforeEach(() => {
    storage = memoryStorage();
  });

  it("履歴をマージして保存し、件数を返す", () => {
    storage.setItem(HISTORY_STORAGE_KEY, JSON.stringify([record("a", "2026-07-02T00:00:00.000Z")]));
    const summary = applyBackup(storage, {
      history: [record("a", "2026-07-02T00:00:00.000Z"), record("b", "2026-07-01T00:00:00.000Z")],
      profile: null,
      chat: [],
    });
    expect(summary.historyAdded).toBe(1);
    expect(JSON.parse(storage.getItem(HISTORY_STORAGE_KEY))).toHaveLength(2);
  });

  it("既存プロフィールを上書きしない", () => {
    storage.setItem(PROFILE_STORAGE_KEY, JSON.stringify({ nickname: "既存", birthDate: "1999-06-07", birthTime: "", gender: "" }));
    const summary = applyBackup(storage, {
      history: [],
      profile: { nickname: "インポート", birthDate: "2000-01-01", birthTime: "", gender: "" },
      chat: [],
    });
    expect(summary.profileApplied).toBe(false);
    expect(JSON.parse(storage.getItem(PROFILE_STORAGE_KEY)).nickname).toBe("既存");
  });

  it("プロフィール未設定なら取り込む", () => {
    const summary = applyBackup(storage, {
      history: [],
      profile: { nickname: "インポート", birthDate: "2000-01-01", birthTime: "", gender: "" },
      chat: [],
    });
    expect(summary.profileApplied).toBe(true);
    expect(JSON.parse(storage.getItem(PROFILE_STORAGE_KEY)).nickname).toBe("インポート");
  });

  it("空プロフィール(birthDateなし)は実データ扱いせず上書きする", () => {
    // UIが初回マウントで空プロフィールを自動保存するため
    storage.setItem(PROFILE_STORAGE_KEY, JSON.stringify({ nickname: "", birthDate: "", birthTime: "", gender: "" }));
    const summary = applyBackup(storage, {
      history: [],
      profile: { nickname: "インポート", birthDate: "2000-01-01", birthTime: "", gender: "" },
      chat: [],
    });
    expect(summary.profileApplied).toBe(true);
    expect(JSON.parse(storage.getItem(PROFILE_STORAGE_KEY)).birthDate).toBe("2000-01-01");
  });

  it("チャットは現在の履歴が空のときだけ復元する", () => {
    const imported = [{ role: "user", content: "restore me" }];
    const first = applyBackup(storage, { history: [], profile: null, chat: imported });
    expect(first.chatRestored).toBe(true);
    expect(JSON.parse(storage.getItem(CHAT_HISTORY_STORAGE_KEY))).toHaveLength(1);

    storage.setItem(CHAT_HISTORY_STORAGE_KEY, JSON.stringify([{ role: "user", content: "current" }]));
    const second = applyBackup(storage, { history: [], profile: null, chat: [{ role: "user", content: "other" }] });
    expect(second.chatRestored).toBe(false);
    expect(JSON.parse(storage.getItem(CHAT_HISTORY_STORAGE_KEY))[0].content).toBe("current");
  });
});

// 月の手紙（D-46）。手紙の無い古いバックアップはそのまま読む。取り込みは端末に無い月だけ足す。
describe("月の手紙のバックアップ", () => {
  const letter = (month, content = `${month}の手紙`) => ({ month, content, createdAt: "2026-11-02T00:00:00.000Z" });
  const oldBackup = (extra = {}) => JSON.stringify({
    app: "spiritual-diary", schemaVersion: BACKUP_SCHEMA_VERSION, exportedAt: "2026-10-01T00:00:00.000Z",
    profile: null, history: [record("a", "2026-07-01T00:00:00.000Z")], chat: [], ...extra,
  });

  it("書き出しに letters が入る（無ければ空の配列）", () => {
    expect(buildBackup(memoryStorage()).letters).toEqual([]);
    const storage = memoryStorage({ [LETTERS_STORAGE_KEY]: JSON.stringify([letter("2026-10")]) });
    expect(buildBackup(storage).letters).toEqual([letter("2026-10")]);
  });

  it("手紙の無い古いバックアップがそのまま読め、取り込める", () => {
    const parsed = parseBackup(oldBackup());
    expect(parsed.letters).toEqual([]);
    const storage = memoryStorage({ [LETTERS_STORAGE_KEY]: JSON.stringify([letter("2026-10")]) });
    const summary = applyBackup(storage, parsed);
    expect(summary.historyAdded).toBe(1);
    expect(summary.lettersAdded).toBe(0);
    expect(JSON.parse(storage.getItem(LETTERS_STORAGE_KEY))).toEqual([letter("2026-10")]);
  });

  it("書き出し→取り込みで、端末にある月は上書きされず、無い月だけ足される", () => {
    const source = memoryStorage({ [LETTERS_STORAGE_KEY]: JSON.stringify([letter("2026-09", "ファイルの9月"), letter("2026-10", "ファイルの10月")]) });
    const parsed = parseBackup(JSON.stringify(buildBackup(source)));
    const target = memoryStorage({ [LETTERS_STORAGE_KEY]: JSON.stringify([letter("2026-10", "端末の10月")]) });
    const summary = applyBackup(target, parsed);
    expect(summary.lettersAdded).toBe(1);
    expect(JSON.parse(target.getItem(LETTERS_STORAGE_KEY)).map((l) => [l.month, l.content])).toEqual([
      ["2026-09", "ファイルの9月"], ["2026-10", "端末の10月"],
    ]);
  });

  it("足す月が無ければ書かない", () => {
    const raw = JSON.stringify([letter("2026-10", "端末")]);
    const target = memoryStorage({ [LETTERS_STORAGE_KEY]: raw });
    applyBackup(target, parseBackup(oldBackup({ letters: [letter("2026-10", "ファイル")] })));
    expect(target.getItem(LETTERS_STORAGE_KEY)).toBe(raw);
  });

  it.each([
    ["配列でない", { month: "2026-10" }],
    ["1 通だけ壊れている", [letter("2026-09"), { month: "2026-10", content: 3, createdAt: "2026-11-02T00:00:00.000Z" }]],
    ["月の形が違う", [letter("2026-1")]],
    ["1,200 字を超える", [letter("2026-10", "あ".repeat(1201))]],
    ["同じ月が 2 通", [letter("2026-10"), letter("2026-10")]],
    ["37 通", Array.from({ length: 37 }, (_, i) => letter(`${2020 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, "0")}`))],
    ["createdAt が読めない", [{ month: "2026-10", content: "手紙", createdAt: "いつか" }]],
  ])("ファイルの letters だけが壊れている（%s）ときは、日記は取り込み、手紙は足さずに知らせる（Ruling 18）", (_, letters) => {
    const parsed = parseBackup(oldBackup({ letters }));
    expect(parsed.letters).toEqual([]);
    expect(parsed.lettersInvalid).toBe(true);
    const existing = JSON.stringify([letter("2026-08", "端末の8月")]);
    const storage = memoryStorage({ [LETTERS_STORAGE_KEY]: existing });
    const summary = applyBackup(storage, parsed);
    expect(summary.historyAdded).toBe(1);
    expect(JSON.parse(storage.getItem(HISTORY_STORAGE_KEY)).map((item) => item.id)).toEqual(["a"]);
    expect(summary).toMatchObject({ lettersAdded: 0, lettersNotImported: true, lettersFileInvalid: true });
    expect(storage.getItem(LETTERS_STORAGE_KEY)).toBe(existing);
    // parse を通さずに渡しても同じ（取り込みの前に確かめ直す）
    const direct = memoryStorage();
    const directSummary = applyBackup(direct, { history: [record("z", "2026-07-01T00:00:00.000Z")], profile: null, chat: [], letters });
    expect(directSummary).toMatchObject({ historyAdded: 1, lettersAdded: 0, lettersNotImported: true });
    expect(direct.getItem(LETTERS_STORAGE_KEY)).toBeNull();
  });

  it("手紙が壊れていても、日記・基本情報・会話の検証は今までどおり全体を止める（Ruling 18）", () => {
    expect(() => parseBackup(oldBackup({ letters: "x", history: "x" }))).toThrow();
    expect(() => parseBackup(oldBackup({ letters: "x", chat: "x" }))).toThrow();
  });

  // 手紙の原本が壊れても、日記のバックアップは動かす（R-P2-7・Ruling 14）。失敗と破損原本は隠さない。
  it("端末の手紙の原本だけ壊れているとき、取り込みで日記は足し、手紙は足さない（壊れた原本の上に書かない）", () => {
    const storage = memoryStorage({ [LETTERS_STORAGE_KEY]: "{壊れた" });
    const summary = applyBackup(storage, parseBackup(oldBackup({ letters: [letter("2026-10")] })));
    expect(summary.historyAdded).toBe(1);
    expect(JSON.parse(storage.getItem(HISTORY_STORAGE_KEY))).toHaveLength(1);
    expect(summary.lettersAdded).toBe(0);
    expect(summary.lettersNotImported).toBe(true);
    expect(storage.getItem(LETTERS_STORAGE_KEY)).toBe("{壊れた");
  });

  it("端末の手紙の原本だけ壊れているとき、ふつうの書き出しは通り、日記は全部入る。手紙は目印と読めない原本を添える", () => {
    const storage = memoryStorage({
      [LETTERS_STORAGE_KEY]: "{壊れた",
      [HISTORY_STORAGE_KEY]: JSON.stringify([record("a", "2026-07-01T00:00:00.000Z"), record("b", "2026-07-02T00:00:00.000Z")]),
    });
    const backup = buildBackup(storage);
    expect(backup.history.map((item) => item.id).sort()).toEqual(["a", "b"]);
    expect(backup).not.toHaveProperty("letters");
    expect(backup.lettersUnreadable).toBe(true);
    expect(backup.unreadableLetters).toBe("{壊れた");
    // 読み込みは読めない原本を取り込まない
    const parsed = parseBackup(JSON.stringify(backup));
    expect(parsed.letters).toEqual([]);
    expect(parsed).not.toHaveProperty("unreadableLetters");
  });

  it("日記・基本情報・会話のどれかが壊れているときは、今までどおり書き出しも取り込みも止める", () => {
    for (const key of [HISTORY_STORAGE_KEY, PROFILE_STORAGE_KEY, CHAT_HISTORY_STORAGE_KEY]) {
      const storage = memoryStorage({ [key]: "{壊れた" });
      expect(() => buildBackup(storage)).toThrow();
      expect(() => applyBackup(storage, parseBackup(oldBackup({ letters: [letter("2026-10")] })))).toThrow();
      expect(storage.getItem(key)).toBe("{壊れた");
      expect(storage.getItem(LETTERS_STORAGE_KEY)).toBeNull();
    }
  });

  it("手紙が正常なときの結果は今までと同じ（lettersNotImported は false）", () => {
    const storage = memoryStorage({ [LETTERS_STORAGE_KEY]: JSON.stringify([letter("2026-09")]) });
    expect(buildBackup(storage).letters).toEqual([letter("2026-09")]);
    expect(buildBackup(storage)).not.toHaveProperty("lettersUnreadable");
    const summary = applyBackup(storage, parseBackup(oldBackup({ letters: [letter("2026-10")] })));
    expect(summary).toMatchObject({ lettersAdded: 1, lettersSkipped: 0, lettersNotImported: false, lettersFileInvalid: false });
    expect(parseBackup(oldBackup({ letters: [letter("2026-10")] }))).not.toHaveProperty("lettersInvalid");
  });
});
