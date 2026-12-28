import { NextResponse } from "next/server";
import { guardSameOrigin } from "@/libs/security/originGuard";
import {
  checkAndConsumeTrendSearchRateLimit,
  getCachedEntityChronicle,
  setCachedEntityChronicle,
} from "@/lib/trend/cache";
import { fetchEntityLiveSignals } from "@/lib/trend/fetcher";
import { analyzeOnDemandEntity } from "@/lib/trend/geminiAnalyzer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function GET(req: Request) {
  const blocked = guardSameOrigin(req);
  if (blocked) return blocked;

  const url = new URL(req.url);
  const rawQuery = (url.searchParams.get("q") ?? "").trim();

  if (!rawQuery) {
    return NextResponse.json(
      { error: "検索ワードを入力してください。" },
      { status: 400 }
    );
  }

  if (rawQuery.length > 60) {
    return NextResponse.json(
      { error: "検索ワードは60文字以内で入力してください。" },
      { status: 400 }
    );
  }

  // キャッシュヒット時はAPI消費ゼロ＆レート制限対象外で即返却
  const cached = await getCachedEntityChronicle(rawQuery);
  if (cached) {
    return NextResponse.json({
      entity: cached,
      cached: true,
      sourcesUsed: ["キャッシュ"],
    });
  }

  // 新規リアルタイム解析のみIPレート制限・クールダウンを適用
  const rate = await checkAndConsumeTrendSearchRateLimit(req);
  if (!rate.allowed) {
    return NextResponse.json({ error: rate.message }, { status: 429 });
  }

  try {
    const signals = await fetchEntityLiveSignals(rawQuery);
    const entity = await analyzeOnDemandEntity(signals);
    await setCachedEntityChronicle(rawQuery, entity);

    return NextResponse.json({
      entity,
      cached: false,
      sourcesUsed: signals.sourcesUsed,
    });
  } catch (err) {
    console.error("[api/trend/search] failed:", err);
    return NextResponse.json(
      {
        error:
          "リアルタイム解析に失敗しました。少し時間をおいて再度お試しください。",
      },
      { status: 500 }
    );
  }
}
