import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  alternates: {
    canonical: "/",
  },
};

const WEBSITE_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "NSproduce Lab",
  url: "https://lab.nsproduce.com",
  description:
    "NSproduce が制作・公開している無料Webツール・原神ビルド＆聖遺物スコア計算機の実験室。",
  inLanguage: "ja",
  publisher: {
    "@type": "Organization",
    name: "NSproduce",
    url: "https://www.nsproduce.com/",
  },
};

export default function LabHomePage() {
  return (
    <main className="lab-main">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(WEBSITE_JSON_LD) }}
      />
      <div className="lab-container">
        <header className="lab-hero">
          <span className="lab-badge">NSPRODUCE LAB</span>
          <h1 className="lab-hero__title">Webツール＆実験コンテンツ集</h1>
          <p className="lab-hero__lead">
            NSproduce が制作した便利な計算機やインタラクティブツールを公開しています。
          </p>
        </header>

        <section className="lab-cards">
          <Link href="/genshin" className="lab-card is-active">
            <span className="lab-card__tag">NEW / 公開中</span>
            <h2 className="lab-card__title">
              原神 ビルド＆スコア・ダメージ計算機
            </h2>
            <p className="lab-card__desc">
              UID を入力するだけでキャラ・武器・聖遺物を自動取得。ビルド別の聖遺物スコア判定と、元素反応・バフ込みの簡易ダメージ計算ができます。
            </p>
            <span className="lab-card__cta">ツールを開く →</span>
          </Link>

          <div className="lab-card is-coming">
            <span className="lab-card__tag">COMING SOON</span>
            <h2 className="lab-card__title">ティア表メーカー</h2>
            <p className="lab-card__desc">
              ドラッグ＆ドロップで自分だけのティア表を作成・画像保存できるツールを準備中です。
            </p>
          </div>

          <div className="lab-card is-coming">
            <span className="lab-card__tag">COMING SOON</span>
            <h2 className="lab-card__title">タイプ別診断コンテンツ</h2>
            <p className="lab-card__desc">
              質問に答えるだけでタイプ診断＆結果シェアができるインタラクティブ企画を準備中です。
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
