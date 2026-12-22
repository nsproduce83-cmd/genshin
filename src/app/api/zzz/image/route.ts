import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawPath = (searchParams.get("path") ?? "").trim().replace(/^\/+/, "");

  if (
    !rawPath ||
    rawPath.includes("..") ||
    !/^[a-zA-Z0-9_./-]+$/.test(rawPath)
  ) {
    return new NextResponse("Invalid image path", { status: 400 });
  }

  const urls = [
    `https://enka.network/${rawPath}`,
    `https://enka.network/ui/zzz/${rawPath}`,
  ];

  for (const url of urls) {
    try {
      const upstream = await fetch(url, { next: { revalidate: 86400 } });
      if (!upstream.ok) continue;
      const contentType = upstream.headers.get("content-type") || "image/png";
      const buf = await upstream.arrayBuffer();
      return new NextResponse(buf, {
        status: 200,
        headers: {
          "Content-Type": contentType,
          "Cache-Control": "public, max-age=86400, s-maxage=604800",
        },
      });
    } catch {
      continue;
    }
  }

  return new NextResponse("Image not found", { status: 404 });
}
