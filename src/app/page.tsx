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
            <span className="lab-card__tag">公開中</span>
            <h2 className="lab-card__title">
              原神 ビルド＆スコア・ダメージ計算機
            </h2>
            <p className="lab-card__desc">
              UID を入力するだけでキャラ・武器・聖遺物を自動取得。サポート向け会心なし判定、月・星反応対応ダメ計算、立ち絵ビルド＆編成カード作成ができます。
            </p>
            <span className="lab-card__cta">ツールを開く →</span>
          </Link>

          <Link href="/hsr" className="lab-card is-active">
            <span className="lab-card__tag">公開中</span>
            <h2 className="lab-card__title">
              崩壊：スターレイル 遺物スコア＆速度計算機
            </h2>
            <p className="lab-card__desc">
              UID 入力でキャラ・光円錐・遺物6部位を取得。会心・撃破特効・持続・速度サポ自動判定、裏庭ラウンド行動回数チェック、編成カットインカード作成に対応。
            </p>
            <span className="lab-card__cta">ツールを開く →</span>
          </Link>

          <Link href="/zzz" className="lab-card is-active">
            <span className="lab-card__tag">公開中</span>
            <h2 className="lab-card__title">
              ゼンレスゾーンゼロ ディスクスコア計算機
            </h2>
            <p className="lab-card__desc">
              UID 入力でエージェント・音動機・ドライバディスク6枚を取得。強攻・異常・撃破・支援自動判定、状態異常ダメ計算、3人編成カットインカード作成に対応。
            </p>
            <span className="lab-card__cta">ツールを開く →</span>
          </Link>

          <Link href="/guide" className="lab-card is-active">
            <span className="lab-card__tag">NEW / 実験中</span>
            <h2 className="lab-card__title">
              攻略動画 横断まとめ＆比較ガイド
            </h2>
            <p className="lab-card__desc">
              原神・スタレ・ZZZ・モンハン等のYouTube攻略動画を自動収集し、複数投稿者の解説を比較表・定石・タイムスタンプ目次で横断整理。気になる箇所は公式プレイヤーで即再生。
            </p>
            <span className="lab-card__cta">ツールを開く →</span>
          </Link>
        </section>
      </div>
    </main>
  );
}
