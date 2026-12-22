import type { Metadata } from "next";
import Link from "next/link";
import HsrCalculator from "./HsrCalculator";
import HsrFloatingShareWidget from "./HsrFloatingShareWidget";
import HsrPrBanner from "./HsrPrBanner";
import HsrPwaBanner from "./HsrPwaBanner";

export const metadata: Metadata = {
  title: "崩壊：スターレイル 遺物スコア・速度＆ダメージ計算機（UID対応）",
  description:
    "UIDを入力するだけで崩壊：スターレイルのキャラ・光円錐・遺物6部位スコア（会心／撃破特効／持続／速度サポート自動判定）・裏庭行動回数・超撃破ダメージを計算。立ち絵ビルドカードや4人編成カットインカードのPNG保存もできる無料Webツール。",
  keywords: [
    "崩壊スターレイル",
    "スタレ",
    "遺物スコア",
    "スコア計算機",
    "ビルドカード",
    "速度 133.4",
    "速度 160",
    "超撃破 ダメージ計算",
    "UID",
  ],
  alternates: {
    canonical: "/hsr",
  },
  openGraph: {
    type: "website",
    locale: "ja_JP",
    url: "https://lab.nsproduce.com/hsr",
    siteName: "NSproduce Lab",
    title: "崩壊：スターレイル 遺物スコア・速度＆ダメージ計算機",
    description:
      "UID入力だけで遺物6部位スコア・裏庭速度行動回数・立ち絵ビルドカード＆4人編成カットインカード（PNG保存）が作れる無料ツール。",
  },
  twitter: {
    card: "summary_large_image",
    title: "崩壊：スターレイル 遺物スコア・速度＆ダメージ計算機",
    description:
      "UID入力だけで遺物6部位スコア・裏庭行動回数・立ち絵ビルドカード＆4人編成カットインカードを作成できる無料Webツール。",
  },
};

const HSR_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "崩壊：スターレイル 遺物スコア＆速度・ダメージ計算機",
  url: "https://lab.nsproduce.com/hsr",
  applicationCategory: "GameApplication",
  operatingSystem: "All",
  inLanguage: "ja",
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "JPY",
  },
  description:
    "UIDを入力するだけで崩壊：スターレイルのキャラクター・光円錐・遺物6部位スコア・裏庭速度行動回数を計算し、立ち絵ビルドカードや4人編成カットインカードをPNG保存できる無料Webツール。",
};

export default function HsrPage() {
  return (
    <main className="h-main">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(HSR_JSON_LD) }}
      />
      <div className="lab-container">
        <header className="h-head">
          <div className="h-head__left">
            <Link href="/" className="h-back-link h-pc-only">
              ← Lab
            </Link>
            <h1 className="h-title">
              <span className="h-title__star" aria-hidden="true">
                ✦
              </span>
              <span>崩壊：スターレイル 計算機</span>
              <Link
                href="/hsr/faq#changelog"
                className="h-version-pill"
                title="更新履歴を見る"
              >
                v1.1.0
              </Link>
            </h1>
          </div>
          <Link href="/genshin" className="h-back-link h-pc-only">
            原神ツールへ →
          </Link>
        </header>

        <HsrPwaBanner />

        <HsrPrBanner />

        <HsrCalculator />

        {/* 別ページへの大きめアイコン付きリンクカード */}
        <nav
          className="h-subpage-links"
          aria-label="コミュニティ・ガイドページへのリンク"
        >
          <Link href="/hsr/comments" className="h-subpage-link-card is-comments">
            <span className="h-subpage-link-card__icon" aria-hidden="true">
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
            <div className="h-subpage-link-card__body">
              <span className="h-kicker">COMMUNITY</span>
              <strong>みんなのコメント・感想</strong>
              <small>ログイン不要で感想・要望・遺物スコア自慢を投稿</small>
            </div>
            <span className="h-subpage-link-card__arrow" aria-hidden="true">
              →
            </span>
          </Link>

          <Link href="/hsr/faq" className="h-subpage-link-card is-faq">
            <span className="h-subpage-link-card__icon" aria-hidden="true">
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
            <div className="h-subpage-link-card__body">
              <span className="h-kicker">GUIDE &amp; FAQ</span>
              <strong>よくある質問・計算式ガイド</strong>
              <small>遺物スコア式・速度ライン・漫遊プロフィール設定・更新履歴</small>
            </div>
            <span className="h-subpage-link-card__arrow" aria-hidden="true">
              →
            </span>
          </Link>
        </nav>

        <HsrFloatingShareWidget />
      </div>
    </main>
  );
}
