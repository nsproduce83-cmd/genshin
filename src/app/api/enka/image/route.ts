import { NextRequest, NextResponse } from "next/server";

const ALLOWED_PREFIX = "https://enka.network/ui/";

export async function GET(request: NextRequest) {
  const targetUrl = request.nextUrl.searchParams.get("url");

  if (!targetUrl || !targetUrl.startsWith(ALLOWED_PREFIX)) {
    return NextResponse.json({ error: "Invalid image URL" }, { status: 400 });
  }

  // パストラバーサル等を防止
  const rest = targetUrl.slice(ALLOWED_PREFIX.length);
  if (!/^[A-Za-z0-9_.\-/]+\.(png|webp|jpg|jpeg)$/.test(rest)) {
    return NextResponse.json({ error: "Invalid image path" }, { status: 400 });
  }

  try {
    const upstream = await fetch(targetUrl, {
      headers: { "User-Agent": "NSproduceLab/1.0" },
      next: { revalidate: 86400 },
    });

    if (!upstream.ok) {
      return NextResponse.json(
        { error: "Failed to fetch image" },
        { status: upstream.status }
      );
    }

    const contentType = upstream.headers.get("content-type") || "image/png";
    const buffer = await upstream.arrayBuffer();

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=86400, s-maxage=86400",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Image proxy error" },
      { status: 502 }
    );
  }
}
