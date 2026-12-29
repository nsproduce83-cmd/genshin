import { NextRequest, NextResponse } from "next/server";
import { guardSameOrigin } from "@/libs/security/originGuard";
import { safeRasterImageContentType } from "@/libs/security/apiHelpers";

const ALLOWED_PREFIXES = [
  "https://enka.network/ui/",
  "https://gi.yatta.moe/assets/UI/reliquary/",
  "https://gi.yatta.moe/assets/UI/",
];

function extractSafeFileName(url: string): string | null {
  for (const prefix of ALLOWED_PREFIXES) {
    if (url.startsWith(prefix)) {
      const rest = url.slice(prefix.length);
      if (
        !rest.includes("..") &&
        /^[A-Za-z0-9_.\-/]+\.(png|webp|jpg|jpeg)$/.test(rest)
      ) {
        return rest;
      }
      return null;
    }
  }
  return null;
}

export async function GET(request: NextRequest) {
  const blocked = guardSameOrigin(request);
  if (blocked) return blocked;

  const targetUrl = request.nextUrl.searchParams.get("url");

  if (!targetUrl) {
    return NextResponse.json({ error: "Invalid image URL" }, { status: 400 });
  }

  const fileName = extractSafeFileName(targetUrl);
  if (!fileName) {
    return NextResponse.json({ error: "Invalid image path" }, { status: 400 });
  }

  const baseName = fileName.split("/").pop() ?? fileName;
  const isRelic = baseName.startsWith("UI_RelicIcon_");

  // 聖遺物は Yatta CDN の /assets/UI/reliquary/ にもフォールバック
  const rawCandidates = isRelic
    ? [
        targetUrl,
        `https://enka.network/ui/${baseName}`,
        `https://gi.yatta.moe/assets/UI/reliquary/${baseName}`,
        `https://gi.yatta.moe/assets/UI/${baseName}`,
      ]
    : [
        targetUrl,
        `https://enka.network/ui/${baseName}`,
        `https://gi.yatta.moe/assets/UI/${baseName}`,
      ];

  const candidates = Array.from(new Set(rawCandidates));

  try {
    for (const candidateUrl of candidates) {
      const upstream = await fetch(candidateUrl, {
        headers: { "User-Agent": "NSproduceLab/1.0" },
        next: { revalidate: 86400 },
      });

      if (upstream.ok) {
        const contentType = safeRasterImageContentType(
          upstream.headers.get("content-type")
        );
        if (!contentType) continue;
        const buffer = await upstream.arrayBuffer();

        return new NextResponse(buffer, {
          status: 200,
          headers: {
            "Content-Type": contentType,
            "Cache-Control": "public, max-age=86400, s-maxage=86400",
          },
        });
      }
    }

    return NextResponse.json(
      { error: "Failed to fetch image" },
      { status: 404 }
    );
  } catch {
    return NextResponse.json(
      { error: "Image proxy error" },
      { status: 502 }
    );
  }
}
