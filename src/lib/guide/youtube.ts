import { GAME_PRESETS } from "./presets";
import type { GamePresetId, YouTubeCandidate } from "./types";

export type FreshnessFilter = "all" | "1y" | "6m" | "3m" | "1m";

interface YouTubeSearchItem {
  id?: { videoId?: string };
}

interface YouTubeVideoItem {
  id: string;
  snippet?: {
    title?: string;
    channelId?: string;
    channelTitle?: string;
    publishedAt?: string;
    description?: string;
    categoryId?: string;
    thumbnails?: {
      maxres?: { url?: string };
      high?: { url?: string };
      medium?: { url?: string };
      default?: { url?: string };
    };
  };
  contentDetails?: {
    duration?: string;
  };
  statistics?: {
    viewCount?: string;
    likeCount?: string;
    commentCount?: string;
  };
}

export function parseIsoDuration(iso: string | undefined): number {
  if (!iso) return 0;
  const match = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return 0;
  const hours = Number(match[1] ?? 0);
  const minutes = Number(match[2] ?? 0);
  const seconds = Number(match[3] ?? 0);
  return hours * 3600 + minutes * 60 + seconds;
}

export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(s / 3600);
  const minutes = Math.floor((s % 3600) / 60);
  const seconds = s % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function hasChapterTimestamps(description: string): boolean {
  const matches = description.match(/(?:^|\s)(?:\d{1,2}:)?\d{1,2}:\d{2}(?:\s|$)/gm);
  return (matches?.length ?? 0) >= 3;
}

function computePublishedAfter(freshness: FreshnessFilter): string | undefined {
  if (freshness === "all") return undefined;
  const now = new Date();
  const daysMap: Record<Exclude<FreshnessFilter, "all">, number> = {
    "1m": 30,
    "3m": 90,
    "6m": 180,
    "1y": 365,
  };
  now.setDate(now.getDate() - daysMap[freshness]);
  return now.toISOString();
}

function calculateQuantitativeScore(params: {
  viewCount: number;
  likeCount: number;
  publishedAt: string;
  hasChapters: boolean;
  durationSeconds: number;
}): { score: number; badges: string[] } {
  const { viewCount, likeCount, publishedAt, hasChapters, durationSeconds } = params;
  const badges: string[] = [];

  // 1. Views (0-35 pts, log scale)
  const viewPts =
    viewCount > 0 ? Math.min(35, Math.round((Math.log10(viewCount) / 6) * 35)) : 0;
  if (viewCount >= 50000) {
    badges.push("人気解説");
  }

  // 2. Like ratio (0-30 pts; ~4%+ is top-tier for strategy videos)
  const likeRatio = viewCount > 0 ? likeCount / viewCount : 0;
  const likePts = Math.min(30, Math.round((likeRatio / 0.045) * 30));
  if (likeRatio >= 0.03 && likeCount >= 200) {
    badges.push("高評価率");
  }

  // 3. Freshness (0-20 pts)
  const ageDays = Math.max(
    0,
    (Date.now() - new Date(publishedAt).getTime()) / (1000 * 60 * 60 * 24)
  );
  let freshnessPts = 4;
  if (ageDays <= 30) {
    freshnessPts = 20;
    badges.push("最新");
  } else if (ageDays <= 90) {
    freshnessPts = 16;
  } else if (ageDays <= 180) {
    freshnessPts = 12;
  } else if (ageDays <= 365) {
    freshnessPts = 8;
  }

  // 4. Structure / chapters & ideal guide length (0-15 pts)
  let structurePts = 0;
  if (hasChapters) {
    structurePts += 10;
    badges.push("チャプター有");
  }
  if (durationSeconds >= 240 && durationSeconds <= 1500) {
    structurePts += 5;
  }

  const score = Math.max(10, Math.min(100, viewPts + likePts + freshnessPts + structurePts));
  return { score, badges };
}

export async function searchYouTubeGuides(params: {
  gameId: GamePresetId;
  query: string;
  freshness?: FreshnessFilter;
  maxVideos?: number;
}): Promise<{ searchQuery: string; candidates: YouTubeCandidate[] }> {
  const apiKey = process.env.YOUTUBE_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("YOUTUBE_API_KEY が設定されていません。");
  }

  const preset = GAME_PRESETS[params.gameId] ?? GAME_PRESETS.general;
  const cleanedQuery = params.query.trim();
  if (!cleanedQuery) {
    throw new Error("検索キーワードを入力してください。");
  }

  const GUIDE_HINT_RE = /攻略|解説|ビルド|装備|編成|立ち回り|育成|最強|デッキ|おすすめ|ガイド|周回|ボス|武器/;

  let searchQuery =
    preset.searchPrefix &&
    !cleanedQuery.toLowerCase().includes(preset.searchPrefix.toLowerCase())
      ? `${preset.searchPrefix} ${cleanedQuery}`
      : cleanedQuery;

  // 汎用モードでも攻略動画以外が混ざらないよう攻略ワードを補完
  if (params.gameId === "general" && !GUIDE_HINT_RE.test(searchQuery)) {
    searchQuery = `${searchQuery} 攻略`;
  }

  const searchUrl = new URL("https://www.googleapis.com/youtube/v3/search");
  searchUrl.searchParams.set("part", "snippet");
  searchUrl.searchParams.set("type", "video");
  searchUrl.searchParams.set("videoCategoryId", "20"); // YouTube公式「ゲーム」カテゴリのみ対象
  searchUrl.searchParams.set("maxResults", "12");
  searchUrl.searchParams.set("relevanceLanguage", "ja");
  searchUrl.searchParams.set("regionCode", "JP");
  searchUrl.searchParams.set("videoEmbeddable", "true");
  searchUrl.searchParams.set("q", searchQuery);
  searchUrl.searchParams.set("key", apiKey);

  const publishedAfter = computePublishedAfter(params.freshness ?? "all");
  if (publishedAfter) {
    searchUrl.searchParams.set("publishedAfter", publishedAfter);
  }

  const searchRes = await fetch(searchUrl.toString(), { cache: "no-store" });
  if (!searchRes.ok) {
    const errText = await searchRes.text();
    throw new Error(`YouTube検索APIエラー (${searchRes.status}): ${errText.slice(0, 200)}`);
  }

  const searchData = (await searchRes.json()) as { items?: YouTubeSearchItem[] };
  const videoIds = (searchData.items ?? [])
    .map((item) => item.id?.videoId)
    .filter((id): id is string => Boolean(id));

  if (videoIds.length === 0) {
    return { searchQuery, candidates: [] };
  }

  const videosUrl = new URL("https://www.googleapis.com/youtube/v3/videos");
  videosUrl.searchParams.set("part", "snippet,contentDetails,statistics");
  videosUrl.searchParams.set("id", videoIds.join(","));
  videosUrl.searchParams.set("key", apiKey);

  const videosRes = await fetch(videosUrl.toString(), { cache: "no-store" });
  if (!videosRes.ok) {
    const errText = await videosRes.text();
    throw new Error(`YouTube動画詳細APIエラー (${videosRes.status}): ${errText.slice(0, 200)}`);
  }

  const videosData = (await videosRes.json()) as { items?: YouTubeVideoItem[] };
  const allCandidates: YouTubeCandidate[] = [];

  for (const item of videosData.items ?? []) {
    // ゲームカテゴリ（categoryId: "20"）以外の動画は除外
    if (item.snippet?.categoryId && item.snippet.categoryId !== "20") {
      continue;
    }

    const durationSeconds = parseIsoDuration(item.contentDetails?.duration);
    // Shorts (<90s) や超長尺配信 (>40m) は除外
    if (durationSeconds < 90 || durationSeconds > 2400) {
      continue;
    }

    const snippet = item.snippet ?? {};
    const stats = item.statistics ?? {};
    const viewCount = Number(stats.viewCount ?? 0);
    const likeCount = Number(stats.likeCount ?? 0);
    const commentCount = Number(stats.commentCount ?? 0);
    const description = snippet.description ?? "";
    const publishedAt = snippet.publishedAt ?? new Date().toISOString();
    const hasChapters = hasChapterTimestamps(description);

    const { score, badges } = calculateQuantitativeScore({
      viewCount,
      likeCount,
      publishedAt,
      hasChapters,
      durationSeconds,
    });

    const thumbnailUrl =
      snippet.thumbnails?.high?.url ??
      snippet.thumbnails?.medium?.url ??
      snippet.thumbnails?.default?.url ??
      `https://i.ytimg.com/vi/${item.id}/hqdefault.jpg`;

    allCandidates.push({
      videoId: item.id,
      title: snippet.title ?? "無題の動画",
      channelId: snippet.channelId ?? "",
      channelTitle: snippet.channelTitle ?? "不明なチャンネル",
      publishedAt,
      thumbnailUrl,
      durationSeconds,
      durationFormatted: formatDuration(durationSeconds),
      viewCount,
      likeCount,
      commentCount,
      description: description.slice(0, 2500),
      hasChapters,
      quantitativeScore: score,
      badges,
    });
  }

  // スコア順にソートしつつ、多様な投稿者の視点を集めるため1チャンネル1本を優先
  allCandidates.sort((a, b) => b.quantitativeScore - a.quantitativeScore);

  const maxVideos = Math.max(2, Math.min(5, params.maxVideos ?? 4));
  const picked: YouTubeCandidate[] = [];
  const seenChannels = new Set<string>();

  for (const c of allCandidates) {
    if (picked.length >= maxVideos) break;
    if (c.channelId && seenChannels.has(c.channelId)) continue;
    if (c.channelId) seenChannels.add(c.channelId);
    picked.push(c);
  }

  // チャンネル重複除外で足りなかった場合は残りを補充
  if (picked.length < maxVideos) {
    const pickedIds = new Set(picked.map((p) => p.videoId));
    for (const c of allCandidates) {
      if (picked.length >= maxVideos) break;
      if (pickedIds.has(c.videoId)) continue;
      picked.push(c);
    }
  }

  return { searchQuery, candidates: picked };
}
