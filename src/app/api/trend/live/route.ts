import { NextResponse } from "next/server";
import { guardSameOrigin } from "@/libs/security/originGuard";
import {
  getCachedLiveTrends,
  setCachedLiveTrends,
  type LiveTrendsPayload,
} from "@/lib/trend/cache";
import { fetchAllLiveTrendSignals } from "@/lib/trend/fetcher";
import { analyzeLiveTrends } from "@/lib/trend/geminiAnalyzer";
import { TREND_ENTITIES } from "@/lib/trend/mockData";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const EDGE_CACHE_HEADERS = {
  "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
};

export async function GET(req: Request) {
  const blocked = guardSameOrigin(req);
  if (blocked) return blocked;

  const url = new URL(req.url);
  const cronSecret = process.env.CRON_SECRET?.trim();
  const authHeader = req.headers.get("authorization");
  const isAuthorizedRefresh =
    url.searchParams.get("refresh") === "1" &&
    Boolean(cronSecret) &&
    authHeader === `Bearer ${cronSecret}`;

  if (!isAuthorizedRefresh) {
    const cached = await getCachedLiveTrends();
    if (cached && cached.entities.length > 0) {
      return NextResponse.json(
        { ...cached, cached: true },
        { headers: EDGE_CACHE_HEADERS }
      );
    }
  }

  try {
    const signals = await fetchAllLiveTrendSignals();
    if (signals.sourcesUsed.length === 0) {
      throw new Error("外部データソースを取得できませんでした。");
    }

    const entities = await analyzeLiveTrends(signals);
    if (entities.length === 0) {
      throw new Error("トレンドエンティティの抽出結果が空でした。");
    }

    const payload: LiveTrendsPayload = {
      entities,
      updatedAt: new Date().toISOString(),
      source: "live",
      sourcesUsed: signals.sourcesUsed,
    };

    await setCachedLiveTrends(payload);
    return NextResponse.json(
      { ...payload, cached: false },
      { headers: EDGE_CACHE_HEADERS }
    );
  } catch (err) {
    console.warn(
      "[api/trend/live] fallback to mock data:",
      err instanceof Error ? err.message : err
    );
    const fallback: LiveTrendsPayload = {
      entities: TREND_ENTITIES,
      updatedAt: new Date().toISOString(),
      source: "mock_fallback",
      sourcesUsed: [],
    };
    return NextResponse.json(
      { ...fallback, cached: false },
      { headers: { "Cache-Control": "no-store" } }
    );
  }
}
