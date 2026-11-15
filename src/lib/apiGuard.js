// API保護ユーティリティ。カウンタは共有ストア（Upstash Redis／未設定時はメモリ）に置く。
// IPは平文で保存せず、秘密鍵つきのハッシュにしてキーに使う（DECISIONS.md D-08, D-18）。

import { getKiriStore, getStoreSecret, isGuardedDeployEnv } from "@/lib/kiriStore";
import { hashClientIp } from "@/lib/kiriCrypto";

const RATE_LIMIT_TTL_WINDOWS = 2; // 窓の長さの2倍で消える（最長2分）
const DAILY_QUOTA_TTL_SECONDS = 2 * 24 * 60 * 60;
const MONTHLY_QUOTA_TTL_SECONDS = 35 * 24 * 60 * 60;
// IPv6 は利用者が /64 をまるごと持つことが多いので、先頭64ビット（4グループ）でまとめて数える（S-04）。
const IPV6_GROUPS = 8;
const IPV6_PREFIX_GROUPS = 4;
// 読み解きの IP ごとの1日の上限（S-01）。全体の上限より前に判定し、1つの IP で全体の枠を使い切れないようにする。
// DAILY_LIMIT_ANALYZE_PER_IP で上書きできる（リクエスト時に読む）。
export const IP_DAILY_LIMIT_ANALYZE_DEFAULT = 10;

// 1分あたりの上限（IPごと）。環境変数で上書きでき、テストも同じ値から回数を決める。
const RATE_LIMITS_PER_MIN = Object.freeze({
  analyze: { env: "RATE_LIMIT_ANALYZE_PER_MIN", fallback: 10 },
  chat: { env: "RATE_LIMIT_CHAT_PER_MIN", fallback: 20 },
  // 月の手紙は 1 か月に数通の機能なので、1 分 5 回で足りる（D-46 T3）。
  letter: { env: "RATE_LIMIT_LETTER_PER_MIN", fallback: 5 },
});

const defaultStore = () => getKiriStore();
const defaultHashKey = (ip) => hashClientIp(getStoreSecret(), ip);

function jstDateFormatter(timeZone) {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" });
}

const IPV4_PATTERN = /^\d{1,3}(?:\.\d{1,3}){3}$/;
const IPV6_GROUP_PATTERN = /^[0-9a-f]{1,4}$/;

// "a:b::c" を8グループの配列に広げる。形式が不正なら null。
function expandIpv6(address) {
  const halves = address.split("::");
  if (halves.length > 2) return null;
  const split = (part) => (part ? part.split(":") : []);
  const head = split(halves[0]);
  const tail = halves.length === 2 ? split(halves[1]) : [];
  if (halves.length === 1 && head.length !== IPV6_GROUPS) return null;
  const missing = IPV6_GROUPS - head.length - tail.length;
  if (halves.length === 2 && missing < 1) return null;
  const groups = [...head, ...Array(Math.max(0, missing)).fill("0"), ...tail];
  if (groups.length !== IPV6_GROUPS || !groups.every((group) => IPV6_GROUP_PATTERN.test(group))) return null;
  return groups.map((group) => group.replace(/^0+(?=.)/, ""));
}

// 制限のキーに使うクライアントの値。IPv4 はそのまま、IPv6 は /64 の接頭辞にまとめる（S-04）。
// IPv4 射影アドレス（::ffff:a.b.c.d）は IPv4 として扱う。形式がわからないものは元の文字列のまま。
export function ipLimitKey(raw) {
  const value = String(raw ?? "").trim();
  if (!value.includes(":")) return value;
  const address = value.toLowerCase().replace(/%.*$/, "");
  const mapped = address.match(/^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/);
  if (mapped && IPV4_PATTERN.test(mapped[1])) return mapped[1];
  const groups = expandIpv6(address);
  if (!groups) return value;
  return `${groups.slice(0, IPV6_PREFIX_GROUPS).join(":")}::/64`;
}

export function createRateLimiter({ route, windowMs, max, store = defaultStore, hashKey = defaultHashKey }) {
  const resolveStore = typeof store === "function" ? store : () => store;
  const ttlSeconds = Math.ceil((windowMs * RATE_LIMIT_TTL_WINDOWS) / 1000);

  async function check(clientKey, now = Date.now()) {
    const windowIndex = Math.floor(now / windowMs);
    const key = `kiri:rl:${route}:${hashKey(ipLimitKey(clientKey))}:${windowIndex}`;
    const count = await resolveStore().incr(key, ttlSeconds);
    if (count <= max) return { allowed: true, retryAfterSeconds: 0 };
    const retryAfterSeconds = Math.max(1, Math.ceil(((windowIndex + 1) * windowMs - now) / 1000));
    return { allowed: false, retryAfterSeconds };
  }

  return { check };
}

export function createDailyQuota({ route, limit, timeZone = "Asia/Tokyo", store = defaultStore }) {
  const resolveStore = typeof store === "function" ? store : () => store;
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

  // 上限を超えた呼び出しもカウンタは進むが、usedは上限で頭打ちにして返す。
  // limit は数値か、呼び出しごとに値を返す関数（環境変数の上書きをリクエスト時に読むため）。
  async function consume(now = Date.now()) {
    const max = typeof limit === "function" ? limit() : limit;
    const key = `kiri:q:${route}:${formatter.format(now)}`;
    const count = await resolveStore().incr(key, DAILY_QUOTA_TTL_SECONDS);
    if (count > max) return { allowed: false, used: max, limit: max };
    return { allowed: true, used: count, limit: max };
  }

  return { consume };
}

// 購読者ごとの1日の上限。キーは hashAppUserId の値（IDの平文は使わない）と日本時間の日付。
// limit は数値か、呼び出しごとに値を返す関数（環境変数の上書きをリクエスト時に読むため）。
export function createUserDailyQuota({ limit, timeZone = "Asia/Tokyo", store = defaultStore }) {
  const resolveStore = typeof store === "function" ? store : () => store;
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

  async function consume(userHash, now = Date.now()) {
    const max = typeof limit === "function" ? limit() : limit;
    const key = `kiri:cu:${userHash}:${formatter.format(now)}`;
    const count = await resolveStore().incr(key, DAILY_QUOTA_TTL_SECONDS);
    if (count > max) return { allowed: false, used: max, limit: max };
    return { allowed: true, used: count, limit: max };
  }

  return { consume };
}

// 購読者ごとのひと月の上限（D-46 Ruling 7）。キーは kiri:cm:{route}:{hashAppUserId の値}:{日本時間の年月}（IDの平文は使わない）。
// 置くのは回数だけで、最長 35 日で消える。limit は数値か、呼び出しごとに値を返す関数。
export function createUserMonthlyQuota({ route, limit, timeZone = "Asia/Tokyo", store = defaultStore }) {
  const resolveStore = typeof store === "function" ? store : () => store;
  const formatter = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit" });

  const keyFor = (userHash, now) => `kiri:cm:${route}:${userHash}:${formatter.format(now)}`;

  // 上限を超えて断るときは、その 1 回を同じキーで戻してから断る（Ruling 17）。
  // 断ったお願いが月の数に積もって、あとで 1 通ぶん戻しても通れなくなることを防ぐ。
  async function consume(userHash, now = Date.now()) {
    const max = typeof limit === "function" ? limit() : limit;
    const key = keyFor(userHash, now);
    const store = resolveStore();
    const count = await store.incr(key, MONTHLY_QUOTA_TTL_SECONDS);
    if (count > max) {
      try {
        await store.decr(key);
      } catch (error) {
        // 購読者を特定できる値（ハッシュ含む）は出さない。
        console.warn("[kiri-usage] monthly over-limit rollback failed", route, error?.name ?? "Error");
      }
      return { allowed: false, used: max, limit: max };
    }
    return { allowed: true, used: count, limit: max };
  }

  // consume で数えた 1 回を戻す（受け取れなかった手紙は数えない。D-46 Ruling 1）。
  // consume と同じ now を渡す（月の境目をまたいで別の月を減らさないため）。失敗は握って警告だけ。
  async function refund(userHash, now = Date.now()) {
    try {
      await resolveStore().decr(keyFor(userHash, now));
    } catch (error) {
      // 購読者を特定できる値（ハッシュ含む）は出さない。
      console.warn("[kiri-usage] monthly refund failed", route, error?.name ?? "Error");
    }
  }

  return { consume, refund };
}

// IP ごとの1日の上限（S-01）。キーは kiri:qi:{route}:{IPハッシュ}:{JST日付}（IPの平文は使わない）。
// limit は数値か、呼び出しごとに値を返す関数（環境変数の上書きをリクエスト時に読むため）。
export function createIpDailyQuota({ route, limit, timeZone = "Asia/Tokyo", store = defaultStore, hashKey = defaultHashKey }) {
  const resolveStore = typeof store === "function" ? store : () => store;
  const formatter = jstDateFormatter(timeZone);

  async function consume(clientKey, now = Date.now()) {
    const max = typeof limit === "function" ? limit() : limit;
    const key = `kiri:qi:${route}:${hashKey(ipLimitKey(clientKey))}:${formatter.format(now)}`;
    const count = await resolveStore().incr(key, DAILY_QUOTA_TTL_SECONDS);
    if (count > max) return { allowed: false, used: max, limit: max };
    return { allowed: true, used: count, limit: max };
  }

  return { consume };
}

// Vercel 上かどうか。Vercel は VERCEL=1 と VERCEL_ENV を必ず設定する。
function isVercel(env) {
  return env.VERCEL === "1" || Boolean(env.VERCEL_ENV);
}

function firstHeader(headers, name) {
  const value = headers.get(name);
  return value && value.trim() ? value.trim() : null;
}

// クライアントIPはプラットフォームが付けるヘッダーを信じる（DECISIONS.md D-19）。
// - Vercel: x-real-ip → x-forwarded-for の先頭。cf-connecting-ip は利用者が偽装できるので見ない
// - それ以外（Cloudflare Workers）: cf-connecting-ip → x-real-ip → x-forwarded-for の先頭
export function clientKeyFromHeaders(headers, env = process.env) {
  if (!isVercel(env)) {
    const cfIp = firstHeader(headers, "cf-connecting-ip");
    if (cfIp) return cfIp;
  }
  const realIp = firstHeader(headers, "x-real-ip");
  if (realIp) return realIp;
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0].trim();
    if (first) return first;
  }
  return "unknown";
}

// 購読者ごとの1日の上限の既定。利用規約・サポートの「60通」と同じ数字（法務テストが照合する）。
// KIRI_CHAT_USER_DAILY_LIMIT での上書きは開発・検証用。本番では設定しない（設定すると法務の文言とずれる）。
export const USER_DAILY_LIMIT_DEFAULT = 60;

// 月の手紙の、購読者ごとのひと月の上限の既定（D-46 Ruling 4。購入画面・規約の「ひと月に3通まで」と同じ数字）。
// KIRI_LETTER_USER_MONTHLY_LIMIT での上書きは開発・検証用。本番では設定しない。
export const LETTER_USER_MONTHLY_LIMIT_DEFAULT = 3;

// 月の手紙の「試み」の上限（Ruling 16）。受け取れた数（3 通）とは別に、AI を呼べるのはひと月に 6 回まで。
// 規約・サポートの「ひと月に6回まで」と同じ数字。環境変数では変えない。
export const LETTER_USER_MONTHLY_ATTEMPT_LIMIT = 6;

export function positiveIntEnv(name, fallback, env = process.env) {
  const value = Number.parseInt(env[name] ?? "", 10);
  return Number.isInteger(value) && value > 0 ? value : fallback;
}

let promisedLimitWarned = false;

// 購入画面・規約で約束した上限（60 通・3 通）を読む（Ruling 24）。
// 本番・プレビュー（isGuardedDeployEnv）では、約束より小さい値は無視して約束の数字を使う。大きい値はそのまま。
// 開発では今までどおり小さい値も効く（試験用）。無視したことは isolate ごとに 1 回だけ警告する（値は出さない）。
export function promisedLimit(name, promised, env = process.env) {
  const value = positiveIntEnv(name, promised, env);
  if (value >= promised || !isGuardedDeployEnv(env)) return value;
  if (!promisedLimitWarned) {
    promisedLimitWarned = true;
    console.warn("[kiri-config] user limit below the promised number ignored");
  }
  return promised;
}

export function rateLimitPerMin(route) {
  const config = RATE_LIMITS_PER_MIN[route];
  if (!config) throw new Error(`unknown rate limit route: ${route}`);
  return positiveIntEnv(config.env, config.fallback);
}
