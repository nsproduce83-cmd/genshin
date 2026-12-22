import type { Metadata } from "next";
import Link from "next/link";
import ZzzCalculator from "./ZzzCalculator";
import ZzzFloatingShareWidget from "./ZzzFloatingShareWidget";
import ZzzPrBanner from "./ZzzPrBanner";
import ZzzPwaBanner from "./ZzzPwaBanner";

export const metadata: Metadata = {
  title: "ゼンレスゾーンゼロ ディスクスコア＆ビルド計算機（UID対応）",
  description:
    "UIDを入力するだけでゼンレスゾーンゼロ（ZZZ）のエージェント・音動機・ドライバディスク6枚スコア（強攻／異常／撃破／支援自動判定）と状態異常・ブレイク込みダメージを計算。ビルドカードや3人編成カットインカードのPNG保存もできる無料Webツール。",
  keywords: [
    "ゼンレスゾーンゼロ",
    "ゼンゼロ",
    "ZZZ",
    "ドライバディスク スコア",
    "スコア計算機",
    "ビルドカード",
    "UID",
  ],
  alternates: {
    canonical: "/zzz",
  },
  openGraph: {
    type: "website",
    locale: "ja_JP",
    url: "https://lab.nsproduce.com/zzz",
    siteName: "NSproduce Lab",
    title: "ゼンレスゾーンゼロ ディスクスコア＆ビルド計算機",
    description:
      "UID入力だけでドライバディスク6枚スコア・ビルドカード＆3人編成カットインカード（PNG保存）が作れる無料ツール。",
  },
  twitter: {
    card: "summary_large_image",
    title: "ゼンレスゾーンゼロ ディスクスコア＆ビルド計算機",
    description:
      "UID入力だけでドライバディスク6枚スコア・ビルドカード＆3人編成カットインカードを作成できる無料Webツール。",
  },
};

const ZZZ_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "ゼンレスゾーンゼロ ディスクスコア＆ビルド計算機",
  url: "https://lab.nsproduce.com/zzz",
  applicationCategory: "GameApplication",
  operatingSystem: "All",
  inLanguage: "ja",
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "JPY",
  },
  description:
    "UIDを入力するだけでゼンレスゾーンゼロのエージェント・音動機・ドライバディスク6枚のスコアを計算し、ビルドカードや3人編成カットインカードをPNG保存できる無料Webツール。",
};

export default function ZzzPage() {
  return (
    <main className="z-main">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(ZZZ_JSON_LD) }}
      />
      <div className="lab-container">
        <header className="z-head">
          <div className="z-head__left">
            <Link href="/" className="z-back-link z-pc-only">
              ← Lab
            </Link>
            <h1 className="z-title">
              <span className="z-title__mark" aria-hidden="true">
                ◆
              </span>
              <span>ゼンレスゾーンゼロ 計算機</span>
              <Link
                href="/zzz/faq#changelog"
                className="z-version-pill"
                title="更新履歴を見る"
              >
                v1.0.0
              </Link>
            </h1>
          </div>
          <div style={{ display: "flex", gap: 8 }} className="z-pc-only">
            <Link href="/genshin" className="z-back-link">
              原神 →
            </Link>
            <Link href="/hsr" className="z-back-link">
              スタレ →
            </Link>
          </div>
        </header>

        <ZzzPwaBanner />
        <ZzzPrBanner />
        <ZzzCalculator />

        {/* 別ページへの大きめアイコン付きリンクカード */}
        <nav className="z-subpage-links" aria-label="コミュニティ・ガイド">
          <Link href="/zzz/comments" className="z-subpage-link-card is-comments">
            <span className="z-subpage-link-card__icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
            </span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <span className="z-kicker">COMMUNITY</span>
              <strong style={{ display: "block", fontSize: 15 }}>みんなのコメント・感想</strong>
              <small className="z-note">ログイン不要で感想・要望・スコア自慢を投稿</small>
            </div>
            <span style={{ color: "#d4ff00", fontWeight: 800 }}>→</span>
          </Link>

          <Link href="/zzz/faq" className="z-subpage-link-card is-faq">
            <span className="z-subpage-link-card__icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>
            </span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <span className="z-kicker">GUIDE &amp; FAQ</span>
              <strong style={{ display: "block", fontSize: 15 }}>よくある質問・計算式ガイド</strong>
              <small className="z-note">ディスクスコア式・異常判定・UID公開設定</small>
            </div>
            <span style={{ color: "#d4ff00", fontWeight: 800 }}>→</span>
          </Link>
        </nav>

        <ZzzFloatingShareWidget />
      </div>
    </main>
  );
}
