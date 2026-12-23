import { NextResponse } from "next/server";
import { guardSameOrigin } from "@/libs/security/originGuard";
import {
  YOUTUBE_VIDEO_ID_RE,
  checkAndConsumeAnalyzeRateLimit,
  getCachedVideoAnalysis,
  setCachedVideoAnalysis,
} from "@/lib/guide/cache";
import { analyzeYouTubeVideo } from "@/lib/guide/gemini";
import type { GamePresetId, YouTubeCandidate } from "@/lib/guide/types";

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
      candidate?: YouTubeCandidate;
    };

    const gameId: GamePresetId = VALID_GAMES.has(body.gameId as GamePresetId)
      ? (body.gameId as GamePresetId)
      : "general";
    const query = typeof body.query === "string" ? body.query.trim() : "";
    const candidate = body.candidate;

    if (!query || query.length > 80 || !candidate?.videoId || !YOUTUBE_VIDEO_ID_RE.test(candidate.videoId)) {
      return NextResponse.json(
        { error: "動画情報が不足しています。" },
        { status: 400 }
      );
    }

    const cached = await getCachedVideoAnalysis(gameId, candidate.videoId);
    if (cached) {
      return NextResponse.json({ analysis: cached, cached: true });
    }

    const rate = await checkAndConsumeAnalyzeRateLimit(req);
    if (!rate.allowed) {
      return NextResponse.json({ error: rate.message }, { status: 429 });
    }

    const analysis = await analyzeYouTubeVideo({
      gameId,
      query,
      candidate,
    });

    await setCachedVideoAnalysis(gameId, candidate.videoId, analysis);

    return NextResponse.json({ analysis, cached: false });
  } catch (err) {
    const raw = err instanceof Error ? err.message : String(err);
    console.error("[api/guide/analyze-video] error:", raw);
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
