import type { RelatedVideo } from "./types";

export interface RawNewsItem {
  title: string;
  pubDate?: string;
  source?: string;
}

export interface RawTrendSignals {
  youtubeVideos: RelatedVideo[];
  googleTrends: string[];
  entertainmentNews: RawNewsItem[];
  sourcesUsed: string[];
}

export interface RawEntitySignals {
  query: string;
  youtubeVideos: RelatedVideo[];
  newsItems: RawNewsItem[];
  sourcesUsed: string[];
}

function decodeXmlEntities(text: string): string {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .trim();
}

function parseRssItems(xml: string, limit: number): RawNewsItem[] {
  const items: RawNewsItem[] = [];
  const itemMatches = xml.match(/<item[\s\S]*?<\/item>/gi) ?? [];

  for (const block of itemMatches) {
    if (items.length >= limit) break;
    const titleMatch = block.match(/<title>([\s\S]*?)<\/title>/i);
    const pubDateMatch = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/i);
    const sourceMatch = block.match(/<source[^>]*>([\s\S]*?)<\/source>/i);

    const title = titleMatch ? decodeXmlEntities(titleMatch[1]) : "";
    if (!title) continue;

    items.push({
      title,
      pubDate: pubDateMatch ? decodeXmlEntities(pubDateMatch[1]) : undefined,
      source: sourceMatch ? decodeXmlEntities(sourceMatch[1]) : undefined,
    });
  }

  return items;
}

interface YouTubeApiVideoItem {
  id: string;
  snippet?: {
    title?: string;
    channelTitle?: string;
    publishedAt?: string;
    thumbnails?: {
      high?: { url?: string };
      medium?: { url?: string };
      default?: { url?: string };
    };
  };
  statistics?: {
    viewCount?: string;
  };
}

async function fetchYouTubeMostPopular(
  categoryId: string,
  maxResults: number
): Promise<RelatedVideo[]> {
  const apiKey = process.env.YOUTUBE_API_KEY?.trim();
  if (!apiKey) return [];

  const url = new URL("https://www.googleapis.com/youtube/v3/videos");
  url.searchParams.set("part", "snippet,statistics");
  url.searchParams.set("chart", "mostPopular");
  url.searchParams.set("regionCode", "JP");
  url.searchParams.set("videoCategoryId", categoryId);
  url.searchParams.set("maxResults", String(maxResults));
  url.searchParams.set("key", apiKey);

  const res = await fetch(url.toString(), {
    cache: "no-store",
    signal: AbortSignal.timeout(7000),
  });
  if (!res.ok) return [];

  const json = (await res.json()) as { items?: YouTubeApiVideoItem[] };
  return (json.items ?? []).map((item) => ({
    videoId: item.id,
    title: item.snippet?.title ?? "",
    channelTitle: item.snippet?.channelTitle ?? "",
    publishedAt: item.snippet?.publishedAt,
    viewCount: Number(item.statistics?.viewCount ?? 0),
    thumbnailUrl:
      item.snippet?.thumbnails?.high?.url ??
      item.snippet?.thumbnails?.medium?.url ??
      item.snippet?.thumbnails?.default?.url ??
      `https://i.ytimg.com/vi/${item.id}/hqdefault.jpg`,
  }));
}

async function fetchGoogleTrendsJp(): Promise<string[]> {
  const res = await fetch("https://trends.google.com/trending/rss?geo=JP", {
    cache: "no-store",
    signal: AbortSignal.timeout(6500),
    headers: { "User-Agent": "Mozilla/5.0 (compatible; NSproduceLab/1.0)" },
  });
  if (!res.ok) return [];
  const xml = await res.text();
  return parseRssItems(xml, 25).map((item) => item.title);
}

async function fetchEntertainmentNewsRss(): Promise<RawNewsItem[]> {
  const res = await fetch(
    "https://news.google.com/rss/headlines/section/topic/ENTERTAINMENT?hl=ja&gl=JP&ceid=JP:ja",
    {
      cache: "no-store",
      signal: AbortSignal.timeout(6500),
      headers: { "User-Agent": "Mozilla/5.0 (compatible; NSproduceLab/1.0)" },
    }
  );
  if (!res.ok) return [];
  const xml = await res.text();
  return parseRssItems(xml, 30);
}

/**
 * トップ画面用：YouTube急上昇（音楽＆エンタメ）＋GoogleトレンドJP＋エンタメニュースRSSを並列取得
 */
export async function fetchAllLiveTrendSignals(): Promise<RawTrendSignals> {
  const [ytMusicRes, ytEntRes, gTrendsRes, newsRes] = await Promise.allSettled([
    fetchYouTubeMostPopular("10", 15),
    fetchYouTubeMostPopular("24", 15),
    fetchGoogleTrendsJp(),
    fetchEntertainmentNewsRss(),
  ]);

  const ytMusic = ytMusicRes.status === "fulfilled" ? ytMusicRes.value : [];
  const ytEnt = ytEntRes.status === "fulfilled" ? ytEntRes.value : [];
  const googleTrends = gTrendsRes.status === "fulfilled" ? gTrendsRes.value : [];
  const entertainmentNews = newsRes.status === "fulfilled" ? newsRes.value : [];

  // 重複動画除去
  const seenIds = new Set<string>();
  const youtubeVideos: RelatedVideo[] = [];
  for (const v of [...ytMusic, ...ytEnt]) {
    if (!v.videoId || seenIds.has(v.videoId)) continue;
    seenIds.add(v.videoId);
    youtubeVideos.push(v);
  }

  const sourcesUsed: string[] = [];
  if (youtubeVideos.length > 0) sourcesUsed.push("YouTube急上昇");
  if (googleTrends.length > 0) sourcesUsed.push("GoogleトレンドJP");
  if (entertainmentNews.length > 0) sourcesUsed.push("エンタメニュースRSS");

  return {
    youtubeVideos,
    googleTrends,
    entertainmentNews,
    sourcesUsed,
  };
}

/**
 * オンデマンド検索用：任意の推し・アーティスト名でYouTube＋最新ニュースRSSをリアルタイム収集
 */
export async function fetchEntityLiveSignals(
  query: string
): Promise<RawEntitySignals> {
  const cleaned = query.trim();
  const apiKey = process.env.YOUTUBE_API_KEY?.trim();

  const ytPromise = (async (): Promise<RelatedVideo[]> => {
    if (!apiKey) return [];
    const searchUrl = new URL("https://www.googleapis.com/youtube/v3/search");
    searchUrl.searchParams.set("part", "snippet");
    searchUrl.searchParams.set("type", "video");
    searchUrl.searchParams.set("maxResults", "6");
    searchUrl.searchParams.set("relevanceLanguage", "ja");
    searchUrl.searchParams.set("regionCode", "JP");
    searchUrl.searchParams.set("order", "relevance");
    searchUrl.searchParams.set("q", cleaned);
    searchUrl.searchParams.set("key", apiKey);

    const searchRes = await fetch(searchUrl.toString(), {
      cache: "no-store",
      signal: AbortSignal.timeout(7000),
    });
    if (!searchRes.ok) return [];

    const searchData = (await searchRes.json()) as {
      items?: { id?: { videoId?: string } }[];
    };
    const ids = (searchData.items ?? [])
      .map((i) => i.id?.videoId)
      .filter((id): id is string => Boolean(id));
    if (ids.length === 0) return [];

    const videosUrl = new URL("https://www.googleapis.com/youtube/v3/videos");
    videosUrl.searchParams.set("part", "snippet,statistics");
    videosUrl.searchParams.set("id", ids.join(","));
    videosUrl.searchParams.set("key", apiKey);

    const vidRes = await fetch(videosUrl.toString(), {
      cache: "no-store",
      signal: AbortSignal.timeout(7000),
    });
    if (!vidRes.ok) return [];
    const vidData = (await vidRes.json()) as { items?: YouTubeApiVideoItem[] };

    return (vidData.items ?? []).map((item) => ({
      videoId: item.id,
      title: item.snippet?.title ?? "",
      channelTitle: item.snippet?.channelTitle ?? "",
      publishedAt: item.snippet?.publishedAt,
      viewCount: Number(item.statistics?.viewCount ?? 0),
      thumbnailUrl:
        item.snippet?.thumbnails?.high?.url ??
        item.snippet?.thumbnails?.medium?.url ??
        item.snippet?.thumbnails?.default?.url ??
        `https://i.ytimg.com/vi/${item.id}/hqdefault.jpg`,
    }));
  })();

  const newsPromise = (async (): Promise<RawNewsItem[]> => {
    const rssUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(
      cleaned
    )}&hl=ja&gl=JP&ceid=JP:ja`;
    const res = await fetch(rssUrl, {
      cache: "no-store",
      signal: AbortSignal.timeout(6500),
      headers: { "User-Agent": "Mozilla/5.0 (compatible; NSproduceLab/1.0)" },
    });
    if (!res.ok) return [];
    const xml = await res.text();
    return parseRssItems(xml, 16);
  })();

  const [ytRes, newsRes] = await Promise.allSettled([ytPromise, newsPromise]);
  const youtubeVideos = ytRes.status === "fulfilled" ? ytRes.value : [];
  const newsItems = newsRes.status === "fulfilled" ? newsRes.value : [];

  const sourcesUsed: string[] = [];
  if (youtubeVideos.length > 0) sourcesUsed.push("YouTube検索");
  if (newsItems.length > 0) sourcesUsed.push("ニュースRSS");

  return {
    query: cleaned,
    youtubeVideos,
    newsItems,
    sourcesUsed,
  };
}
