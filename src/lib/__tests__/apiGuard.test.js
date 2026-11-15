import { describe, it, expect, vi, afterEach } from "vitest";
import { createRateLimiter, createDailyQuota, createUserDailyQuota, createUserMonthlyQuota, createIpDailyQuota, LETTER_USER_MONTHLY_LIMIT_DEFAULT, LETTER_USER_MONTHLY_ATTEMPT_LIMIT, promisedLimit, USER_DAILY_LIMIT_DEFAULT, clientKeyFromHeaders, ipLimitKey, rateLimitPerMin, IP_DAILY_LIMIT_ANALYZE_DEFAULT } from "../apiGuard";
import { createMemoryStore } from "../kiriStore";

const T0 = Date.UTC(2026, 6, 28, 3, 0, 0); // 2026-07-28 12:00 JST（分の境界ちょうど）
const fakeHash = (ip) => `h(${ip})`;

// incr の呼び出しを記録する偽ストア。中身はメモリ実装に任せる。
function recordingStore(now = () => T0) {
  const inner = createMemoryStore({ now });
  const calls = [];
  return {
    calls,
    incr: (key, ttl) => {
      calls.push([key, ttl]);
      return inner.incr(key, ttl);
    },
    decr: (key) => {
      calls.push([key, "decr"]);
      return inner.decr(key);
    },
  };
}

function limiterWith(max, store = recordingStore()) {
  return createRateLimiter({ route: "analyze", windowMs: 60_000, max, store, hashKey: fakeHash });
}

describe("createRateLimiter", () => {
  it("上限までは許可し、超えたら拒否する", async () => {
    const limiter = limiterWith(3);
    expect((await limiter.check("ip-a", T0)).allowed).toBe(true);
    expect((await limiter.check("ip-a", T0)).allowed).toBe(true);
    expect((await limiter.check("ip-a", T0)).allowed).toBe(true);
    expect((await limiter.check("ip-a", T0)).allowed).toBe(false);
  });

  it("拒否時に窓の終わりまでのretryAfterSecondsを返す", async () => {
    const limiter = limiterWith(1);
    await limiter.check("ip-a", T0);
    const denied = await limiter.check("ip-a", T0 + 10_000);
    expect(denied.allowed).toBe(false);
    expect(denied.retryAfterSeconds).toBe(50);
  });

  it("窓が変わるとカウントが回復する", async () => {
    const limiter = limiterWith(1);
    expect((await limiter.check("ip-a", T0)).allowed).toBe(true);
    expect((await limiter.check("ip-a", T0 + 30_000)).allowed).toBe(false);
    expect((await limiter.check("ip-a", T0 + 61_000)).allowed).toBe(true);
  });

  it("キーごとに独立してカウントする", async () => {
    const limiter = limiterWith(1);
    expect((await limiter.check("ip-a", T0)).allowed).toBe(true);
    expect((await limiter.check("ip-b", T0)).allowed).toBe(true);
    expect((await limiter.check("ip-a", T0)).allowed).toBe(false);
  });

  it("ストアのキーはIPのハッシュと分窓番号で、IPの平文を含まない", async () => {
    const store = recordingStore();
    const limiter = createRateLimiter({ route: "chat", windowMs: 60_000, max: 5, store, hashKey: fakeHash });
    await limiter.check("203.0.113.5", T0 + 5_000);
    const [key, ttl] = store.calls[0];
    expect(key).toBe(`kiri:rl:chat:h(203.0.113.5):${Math.floor(T0 / 60_000)}`);
    expect(ttl).toBeGreaterThanOrEqual(60);
    expect(ttl).toBeLessThanOrEqual(120);
  });

  it("既定のハッシュ関数ではIPの平文がキーに残らない", async () => {
    const store = recordingStore();
    const limiter = createRateLimiter({ route: "chat", windowMs: 60_000, max: 5, store });
    await limiter.check("203.0.113.5", T0);
    expect(store.calls[0][0]).not.toContain("203.0.113.5");
  });
});

describe("createDailyQuota", () => {
  it("上限まで消費でき、超えたら拒否する", async () => {
    const quota = createDailyQuota({ route: "analyze", limit: 2, store: recordingStore() });
    expect((await quota.consume(T0)).allowed).toBe(true);
    expect((await quota.consume(T0)).allowed).toBe(true);
    const denied = await quota.consume(T0);
    expect(denied.allowed).toBe(false);
    expect(denied.used).toBe(2);
    expect(denied.limit).toBe(2);
  });

  it("JSTの日付ごとのキーに2日のTTLで数える", async () => {
    const store = recordingStore();
    const quota = createDailyQuota({ route: "chat", limit: 5, store });
    await quota.consume(T0);
    expect(store.calls[0]).toEqual(["kiri:q:chat:2026-07-28", 172_800]);
  });

  it("JSTの日付が変わるとリセットされる", async () => {
    const quota = createDailyQuota({ route: "analyze", limit: 1, store: recordingStore() });
    expect((await quota.consume(T0)).allowed).toBe(true);
    expect((await quota.consume(T0)).allowed).toBe(false);
    // 2026-07-28 23:30 JST → まだ同日
    const sameDay = Date.UTC(2026, 6, 28, 14, 30, 0);
    expect((await quota.consume(sameDay)).allowed).toBe(false);
    // 2026-07-29 00:30 JST → 翌日
    const nextDay = Date.UTC(2026, 6, 28, 15, 30, 0);
    expect((await quota.consume(nextDay)).allowed).toBe(true);
  });

});

describe("ipLimitKey（S-04: IPv6 は /64 にまとめる）", () => {
  it("同じ /64 のアドレスは同じキーになる", () => {
    expect(ipLimitKey("2001:db8:1:2:aaaa::1")).toBe(ipLimitKey("2001:db8:1:2:bbbb:cccc:dddd:eeee"));
    expect(ipLimitKey("2001:0db8:0001:0002::5")).toBe(ipLimitKey("2001:db8:1:2:ffff:ffff:ffff:ffff"));
    expect(ipLimitKey("2001:db8:1:2::1")).toBe("2001:db8:1:2::/64");
  });

  it("別の /64 は別のキーになる", () => {
    expect(ipLimitKey("2001:db8:1:2::1")).not.toBe(ipLimitKey("2001:db8:1:3::1"));
  });

  it("省略形（::）・大文字・ゾーンIDも扱える", () => {
    expect(ipLimitKey("::1")).toBe("0:0:0:0::/64");
    expect(ipLimitKey("2001:DB8::")).toBe("2001:db8:0:0::/64");
    expect(ipLimitKey("fe80::1%eth0")).toBe("fe80:0:0:0::/64");
  });

  it("IPv4 と IPv4 射影アドレスは IPv4 のまま", () => {
    expect(ipLimitKey("203.0.113.5")).toBe("203.0.113.5");
    expect(ipLimitKey("::ffff:203.0.113.5")).toBe("203.0.113.5");
  });

  it("形式がわからないものは元の文字列のまま", () => {
    for (const raw of ["unknown", "1:2:3", "1::2::3", "2001:db8:zz::1", "1:2:3:4:5:6:7:8:9"]) {
      expect(ipLimitKey(raw)).toBe(raw);
    }
  });

  it("レート制限は同じ /64 の別アドレスを同じ人として数える", async () => {
    const limiter = limiterWith(1);
    expect((await limiter.check("2001:db8:1:2::1", T0)).allowed).toBe(true);
    expect((await limiter.check("2001:db8:1:2::2", T0)).allowed).toBe(false);
    expect((await limiter.check("2001:db8:1:3::1", T0)).allowed).toBe(true);
  });
});

describe("createIpDailyQuota（S-01: IP ごとの1日の上限）", () => {
  it("既定は1日10回", () => {
    expect(IP_DAILY_LIMIT_ANALYZE_DEFAULT).toBe(10);
  });

  it("IP ごとに数え、上限を超えたら拒否する。別の IP には影響しない", async () => {
    const quota = createIpDailyQuota({ route: "analyze", limit: 2, store: recordingStore(), hashKey: fakeHash });
    expect((await quota.consume("203.0.113.1", T0)).allowed).toBe(true);
    expect((await quota.consume("203.0.113.1", T0)).allowed).toBe(true);
    expect((await quota.consume("203.0.113.1", T0)).allowed).toBe(false);
    expect((await quota.consume("203.0.113.2", T0)).allowed).toBe(true);
  });

  it("キーは kiri:qi:{route}:{IPハッシュ}:{JST日付}、TTL は2日。IPv6 は /64 でまとめる", async () => {
    const store = recordingStore();
    const quota = createIpDailyQuota({ route: "analyze", limit: 5, store, hashKey: fakeHash });
    await quota.consume("2001:db8:1:2::9", T0);
    expect(store.calls[0]).toEqual(["kiri:qi:analyze:h(2001:db8:1:2::/64):2026-07-28", 172_800]);
  });

  it("既定のハッシュ関数ではIPの平文がキーに残らない", async () => {
    const store = recordingStore();
    const quota = createIpDailyQuota({ route: "analyze", limit: 5, store });
    await quota.consume("203.0.113.77", T0);
    expect(store.calls[0][0]).not.toContain("203.0.113.77");
  });

  it("limit が関数なら呼び出しごとに評価する", async () => {
    let max = 1;
    const quota = createIpDailyQuota({ route: "analyze", limit: () => max, store: recordingStore(), hashKey: fakeHash });
    expect((await quota.consume("a", T0)).allowed).toBe(true);
    expect((await quota.consume("a", T0)).allowed).toBe(false);
    max = 5;
    expect((await quota.consume("a", T0)).allowed).toBe(true);
  });
});

describe("createUserDailyQuota", () => {
  it("購読者ごとに数え、上限を超えたら拒否する。他の購読者には影響しない", async () => {
    const quota = createUserDailyQuota({ limit: 2, store: recordingStore() });
    expect((await quota.consume("u1", T0)).allowed).toBe(true);
    expect((await quota.consume("u1", T0)).allowed).toBe(true);
    const denied = await quota.consume("u1", T0);
    expect(denied).toEqual({ allowed: false, used: 2, limit: 2 });
    expect((await quota.consume("u2", T0)).allowed).toBe(true);
  });

  it("キーは kiri:cu:{hash}:{JST日付}、TTL は2日", async () => {
    const store = recordingStore();
    await createUserDailyQuota({ limit: 5, store }).consume("abc", T0);
    expect(store.calls[0]).toEqual(["kiri:cu:abc:2026-07-28", 172_800]);
  });

  it("limit が関数なら呼び出しごとに評価する", async () => {
    let limit = 1;
    const quota = createUserDailyQuota({ limit: () => limit, store: recordingStore() });
    expect((await quota.consume("u", T0)).allowed).toBe(true);
    expect((await quota.consume("u", T0)).allowed).toBe(false);
    limit = 5;
    expect((await quota.consume("u", T0)).allowed).toBe(true);
  });
});

describe("clientKeyFromHeaders", () => {
  const headersOf = (obj) => new Headers(obj);
  const CLOUDFLARE = {}; // Cloudflare Workers には VERCEL / VERCEL_ENV が無い
  const allHeaders = {
    "cf-connecting-ip": "192.0.2.44",
    "x-real-ip": "198.51.100.7",
    "x-forwarded-for": "203.0.113.5, 10.0.0.1",
  };

  describe("Cloudflare（Vercel の環境変数なし）", () => {
    it("cf-connecting-ipを最優先する", () => {
      expect(clientKeyFromHeaders(headersOf(allHeaders), CLOUDFLARE)).toBe("192.0.2.44");
    });

    it("cf-connecting-ipが空白だけなら次の候補を使う", () => {
      const headers = headersOf({ "cf-connecting-ip": "  ", "x-real-ip": "198.51.100.7" });
      expect(clientKeyFromHeaders(headers, CLOUDFLARE)).toBe("198.51.100.7");
    });

    it("cf-connecting-ipがなければx-real-ip、それもなければx-forwarded-forの先頭", () => {
      expect(clientKeyFromHeaders(headersOf({ "x-real-ip": "198.51.100.7", "x-forwarded-for": "203.0.113.5" }), CLOUDFLARE)).toBe("198.51.100.7");
      expect(clientKeyFromHeaders(headersOf({ "x-forwarded-for": "203.0.113.5, 10.0.0.1" }), CLOUDFLARE)).toBe("203.0.113.5");
    });

    it("どれもなければunknownを返す", () => {
      expect(clientKeyFromHeaders(headersOf({}), CLOUDFLARE)).toBe("unknown");
    });
  });

  describe("Vercel（VERCEL=1 または VERCEL_ENV あり）", () => {
    it.each([[{ VERCEL: "1" }], [{ VERCEL_ENV: "production" }], [{ VERCEL_ENV: "preview" }]])(
      "%o ではx-real-ipを最優先し、偽装されたcf-connecting-ipを無視する",
      (env) => {
        expect(clientKeyFromHeaders(headersOf(allHeaders), env)).toBe("198.51.100.7");
      },
    );

    it("x-real-ipがなければx-forwarded-forの先頭を使い、cf-connecting-ipは見ない", () => {
      const headers = headersOf({ "cf-connecting-ip": "192.0.2.44", "x-forwarded-for": "203.0.113.5, 10.0.0.1" });
      expect(clientKeyFromHeaders(headers, { VERCEL: "1" })).toBe("203.0.113.5");
      expect(clientKeyFromHeaders(headersOf({ "cf-connecting-ip": "192.0.2.44" }), { VERCEL: "1" })).toBe("unknown");
    });
  });
});

describe("rateLimitPerMin（ルートとテストが同じ上限を使う）", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("既定値は analyze 10・chat 20", () => {
    vi.stubEnv("RATE_LIMIT_ANALYZE_PER_MIN", "");
    vi.stubEnv("RATE_LIMIT_CHAT_PER_MIN", "");
    expect(rateLimitPerMin("analyze")).toBe(10);
    expect(rateLimitPerMin("chat")).toBe(20);
  });

  it("環境変数で上書きできる", () => {
    vi.stubEnv("RATE_LIMIT_ANALYZE_PER_MIN", "3");
    expect(rateLimitPerMin("analyze")).toBe(3);
  });

  it("知らないルートは例外", () => {
    expect(() => rateLimitPerMin("nope")).toThrow();
  });
});

describe("createUserMonthlyQuota（月の手紙。D-46 Ruling 7）", () => {
  it("購読者ごとに数え、上限を超えたら拒否する。他の購読者には影響しない", async () => {
    const quota = createUserMonthlyQuota({ route: "letter", limit: 3, store: recordingStore() });
    for (let i = 1; i <= 3; i += 1) expect(await quota.consume("u1", T0)).toEqual({ allowed: true, used: i, limit: 3 });
    expect(await quota.consume("u1", T0)).toEqual({ allowed: false, used: 3, limit: 3 });
    expect((await quota.consume("u2", T0)).allowed).toBe(true);
  });

  it("refund は consume と同じキーを 1 戻す。戻したぶん、もう一度お願いできる（D-46 Ruling 1）", async () => {
    const store = recordingStore();
    const quota = createUserMonthlyQuota({ route: "letter", limit: 1, store });
    expect((await quota.consume("u1", T0)).allowed).toBe(true);
    await quota.refund("u1", T0);
    expect(store.calls[1]).toEqual(["kiri:cm:letter:u1:2026-07", "decr"]);
    expect(await quota.consume("u1", T0)).toEqual({ allowed: true, used: 1, limit: 1 });
    expect((await quota.consume("u1", T0)).allowed).toBe(false);
  });

  it("断ったお願いは月の数に積まない: 上限 3 で 3 回通し、さらに 3 回断られても、1 回戻せば次は通る（Ruling 17）", async () => {
    const store = recordingStore();
    const quota = createUserMonthlyQuota({ route: "letter", limit: 3, store });
    for (let i = 1; i <= 3; i += 1) expect((await quota.consume("u1", T0)).allowed).toBe(true);
    for (let i = 0; i < 3; i += 1) expect(await quota.consume("u1", T0)).toEqual({ allowed: false, used: 3, limit: 3 });
    // 断るたびに、同じキーを decr で戻している
    expect(store.calls.filter(([, op]) => op === "decr")).toEqual(Array(3).fill(["kiri:cm:letter:u1:2026-07", "decr"]));
    await quota.refund("u1", T0);
    expect(await quota.consume("u1", T0)).toEqual({ allowed: true, used: 3, limit: 3 });
  });

  it("断るときの戻しの失敗は握って警告だけ。ハッシュは出さない（Ruling 17）", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const store = { incr: async () => 9, decr: async () => { throw new Error("boom"); } };
    const quota = createUserMonthlyQuota({ route: "letter-try", limit: 6, store });
    expect(await quota.consume("secret-hash", T0)).toEqual({ allowed: false, used: 6, limit: 6 });
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls.flat().join(" ")).not.toContain("secret-hash");
    warn.mockRestore();
  });

  it("試みのカウンターは別のキー kiri:cm:letter-try:{ハッシュ}:{年月} に置く（Ruling 16）", async () => {
    const store = recordingStore();
    const quota = createUserMonthlyQuota({ route: "letter-try", limit: LETTER_USER_MONTHLY_ATTEMPT_LIMIT, store });
    expect(LETTER_USER_MONTHLY_ATTEMPT_LIMIT).toBe(6);
    expect((await quota.consume("u1", T0)).limit).toBe(6);
    expect(store.calls[0][0]).toBe("kiri:cm:letter-try:u1:2026-07");
  });

  it("refund はストアの失敗を握り、警告にハッシュを出さない", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const store = { incr: async () => 1, decr: async () => { throw new Error("boom"); } };
    const quota = createUserMonthlyQuota({ route: "letter", limit: 3, store });
    await expect(quota.refund("secret-hash", T0)).resolves.toBeUndefined();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls.flat().join(" ")).not.toContain("secret-hash");
    warn.mockRestore();
  });

  it("キーは kiri:cm:{route}:{hash}:{日本時間の年月}、TTL は 35 日", async () => {
    const store = recordingStore();
    await createUserMonthlyQuota({ route: "letter", limit: 3, store }).consume("abc", T0);
    expect(store.calls[0]).toEqual(["kiri:cm:letter:abc:2026-07", 35 * 24 * 60 * 60]);
  });

  it("月の境目は日本時間で切り替わる（UTC 7/31 15:00 = JST 8/1 0:00）", async () => {
    const store = recordingStore();
    const quota = createUserMonthlyQuota({ route: "letter", limit: 1, store });
    const beforeJst = Date.UTC(2026, 6, 31, 14, 59, 59);
    const afterJst = Date.UTC(2026, 6, 31, 15, 0, 0);
    expect((await quota.consume("u", beforeJst)).allowed).toBe(true);
    expect((await quota.consume("u", beforeJst)).allowed).toBe(false);
    expect((await quota.consume("u", afterJst)).allowed).toBe(true);
    // 断った 1 回は同じ月のキーで戻す（Ruling 17）。数えたキーだけを見る。
    expect(store.calls.filter(([, op]) => op !== "decr").map(([key]) => key)).toEqual([
      "kiri:cm:letter:u:2026-07", "kiri:cm:letter:u:2026-07", "kiri:cm:letter:u:2026-08",
    ]);
  });

  it("キーに入るのは渡されたハッシュだけで、ID の平文は入らない（ルートは hashAppUserId の値を渡す）", async () => {
    const store = recordingStore();
    await createUserMonthlyQuota({ route: "letter", limit: 3, store }).consume("h(user)", T0);
    expect(store.calls[0][0]).not.toMatch(/RCAnonymousID/);
  });

  it("limit が関数なら呼び出しごとに評価する。既定は 3 通", async () => {
    let limit = 1;
    const quota = createUserMonthlyQuota({ route: "letter", limit: () => limit, store: recordingStore() });
    expect((await quota.consume("u", T0)).allowed).toBe(true);
    expect((await quota.consume("u", T0)).allowed).toBe(false);
    limit = 5;
    expect((await quota.consume("u", T0)).allowed).toBe(true);
    expect(LETTER_USER_MONTHLY_LIMIT_DEFAULT).toBe(3);
  });

  it("手紙の IP 毎分の上限は既定 5 回（RATE_LIMIT_LETTER_PER_MIN で上書き）", () => {
    vi.stubEnv("RATE_LIMIT_LETTER_PER_MIN", "");
    expect(rateLimitPerMin("letter")).toBe(5);
    vi.stubEnv("RATE_LIMIT_LETTER_PER_MIN", "9");
    expect(rateLimitPerMin("letter")).toBe(9);
    vi.unstubAllEnvs();
  });
});

describe("promisedLimit（本番では約束より小さい上限を使わない。Ruling 24）", () => {
  const PROD = { KIRI_DEPLOY_ENV: "production" };
  it("本番（production・preview）では約束より小さい値を無視し、約束の数字を使う。大きい値はそのまま", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(promisedLimit("KIRI_LETTER_USER_MONTHLY_LIMIT", LETTER_USER_MONTHLY_LIMIT_DEFAULT, { ...PROD, KIRI_LETTER_USER_MONTHLY_LIMIT: "1" })).toBe(3);
    expect(promisedLimit("KIRI_CHAT_USER_DAILY_LIMIT", USER_DAILY_LIMIT_DEFAULT, { VERCEL_ENV: "preview", KIRI_CHAT_USER_DAILY_LIMIT: "1" })).toBe(60);
    expect(promisedLimit("KIRI_CHAT_USER_DAILY_LIMIT", USER_DAILY_LIMIT_DEFAULT, { ...PROD, KIRI_CHAT_USER_DAILY_LIMIT: "80" })).toBe(80);
    expect(promisedLimit("KIRI_CHAT_USER_DAILY_LIMIT", USER_DAILY_LIMIT_DEFAULT, { ...PROD })).toBe(60);
    warn.mockRestore();
  });

  it("開発では小さい値も効く", () => {
    expect(promisedLimit("KIRI_LETTER_USER_MONTHLY_LIMIT", LETTER_USER_MONTHLY_LIMIT_DEFAULT, { KIRI_LETTER_USER_MONTHLY_LIMIT: "1" })).toBe(1);
    expect(promisedLimit("KIRI_CHAT_USER_DAILY_LIMIT", USER_DAILY_LIMIT_DEFAULT, { KIRI_CHAT_USER_DAILY_LIMIT: "2" })).toBe(2);
  });

  it("小さい値を無視したことは、isolate ごとに 1 回だけ警告する（値は出さない）", async () => {
    vi.resetModules();
    const fresh = await import("../apiGuard");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    for (let i = 0; i < 3; i += 1) {
      fresh.promisedLimit("KIRI_LETTER_USER_MONTHLY_LIMIT", 3, { ...PROD, KIRI_LETTER_USER_MONTHLY_LIMIT: "1" });
      fresh.promisedLimit("KIRI_CHAT_USER_DAILY_LIMIT", 60, { ...PROD, KIRI_CHAT_USER_DAILY_LIMIT: "1" });
    }
    const lines = warn.mock.calls.map((args) => args.join(" "));
    expect(lines).toEqual(["[kiri-config] user limit below the promised number ignored"]);
    warn.mockRestore();
  });
});
