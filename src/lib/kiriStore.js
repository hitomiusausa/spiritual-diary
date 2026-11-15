// レート制限・日次クォータのカウンタを置く共有ストア（DECISIONS.md D-18）。
// Upstash Redis が設定されていればそれを、なければプロセス内メモリを使う。
// 日記の本文や分析結果はここに保存しない（キーはIPのハッシュと日付だけ）。

import { randomBytes } from "node:crypto";
import { Redis } from "@upstash/redis";

const MEMORY_MAX_KEYS = 2000;
// あふれたときに先に消すキー。日次の上限（kiri:q: / kiri:cu: / kiri:qi:）を消すと、その日の数が0に戻ってしまう（S-03）。
const EVICT_FIRST_PREFIX = "kiri:rl:";
const PROTECTED_PREFIX = "kiri:q:";
// analyze は incr を2回（レート制限・クォータ）呼ぶので、最悪の待ちは約2秒。
// 障害時はメモリへ降格するため再試行はしない。
const STORE_TIMEOUT_MS = 1000;
const STORE_RETRY = false;
const MIN_SECRET_LENGTH = 32;
const DEV_SECRET_BYTES = 32;
// 公開環境の判定。KIRI_DEPLOY_ENV（Cloudflare では wrangler.jsonc の vars で production を固定）を正とし、
// Vercel の VERCEL_ENV も後方互換で見る。どちらかが production/preview なら保護対象。
const GUARDED_DEPLOY_ENVS = ["production", "preview"];

// incr(key, ttlSec): キーを1増やして新しい値を返す。TTLは最初の書き込み時だけ付ける。
// get(key): set した文字列かnull。set(key, value, ttlSec): 値を上書きし、TTLを付け直す（権利のキャッシュ用）。
// incr のカウンタと get/set の値は別の領域で、キーが同じでも混ざらない。
// decr(key): incr のカウンタを1減らして新しい値を返す。0 未満にはしない（無いキーは 0）。
// 受け取れなかった手紙の月の回数を戻すためのもの（D-46 Ruling 1）。TTL は付け直さない。
export function createMemoryStore({ maxKeys = MEMORY_MAX_KEYS, now = Date.now } = {}) {
  const entries = new Map(); // key -> { count, expiresAt }
  const values = new Map(); // key -> { value, expiresAt }

  // いちばん古いレート制限キー。なければ（期限切れを含め）いちばん古いキー。Map は入れた順に並ぶ。
  // 入れたばかりのキー（keep）は消さない。次に、全体の1日の上限（kiri:q:）は最後まで残す（独立検収 P2-2）。
  function evictionCandidate(keep) {
    let fallback;
    let lastResort;
    for (const key of entries.keys()) {
      if (key === keep) continue;
      if (key.startsWith(EVICT_FIRST_PREFIX)) return key;
      if (fallback === undefined && !key.startsWith(PROTECTED_PREFIX)) fallback = key;
      if (lastResort === undefined) lastResort = key;
    }
    return fallback ?? lastResort;
  }

  async function incr(key, ttlSec) {
    const current = now();
    const entry = entries.get(key);
    if (entry && entry.expiresAt > current) {
      entry.count += 1;
      return entry.count;
    }
    entries.delete(key);
    entries.set(key, { count: 1, expiresAt: current + ttlSec * 1000 });
    if (entries.size > maxKeys) {
      entries.delete(evictionCandidate(key));
    }
    return 1;
  }

  async function decr(key) {
    const entry = entries.get(key);
    if (!entry || entry.expiresAt <= now()) return 0;
    entry.count = Math.max(0, entry.count - 1);
    return entry.count;
  }

  async function get(key) {
    const entry = values.get(key);
    if (!entry) return null;
    if (entry.expiresAt <= now()) {
      values.delete(key);
      return null;
    }
    return entry.value;
  }

  async function set(key, value, ttlSec) {
    values.delete(key);
    values.set(key, { value: String(value), expiresAt: now() + ttlSec * 1000 });
    if (values.size > maxKeys) {
      values.delete(values.keys().next().value);
    }
  }

  return { incr, decr, get, set };
}

// client は @upstash/redis の Redis 互換（テストでは偽クライアントを渡す）。
// 障害時（例外・タイムアウト）はプロセス内メモリへ降格し、制限を効かせ続ける。
export function createUpstashStore({ client, fallback = createMemoryStore() }) {
  async function incr(key, ttlSec) {
    try {
      // MULTI/EXEC で INCR と EXPIRE NX を同時に送る（既にTTLがあれば延ばさない）。
      const [count] = await client.multi().incr(key).expire(key, ttlSec, "NX").exec();
      return Number(count);
    } catch (error) {
      // キー（IP由来の値）や例外の本文は出さない。
      console.warn("[kiri-store] incr fell back to memory", error?.name ?? "Error");
      return fallback.incr(key, ttlSec);
    }
  }

  // 例外は投げない（戻せなくても応答は返す）。負になったら incr で 0 に戻す。
  async function decr(key) {
    try {
      const count = Number(await client.decr(key));
      if (count < 0) {
        await client.incr(key);
        return 0;
      }
      return count;
    } catch (error) {
      // キーや例外の本文は出さない。
      console.warn("[kiri-store] decr fell back to memory", error?.name ?? "Error");
      try {
        return await fallback.decr(key);
      } catch {
        return 0;
      }
    }
  }

  async function get(key) {
    try {
      const value = await client.get(key);
      return value === null || value === undefined ? null : String(value);
    } catch (error) {
      console.warn("[kiri-store] get fell back to memory", error?.name ?? "Error");
      return fallback.get(key);
    }
  }

  async function set(key, value, ttlSec) {
    try {
      await client.set(key, value, { ex: ttlSec });
    } catch (error) {
      console.warn("[kiri-store] set fell back to memory", error?.name ?? "Error");
      await fallback.set(key, value, ttlSec);
    }
  }

  return { incr, decr, get, set };
}

export function redisConfigFromEnv(env = process.env) {
  const url = env.UPSTASH_REDIS_REST_URL || env.KV_REST_API_URL;
  const token = env.UPSTASH_REDIS_REST_TOKEN || env.KV_REST_API_TOKEN;
  return url && token ? { url, token } : null;
}

function hasValidSecret(env) {
  return typeof env.KIRI_STORE_SECRET === "string" && env.KIRI_STORE_SECRET.length >= MIN_SECRET_LENGTH;
}

export function isGuardedDeployEnv(env = process.env) {
  return GUARDED_DEPLOY_ENVS.includes(env.KIRI_DEPLOY_ENV) || GUARDED_DEPLOY_ENVS.includes(env.VERCEL_ENV);
}

// 本番・プレビューで共有ストアか秘密鍵が欠けていれば not ready（保護なしの公開を防ぐ）。
// 環境変数の変更を拾えるよう、リクエストごとに呼ぶ。
export function storeReadiness(env = process.env) {
  if (!isGuardedDeployEnv(env)) return { ready: true };
  return { ready: Boolean(redisConfigFromEnv(env)) && hasValidSecret(env) };
}

let devSecret = null;

// 開発時に KIRI_STORE_SECRET がなければ、プロセス起動ごとのランダム値を使う。
export function getStoreSecret(env = process.env) {
  if (hasValidSecret(env)) return env.KIRI_STORE_SECRET;
  devSecret ??= randomBytes(DEV_SECRET_BYTES).toString("base64url");
  return devSecret;
}

let sharedStore = null;

export function getKiriStore(env = process.env) {
  if (sharedStore) return sharedStore;
  const config = redisConfigFromEnv(env);
  sharedStore = config
    ? createUpstashStore({
        client: new Redis({
          url: config.url,
          token: config.token,
          automaticDeserialization: false,
          signal: () => AbortSignal.timeout(STORE_TIMEOUT_MS),
          retry: STORE_RETRY,
        }),
      })
    : createMemoryStore();
  return sharedStore;
}
