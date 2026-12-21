import { NextRequest, NextResponse } from "next/server";

const ALLOWED_PREFIXES = [
  "https://enka.network/ui/",
  "https://gi.yatta.moe/assets/UI/",
];

function extractSafeFileName(url: string): string | null {
  for (const prefix of ALLOWED_PREFIXES) {
    if (url.startsWith(prefix)) {
      const rest = url.slice(prefix.length);
      if (/^[A-Za-z0-9_.\-/]+\.(png|webp|jpg|jpeg)$/.test(rest)) {
        return rest;
      }
      return null;
    }
  }
  return null;
}

export async function GET(request: NextRequest) {
  const targetUrl = request.nextUrl.searchParams.get("url");

  if (!targetUrl) {
    return NextResponse.json({ error: "Invalid image URL" }, { status: 400 });
  }

  const fileName = extractSafeFileName(targetUrl);
  if (!fileName) {
    return NextResponse.json({ error: "Invalid image path" }, { status: 400 });
  }

  // 指定URLで404になった場合、Enka ⇔ Yatta CDN 間で自動フォールバック
  const candidates = targetUrl.startsWith("https://enka.network/ui/")
    ? [targetUrl, `https://gi.yatta.moe/assets/UI/${fileName}`]
    : [targetUrl, `https://enka.network/ui/${fileName}`];

  try {
    for (const candidateUrl of candidates) {
      const upstream = await fetch(candidateUrl, {
        headers: { "User-Agent": "NSproduceLab/1.0" },
        next: { revalidate: 86400 },
      });

      if (upstream.ok) {
        const contentType =
          upstream.headers.get("content-type") || "image/png";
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
