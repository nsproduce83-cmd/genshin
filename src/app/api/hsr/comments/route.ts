import { NextRequest, NextResponse } from "next/server";
import { guardSameOrigin } from "@/libs/security/originGuard";
import { checkMemoryRateLimit, getClientIp } from "@/libs/security/apiHelpers";

export type HsrCommentCategory = "review" | "request" | "bug" | "flex";

export type HsrComment = {
  id: string;
  nickname: string;
  category: HsrCommentCategory;
  body: string;
  likes: number;
  createdAt: string;
};

const REDIS_KEY = "nsproduce:hsr:comments:v1";
const MAX_COMMENTS = 50;
const RATE_LIMIT_MS = 15_000;
const LIKE_RATE_LIMIT_MS = 3_000;
const VALID_CATEGORIES: HsrCommentCategory[] = [
  "review",
  "request",
  "bug",
  "flex",
];

const memoryStore: HsrComment[] = [
  {
    id: "hsr-welcome-1",
    nickname: "NSproduce",
    category: "review",
    body: "崩壊：スターレイル 遺物スコア＆速度計算機をご利用いただきありがとうございます！使ってみた感想や追加してほしい機能、自慢の遺物スコアなどをぜひ気軽に投稿してください。",
    likes: 1,
    createdAt: new Date("2026-12-22T09:00:00+09:00").toISOString(),
  },
];

const ipLastPostMap = new Map<string, number>();
const ipLastLikeMap = new Map<string, number>();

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

async function readComments(): Promise<HsrComment[]> {
  const cfg = getRedisConfig();
  if (!cfg) return [...memoryStore];
  try {
    const raw = await redisCommand<string | null>(cfg, ["GET", REDIS_KEY]);
    if (!raw) return [...memoryStore];
    const parsed = JSON.parse(raw) as HsrComment[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [...memoryStore];
  }
}

async function writeComments(comments: HsrComment[]): Promise<void> {
  const trimmed = comments.slice(0, MAX_COMMENTS);
  const cfg = getRedisConfig();
  if (!cfg) {
    memoryStore.length = 0;
    memoryStore.push(...trimmed);
    return;
  }
  try {
    await redisCommand(cfg, ["SET", REDIS_KEY, JSON.stringify(trimmed)]);
  } catch {
    memoryStore.length = 0;
    memoryStore.push(...trimmed);
  }
}

export async function GET(req: NextRequest) {
  const blocked = guardSameOrigin(req);
  if (blocked) return blocked;
  const comments = await readComments();
  return NextResponse.json({ comments });
}

export async function POST(req: NextRequest) {
  const blocked = guardSameOrigin(req, { requireHeader: true });
  if (blocked) return blocked;
  try {
    const ip = getClientIp(req);
    const last = ipLastPostMap.get(ip) ?? 0;
    if (Date.now() - last < RATE_LIMIT_MS) {
      return NextResponse.json(
        { error: "連続投稿は15秒ほど間隔をあけてください。" },
        { status: 429 }
      );
    }

    const json = (await req.json()) as {
      nickname?: string;
      category?: HsrCommentCategory;
      body?: string;
    };

    const body = (json.body ?? "").trim();
    if (body.length < 2 || body.length > 280) {
      return NextResponse.json(
        { error: "コメントは2〜280文字で入力してください。" },
        { status: 400 }
      );
    }
    if (/(https?:\/\/|www\.)/i.test(body)) {
      return NextResponse.json(
        { error: "URLを含むコメントは投稿できません。" },
        { status: 400 }
      );
    }

    const nickname = (json.nickname ?? "").trim().slice(0, 20) || "開拓者";
    const category: HsrCommentCategory = VALID_CATEGORIES.includes(
      json.category as HsrCommentCategory
    )
      ? (json.category as HsrCommentCategory)
      : "review";

    const current = await readComments();
    const nextItem: HsrComment = {
      id: `hsr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      nickname,
      category,
      body,
      likes: 0,
      createdAt: new Date().toISOString(),
    };
    const nextList = [nextItem, ...current].slice(0, MAX_COMMENTS);
    await writeComments(nextList);
    ipLastPostMap.set(ip, Date.now());

    return NextResponse.json({ comments: nextList });
  } catch {
    return NextResponse.json(
      { error: "コメントの投稿に失敗しました。" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const blocked = guardSameOrigin(req, { requireHeader: true });
  if (blocked) return blocked;
  if (!checkMemoryRateLimit(ipLastLikeMap, getClientIp(req), LIKE_RATE_LIMIT_MS)) {
    return NextResponse.json(
      { error: "連続操作は少し時間を空けてからお試しください。" },
      { status: 429 }
    );
  }
  try {
    const json = (await req.json()) as { id?: string };
    const id = (json.id ?? "").trim();
    if (!id) {
      return NextResponse.json({ error: "IDが不正です。" }, { status: 400 });
    }
    const current = await readComments();
    const nextList = current.map((c) =>
      c.id === id ? { ...c, likes: c.likes + 1 } : c
    );
    await writeComments(nextList);
    return NextResponse.json({ comments: nextList });
  } catch {
    return NextResponse.json({ error: "更新に失敗しました。" }, { status: 500 });
  }
}
