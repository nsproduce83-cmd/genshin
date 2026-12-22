"use client";

import { useEffect, useState } from "react";
import type {
  HsrComment,
  HsrCommentCategory,
} from "@/app/api/hsr/comments/route";

const CATEGORY_LABELS: Record<HsrCommentCategory, string> = {
  review: "感想",
  request: "機能要望",
  flex: "スコア自慢",
  bug: "不具合報告",
};

const LIKED_KEY = "nsproduce_hsr_liked_comments_v1";

function formatRelativeTime(iso: string): string {
  const date = new Date(iso);
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSec < 60) return "たった今";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}分前`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour}時間前`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 7) return `${diffDay}日前`;
  return date.toLocaleDateString("ja-JP", { month: "numeric", day: "numeric" });
}

export default function HsrCommentsBoard() {
  const [comments, setComments] = useState<HsrComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [likedIds, setLikedIds] = useState<string[]>([]);

  const [nickname, setNickname] = useState("");
  const [category, setCategory] = useState<HsrCommentCategory>("review");
  const [body, setBody] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(LIKED_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as string[];
        if (Array.isArray(parsed)) setLikedIds(parsed);
      }
    } catch {
      // ignore
    }

    fetch("/api/hsr/comments")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { comments?: HsrComment[] } | null) => {
        if (data?.comments) setComments(data.comments);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = body.trim();
    if (cleaned.length < 2) {
      setError("コメントは2文字以上で入力してください。");
      return;
    }

    setSubmitting(true);
    setError(null);
    setSuccess(false);
    try {
      const res = await fetch("/api/hsr/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nickname: nickname.trim(),
          category,
          body: cleaned,
        }),
      });
      const data = (await res.json()) as {
        comments?: HsrComment[];
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || "投稿に失敗しました。");
        return;
      }
      if (data.comments) setComments(data.comments);
      setBody("");
      setSuccess(true);
      setTimeout(() => setSuccess(false), 2600);
    } catch {
      setError("通信エラーが発生しました。");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLike = async (id: string) => {
    if (likedIds.includes(id)) return;
    const nextLiked = [...likedIds, id];
    setLikedIds(nextLiked);
    setComments((prev) =>
      prev.map((c) => (c.id === id ? { ...c, likes: c.likes + 1 } : c))
    );
    try {
      window.localStorage.setItem(LIKED_KEY, JSON.stringify(nextLiked));
    } catch {
      // ignore
    }
    try {
      await fetch("/api/hsr/comments", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
    } catch {
      // ignore
    }
  };

  return (
    <section className="h-panel">
      <div className="h-panel-head">
        <div>
          <span className="h-kicker">COMMUNITY COMMENTS</span>
          <h2 className="h-panel-title">
            みんなのコメント・感想・要望（ログイン不要）
          </h2>
        </div>
        <span className="h-note">
          {loading ? "読み込み中..." : `${comments.length}件`}
        </span>
      </div>

      <form onSubmit={handleSubmit} className="h-comment-form">
        <div className="h-comment-form__row">
          <input
            type="text"
            className="h-input"
            style={{ maxWidth: 260 }}
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            placeholder="ニックネーム（空欄なら「開拓者」）"
            maxLength={20}
          />
          <div className="h-comment-cats" role="radiogroup" aria-label="カテゴリ">
            {(Object.keys(CATEGORY_LABELS) as HsrCommentCategory[]).map((key) => (
              <button
                key={key}
                type="button"
                className={`h-comment-cat-pill ${
                  category === key ? "is-active" : ""
                }`}
                onClick={() => setCategory(key)}
              >
                {CATEGORY_LABELS[key]}
              </button>
            ))}
          </div>
        </div>

        <textarea
          className="h-comment-textarea"
          rows={3}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="使ってみた感想、追加してほしい機能、推しキャラの遺物スコア自慢などを気軽にどうぞ！（URL不可・280文字まで）"
          maxLength={280}
        />

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <span className="h-note">{body.length} / 280</span>
          <button
            type="submit"
            className="h-btn h-btn--primary"
            disabled={submitting || body.trim().length < 2}
          >
            {submitting ? "投稿中..." : "コメントを投稿"}
          </button>
        </div>

        {error && (
          <p className="h-alert" role="alert">
            {error}
          </p>
        )}
        {success && (
          <p className="h-note" style={{ color: "#6ee7b7" }} role="status">
            コメントを投稿しました！ありがとうございます ✦
          </p>
        )}
      </form>

      <div className="h-comment-list">
        {comments.map((item) => {
          const isLiked = likedIds.includes(item.id);
          return (
            <article key={item.id} className="h-comment-item">
              <div className="h-comment-item__head">
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span className="h-comment-badge">
                    {CATEGORY_LABELS[item.category] ?? "感想"}
                  </span>
                  <strong style={{ fontSize: 13 }}>{item.nickname}</strong>
                  <time className="h-note" dateTime={item.createdAt}>
                    {formatRelativeTime(item.createdAt)}
                  </time>
                </div>
                <button
                  type="button"
                  className={`h-comment-like ${isLiked ? "is-liked" : ""}`}
                  onClick={() => handleLike(item.id)}
                >
                  {isLiked ? "♥" : "♡"} {item.likes}
                </button>
              </div>
              <p
                style={{
                  margin: 0,
                  fontSize: 13,
                  lineHeight: 1.65,
                  color: "#e2e8f0",
                }}
              >
                {item.body}
              </p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
