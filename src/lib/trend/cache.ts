import type { TrendEntity } from "./types";

const LIVE_TRENDS_TTL_SECONDS = 60 * 60 * 2; // 2時間キャッシュ
const ENTITY_SEARCH_TTL_SECONDS = 60 * 60 * 6; // 6時間キャッシュ
const DAILY_IP_SEARCH_LIMIT = 15; // 1IPあたり1日の新規リアルタイム解析上限（キャッシュヒットは無制限）
const DAILY_GLOBAL_SEARCH_CAP = 250; // サイト全体の1日新規解析安全キャップ
const SEARCH_COOLDOWN_SECONDS = 8; // 連続新規解析の最小間隔

export interface LiveTrendsPayload {
  entities: TrendEntity[];
  updatedAt: string;
  source: "live" | "mock_fallback";
  sourcesUsed: string[];
}

interface MemoryEntry<T> {
  value: T;
  expiresAt: number;
}

const memoryCache = new Map<string, MemoryEntry<unknown>>();
const memoryRateMap = new Map<string, { count: number; lastAt: number; day: string }>();

function getRedisConfig(): { url: string; token: string } | null {
  const url =
    process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "";
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    process.env.KV_REST_API_TOKEN ||
    "";
  if (!url || !token) return null;
  return { url: url.replace(/\/$/, ""), token };
}

async function redisCommand<T>(
  cfg: { url: string; token: string },
  command: (string | number)[]
): Promise<T> {
  const res = await fetch(cfg.url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(command),
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Redis error: ${res.status}`);
  }
  const json = (await res.json()) as { result: T };
  return json.result;
}

async function cacheGet<T>(key: string): Promise<T | null> {
  const cfg = getRedisConfig();
  if (!cfg) {
    const entry = memoryCache.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      memoryCache.delete(key);
      return null;
    }
    return entry.value as T;
  }

  try {
    const raw = await redisCommand<string | null>(cfg, ["GET", key]);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

async function cacheSet<T>(
  key: string,
  value: T,
  ttlSeconds: number
): Promise<void> {
  const cfg = getRedisConfig();
  if (!cfg) {
    memoryCache.set(key, {
      value,
      expiresAt: Date.now() + ttlSeconds * 1000,
    });
    if (memoryCache.size > 150) {
      const oldestKey = memoryCache.keys().next().value;
      if (oldestKey) memoryCache.delete(oldestKey);
    }
    return;
  }

  try {
    await redisCommand(cfg, [
      "SET",
      key,
      JSON.stringify(value),
      "EX",
      ttlSeconds,
    ]);
  } catch {
    // キャッシュ書き込み失敗は無視して続行
  }
}

const LIVE_KEY = "nsproduce:trend:live:v1";

export async function getCachedLiveTrends(): Promise<LiveTrendsPayload | null> {
  return cacheGet<LiveTrendsPayload>(LIVE_KEY);
}

export async function setCachedLiveTrends(
  payload: LiveTrendsPayload
): Promise<void> {
  await cacheSet(LIVE_KEY, payload, LIVE_TRENDS_TTL_SECONDS);
}

function normalizeQueryKey(query: string): string {
  return query.trim().toLowerCase().replace(/\s+/g, " ");
}

export async function getCachedEntityChronicle(
  query: string
): Promise<TrendEntity | null> {
  const key = `nsproduce:trend:entity:v1:${normalizeQueryKey(query)}`;
  return cacheGet<TrendEntity>(key);
}

export async function setCachedEntityChronicle(
  query: string,
  entity: TrendEntity
): Promise<void> {
  const key = `nsproduce:trend:entity:v1:${normalizeQueryKey(query)}`;
  await cacheSet(key, entity, ENTITY_SEARCH_TTL_SECONDS);
}

function extractClientIp(req: Request): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "unknown";
}

export async function checkAndConsumeTrendSearchRateLimit(
  req: Request
): Promise<{ allowed: true } | { allowed: false; message: string }> {
  // ローカル開発時はレート制限をスキップ
  if (process.env.NODE_ENV === "development") {
    return { allowed: true };
  }

  const ip = extractClientIp(req);
  const today = new Date().toISOString().slice(0, 10);
  const cfg = getRedisConfig();

  if (!cfg) {
    const now = Date.now();
    const rec = memoryRateMap.get(ip);
    if (rec && rec.day === today) {
      if (now - rec.lastAt < SEARCH_COOLDOWN_SECONDS * 1000) {
        return {
          allowed: false,
          message: "連続検索の間隔が短すぎます。数秒おいてお試しください。",
        };
      }
      if (rec.count >= DAILY_IP_SEARCH_LIMIT) {
        return {
          allowed: false,
          message: "本日の新規解析回数の上限に達しました。明日またお試しください。",
        };
      }
      rec.count += 1;
      rec.lastAt = now;
    } else {
      memoryRateMap.set(ip, { count: 1, lastAt: now, day: today });
    }
    return { allowed: true };
  }

  try {
    const cooldownKey = `nsproduce:trend:cd:v1:${ip}`;
    const dailyKey = `nsproduce:trend:rl:v1:${ip}:${today}`;
    const globalKey = `nsproduce:trend:rl_global:v1:${today}`;

    const cdHit = await redisCommand<string | null>(cfg, ["GET", cooldownKey]);
    if (cdHit) {
      return {
        allowed: false,
        message: "連続検索の間隔が短すぎます。数秒おいてお試しください。",
      };
    }

    const [ipCount, globalCount] = await Promise.all([
      redisCommand<number>(cfg, ["INCR", dailyKey]),
      redisCommand<number>(cfg, ["INCR", globalKey]),
    ]);

    if (ipCount === 1) {
      await redisCommand(cfg, ["EXPIRE", dailyKey, 60 * 60 * 26]);
    }
    if (globalCount === 1) {
      await redisCommand(cfg, ["EXPIRE", globalKey, 60 * 60 * 26]);
    }

    if (ipCount > DAILY_IP_SEARCH_LIMIT) {
      return {
        allowed: false,
        message: "本日の新規解析回数の上限に達しました。明日またお試しください。",
      };
    }
    if (globalCount > DAILY_GLOBAL_SEARCH_CAP) {
      return {
        allowed: false,
        message: "ただいまアクセスが集中しています。少し時間をおいてお試しください。",
      };
    }

    await redisCommand(cfg, ["SET", cooldownKey, "1", "EX", SEARCH_COOLDOWN_SECONDS]);
    return { allowed: true };
  } catch {
    return { allowed: true };
  }
}
