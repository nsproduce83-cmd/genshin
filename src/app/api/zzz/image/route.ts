import { NextResponse } from "next/server";
import { guardSameOrigin } from "@/libs/security/originGuard";
import { safeRasterImageContentType } from "@/libs/security/apiHelpers";

export async function GET(request: Request) {
  const blocked = guardSameOrigin(request);
  if (blocked) return blocked;

  const { searchParams } = new URL(request.url);
  const rawPath = (searchParams.get("path") ?? "").trim().replace(/^\/+/, "");

  if (
    !rawPath ||
    rawPath.includes("..") ||
    !/^[a-zA-Z0-9_.:/-]+$/.test(rawPath)
  ) {
    return new NextResponse("Invalid image path", { status: 400 });
  }

  const urls: string[] = [];
  if (rawPath.startsWith("hakush:")) {
    const clean = rawPath
      .slice("hakush:".length)
      .replace(/^\/+/, "")
      .replace(/^UI\//i, "");
    const baseNoExt = clean.replace(/\.(png|webp)$/i, "");
    const fileOnly = baseNoExt.split("/").pop() ?? baseNoExt;
    urls.push(
      `https://api.hakush.in/zzz/UI/${fileOnly}.webp`,
      `https://api.hakush.in/zzz/UI/${fileOnly}.png`,
      `https://api.hakush.in/zzz/UI/${baseNoExt}.webp`,
      `https://api.hakush.in/zzz/UI/${baseNoExt}.png`,
      `https://enka.network/ui/zzz/${fileOnly}.png`
    );
  } else {
    const baseName =
      rawPath.split("/").pop()?.replace(/\.(png|webp)$/i, "") ?? "";
    urls.push(
      `https://enka.network/${rawPath}`,
      `https://enka.network/ui/zzz/${rawPath}`,
      ...(baseName
        ? [
            `https://enka.network/ui/zzz/${baseName}.png`,
            `https://api.hakush.in/zzz/UI/${baseName}.webp`,
            `https://api.hakush.in/zzz/UI/${baseName}.png`,
          ]
        : [])
    );
  }

  const uniqueUrls = Array.from(new Set(urls));

  for (const url of uniqueUrls) {
    try {
      const upstream = await fetch(url, { next: { revalidate: 86400 } });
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
