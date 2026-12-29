import { NextRequest, NextResponse } from "next/server";
import { guardSameOrigin } from "@/libs/security/originGuard";
import {
  checkMemoryRateLimit,
  getClientIp,
  sanitizeIconUrl,
} from "@/libs/security/apiHelpers";
import type { ElementType, ScoreBasis } from "@/libs/genshin/types";

export type CharacterRankingEntry = {
  id: string;
  key: string; // uidHash + avatarId で同一プレイヤー×同一キャラの重複防止
  uid: string;
  nickname: string;
  avatarId: number;
  charName: string;
  element: ElementType;
  iconUrl: string;
  level: number;
  constellation: number;
  weaponName: string;
  scoreBasis: ScoreBasis;
  score: number;
  rank: string;
  updatedAt: string;
};

export type PartyRankingEntry = {
  id: string;
  key: string; // uidHash + sorted avatarIds
  uid: string;
  nickname: string;
  partyName: string;
  members: {
    avatarId: number;
    name: string;
    element: ElementType;
    iconUrl: string;
    score: number;
  }[];
  resonances: string[];
  totalScore: number;
  avgScore: number;
  updatedAt: string;
};

type RankingStore = {
  characters: CharacterRankingEntry[];
  parties: PartyRankingEntry[];
};

const REDIS_KEY = "nsproduce:genshin:ranking:v1";
const MAX_CHAR_ENTRIES = 30;
const MAX_PARTY_ENTRIES = 20;
const RATE_LIMIT_MS = 10_000;
const ipLastSubmitMap = new Map<string, number>();

const memoryStore: RankingStore = {
  characters: [],
  parties: [],
};

function getRedisConfig(): { url: string; token: string } | null {
  const url =
    process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "";
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    process.env.KV_REST_API_TOKEN ||
    "";
  if (!url || !token) return null;
  return { url: url.replace(/\/$/, ""), token };
}

async function redisCommand<T>(
  cfg: { url: string; token: string },
  command: (string | number)[]
): Promise<T> {
  const res = await fetch(cfg.url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(command),
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Redis error: ${res.status}`);
  }
  const json = (await res.json()) as { result: T };
  return json.result;
}

async function readStore(): Promise<{ store: RankingStore; persistent: boolean }> {
  const cfg = getRedisConfig();
  if (!cfg) {
    return {
      store: {
        characters: [...memoryStore.characters],
        parties: [...memoryStore.parties],
      },
      persistent: false,
    };
  }

  try {
    const raw = await redisCommand<string | null>(cfg, ["GET", REDIS_KEY]);
    if (!raw) {
      return { store: { characters: [], parties: [] }, persistent: true };
    }
    const parsed = JSON.parse(raw) as Partial<RankingStore>;
    return {
      store: {
        characters: Array.isArray(parsed.characters) ? parsed.characters : [],
        parties: Array.isArray(parsed.parties) ? parsed.parties : [],
      },
      persistent: true,
    };
  } catch {
    return {
      store: {
        characters: [...memoryStore.characters],
        parties: [...memoryStore.parties],
      },
      persistent: false,
    };
  }
}

async function writeStore(store: RankingStore): Promise<boolean> {
  const normalized: RankingStore = {
    characters: [...store.characters]
      .sort((a, b) => b.score - a.score)
      .slice(0, MAX_CHAR_ENTRIES),
    parties: [...store.parties]
      .sort((a, b) => b.totalScore - a.totalScore)
      .slice(0, MAX_PARTY_ENTRIES),
  };

  const cfg = getRedisConfig();
  if (!cfg) {
    memoryStore.characters = normalized.characters;
    memoryStore.parties = normalized.parties;
    return false;
  }

  try {
    await redisCommand(cfg, ["SET", REDIS_KEY, JSON.stringify(normalized)]);
    return true;
  } catch {
    memoryStore.characters = normalized.characters;
    memoryStore.parties = normalized.parties;
    return false;
  }
}

function simpleHash(input: string): string {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

export async function GET(req: NextRequest) {
  const blocked = guardSameOrigin(req);
  if (blocked) return blocked;
  const { store, persistent } = await readStore();
  return NextResponse.json({
    characters: store.characters,
    parties: store.parties,
    persistent,
  });
}

export async function POST(req: NextRequest) {
  const blocked = guardSameOrigin(req, { requireHeader: true });
  if (blocked) return blocked;
  if (!checkMemoryRateLimit(ipLastSubmitMap, getClientIp(req), RATE_LIMIT_MS)) {
    return NextResponse.json(
      { error: "連続登録は少し時間を空けてからお試しください。" },
      { status: 429 }
    );
  }
  try {
    const body = (await req.json()) as {
      type?: "character" | "party";
      uid?: string;
      agreeUidPublic?: boolean;
      nickname?: string;
      // character entry
      avatarId?: number;
      charName?: string;
      element?: ElementType;
      iconUrl?: string;
      level?: number;
      constellation?: number;
      weaponName?: string;
      scoreBasis?: ScoreBasis;
      score?: number;
      rank?: string;
      // party entry
      partyName?: string;
      members?: PartyRankingEntry["members"];
      resonances?: string[];
      totalScore?: number;
      avgScore?: number;
    };

    const uid = String(body.uid ?? "").trim();
    if (!/^\d{9,10}$/.test(uid)) {
      return NextResponse.json(
        { error: "実UIDで取得したビルドのみランキング登録できます。" },
        { status: 400 }
      );
    }
    if (!body.agreeUidPublic) {
      return NextResponse.json(
        { error: "公平性のため、UID公開への同意が必要です。" },
        { status: 400 }
      );
    }

    const nickname = (body.nickname ?? "").trim().slice(0, 20) || "旅人";
    const uidHash = simpleHash(uid);
    const { store } = await readStore();

    if (body.type === "character") {
      const score = Math.round(Number(body.score ?? 0) * 10) / 10;
      if (!Number.isFinite(score) || score <= 0 || score > 350) {
        return NextResponse.json(
          { error: "スコア値が不正です。" },
          { status: 400 }
        );
      }

      const avatarId = Number(body.avatarId ?? 0);
      const charName = String(body.charName ?? "").trim().slice(0, 24);
      if (!avatarId || !charName) {
        return NextResponse.json(
          { error: "キャラクター情報が不足しています。" },
          { status: 400 }
        );
      }

      const key = `${uidHash}:${avatarId}`;
      const existing = store.characters.find((c) => c.key === key);
      const entry: CharacterRankingEntry = {
        id: existing?.id ?? `cr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        key,
        uid,
        nickname,
        avatarId,
        charName,
        element: body.element ?? "Unknown",
        iconUrl: sanitizeIconUrl(body.iconUrl),
        level: Math.min(100, Math.max(1, Number(body.level ?? 90))),
        constellation: Math.min(6, Math.max(0, Number(body.constellation ?? 0))),
        weaponName: String(body.weaponName ?? "").slice(0, 32),
        scoreBasis: body.scoreBasis ?? "atk",
        score: existing ? Math.max(existing.score, score) : score,
        rank: String(body.rank ?? "B").slice(0, 4),
        updatedAt: new Date().toISOString(),
      };

      const nextChars = [
        entry,
        ...store.characters.filter((c) => c.key !== key),
      ].sort((a, b) => b.score - a.score);

      const nextStore: RankingStore = {
        characters: nextChars.slice(0, MAX_CHAR_ENTRIES),
        parties: store.parties,
      };
      const persistent = await writeStore(nextStore);

      return NextResponse.json({
        characters: nextStore.characters,
        parties: nextStore.parties,
        persistent,
      });
    }

    if (body.type === "party") {
      const members = Array.isArray(body.members) ? body.members.slice(0, 4) : [];
      if (members.length < 2) {
        return NextResponse.json(
          { error: "編成ランキングは2人以上（推奨4人）の編成で登録できます。" },
          { status: 400 }
        );
      }

      const totalScore = Math.round(Number(body.totalScore ?? 0) * 10) / 10;
      const avgScore = Math.round(Number(body.avgScore ?? 0) * 10) / 10;
      if (!Number.isFinite(totalScore) || totalScore <= 0 || totalScore > 1400) {
        return NextResponse.json(
          { error: "編成スコア値が不正です。" },
          { status: 400 }
        );
      }

      const sortedIds = members
        .map((m) => m.avatarId)
        .sort((a, b) => a - b)
        .join("-");
      const key = `${uidHash}:${sortedIds}`;
      const existing = store.parties.find((p) => p.key === key);
      const partyName =
        String(body.partyName ?? "").trim().slice(0, 26) ||
        `${members[0].name}編成`;

      const entry: PartyRankingEntry = {
        id: existing?.id ?? `pr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        key,
        uid,
        nickname,
        partyName,
        members: members.map((m) => ({
          avatarId: Number(m.avatarId),
          name: String(m.name).slice(0, 20),
          element: m.element ?? "Unknown",
          iconUrl: sanitizeIconUrl(m.iconUrl),
          score: Math.round(Number(m.score ?? 0) * 10) / 10,
        })),
        resonances: Array.isArray(body.resonances)
          ? body.resonances.slice(0, 3).map((r) => String(r).slice(0, 20))
          : [],
        totalScore: existing ? Math.max(existing.totalScore, totalScore) : totalScore,
        avgScore,
        updatedAt: new Date().toISOString(),
      };

      const nextParties = [
        entry,
        ...store.parties.filter((p) => p.key !== key),
      ].sort((a, b) => b.totalScore - a.totalScore);

      const nextStore: RankingStore = {
        characters: store.characters,
        parties: nextParties.slice(0, MAX_PARTY_ENTRIES),
      };
      const persistent = await writeStore(nextStore);

      return NextResponse.json({
        characters: nextStore.characters,
        parties: nextStore.parties,
        persistent,
      });
    }

    return NextResponse.json({ error: "Invalid ranking type" }, { status: 400 });
  } catch {
    return NextResponse.json(
      { error: "ランキングの登録に失敗しました。" },
      { status: 400 }
    );
  }
}
