import { NextResponse } from "next/server";
import { guardSameOrigin } from "@/libs/security/originGuard";
import { safeRasterImageContentType } from "@/libs/security/apiHelpers";

const ALLOWED_PREFIXES = ["icon/", "image/"];

export async function GET(request: Request) {
  const blocked = guardSameOrigin(request);
  if (blocked) return blocked;

  const { searchParams } = new URL(request.url);
  const rawPath = (searchParams.get("path") ?? "").trim().replace(/^\/+/, "");

  if (
    !rawPath ||
    rawPath.includes("..") ||
    !/^[a-zA-Z0-9_./-]+$/.test(rawPath) ||
    !ALLOWED_PREFIXES.some((p) => rawPath.startsWith(p))
  ) {
    return new NextResponse("Invalid image path", { status: 400 });
  }

  const urls = [
    `https://cdn.jsdelivr.net/gh/Mar-7th/StarRailRes@master/${rawPath}`,
    `https://raw.githubusercontent.com/Mar-7th/StarRailRes/master/${rawPath}`,
  ];

  for (const url of urls) {
    try {
      const upstream = await fetch(url, {
        next: { revalidate: 86400 },
      });
      if (!upstream.ok) continue;
      const contentType = safeRasterImageContentType(
        upstream.headers.get("content-type")
      );
      if (!contentType) continue;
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
