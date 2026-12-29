import { NextRequest, NextResponse } from "next/server";
import { guardSameOrigin } from "@/libs/security/originGuard";
import { checkMemoryRateLimit, getClientIp } from "@/libs/security/apiHelpers";

export type CommentCategory = "review" | "request" | "bug" | "flex";

export type GenshinComment = {
  id: string;
  nickname: string;
  category: CommentCategory;
  body: string;
  likes: number;
  createdAt: string;
};

const REDIS_KEY = "nsproduce:genshin:comments:v1";
const MAX_COMMENTS = 50;
const RATE_LIMIT_MS = 15_000;
const LIKE_RATE_LIMIT_MS = 3_000;

const VALID_CATEGORIES: CommentCategory[] = [
  "review",
  "request",
  "bug",
  "flex",
];

// 環境変数未設定時（ローカル開発・Redis接続前）のインメモリフォールバック
const memoryStore: GenshinComment[] = [
  {
    id: "welcome-1",
    nickname: "NSproduce",
    category: "review",
    body: "原神ビルド＆スコア計算機をご利用いただきありがとうございます！使ってみた感想や「こんな機能がほしい！」などの要望があれば、ぜひお気軽にコメントを残してください。",
    likes: 1,
    createdAt: new Date("2026-12-20T12:00:00+09:00").toISOString(),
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
  if (!res.ok) {
    throw new Error(`Redis error: ${res.status}`);
  }
  const json = (await res.json()) as { result: T };
  return json.result;
}

async function readComments(): Promise<{
  comments: GenshinComment[];
  persistent: boolean;
}> {
  const cfg = getRedisConfig();
  if (!cfg) {
    return { comments: [...memoryStore], persistent: false };
  }

  try {
    const raw = await redisCommand<string | null>(cfg, ["GET", REDIS_KEY]);
    if (!raw) {
      return { comments: [...memoryStore], persistent: true };
    }
    const parsed = JSON.parse(raw) as GenshinComment[];
    return {
      comments: Array.isArray(parsed) ? parsed : [],
      persistent: true,
    };
  } catch {
    return { comments: [...memoryStore], persistent: false };
  }
}

async function writeComments(comments: GenshinComment[]): Promise<boolean> {
  const trimmed = comments.slice(0, MAX_COMMENTS);
  const cfg = getRedisConfig();
  if (!cfg) {
    memoryStore.length = 0;
    memoryStore.push(...trimmed);
    return false;
  }

  try {
    await redisCommand(cfg, ["SET", REDIS_KEY, JSON.stringify(trimmed)]);
    return true;
  } catch {
    memoryStore.length = 0;
    memoryStore.push(...trimmed);
    return false;
  }
}

function containsSpamUrl(text: string): boolean {
  return /(https?:\/\/|www\.)/i.test(text);
}

export async function GET(req: NextRequest) {
  const blocked = guardSameOrigin(req);
  if (blocked) return blocked;
  const { comments, persistent } = await readComments();
  return NextResponse.json({ comments, persistent });
}

export async function POST(req: NextRequest) {
  const blocked = guardSameOrigin(req, { requireHeader: true });
  if (blocked) return blocked;
  const ip = getClientIp(req);
  const lastPost = ipLastPostMap.get(ip) ?? 0;
  if (Date.now() - lastPost < RATE_LIMIT_MS) {
    return NextResponse.json(
      { error: "連続投稿は少し時間を空けてからお試しください。" },
      { status: 429 }
    );
  }

  try {
    const payload = (await req.json()) as {
      nickname?: string;
      category?: string;
      body?: string;
    };

    const rawBody = (payload.body ?? "").trim();
    const rawNick = (payload.nickname ?? "").trim();
    const category = VALID_CATEGORIES.includes(
      payload.category as CommentCategory
    )
      ? (payload.category as CommentCategory)
      : "review";

    if (rawBody.length < 2) {
      return NextResponse.json(
        { error: "コメントは2文字以上で入力してください。" },
        { status: 400 }
      );
    }
    if (rawBody.length > 280) {
      return NextResponse.json(
        { error: "コメントは280文字以内で入力してください。" },
        { status: 400 }
      );
    }
    if (containsSpamUrl(rawBody) || containsSpamUrl(rawNick)) {
      return NextResponse.json(
        { error: "スパム防止のため、URLを含むコメントは投稿できません。" },
        { status: 400 }
      );
    }

    const newComment: GenshinComment = {
      id: `c-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      nickname: rawNick.slice(0, 20) || "旅人",
      category,
      body: rawBody,
      likes: 0,
      createdAt: new Date().toISOString(),
    };

    const { comments } = await readComments();
    const next = [newComment, ...comments].slice(0, MAX_COMMENTS);
    const persistent = await writeComments(next);
    ipLastPostMap.set(ip, Date.now());

    return NextResponse.json(
      { comment: newComment, comments: next, persistent },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "コメントの投稿に失敗しました。" },
      { status: 400 }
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
    const payload = (await req.json()) as { id?: string };
    const targetId = (payload.id ?? "").trim();
    if (!targetId) {
      return NextResponse.json({ error: "Invalid comment id" }, { status: 400 });
    }

    const { comments } = await readComments();
    const idx = comments.findIndex((c) => c.id === targetId);
    if (idx === -1) {
      return NextResponse.json({ error: "Comment not found" }, { status: 404 });
    }

    const updated = comments.map((c) =>
      c.id === targetId ? { ...c, likes: (c.likes ?? 0) + 1 } : c
    );
    const persistent = await writeComments(updated);

    return NextResponse.json({ comments: updated, persistent });
  } catch {
    return NextResponse.json(
      { error: "いいねの更新に失敗しました。" },
      { status: 400 }
    );
  }
}
