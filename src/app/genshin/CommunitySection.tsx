"use client";

import { useEffect, useState } from "react";
import type {
  CommentCategory,
  GenshinComment,
} from "@/app/api/genshin/comments/route";
import {
  GENSHIN_AFFILIATE_ITEMS,
  buildAmazonAffiliateUrl,
  buildRakutenAffiliateUrl,
} from "@/libs/genshin/affiliates";

const PAGE_URL = "https://lab.nsproduce.com/genshin";
const SHARE_TEXT =
  "UIDを入れるだけで聖遺物スコア・ダメージ計算・立ち絵ビルドカード＆4人編成カードが作れる無料ツール！ #原神 #原神ビルドカード";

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

export default function CommunitySection() {
  const [canNativeShare, setCanNativeShare] = useState(false);
  const [urlCopied, setUrlCopied] = useState(false);

  const [isCommentsOpen, setIsCommentsOpen] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [isPrOpen, setIsPrOpen] = useState(false);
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
    setCanNativeShare(
      typeof navigator !== "undefined" && typeof navigator.share === "function"
    );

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

  const handleNativeShare = async () => {
    if (!navigator.share) return;
    try {
      await navigator.share({
        title: "原神 ビルド＆スコア・ダメージ計算機｜NSproduce Lab",
        text: SHARE_TEXT,
        url: PAGE_URL,
      });
    } catch {
      // キャンセル時は無視
    }
  };

  const handleShareX = () => {
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
      `${SHARE_TEXT}\n${PAGE_URL}`
    )}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleShareLine = () => {
    const url = `https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(
      PAGE_URL
    )}&text=${encodeURIComponent(SHARE_TEXT)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(PAGE_URL);
      setUrlCopied(true);
      setTimeout(() => setUrlCopied(false), 2200);
    } catch {
      setUrlCopied(false);
    }
  };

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
    <div className="g-community-stack">
      {/* このページをシェア */}
      <section className="g-panel g-share-page-bar">
        <div className="g-share-page-bar__head">
          <span className="g-acc-icon is-gold" aria-hidden="true">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="18" cy="5" r="3" />
              <circle cx="6" cy="12" r="3" />
              <circle cx="18" cy="19" r="3" />
              <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
              <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
            </svg>
          </span>
          <div>
            <span className="g-kicker">SHARE THIS TOOL</span>
            <h2 className="g-panel-title">このツールをフレンドにシェア</h2>
          </div>
        </div>

        <div className="g-share-page-bar__actions">
          {canNativeShare && (
            <button
              type="button"
              className="g-btn g-btn--primary"
              onClick={handleNativeShare}
            >
              シェアする
            </button>
          )}
          <button
            type="button"
            className="g-btn g-btn--mini"
            onClick={handleShareX}
          >
            X でシェア ↗
          </button>
          <button
            type="button"
            className="g-btn g-btn--mini"
            onClick={handleShareLine}
          >
            LINE で送る ↗
          </button>
          <button
            type="button"
            className="g-btn g-btn--mini"
            onClick={handleCopyUrl}
          >
            {urlCopied ? "URLをコピーしました ✓" : "URLをコピー"}
          </button>
        </div>
      </section>

      {/* 利用者コメント欄（ログイン不要・開閉式） */}
      <section className="g-panel g-acc-panel g-comments-panel">
        <button
          type="button"
          className="g-acc-trigger"
          aria-expanded={isCommentsOpen}
          onClick={() => setIsCommentsOpen((prev) => !prev)}
        >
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
          <div className="g-acc-trigger__right">
            <span className="g-acc-summary">
              {loadingComments ? "..." : `${comments.length}件`}
            </span>
            <span
              className={`g-acc-chevron ${isCommentsOpen ? "is-open" : ""}`}
              aria-hidden="true"
            >
              ▾
            </span>
          </div>
        </button>

        {isCommentsOpen && (
          <div className="g-acc-body">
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
                  {(Object.keys(CATEGORY_META) as CommentCategory[]).map(
                    (key) => (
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
                    )
                  )}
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
            <div className="g-comment-list">
              {comments.map((item) => {
                const cat = CATEGORY_META[item.category] ?? CATEGORY_META.review;
                const isLiked = likedIds.includes(item.id);
                return (
                  <article key={item.id} className="g-comment-item">
                    <div className="g-comment-item__head">
                      <div className="g-comment-item__author">
                        <span
                          className={`g-comment-badge is-${cat.tone}`}
                        >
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
          </div>
        )}
      </section>
      {/* 使い方・スコア計算式ガイド＆FAQ（AdSense審査・検索対策用・開閉式） */}
      <section className="g-panel g-acc-panel">
        <button
          type="button"
          className="g-acc-trigger"
          aria-expanded={isGuideOpen}
          onClick={() => setIsGuideOpen((prev) => !prev)}
        >
          <div className="g-acc-trigger__left">
            <span className="g-acc-icon is-purple" aria-hidden="true">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="12" r="10" />
                <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>
            </span>
            <div className="g-acc-trigger__titles">
              <span className="g-kicker">SCORE GUIDE &amp; FAQ</span>
              <h2 className="g-panel-title">聖遺物スコアの見方・よくある質問</h2>
            </div>
          </div>
          <div className="g-acc-trigger__right">
            <span className="g-acc-summary">計算式・ランク基準</span>
            <span
              className={`g-acc-chevron ${isGuideOpen ? "is-open" : ""}`}
              aria-hidden="true"
            >
              ▾
            </span>
          </div>
        </button>

        {isGuideOpen && (
          <div className="g-acc-body g-faq-body">
            <div className="g-faq-item">
              <h3>聖遺物スコアの計算式とランク目安</h3>
              <p>
                本ツールでは一般的な「会心率×2 ＋ 会心ダメージ ＋ 参照ステータス（攻撃力% / HP% / 防御力% / 元素チャージ効率% / 元素熟知÷4）」で部位ごとのスコアを算出しています。5部位合計のランク目安は、<strong>150pt〜：A / 180pt〜：S / 200pt〜：SS / 220pt〜：SS+</strong> です。
              </p>
            </div>
            <div className="g-faq-item">
              <h3>UIDを入れてもキャラが表示されない・最新にならない</h3>
              <p>
                原神ゲーム内のプロフィール編集から「キャラクター展示棚」にキャラを登録し、「キャラクター詳細を公開」を ON にしてください。変更直後は Enka.Network 側のキャッシュ更新に 1〜2 分ほどかかる場合があります。
              </p>
            </div>
            <div className="g-faq-item">
              <h3>スマホのホーム画面にアプリとして追加できますか？</h3>
              <p>
                はい、PWA に対応しています。iPhone（Safari）は画面下の共有ボタンから「ホーム画面に追加」、Android（Chrome）はメニューから「アプリをインストール」を選ぶと、URLバーなしの全画面で起動できます。
              </p>
            </div>
          </div>
        )}
      </section>

      {/* おすすめアイテム（PR・Amazon / もしもアフィリエイト対応） */}
      <section className="g-panel g-acc-panel g-pr-panel">
        <button
          type="button"
          className="g-acc-trigger"
          aria-expanded={isPrOpen}
          onClick={() => setIsPrOpen((prev) => !prev)}
        >
          <div className="g-acc-trigger__left">
            <span className="g-acc-icon is-amber" aria-hidden="true">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <path d="M16 10a4 4 0 0 1-8 0" />
              </svg>
            </span>
            <div className="g-acc-trigger__titles">
              <span className="g-kicker">RECOMMENDED GEAR • PR</span>
              <h2 className="g-panel-title">原神が快適になるおすすめアイテム</h2>
            </div>
          </div>
          <div className="g-acc-trigger__right">
            <span className="g-pr-badge">PR</span>
            <span
              className={`g-acc-chevron ${isPrOpen ? "is-open" : ""}`}
              aria-hidden="true"
            >
              ▾
            </span>
          </div>
        </button>

        {isPrOpen && (
          <div className="g-acc-body">
            <p className="g-pr-note">
              ※当セクションには広告（Amazonアソシエイト・もしもアフィリエイト等）のPRリンクを含みます。収益はツールのサーバー維持費に充てられます。
            </p>
            <div className="g-pr-grid">
              {GENSHIN_AFFILIATE_ITEMS.map((item) => (
                <article key={item.id} className="g-pr-card">
                  <span className="g-pr-card__tag">{item.tag}</span>
                  <h3 className="g-pr-card__title">{item.title}</h3>
                  <p className="g-pr-card__desc">{item.desc}</p>
                  <div className="g-pr-card__links">
                    <a
                      href={buildAmazonAffiliateUrl(item.amazonQuery)}
                      target="_blank"
                      rel="noopener noreferrer sponsored"
                      className="g-pr-link is-amazon"
                    >
                      Amazonで見る ↗
                    </a>
                    <a
                      href={buildRakutenAffiliateUrl(item.rakutenQuery)}
                      target="_blank"
                      rel="noopener noreferrer sponsored"
                      className="g-pr-link is-rakuten"
                    >
                      楽天で見る ↗
                    </a>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
