import { NextRequest, NextResponse } from "next/server";
import { guardSameOrigin } from "@/libs/security/originGuard";
import {
  checkMemoryRateLimit,
  getClientIp,
  sanitizeIconUrl,
} from "@/libs/security/apiHelpers";
import type { ZzzElementType, ZzzScoreBasis } from "@/libs/zzz/types";

export type ZzzAgentRankingEntry = {
  id: string;
  key: string;
  uid: string;
  nickname: string;
  agentId: number;
  agentName: string;
  element: ZzzElementType;
  specialtyLabel: string;
  iconUrl: string;
  level: number;
  mindscape: number;
  weaponName: string;
  scoreBasis: ZzzScoreBasis;
  score: number;
  grade: string;
  updatedAt: string;
};

export type ZzzSquadRankingEntry = {
  id: string;
  key: string;
  uid: string;
  nickname: string;
  squadName: string;
  members: {
    id: number;
    name: string;
    element: ZzzElementType;
    iconUrl: string;
    score: number;
  }[];
  totalScore: number;
  avgScore: number;
  updatedAt: string;
};

type ZzzRankingStore = {
  agents: ZzzAgentRankingEntry[];
  squads: ZzzSquadRankingEntry[];
};

const REDIS_KEY = "nsproduce:zzz:ranking:v1";
const MAX_AGENTS = 30;
const MAX_SQUADS = 20;
const RATE_LIMIT_MS = 10_000;
const ipLastSubmitMap = new Map<string, number>();

const memoryStore: ZzzRankingStore = { agents: [], squads: [] };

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

async function readStore(): Promise<ZzzRankingStore> {
  const cfg = getRedisConfig();
  if (!cfg) return { agents: [...memoryStore.agents], squads: [...memoryStore.squads] };
  try {
    const raw = await redisCommand<string | null>(cfg, ["GET", REDIS_KEY]);
    if (!raw) return { agents: [], squads: [] };
    const parsed = JSON.parse(raw) as Partial<ZzzRankingStore>;
    return {
      agents: Array.isArray(parsed.agents) ? parsed.agents : [],
      squads: Array.isArray(parsed.squads) ? parsed.squads : [],
    };
  } catch {
    return { agents: [...memoryStore.agents], squads: [...memoryStore.squads] };
  }
}

async function writeStore(store: ZzzRankingStore): Promise<void> {
  const normalized: ZzzRankingStore = {
    agents: [...store.agents].sort((a, b) => b.score - a.score).slice(0, MAX_AGENTS),
    squads: [...store.squads].sort((a, b) => b.totalScore - a.totalScore).slice(0, MAX_SQUADS),
  };
  const cfg = getRedisConfig();
  if (!cfg) {
    memoryStore.agents = normalized.agents;
    memoryStore.squads = normalized.squads;
    return;
  }
  try {
    await redisCommand(cfg, ["SET", REDIS_KEY, JSON.stringify(normalized)]);
  } catch {
    memoryStore.agents = normalized.agents;
    memoryStore.squads = normalized.squads;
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
  return NextResponse.json(await readStore());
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
      type?: "agent" | "squad";
      uid?: string;
      agreeUidPublic?: boolean;
      nickname?: string;
      agentId?: number;
      agentName?: string;
      element?: ZzzElementType;
      specialtyLabel?: string;
      iconUrl?: string;
      level?: number;
      mindscape?: number;
      weaponName?: string;
      scoreBasis?: ZzzScoreBasis;
      score?: number;
      grade?: string;
      squadName?: string;
      members?: {
        id: number;
        name: string;
        element: ZzzElementType;
        iconUrl: string;
        score: number;
      }[];
    };

    const uid = (body.uid ?? "").trim();
    if (!/^\d{9,10}$/.test(uid) || uid === "1300000000") {
      return NextResponse.json(
        { error: "デモUIDや不正なUIDは登録できません。" },
        { status: 400 }
      );
    }
    if (!body.agreeUidPublic) {
      return NextResponse.json({ error: "UID公開への同意が必要です。" }, { status: 400 });
    }

    const nickname = (body.nickname ?? "").trim().slice(0, 20) || "プロキシ";
    const store = await readStore();
    const now = new Date().toISOString();

    if (body.type === "agent") {
      const score = Math.round(Number(body.score ?? 0) * 10) / 10;
      if (!Number.isFinite(score) || score <= 0 || score > 380) {
        return NextResponse.json({ error: "スコア値が不正です。" }, { status: 400 });
      }
      const agentId = Number(body.agentId ?? 0);
      const agentName = (body.agentName ?? "").trim().slice(0, 24);
      if (!agentId || !agentName) {
        return NextResponse.json({ error: "エージェント情報が不足しています。" }, { status: 400 });
      }

      const key = `${simpleHash(uid)}:${agentId}`;
      const entry: ZzzAgentRankingEntry = {
        id: `zzz-a-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        key,
        uid,
        nickname,
        agentId,
        agentName,
        element: body.element ?? "Unknown",
        specialtyLabel: (body.specialtyLabel ?? "").slice(0, 12),
        iconUrl: sanitizeIconUrl(body.iconUrl),
        level: Math.min(60, Math.max(1, Number(body.level ?? 60))),
        mindscape: Math.min(6, Math.max(0, Number(body.mindscape ?? 0))),
        weaponName: (body.weaponName ?? "").slice(0, 32),
        scoreBasis: body.scoreBasis ?? "crit_atk",
        score,
        grade: (body.grade ?? "B").slice(0, 4),
        updatedAt: now,
      };

      store.agents = [entry, ...store.agents.filter((a) => a.key !== key)]
        .sort((a, b) => b.score - a.score)
        .slice(0, MAX_AGENTS);
      await writeStore(store);
      return NextResponse.json(store);
    }

    if (body.type === "squad") {
      const rawMembers = Array.isArray(body.members) ? body.members.slice(0, 3) : [];
      if (rawMembers.length < 2) {
        return NextResponse.json(
          { error: "編成ランキングは2人以上で登録してください。" },
          { status: 400 }
        );
      }
      const members = rawMembers.map((m) => ({
        id: Number(m.id ?? 0),
        name: String(m.name ?? "").slice(0, 20),
        element: m.element ?? ("Unknown" as ZzzElementType),
        iconUrl: sanitizeIconUrl(m.iconUrl),
        score: Math.min(380, Math.max(0, Math.round(Number(m.score ?? 0) * 10) / 10)),
      }));
      const totalScore =
        Math.round(members.reduce((acc, m) => acc + m.score, 0) * 10) / 10;
      const avgScore = Math.round((totalScore / members.length) * 10) / 10;
      const key = `${simpleHash(uid)}:${[...members].map((m) => m.id).sort((a, b) => a - b).join(",")}`;

      const entry: ZzzSquadRankingEntry = {
        id: `zzz-s-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        key,
        uid,
        nickname,
        squadName:
          (body.squadName ?? "").trim().slice(0, 24) ||
          members.map((m) => m.name).join("・") + "編成",
        members,
        totalScore,
        avgScore,
        updatedAt: now,
      };
      store.squads = [entry, ...store.squads.filter((s) => s.key !== key)]
        .sort((a, b) => b.totalScore - a.totalScore)
        .slice(0, MAX_SQUADS);
      await writeStore(store);
      return NextResponse.json(store);
    }

    return NextResponse.json({ error: "種別が不正です。" }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "登録に失敗しました。" }, { status: 500 });
  }
}
