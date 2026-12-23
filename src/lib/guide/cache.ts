import type {
  GamePresetId,
  SynthesizedGuide,
  VideoAnalysisResult,
} from "./types";

const GUIDE_TTL_SECONDS = 60 * 60 * 24; // 24時間
const VIDEO_TTL_SECONDS = 60 * 60 * 24 * 7; // 7日間
const DAILY_NEW_SEARCH_LIMIT = 15; // 1IPあたり1日の新規解析上限（キャッシュヒットは無制限）
const DAILY_ANALYZE_IP_LIMIT = 75; // 1IPあたり1日の動画解析上限
const DAILY_GLOBAL_ANALYZE_CAP = 300; // サイト全体の1日解析安全キャップ
const COOLDOWN_SECONDS = 12; // 連続新規解析の最小間隔

export const YOUTUBE_VIDEO_ID_RE = /^[a-zA-Z0-9_-]{11}$/;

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

function normalizeKeyPart(text: string): string {
  return text.trim().toLowerCase().replace(/\s+/g, " ");
}

export function buildGuideCacheKey(params: {
  gameId: GamePresetId;
  query: string;
  freshness: string;
  maxVideos: number;
}): string {
  const normQuery = normalizeKeyPart(params.query);
  return `nsproduce:guide:result:v1:${params.gameId}:${params.freshness}:${params.maxVideos}:${normQuery}`;
}

export function buildVideoCacheKey(gameId: GamePresetId, videoId: string): string {
  return `nsproduce:guide:video:v1:${gameId}:${videoId}`;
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
    // メモリ肥大防止
    if (memoryCache.size > 200) {
      const oldestKey = memoryCache.keys().next().value;
      if (oldestKey) memoryCache.delete(oldestKey);
    }
    return;
  }

  try {
    await redisCommand(cfg, ["SET", key, JSON.stringify(value), "EX", ttlSeconds]);
  } catch {
    // キャッシュ書き込み失敗は処理続行
  }
}

export async function getCachedGuide(params: {
  gameId: GamePresetId;
  query: string;
  freshness: string;
  maxVideos: number;
}): Promise<SynthesizedGuide | null> {
  return cacheGet<SynthesizedGuide>(buildGuideCacheKey(params));
}

export async function setCachedGuide(
  params: {
    gameId: GamePresetId;
    query: string;
    freshness: string;
    maxVideos: number;
  },
  guide: SynthesizedGuide
): Promise<void> {
  await cacheSet(buildGuideCacheKey(params), guide, GUIDE_TTL_SECONDS);
}

export async function getCachedVideoAnalysis(
  gameId: GamePresetId,
  videoId: string
): Promise<VideoAnalysisResult | null> {
  return cacheGet<VideoAnalysisResult>(buildVideoCacheKey(gameId, videoId));
}

export async function setCachedVideoAnalysis(
  gameId: GamePresetId,
  videoId: string,
  analysis: VideoAnalysisResult
): Promise<void> {
  await cacheSet(buildVideoCacheKey(gameId, videoId), analysis, VIDEO_TTL_SECONDS);
}

export function extractClientIp(req: Request): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "unknown";
}

export async function checkAndConsumeSearchRateLimit(
  req: Request
): Promise<{ allowed: true } | { allowed: false; message: string }> {
  // ローカル開発時はレート制限をスキップしてテストしやすくする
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
      if (now - rec.lastAt < COOLDOWN_SECONDS * 1000) {
        return {
          allowed: false,
          message: "連続検索の間隔が短すぎます。数秒おいて再度お試しください。",
        };
      }
      if (rec.count >= DAILY_NEW_SEARCH_LIMIT) {
        return {
          allowed: false,
          message:
            "本日の新規解析回数の上限に達しました。明日またお試しいただくか、別の人気ワードをお試しください。",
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
    const cooldownKey = `nsproduce:guide:cd:v1:${ip}`;
    const dailyKey = `nsproduce:guide:rl:v1:${ip}:${today}`;

    const cdHit = await redisCommand<string | null>(cfg, ["GET", cooldownKey]);
    if (cdHit) {
      return {
        allowed: false,
        message: "連続検索の間隔が短すぎます。数秒おいて再度お試しください。",
      };
    }

    const currentCount = await redisCommand<number>(cfg, ["INCR", dailyKey]);
    if (currentCount === 1) {
      await redisCommand(cfg, ["EXPIRE", dailyKey, 60 * 60 * 26]);
    }
    if (currentCount > DAILY_NEW_SEARCH_LIMIT) {
      return {
        allowed: false,
        message:
          "本日の新規解析回数の上限に達しました。明日またお試しいただくか、別の人気ワードをお試しください。",
      };
    }

    await redisCommand(cfg, ["SET", cooldownKey, "1", "EX", COOLDOWN_SECONDS]);
    return { allowed: true };
  } catch {
    return { allowed: true };
  }
}

export async function checkAndConsumeAnalyzeRateLimit(
  req: Request
): Promise<{ allowed: true } | { allowed: false; message: string }> {
  if (process.env.NODE_ENV === "development") {
    return { allowed: true };
  }

  const cfg = getRedisConfig();
  if (!cfg) return { allowed: true };

  const ip = extractClientIp(req);
  const today = new Date().toISOString().slice(0, 10);

  try {
    const ipKey = `nsproduce:guide:an:v1:${ip}:${today}`;
    const globalKey = `nsproduce:guide:an_global:v1:${today}`;

    const [ipCount, globalCount] = await Promise.all([
      redisCommand<number>(cfg, ["INCR", ipKey]),
      redisCommand<number>(cfg, ["INCR", globalKey]),
    ]);

    if (ipCount === 1) {
      await redisCommand(cfg, ["EXPIRE", ipKey, 60 * 60 * 26]);
    }
    if (globalCount === 1) {
      await redisCommand(cfg, ["EXPIRE", globalKey, 60 * 60 * 26]);
    }

    if (ipCount > DAILY_ANALYZE_IP_LIMIT || globalCount > DAILY_GLOBAL_ANALYZE_CAP) {
      return {
        allowed: false,
        message: "ただいまアクセスが集中しています。少し時間をおいて再度お試しください。",
      };
    }

    return { allowed: true };
  } catch {
    return { allowed: true };
  }
}
