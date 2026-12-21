import type { Metadata } from "next";
import Link from "next/link";
import CommunitySection from "./CommunitySection";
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

        <CommunitySection />
      </div>
    </main>
  );
}
