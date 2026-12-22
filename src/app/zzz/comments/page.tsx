import type { Metadata } from "next";
import Link from "next/link";
import ZzzFloatingShareWidget from "../ZzzFloatingShareWidget";
import ZzzCommentsBoard from "./ZzzCommentsBoard";

export const metadata: Metadata = {
  title: "みんなのコメント｜ゼンレスゾーンゼロ計算機",
  description:
    "ゼンレスゾーンゼロ ディスクスコア計算機の利用者コメント掲示板（ログイン不要）。",
  alternates: { canonical: "/zzz/comments" },
};

export default function ZzzCommentsPage() {
  return (
    <main className="z-main">
      <div className="lab-container">
        <header className="z-head">
          <div className="z-head__left">
            <Link href="/zzz" className="z-back-link">
              ← 計算機に戻る
            </Link>
            <h1 className="z-title">
              <span className="z-title__mark" aria-hidden="true">◆</span>
              みんなのコメント（ZZZ）
            </h1>
          </div>
        </header>
        <ZzzCommentsBoard />
        <ZzzFloatingShareWidget />
      </div>
    </main>
  );
}
