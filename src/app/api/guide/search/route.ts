import { NextResponse } from "next/server";
import { guardSameOrigin } from "@/libs/security/originGuard";
import {
  checkAndConsumeSearchRateLimit,
  getCachedGuide,
} from "@/lib/guide/cache";
import { searchYouTubeGuides, type FreshnessFilter } from "@/lib/guide/youtube";
import type { GamePresetId } from "@/lib/guide/types";

export const runtime = "nodejs";
export const maxDuration = 30;

const VALID_GAMES = new Set<GamePresetId>(["genshin", "hsr", "zzz", "mh", "general"]);
const VALID_FRESHNESS = new Set<FreshnessFilter>(["all", "1y", "6m", "3m", "1m"]);

export async function POST(req: Request) {
  const blocked = guardSameOrigin(req, { requireHeader: true });
  if (blocked) return blocked;

  try {
    const body = (await req.json()) as {
      gameId?: string;
      query?: string;
      freshness?: string;
      maxVideos?: number;
    };

    const gameId: GamePresetId = VALID_GAMES.has(body.gameId as GamePresetId)
      ? (body.gameId as GamePresetId)
      : "general";
    const freshness: FreshnessFilter = VALID_FRESHNESS.has(body.freshness as FreshnessFilter)
      ? (body.freshness as FreshnessFilter)
      : "all";
    const query = typeof body.query === "string" ? body.query.trim() : "";
    const maxVideos =
      typeof body.maxVideos === "number"
        ? Math.max(2, Math.min(5, Math.floor(body.maxVideos)))
        : 4;

    if (!query || query.length > 80) {
      return NextResponse.json(
        { error: "検索キーワードを1〜80文字で入力してください。" },
        { status: 400 }
      );
    }

    // 1. キャッシュヒット時は即返却（YouTube/Gemini API消費ゼロ・レート制限対象外）
    const cachedGuide = await getCachedGuide({
      gameId,
      query,
      freshness,
      maxVideos,
    });
    if (cachedGuide) {
      return NextResponse.json({ cachedGuide, cached: true });
    }

    // 2. 新規検索のみIPレート制限をチェック
    const rate = await checkAndConsumeSearchRateLimit(req);
    if (!rate.allowed) {
      return NextResponse.json({ error: rate.message }, { status: 429 });
    }

    const result = await searchYouTubeGuides({
      gameId,
      query,
      freshness,
      maxVideos,
    });

    return NextResponse.json(result);
  } catch (err) {
    const raw = err instanceof Error ? err.message : String(err);
    console.error("[api/guide/search] error:", raw);
    const isBusy = raw.includes("429") || raw.includes("503") || raw.includes("quota");
    return NextResponse.json(
      {
        error: isBusy
          ? "ただいまアクセスが集中しています。少し時間をおいて再度お試しください。"
          : "動画の検索中にエラーが起きました。時間をおいて再度お試しください。",
        ...(process.env.NODE_ENV === "development" ? { debug: raw } : {}),
      },
      { status: isBusy ? 503 : 500 }
    );
  }
}
