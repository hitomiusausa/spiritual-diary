import { describe, it, expect, vi, afterEach } from "vitest";
import {
  createMemoryStore,
  createUpstashStore,
  redisConfigFromEnv,
  storeReadiness,
  getStoreSecret,
} from "../kiriStore";

const T0 = Date.UTC(2026, 9, 8, 3, 0, 0); // 2026-10-08 12:00 JST
const LONG_SECRET = "s".repeat(32);

function clock(start = T0) {
  let current = start;
  return {
    now: () => current,
    advance: (ms) => {
      current += ms;
    },
  };
}

describe("createMemoryStore", () => {
  it("incrは1から数え、期限が切れたら0から数え直す", async () => {
    const c = clock();
    const store = createMemoryStore({ now: c.now });
    expect(await store.incr("k", 60)).toBe(1);
    expect(await store.incr("k", 60)).toBe(2);
    c.advance(60_000);
    expect(await store.incr("k", 60)).toBe(1);
  });

  it("decr は1減らし、0 未満にしない。無いキー・期限切れは 0（D-46 Ruling 1）", async () => {
    const c = clock();
    const store = createMemoryStore({ now: c.now });
    expect(await store.decr("none")).toBe(0);
    await store.incr("k", 60);
    await store.incr("k", 60);
    expect(await store.decr("k")).toBe(1);
    expect(await store.decr("k")).toBe(0);
    expect(await store.decr("k")).toBe(0);
    expect(await store.incr("k", 60)).toBe(1);
    c.advance(60_000);
    expect(await store.decr("k")).toBe(0);
  });

  it("incrで期限は延びない（最初の書き込みから数える）", async () => {
    const c = clock();
    const store = createMemoryStore({ now: c.now });
    await store.incr("k", 60);
    c.advance(50_000);
    await store.incr("k", 60);
    c.advance(10_000);
    expect(await store.incr("k", 60)).toBe(1);
  });

  it("キー数が上限を超えたら古いキーを破棄する", async () => {
    const store = createMemoryStore({ maxKeys: 2, now: () => T0 });
    await store.incr("a", 60);
    await store.incr("b", 60);
    await store.incr("b", 60);
    await store.incr("c", 60); // a が押し出される
    expect(await store.incr("a", 60)).toBe(1);
    expect(await store.incr("c", 60)).toBe(2);
  });

  // S-03: 2000個の別々のレート制限キーで、日次の上限（kiri:q: / kiri:cu: / kiri:qi:）が0に戻らない。
  it("あふれたときはレート制限キー（kiri:rl:）から消し、日次の上限キーは残す", async () => {
    const store = createMemoryStore({ now: () => T0 });
    for (let i = 0; i < 30; i += 1) await store.incr("kiri:q:analyze:2026-10-08", 172_800);
    await store.incr("kiri:cu:user:2026-10-08", 172_800);
    await store.incr("kiri:qi:analyze:iphash:2026-10-08", 172_800);
    for (let i = 0; i < 2000; i += 1) await store.incr(`kiri:rl:analyze:ip${i}:1`, 120);
    expect(await store.incr("kiri:q:analyze:2026-10-08", 172_800)).toBe(31);
    expect(await store.incr("kiri:cu:user:2026-10-08", 172_800)).toBe(2);
    expect(await store.incr("kiri:qi:analyze:iphash:2026-10-08", 172_800)).toBe(2);
  });

  // 独立検収 P2-2: 日次キーで埋まっているとき、入れたばかりのキーや全体の上限（kiri:q:）を消さない。
  it("入れたばかりのキーと全体の上限キーは、あふれても消さない", async () => {
    const store = createMemoryStore({ maxKeys: 5, now: () => T0 });
    for (let i = 0; i < 3; i += 1) await store.incr("kiri:q:analyze:2026-10-08", 172_800);
    for (let i = 0; i < 60; i += 1) {
      await store.incr(`kiri:qi:analyze:ip${i}:2026-10-08`, 172_800);
      expect(await store.incr(`kiri:rl:analyze:ip${i}:1`, 120)).toBe(1);
      expect(await store.incr(`kiri:rl:analyze:ip${i}:1`, 120)).toBe(2);
    }
    expect(await store.incr("kiri:q:analyze:2026-10-08", 172_800)).toBe(4);
  });

  it("レート制限キーがなければ、いちばん古いキーを消す", async () => {
    const store = createMemoryStore({ maxKeys: 2, now: () => T0 });
    await store.incr("kiri:q:a", 60);
    await store.incr("kiri:q:b", 60);
    await store.incr("kiri:q:c", 60); // kiri:q:a が押し出される
    expect(await store.incr("kiri:q:a", 60)).toBe(1);
  });
});

// Upstash の Redis クライアントを模した偽物。multi().incr().expire().exec() だけ持つ。
function fakeRedis({ fail = false } = {}) {
  const calls = [];
  const data = new Map();
  const maybeFail = () => {
    if (fail) throw new Error("network down");
  };
  return {
    calls,
    data,
    async get(key) {
      calls.push(["get", key]);
      maybeFail();
      return data.has(key) ? data.get(key) : null;
    },
    async set(key, value, options) {
      calls.push(["set", key, value, options]);
      maybeFail();
      data.set(key, value);
      return "OK";
    },
    async decr(key) {
      calls.push(["decr", key]);
      maybeFail();
      const next = Number(data.get(key) || 0) - 1;
      data.set(key, String(next));
      return next;
    },
    async incr(key) {
      calls.push(["incr", key]);
      maybeFail();
      const next = Number(data.get(key) || 0) + 1;
      data.set(key, String(next));
      return next;
    },
    multi() {
      const ops = [];
      const pipe = {
        incr(key) {
          ops.push(["incr", key]);
          return pipe;
        },
        expire(key, seconds, option) {
          ops.push(["expire", key, seconds, option]);
          return pipe;
        },
        async exec() {
          calls.push(["multi", ops]);
          maybeFail();
          return ops.map(([op, key]) => {
            if (op === "incr") {
              const next = Number(data.get(key) || 0) + 1;
              data.set(key, String(next));
              return next;
            }
            return 1;
          });
        },
      };
      return pipe;
    },
  };
}

describe("createMemoryStore get/set", () => {
  it("setした値をgetで返し、期限が切れたらnullを返す", async () => {
    const c = clock();
    const store = createMemoryStore({ now: c.now });
    expect(await store.get("k")).toBeNull();
    await store.set("k", "v", 60);
    expect(await store.get("k")).toBe("v");
    c.advance(60_000);
    expect(await store.get("k")).toBeNull();
  });

  it("setは上書きでき、TTLも付け直す", async () => {
    const c = clock();
    const store = createMemoryStore({ now: c.now });
    await store.set("k", "a", 60);
    c.advance(50_000);
    await store.set("k", "b", 60);
    c.advance(50_000);
    expect(await store.get("k")).toBe("b");
  });

  it("incrのカウンタとは混ざらない", async () => {
    const store = createMemoryStore({ now: () => T0 });
    await store.incr("n", 60);
    expect(await store.get("n")).toBeNull();
    await store.set("n", "x", 60);
    expect(await store.incr("n", 60)).toBe(2);
  });

  it("キー数が上限を超えたら古い値を破棄する", async () => {
    const store = createMemoryStore({ maxKeys: 2, now: () => T0 });
    await store.set("a", "1", 60);
    await store.set("b", "2", 60);
    await store.set("c", "3", 60);
    expect(await store.get("a")).toBeNull();
    expect(await store.get("c")).toBe("3");
  });
});

describe("createUpstashStore", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("incrはMULTIでINCRとEXPIRE NXを同時に送る", async () => {
    const client = fakeRedis();
    const store = createUpstashStore({ client });
    expect(await store.incr("kiri:q:analyze:2026-10-08", 172800)).toBe(1);
    expect(await store.incr("kiri:q:analyze:2026-10-08", 172800)).toBe(2);
    expect(client.calls[0]).toEqual([
      "multi",
      [
        ["incr", "kiri:q:analyze:2026-10-08"],
        ["expire", "kiri:q:analyze:2026-10-08", 172800, "NX"],
      ],
    ]);
  });

  it("障害時、incrはメモリへ降格して制限を効かせ続ける", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const store = createUpstashStore({ client: fakeRedis({ fail: true }), fallback: createMemoryStore({ now: () => T0 }) });
    expect(await store.incr("kiri:rl:chat:abc:1", 120)).toBe(1);
    expect(await store.incr("kiri:rl:chat:abc:1", 120)).toBe(2);
    expect(await store.incr("kiri:rl:chat:abc:1", 120)).toBe(3);
    expect(warn).toHaveBeenCalled();
    // 警告にキー（IP由来の値）や例外の本文を含めない
    for (const args of warn.mock.calls) {
      const line = args.map(String).join(" ");
      expect(line).not.toContain("abc");
      expect(line).not.toContain("network down");
    }
  });


  it("decr は1減らす。負になったら incr で 0 に戻す（D-46 Ruling 1）", async () => {
    const client = fakeRedis();
    const store = createUpstashStore({ client });
    await store.incr("kiri:cm:letter:h:2026-10", 100);
    await store.incr("kiri:cm:letter:h:2026-10", 100);
    expect(await store.decr("kiri:cm:letter:h:2026-10")).toBe(1);
    expect(await store.decr("kiri:cm:letter:h:2026-10")).toBe(0);
    expect(await store.decr("kiri:cm:letter:h:2026-10")).toBe(0);
    expect(client.data.get("kiri:cm:letter:h:2026-10")).toBe("0");
    expect(await store.decr("kiri:cm:letter:none")).toBe(0);
    expect(client.data.get("kiri:cm:letter:none")).toBe("0");
  });

  it("障害時、decr はメモリへ降格し、例外を投げない（ログにキーも本文も出さない）", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const fallback = createMemoryStore({ now: () => T0 });
    await fallback.incr("kiri:cm:letter:secretkey:2026-10", 100);
    await fallback.incr("kiri:cm:letter:secretkey:2026-10", 100);
    const store = createUpstashStore({ client: fakeRedis({ fail: true }), fallback });
    expect(await store.decr("kiri:cm:letter:secretkey:2026-10")).toBe(1);
    expect(warn).toHaveBeenCalled();
    for (const args of warn.mock.calls) {
      const line = args.map(String).join(" ");
      expect(line).not.toContain("secretkey");
      expect(line).not.toContain("network down");
    }
  });

  it("get/setはGETとSET EXで送る", async () => {
    const client = fakeRedis();
    const store = createUpstashStore({ client });
    expect(await store.get("kiri:ent:x")).toBeNull();
    await store.set("kiri:ent:x", '{"a":1}', 600);
    expect(await store.get("kiri:ent:x")).toBe('{"a":1}');
    expect(client.calls).toContainEqual(["set", "kiri:ent:x", '{"a":1}', { ex: 600 }]);
  });

  it("障害時、get/setもメモリへ降格する（ログに値もキーも出さない）", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const store = createUpstashStore({ client: fakeRedis({ fail: true }), fallback: createMemoryStore({ now: () => T0 }) });
    await store.set("kiri:ent:secretkey", "secretvalue", 600);
    expect(await store.get("kiri:ent:secretkey")).toBe("secretvalue");
    expect(warn).toHaveBeenCalled();
    for (const args of warn.mock.calls) {
      const line = args.map(String).join(" ");
      expect(line).not.toContain("secretkey");
      expect(line).not.toContain("secretvalue");
      expect(line).not.toContain("network down");
    }
  });
});

describe("redisConfigFromEnv", () => {
  it("UPSTASH_REDIS_REST_* を優先し、なければ KV_REST_API_* を使う", () => {
    expect(redisConfigFromEnv({
      UPSTASH_REDIS_REST_URL: "https://u.example",
      UPSTASH_REDIS_REST_TOKEN: "ut",
      KV_REST_API_URL: "https://kv.example",
      KV_REST_API_TOKEN: "kt",
    })).toEqual({ url: "https://u.example", token: "ut" });
    expect(redisConfigFromEnv({ KV_REST_API_URL: "https://kv.example", KV_REST_API_TOKEN: "kt" }))
      .toEqual({ url: "https://kv.example", token: "kt" });
  });

  it("URLかトークンが欠けていればnull", () => {
    expect(redisConfigFromEnv({})).toBeNull();
    expect(redisConfigFromEnv({ UPSTASH_REDIS_REST_URL: "https://u.example" })).toBeNull();
  });
});

describe("storeReadiness", () => {
  const configured = {
    UPSTASH_REDIS_REST_URL: "https://u.example",
    UPSTASH_REDIS_REST_TOKEN: "ut",
    KIRI_STORE_SECRET: LONG_SECRET,
  };

  it.each(["production", "preview"])("%s ではRedisと秘密鍵が揃っていればready", (vercelEnv) => {
    expect(storeReadiness({ ...configured, VERCEL_ENV: vercelEnv }).ready).toBe(true);
  });

  it.each(["production", "preview"])("%s ではRedis未設定ならnot ready", (vercelEnv) => {
    expect(storeReadiness({ KIRI_STORE_SECRET: LONG_SECRET, VERCEL_ENV: vercelEnv }).ready).toBe(false);
  });

  it.each(["production", "preview"])("%s では秘密鍵が未設定・32文字未満ならnot ready", (vercelEnv) => {
    const { KIRI_STORE_SECRET: _omit, ...withoutSecret } = configured;
    expect(storeReadiness({ ...withoutSecret, VERCEL_ENV: vercelEnv }).ready).toBe(false);
    expect(storeReadiness({ ...configured, KIRI_STORE_SECRET: "s".repeat(31), VERCEL_ENV: vercelEnv }).ready).toBe(false);
  });

  it.each(["production", "preview"])("KIRI_DEPLOY_ENV=%s（Cloudflare）でもRedisか秘密鍵が欠ければnot ready", (deployEnv) => {
    expect(storeReadiness({ ...configured, KIRI_DEPLOY_ENV: deployEnv }).ready).toBe(true);
    expect(storeReadiness({ KIRI_STORE_SECRET: LONG_SECRET, KIRI_DEPLOY_ENV: deployEnv }).ready).toBe(false);
    const { KIRI_STORE_SECRET: _omit, ...withoutSecret } = configured;
    expect(storeReadiness({ ...withoutSecret, KIRI_DEPLOY_ENV: deployEnv }).ready).toBe(false);
    expect(storeReadiness({ ...configured, KIRI_STORE_SECRET: "s".repeat(31), KIRI_DEPLOY_ENV: deployEnv }).ready).toBe(false);
  });

  it("KIRI_DEPLOY_ENV が development でも VERCEL_ENV=production なら保護を外さない", () => {
    expect(storeReadiness({ KIRI_DEPLOY_ENV: "development", VERCEL_ENV: "production" }).ready).toBe(false);
  });

  it("KIRI_DEPLOY_ENV=development や未設定では、何もなくてもready", () => {
    expect(storeReadiness({ KIRI_DEPLOY_ENV: "development" }).ready).toBe(true);
  });

  it("development や VERCEL_ENV 未設定では、何もなくてもready（メモリ実装）", () => {
    expect(storeReadiness({ VERCEL_ENV: "development" }).ready).toBe(true);
    expect(storeReadiness({}).ready).toBe(true);
  });
});

describe("getStoreSecret", () => {
  it("32文字以上の KIRI_STORE_SECRET があればそれを使う", () => {
    expect(getStoreSecret({ KIRI_STORE_SECRET: LONG_SECRET })).toBe(LONG_SECRET);
  });

  it("未設定なら、プロセス内で一定のランダム値を返す", () => {
    const a = getStoreSecret({});
    expect(a.length).toBeGreaterThanOrEqual(32);
    expect(getStoreSecret({})).toBe(a);
  });
});
