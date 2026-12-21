import type { Metadata } from "next";
import Link from "next/link";
import FloatingShareWidget from "./FloatingShareWidget";
import GenshinCalculator from "./GenshinCalculator";
import HelpTip from "./HelpTip";
import PrGearBanner from "./PrGearBanner";

export const metadata: Metadata = {
  title: "原神 聖遺物スコア・ダメージ計算機＆ビルドカード作成（UID対応）",
  description:
    "UIDを入力するだけで原神のキャラ・武器・聖遺物スコア（SS/S/A/B判定）・期待ダメージを自動計算。立ち絵ビルドカードや4人編成カードのPNG保存・元素共鳴チェックもできる無料Webツール。",
  keywords: [
    "原神",
    "聖遺物スコア",
    "スコア計算機",
    "ビルドカード",
    "ビルドカード 作成",
    "ダメージ計算機",
    "UID",
    "Enka.Network",
    "元素共鳴",
    "原神 編成カード",
  ],
  alternates: {
    canonical: "/genshin",
  },
  openGraph: {
    type: "website",
    locale: "ja_JP",
    url: "https://lab.nsproduce.com/genshin",
    siteName: "NSproduce Lab",
    title: "原神 聖遺物スコア・ダメージ計算機＆ビルドカード作成（UID対応）",
    description:
      "UID入力だけで聖遺物スコア判定・ダメージ計算・立ち絵ビルドカード＆4人編成カード（PNG保存）が作れる無料ツール。",
  },
  twitter: {
    card: "summary_large_image",
    title: "原神 聖遺物スコア・ダメージ計算機＆ビルドカード作成",
    description:
      "UID入力だけで聖遺物スコア・期待ダメージ・立ち絵ビルドカード＆4人編成カードを作成できる無料Webツール。",
  },
};

const GENSHIN_JSON_LD = [
  {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "原神 ビルド＆スコア・ダメージ計算機",
    url: "https://lab.nsproduce.com/genshin",
    applicationCategory: "GameApplication",
    operatingSystem: "All",
    inLanguage: "ja",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "JPY",
    },
    description:
      "UIDを入力するだけで原神のキャラクター・武器・聖遺物スコア・期待ダメージを計算し、立ち絵ビルドカードや4人編成カードのPNG画像を生成できる無料Webツール。",
  },
  {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: "聖遺物スコアの計算式とランク目安は？",
        acceptedAnswer: {
          "@type": "Answer",
          text: "会心率×2＋会心ダメージ＋参照ステータス（攻撃力%・HP%・防御力%・元素チャージ効率%・元素熟知÷4）で部位ごとのスコアを算出します。5部位合計のランク目安は150pt〜A、180pt〜S、200pt〜SS、220pt〜SS+です。",
        },
      },
      {
        "@type": "Question",
        name: "UIDを入れてもキャラが表示されない・最新にならない場合は？",
        acceptedAnswer: {
          "@type": "Answer",
          text: "原神ゲーム内のプロフィール編集からキャラクター展示棚にキャラを登録し、「キャラクター詳細を公開」をONにしてください。変更直後はEnka.Network側のキャッシュ更新に1〜2分ほどかかる場合があります。",
        },
      },
      {
        "@type": "Question",
        name: "スマホのホーム画面にアプリとして追加できますか？",
        acceptedAnswer: {
          "@type": "Answer",
          text: "はい、PWAに対応しています。iPhone（Safari）は共有ボタンから「ホーム画面に追加」、Android（Chrome）はメニューから「アプリをインストール」を選ぶと全画面で起動できます。",
        },
      },
    ],
  },
];

export default function GenshinPage() {
  return (
    <main className="lab-main g-main-compact">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(GENSHIN_JSON_LD) }}
      />
      <div className="lab-container">
        <header className="g-compact-head">
          <div className="g-compact-head__left">
            <Link href="/" className="g-compact-back">
              ← Lab
            </Link>
            <h1 className="g-compact-head__title">
              <span className="g-compact-head__star" aria-hidden="true">
                ✦
              </span>
              原神 ビルド＆スコア・ダメージ計算機
              <Link
                href="/genshin/faq#changelog"
                className="g-version-badge"
                title="更新履歴を見る"
              >
                v1.4.0
              </Link>
            </h1>
          </div>
          <HelpTip label="このツールの説明" align="right">
            <strong>使い方 TIPS</strong>
            <p>
              UIDを入力すると、原神ゲーム内のプロフィール「キャラクター詳細を公開」がONのキャラを自動取得します。
            </p>
            <p>
              聖遺物スコア判定・簡易ダメージ計算・立ち絵ビルドカード＆4人編成カードの作成が可能です。
            </p>
          </HelpTip>
        </header>

        <PrGearBanner />

        <GenshinCalculator />

        {/* 別ページへの大きめアイコン付きリンクボタン（コメント・よくある質問） */}
        <nav
          className="g-subpage-links"
          aria-label="コミュニティ・ガイドページへのリンク"
        >
          <Link href="/genshin/comments" className="g-subpage-link-card is-comments">
            <span className="g-subpage-link-card__icon" aria-hidden="true">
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
            <div className="g-subpage-link-card__body">
              <span className="g-subpage-link-card__kicker">COMMUNITY</span>
              <strong>みんなのコメント・感想</strong>
              <small>ログイン不要で感想・要望・スコア自慢を投稿</small>
            </div>
            <span className="g-subpage-link-card__arrow" aria-hidden="true">
              →
            </span>
          </Link>

          <Link href="/genshin/faq" className="g-subpage-link-card is-faq">
            <span className="g-subpage-link-card__icon" aria-hidden="true">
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
            <div className="g-subpage-link-card__body">
              <span className="g-subpage-link-card__kicker">GUIDE &amp; FAQ</span>
              <strong>よくある質問・計算式ガイド</strong>
              <small>スコア基準・サポート判定・UID公開設定・PWA</small>
            </div>
            <span className="g-subpage-link-card__arrow" aria-hidden="true">
              →
            </span>
          </Link>
        </nav>

        <FloatingShareWidget />
      </div>
    </main>
  );
}
