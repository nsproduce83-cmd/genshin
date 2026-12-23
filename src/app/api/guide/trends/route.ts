import { NextResponse } from "next/server";
import { guardSameOrigin } from "@/libs/security/originGuard";
import { GAME_PRESETS } from "@/lib/guide/presets";
import type { GamePresetId } from "@/lib/guide/types";

export const runtime = "nodejs";

const VALID_GAMES = new Set<GamePresetId>(["genshin", "hsr", "zzz", "mh", "general"]);

const SEED_QUERIES: Record<GamePresetId, string[]> = {
  genshin: ["原神 ビルド", "原神 解説"],
  hsr: ["崩壊スターレイル ビルド", "崩壊スターレイル 解説"],
  zzz: ["ゼンゼロ ビルド", "ゼンゼロ 解説"],
  mh: ["モンハンワイルズ 装備", "モンハンワイルズ 攻略"],
  general: ["攻略 おすすめ 解説", "最強装備 解説"],
};

const EXCLUDE_WORDS = [
  "ビルドカード",
  "リーク",
  "ガチャ演出",
  "公式",
  "bgm",
  "pv",
  "壁紙",
  "反応集",
  "切り抜き",
];

async function fetchYouTubeSuggest(seed: string): Promise<string[]> {
  const url = new URL("https://suggestqueries.google.com/complete/search");
  url.searchParams.set("client", "firefox");
  url.searchParams.set("ds", "yt");
  url.searchParams.set("hl", "ja");
  url.searchParams.set("gl", "jp");
  url.searchParams.set("q", seed);

  const res = await fetch(url.toString(), {
    headers: {
      "User-Agent": "Mozilla/5.0",
    },
    next: { revalidate: 21600 }, // 6時間キャッシュ
  });
  if (!res.ok) return [];
  const json = (await res.json()) as [string, string[]];
  return Array.isArray(json?.[1]) ? json[1] : [];
}

function cleanSuggestion(raw: string, gameId: GamePresetId, seed: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.toLowerCase() === seed.toLowerCase()) return null;

  const lower = trimmed.toLowerCase();
  if (EXCLUDE_WORDS.some((w) => lower.includes(w))) {
    return null;
  }

  const preset = GAME_PRESETS[gameId];
  let display = trimmed;
  // ホヨバ系はタブでゲーム名が選択済みなので先頭の重複ゲーム名を軽く整える
  if (gameId === "genshin" || gameId === "hsr" || gameId === "zzz") {
    const prefix = preset.searchPrefix;
    if (prefix && display.startsWith(`${prefix} `)) {
      display = display.slice(prefix.length + 1).trim();
    } else if (prefix && display.endsWith(` ${prefix}`)) {
      display = display.slice(0, -(prefix.length + 1)).trim();
    }
  }

  if (display.length < 3 || display.length > 36) return null;
  return display;
}

export async function GET(req: Request) {
  const blocked = guardSameOrigin(req, { requireHeader: false });
  if (blocked) return blocked;

  const { searchParams } = new URL(req.url);
  const rawGame = searchParams.get("gameId") ?? "genshin";
  const gameId: GamePresetId = VALID_GAMES.has(rawGame as GamePresetId)
    ? (rawGame as GamePresetId)
    : "genshin";

  const preset = GAME_PRESETS[gameId];
  const seeds = SEED_QUERIES[gameId];

  try {
    const results = await Promise.all(seeds.map((seed) => fetchYouTubeSuggest(seed)));
    const seen = new Set<string>();
    const trends: string[] = [];

    // 各シードからバランスよく交互に採用
    const maxLen = Math.max(...results.map((r) => r.length), 0);
    for (let i = 0; i < maxLen && trends.length < 6; i++) {
      for (let s = 0; s < seeds.length && trends.length < 6; s++) {
        const raw = results[s]?.[i];
        if (!raw) continue;
        const cleaned = cleanSuggestion(raw, gameId, seeds[s]);
        if (!cleaned) continue;
        const key = cleaned.toLowerCase().replace(/\s+/g, "");
        if (seen.has(key)) continue;
        seen.add(key);
        trends.push(cleaned);
      }
    }

    if (trends.length > 0) {
      return NextResponse.json({
        gameId,
        source: "youtube_suggest",
        queries: trends,
      });
    }
  } catch (err) {
    console.warn("[guide/trends] fallback to presets:", err);
  }

  return NextResponse.json({
    gameId,
    source: "fallback",
    queries: preset.sampleQueries,
  });
}
