import type { Metadata } from "next";
import Link from "next/link";
import HsrFloatingShareWidget from "../HsrFloatingShareWidget";
import HsrCommentsBoard from "./HsrCommentsBoard";

export const metadata: Metadata = {
  title: "みんなのコメント・掲示板｜崩壊：スターレイル遺物スコア計算機",
  description:
    "崩壊：スターレイル 遺物スコア＆速度計算機の利用者コメント欄。ログイン不要で感想・機能要望・スコア自慢を投稿できます。",
  alternates: {
    canonical: "/hsr/comments",
  },
};

export default function HsrCommentsPage() {
  return (
    <main className="h-main">
      <div className="lab-container">
        <header className="h-head">
          <div className="h-head__left">
            <Link href="/hsr" className="h-back-link">
              ← 計算機に戻る
            </Link>
            <h1 className="h-title">
              <span className="h-title__star" aria-hidden="true">
                ✦
              </span>
              みんなのコメント・掲示板（スターレイル）
            </h1>
          </div>
        </header>

        <HsrCommentsBoard />

        <div className="h-subpage-back-row">
          <Link href="/hsr" className="h-btn h-btn--mini">
            ← 遺物スコア計算機に戻る
          </Link>
          <Link href="/hsr/faq" className="h-btn h-btn--mini">
            よくある質問・計算式ガイドを見る →
          </Link>
        </div>

        <HsrFloatingShareWidget />
      </div>
    </main>
  );
}
