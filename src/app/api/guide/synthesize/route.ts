import { NextResponse } from "next/server";
import { guardSameOrigin } from "@/libs/security/originGuard";
import {
  YOUTUBE_VIDEO_ID_RE,
  checkAndConsumeAnalyzeRateLimit,
  setCachedGuide,
} from "@/lib/guide/cache";
import { synthesizeGuides } from "@/lib/guide/gemini";
import type {
  GamePresetId,
  VideoAnalysisResult,
  YouTubeCandidate,
} from "@/lib/guide/types";

export const runtime = "nodejs";
export const maxDuration = 60;

const VALID_GAMES = new Set<GamePresetId>(["genshin", "hsr", "zzz", "mh", "general"]);

export async function POST(req: Request) {
  const blocked = guardSameOrigin(req, { requireHeader: true });
  if (blocked) return blocked;

  try {
    const body = (await req.json()) as {
      gameId?: string;
      query?: string;
      freshness?: string;
      maxVideos?: number;
      candidates?: YouTubeCandidate[];
      analyses?: VideoAnalysisResult[];
    };

    const gameId: GamePresetId = VALID_GAMES.has(body.gameId as GamePresetId)
      ? (body.gameId as GamePresetId)
      : "general";
    const query = typeof body.query === "string" ? body.query.trim() : "";
    const freshness = typeof body.freshness === "string" ? body.freshness : "all";
    const maxVideos =
      typeof body.maxVideos === "number"
        ? Math.max(2, Math.min(5, Math.floor(body.maxVideos)))
        : 4;
    const candidates = Array.isArray(body.candidates) ? body.candidates : [];
    const analyses = Array.isArray(body.analyses) ? body.analyses : [];

    if (
      !query ||
      query.length > 80 ||
      candidates.length === 0 ||
      candidates.length > 6 ||
      analyses.length === 0 ||
      analyses.length > 6 ||
      candidates.some((c) => !c?.videoId || !YOUTUBE_VIDEO_ID_RE.test(c.videoId))
    ) {
      return NextResponse.json(
        { error: "統合に必要な動画解析データが不足しています。" },
        { status: 400 }
      );
    }

    const rate = await checkAndConsumeAnalyzeRateLimit(req);
    if (!rate.allowed) {
      return NextResponse.json({ error: rate.message }, { status: 429 });
    }

    const guide = await synthesizeGuides({
      gameId,
      query,
      candidates,
      analyses,
    });

    await setCachedGuide({ gameId, query, freshness, maxVideos }, guide);

    return NextResponse.json({ guide });
  } catch (err) {
    const raw = err instanceof Error ? err.message : String(err);
    console.error("[api/guide/synthesize] error:", raw);
    const isBusy =
      raw.includes("503") ||
      raw.includes("429") ||
      raw.includes("UNAVAILABLE") ||
      raw.includes("high demand");
    return NextResponse.json(
      {
        error: isBusy
          ? "ただいまアクセスが集中しています。少し時間をおいて再度お試しください。"
          : "解析中にエラーが起きました。時間をおいて再度お試しください。",
        ...(process.env.NODE_ENV === "development" ? { debug: raw } : {}),
      },
      { status: isBusy ? 503 : 500 }
    );
  }
}
