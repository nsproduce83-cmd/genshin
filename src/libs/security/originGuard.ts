import { NextResponse } from "next/server";

function extractHost(urlLike: string | null): string | null {
  if (!urlLike) return null;
  try {
    return new URL(urlLike).host.toLowerCase();
  } catch {
    return null;
  }
}

function getExpectedHost(req: Request): string | null {
  const fwd = req.headers.get("x-forwarded-host");
  if (fwd) return fwd.split(",")[0]?.trim().toLowerCase() || null;
  const host = req.headers.get("host");
  return host ? host.trim().toLowerCase() : null;
}

/**
 * 同一オリジン以外からのAPI直叩き・他サイトからのただ乗りを遮断するガード。
 * - `requireHeader = true`（AIスキャン等のPOST用）: Origin または Referer の一致を必須化
 * - `requireHeader = false`（GET系API用）: cross-site や不一致Origin/Refererを遮断
 */
export function guardSameOrigin(
  req: Request,
  options?: { requireHeader?: boolean }
): NextResponse | null {
  const expectedHost = getExpectedHost(req);
  if (!expectedHost) return null;

  const secFetchSite = (req.headers.get("sec-fetch-site") ?? "").toLowerCase();
  if (secFetchSite === "cross-site") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const originHost = extractHost(req.headers.get("origin"));
  const refererHost = extractHost(req.headers.get("referer"));
  const sourceHost = originHost ?? refererHost;

  if (sourceHost) {
    if (sourceHost !== expectedHost) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    return null;
  }

  if (options?.requireHeader) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return null;
}
