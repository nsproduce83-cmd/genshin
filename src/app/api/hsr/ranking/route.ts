import { NextRequest, NextResponse } from "next/server";
import { guardSameOrigin } from "@/libs/security/originGuard";
import {
  checkMemoryRateLimit,
  getClientIp,
  sanitizeIconUrl,
} from "@/libs/security/apiHelpers";
import type { HsrElementType, HsrScoreBasis } from "@/libs/hsr/types";

export type HsrCharRankingEntry = {
  id: string;
  key: string;
  uid: string;
  nickname: string;
  charId: string;
  charName: string;
  element: HsrElementType;
  pathLabel: string;
  iconUrl: string;
  level: number;
  rankNum: number; // 星魂
  lightConeName: string;
  spd: number;
  scoreBasis: HsrScoreBasis;
  score: number;
  grade: string;
  updatedAt: string;
};

export type HsrPartyRankingEntry = {
  id: string;
  key: string;
  uid: string;
  nickname: string;
  partyName: string;
  members: {
    id: string;
    name: string;
    element: HsrElementType;
    iconUrl: string;
    spd: number;
    score: number;
  }[];
  totalScore: number;
  avgScore: number;
  updatedAt: string;
};

type HsrRankingStore = {
  characters: HsrCharRankingEntry[];
  parties: HsrPartyRankingEntry[];
};

const REDIS_KEY = "nsproduce:hsr:ranking:v1";
const MAX_CHAR_ENTRIES = 30;
const MAX_PARTY_ENTRIES = 20;
const RATE_LIMIT_MS = 10_000;
const ipLastSubmitMap = new Map<string, number>();

const memoryStore: HsrRankingStore = {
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
  if (!res.ok) throw new Error(`Redis error: ${res.status}`);
  const json = (await res.json()) as { result: T };
  return json.result;
}

async function readStore(): Promise<HsrRankingStore> {
  const cfg = getRedisConfig();
  if (!cfg) {
    return {
      characters: [...memoryStore.characters],
      parties: [...memoryStore.parties],
    };
  }
  try {
    const raw = await redisCommand<string | null>(cfg, ["GET", REDIS_KEY]);
    if (!raw) return { characters: [], parties: [] };
    const parsed = JSON.parse(raw) as Partial<HsrRankingStore>;
    return {
      characters: Array.isArray(parsed.characters) ? parsed.characters : [],
      parties: Array.isArray(parsed.parties) ? parsed.parties : [],
    };
  } catch {
    return {
      characters: [...memoryStore.characters],
      parties: [...memoryStore.parties],
    };
  }
}

async function writeStore(store: HsrRankingStore): Promise<void> {
  const normalized: HsrRankingStore = {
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
    return;
  }
  try {
    await redisCommand(cfg, ["SET", REDIS_KEY, JSON.stringify(normalized)]);
  } catch {
    memoryStore.characters = normalized.characters;
    memoryStore.parties = normalized.parties;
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
  const store = await readStore();
  return NextResponse.json(store);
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
      charId?: string;
      charName?: string;
      element?: HsrElementType;
      pathLabel?: string;
      iconUrl?: string;
      level?: number;
      rankNum?: number;
      lightConeName?: string;
      spd?: number;
      scoreBasis?: HsrScoreBasis;
      score?: number;
      grade?: string;
      partyName?: string;
      members?: {
        id: string;
        name: string;
        element: HsrElementType;
        iconUrl: string;
        spd: number;
        score: number;
      }[];
    };

    const uid = (body.uid ?? "").trim();
    if (!/^\d{9,10}$/.test(uid) || uid === "800000000") {
      return NextResponse.json(
        { error: "デモUIDや不正なUIDは全国ランキングへ登録できません。" },
        { status: 400 }
      );
    }
    if (!body.agreeUidPublic) {
      return NextResponse.json(
        { error: "UID公開への同意が必要です。" },
        { status: 400 }
      );
    }

    const nickname = (body.nickname ?? "").trim().slice(0, 20) || "開拓者";
    const store = await readStore();
    const now = new Date().toISOString();

    if (body.type === "character") {
      const score = Math.round(Number(body.score ?? 0) * 10) / 10;
      if (!Number.isFinite(score) || score <= 0 || score > 450) {
        return NextResponse.json(
          { error: "スコア値が不正です。" },
          { status: 400 }
        );
      }
      const charId = String(body.charId ?? "").trim();
      const charName = (body.charName ?? "").trim().slice(0, 24);
      if (!charId || !charName) {
        return NextResponse.json(
          { error: "キャラクター情報が不足しています。" },
          { status: 400 }
        );
      }

      const key = `${simpleHash(uid)}:${charId}`;
      const entry: HsrCharRankingEntry = {
        id: `hsr-c-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        key,
        uid,
        nickname,
        charId,
        charName,
        element: body.element ?? "Unknown",
        pathLabel: (body.pathLabel ?? "").slice(0, 12),
        iconUrl: sanitizeIconUrl(body.iconUrl),
        level: Math.min(80, Math.max(1, Number(body.level ?? 80))),
        rankNum: Math.min(6, Math.max(0, Number(body.rankNum ?? 0))),
        lightConeName: (body.lightConeName ?? "").slice(0, 32),
        spd: Math.round(Number(body.spd ?? 100) * 10) / 10,
        scoreBasis: body.scoreBasis ?? "crit_atk",
        score,
        grade: (body.grade ?? "B").slice(0, 4),
        updatedAt: now,
      };

      const filtered = store.characters.filter((c) => c.key !== key);
      store.characters = [entry, ...filtered]
        .sort((a, b) => b.score - a.score)
        .slice(0, MAX_CHAR_ENTRIES);

      await writeStore(store);
      return NextResponse.json(store);
    }

    if (body.type === "party") {
      const rawMembers = Array.isArray(body.members)
        ? body.members.slice(0, 4)
        : [];
      if (rawMembers.length < 2) {
        return NextResponse.json(
          { error: "編成ランキングは2人以上で登録してください。" },
          { status: 400 }
        );
      }

      const members = rawMembers.map((m) => ({
        id: String(m.id ?? ""),
        name: String(m.name ?? "").slice(0, 20),
        element: m.element ?? ("Unknown" as HsrElementType),
        iconUrl: sanitizeIconUrl(m.iconUrl),
        spd: Math.round(Number(m.spd ?? 100) * 10) / 10,
        score: Math.min(450, Math.max(0, Math.round(Number(m.score ?? 0) * 10) / 10)),
      }));

      const totalScore =
        Math.round(members.reduce((acc, m) => acc + m.score, 0) * 10) / 10;
      const avgScore = Math.round((totalScore / members.length) * 10) / 10;
      const sortedIds = [...members]
        .map((m) => m.id)
        .sort()
        .join(",");
      const key = `${simpleHash(uid)}:${sortedIds}`;

      const entry: HsrPartyRankingEntry = {
        id: `hsr-p-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        key,
        uid,
        nickname,
        partyName:
          (body.partyName ?? "").trim().slice(0, 24) ||
          members
            .map((m) => m.name)
            .slice(0, 2)
            .join("・") + "編成",
        members,
        totalScore,
        avgScore,
        updatedAt: now,
      };

      const filtered = store.parties.filter((p) => p.key !== key);
      store.parties = [entry, ...filtered]
        .sort((a, b) => b.totalScore - a.totalScore)
        .slice(0, MAX_PARTY_ENTRIES);

      await writeStore(store);
      return NextResponse.json(store);
    }

    return NextResponse.json({ error: "種別が不正です。" }, { status: 400 });
  } catch {
    return NextResponse.json(
      { error: "ランキングの登録に失敗しました。" },
      { status: 500 }
    );
  }
}
