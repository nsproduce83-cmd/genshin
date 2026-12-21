import type { Metadata } from "next";
import Link from "next/link";
import FloatingShareWidget from "../FloatingShareWidget";
import CommentsBoard from "./CommentsBoard";

export const metadata: Metadata = {
  title: "みんなのコメント・感想・機能要望｜原神ビルド＆スコア計算機",
  description:
    "原神 ビルド＆スコア・ダメージ計算機の利用者コメント欄。ログイン不要で感想・機能要望・スコア自慢・不具合報告を気軽に投稿できます。",
  alternates: {
    canonical: "/genshin/comments",
  },
};

export default function GenshinCommentsPage() {
  return (
    <main className="lab-main g-main-compact">
      <div className="lab-container">
        <header className="g-compact-head">
          <div className="g-compact-head__left">
            <Link href="/genshin" className="g-compact-back">
              ← 計算機に戻る
            </Link>
            <h1 className="g-compact-head__title">
              <span className="g-compact-head__star" aria-hidden="true">
                ✦
              </span>
              みんなのコメント・掲示板
            </h1>
          </div>
        </header>

        <CommentsBoard />

        <div className="g-subpage-back-row">
          <Link href="/genshin" className="g-btn g-btn--mini">
            ← ビルド＆スコア計算機に戻る
          </Link>
          <Link href="/genshin/faq" className="g-btn g-btn--mini">
            よくある質問・計算式ガイドを見る →
          </Link>
        </div>

        <FloatingShareWidget />
      </div>
    </main>
  );
}
