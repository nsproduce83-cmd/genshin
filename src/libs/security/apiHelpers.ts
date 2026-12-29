const SAFE_RASTER_IMAGE_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "image/gif",
  "image/avif",
]);

const ALLOWED_ICON_HOSTS = new Set([
  "enka.network",
  "gi.yatta.moe",
  "cdn.jsdelivr.net",
  "raw.githubusercontent.com",
  "api.hakush.in",
]);

/**
 * 上流画像プロキシの Content-Type が安全なラスター画像か検証する（HTML/SVG等を拒否）
 */
export function safeRasterImageContentType(raw: string | null): string | null {
  if (!raw) return "image/png";
  const mime = raw.split(";")[0]?.trim().toLowerCase() ?? "";
  return SAFE_RASTER_IMAGE_TYPES.has(mime) ? mime : null;
}

/**
 * ランキング登録等で受け取るアイコンURLを安全な内部API/許可CDNのみに制限する
 */
export function sanitizeIconUrl(raw: unknown): string {
  const s = String(raw ?? "").trim().slice(0, 220);
  if (!s) return "";
  if (
    (s.startsWith("/api/") || s.startsWith("/images/")) &&
    !s.startsWith("//") &&
    !s.includes("..")
  ) {
    return s;
  }
  try {
    const parsed = new URL(s);
    if (
      parsed.protocol === "https:" &&
      ALLOWED_ICON_HOSTS.has(parsed.hostname.toLowerCase())
    ) {
      return s;
    }
  } catch {
    return "";
  }
  return "";
}

export function getClientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]?.trim() || "unknown";
  return req.headers.get("x-real-ip")?.trim() || "unknown";
}

/**
 * インメモリ簡易レート制限（古いエントリの定期クリーンアップ付き）
 * 許可された場合は true、制限中の場合は false を返す
 */
export function checkMemoryRateLimit(
  map: Map<string, number>,
  key: string,
  windowMs: number,
  maxEntries = 500
): boolean {
  const now = Date.now();
  const last = map.get(key) ?? 0;
  if (now - last < windowMs) {
    return false;
  }
  map.set(key, now);
  if (map.size > maxEntries) {
    const cutoff = now - windowMs * 10;
    for (const [k, ts] of map) {
      if (ts < cutoff) map.delete(k);
    }
  }
  return true;
}
