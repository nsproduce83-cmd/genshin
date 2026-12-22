"use client";

import { useEffect, useState } from "react";
import type {
  ZzzComment,
  ZzzCommentCategory,
} from "@/app/api/zzz/comments/route";

const CAT_LABELS: Record<ZzzCommentCategory, string> = {
  review: "感想",
  request: "機能要望",
  flex: "スコア自慢",
  bug: "不具合報告",
};

const LIKED_KEY = "nsproduce_zzz_liked_comments_v1";

export default function ZzzCommentsBoard() {
  const [comments, setComments] = useState<ZzzComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [nickname, setNickname] = useState("");
  const [category, setCategory] = useState<ZzzCommentCategory>("review");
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
    fetch("/api/zzz/comments")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { comments?: ZzzComment[] } | null) => {
        if (d?.comments) setComments(d.comments);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (body.trim().length < 2) {
      setError("2文字以上で入力してください。");
      return;
    }
    setSubmitting(true);
    setError(null);
    setSuccess(false);
    try {
      const res = await fetch("/api/zzz/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nickname: nickname.trim(), category, body: body.trim() }),
      });
      const data = (await res.json()) as { comments?: ZzzComment[]; error?: string };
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
    const next = [...likedIds, id];
    setLikedIds(next);
    setComments((p) => p.map((c) => (c.id === id ? { ...c, likes: c.likes + 1 } : c)));
    try {
      window.localStorage.setItem(LIKED_KEY, JSON.stringify(next));
      await fetch("/api/zzz/comments", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
    } catch {
      // ignore
    }
  };

  return (
    <section className="z-panel">
      <div className="z-panel-head">
        <div>
          <span className="z-kicker">COMMUNITY</span>
          <h2 className="z-panel-title">みんなのコメント（ログイン不要）</h2>
        </div>
        <span className="z-note">{loading ? "..." : `${comments.length}件`}</span>
      </div>

      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <input
            type="text"
            className="z-input"
            style={{ maxWidth: 240 }}
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            placeholder="ニックネーム（空欄：プロキシ）"
            maxLength={20}
          />
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {(Object.keys(CAT_LABELS) as ZzzCommentCategory[]).map((k) => (
              <button
                key={k}
                type="button"
                className={`z-basis-pill ${category === k ? "is-active" : ""}`}
                onClick={() => setCategory(k)}
              >
                {CAT_LABELS[k]}
              </button>
            ))}
          </div>
        </div>
        <textarea
          className="z-input"
          rows={3}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="感想・要望・スコア自慢などをどうぞ（280文字まで・URL不可）"
          maxLength={280}
        />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span className="z-note">{body.length} / 280</span>
          <button
            type="submit"
            className="z-btn z-btn--primary"
            disabled={submitting || body.trim().length < 2}
          >
            {submitting ? "投稿中..." : "投稿する"}
          </button>
        </div>
        {error && <p className="z-alert">{error}</p>}
        {success && <p className="z-note" style={{ color: "#d4ff00" }}>投稿しました！</p>}
      </form>

      <div className="z-rank-list" style={{ marginTop: 16 }}>
        {comments.map((item) => {
          const liked = likedIds.includes(item.id);
          return (
            <article key={item.id} className="z-rank-row" style={{ flexDirection: "column", alignItems: "stretch" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <span className="z-done-badge">{CAT_LABELS[item.category] ?? "感想"}</span>
                  <strong style={{ fontSize: 13 }}>{item.nickname}</strong>
                </div>
                <button
                  type="button"
                  className="z-btn z-btn--mini"
                  style={{ color: liked ? "#ff6b2b" : undefined }}
                  onClick={() => handleLike(item.id)}
                >
                  {liked ? "♥" : "♡"} {item.likes}
                </button>
              </div>
              <p style={{ margin: "6px 0 0", fontSize: 13, lineHeight: 1.65, color: "#e5e7eb" }}>
                {item.body}
              </p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
