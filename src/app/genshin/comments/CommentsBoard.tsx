"use client";

import { useEffect, useState } from "react";
import type {
  CommentCategory,
  GenshinComment,
} from "@/app/api/genshin/comments/route";

const CATEGORY_META: Record<
  CommentCategory,
  { label: string; tone: string }
> = {
  review: { label: "感想", tone: "blue" },
  request: { label: "機能要望", tone: "gold" },
  flex: { label: "スコア自慢", tone: "purple" },
  bug: { label: "不具合報告", tone: "red" },
};

const LIKED_KEY = "nsproduce_genshin_liked_comments_v1";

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

export default function CommentsBoard() {
  const [comments, setComments] = useState<GenshinComment[]>([]);
  const [loadingComments, setLoadingComments] = useState(true);
  const [likedIds, setLikedIds] = useState<string[]>([]);

  const [nickname, setNickname] = useState("");
  const [category, setCategory] = useState<CommentCategory>("review");
  const [body, setBody] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState(false);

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

    const fetchComments = async () => {
      try {
        const res = await fetch("/api/genshin/comments");
        if (!res.ok) return;
        const data = (await res.json()) as { comments?: GenshinComment[] };
        if (Array.isArray(data.comments)) {
          setComments(data.comments);
        }
      } catch {
        // ignore
      } finally {
        setLoadingComments(false);
      }
    };
    fetchComments();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedBody = body.trim();
    if (cleanedBody.length < 2) {
      setFormError("コメントは2文字以上で入力してください。");
      return;
    }

    setSubmitting(true);
    setFormError(null);
    setFormSuccess(false);
    try {
      const res = await fetch("/api/genshin/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nickname: nickname.trim(),
          category,
          body: cleanedBody,
        }),
      });
      const data = (await res.json()) as {
        comments?: GenshinComment[];
        error?: string;
      };
      if (!res.ok) {
        setFormError(data.error || "投稿に失敗しました。");
        return;
      }
      if (Array.isArray(data.comments)) {
        setComments(data.comments);
      }
      setBody("");
      setFormSuccess(true);
      setTimeout(() => setFormSuccess(false), 2600);
    } catch {
      setFormError("通信エラーが発生しました。時間をおいて再度お試しください。");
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
      const res = await fetch("/api/genshin/comments", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (res.ok) {
        const data = (await res.json()) as { comments?: GenshinComment[] };
        if (Array.isArray(data.comments)) {
          setComments(data.comments);
        }
      }
    } catch {
      // ignore
    }
  };

  return (
    <section className="g-panel g-comments-panel">
      <div className="g-sub-panel-head">
        <div className="g-acc-trigger__left">
          <span className="g-acc-icon is-teal" aria-hidden="true">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
          </span>
          <div className="g-acc-trigger__titles">
            <span className="g-kicker">COMMUNITY COMMENTS</span>
            <h2 className="g-panel-title">
              みんなのコメント・感想・要望（ログイン不要）
            </h2>
          </div>
        </div>
        <span className="g-acc-summary">
          {loadingComments ? "読み込み中..." : `${comments.length}件`}
        </span>
      </div>

      {/* 投稿フォーム */}
      <form onSubmit={handleSubmit} className="g-comment-form">
        <div className="g-comment-form__row">
          <input
            type="text"
            className="g-comment-input"
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            placeholder="ニックネーム（空欄なら「旅人」）"
            maxLength={20}
          />
          <div className="g-comment-cats" role="radiogroup" aria-label="カテゴリ">
            {(Object.keys(CATEGORY_META) as CommentCategory[]).map((key) => (
              <button
                key={key}
                type="button"
                className={`g-comment-cat-pill ${
                  category === key ? "is-active" : ""
                }`}
                onClick={() => setCategory(key)}
              >
                {CATEGORY_META[key].label}
              </button>
            ))}
          </div>
        </div>

        <textarea
          className="g-comment-textarea"
          rows={3}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="使ってみた感想、追加してほしい機能、推しキャラのスコア自慢などを気軽にどうぞ！（URL投稿不可・280文字まで）"
          maxLength={280}
        />

        <div className="g-comment-form__foot">
          <span className="g-comment-count">{body.length} / 280</span>
          <button
            type="submit"
            className="g-btn g-btn--primary"
            disabled={submitting || body.trim().length < 2}
          >
            {submitting ? "投稿中..." : "コメントを投稿"}
          </button>
        </div>

        {formError && (
          <p className="g-alert" role="alert">
            {formError}
          </p>
        )}
        {formSuccess && (
          <p className="g-comment-ok" role="status">
            コメントを投稿しました！ありがとうございます ✦
          </p>
        )}
      </form>

      {/* コメント一覧 */}
      <div className="g-comment-list" style={{ marginTop: 16 }}>
        {!loadingComments && comments.length === 0 && (
          <p className="g-resonance-empty">
            まだコメントはありません。最初の感想や機能要望をぜひ投稿してみてください！
          </p>
        )}
        {comments.map((item) => {
          const cat = CATEGORY_META[item.category] ?? CATEGORY_META.review;
          const isLiked = likedIds.includes(item.id);
          return (
            <article key={item.id} className="g-comment-item">
              <div className="g-comment-item__head">
                <div className="g-comment-item__author">
                  <span className={`g-comment-badge is-${cat.tone}`}>
                    {cat.label}
                  </span>
                  <strong>{item.nickname}</strong>
                  <time dateTime={item.createdAt}>
                    {formatRelativeTime(item.createdAt)}
                  </time>
                </div>
                <button
                  type="button"
                  className={`g-comment-like ${isLiked ? "is-liked" : ""}`}
                  onClick={() => handleLike(item.id)}
                  aria-label="いいね"
                >
                  {isLiked ? "♥" : "♡"} {item.likes}
                </button>
              </div>
              <p className="g-comment-item__body">{item.body}</p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
