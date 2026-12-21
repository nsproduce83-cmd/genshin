import type { Metadata } from "next";
import Link from "next/link";
import HsrCalculator from "./HsrCalculator";

export const metadata: Metadata = {
  title: "崩壊：スターレイル 遺物スコア・速度＆ダメージ計算機（UID対応）",
  description:
    "UIDを入力するだけで崩壊：スターレイルのキャラ・光円錐・遺物6部位スコア（会心／撃破特効／持続／速度サポート自動判定）・裏庭行動回数・超撃破ダメージを計算。立ち絵ビルドカードや4人編成カットインカードのPNG保存もできる無料Webツール。",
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
};

export default function HsrPage() {
  return (
    <main className="h-main">
      <div className="lab-container">
        <header className="h-head">
          <div className="h-head__left">
            <Link href="/" className="h-back-link">
              ← Lab
            </Link>
            <h1 className="h-title">
              <span className="h-title__star" aria-hidden="true">
                ✦
              </span>
              崩壊：スターレイル 遺物スコア＆速度・ダメージ計算機
              <span className="h-version-pill">v1.0.0</span>
            </h1>
          </div>
          <Link href="/genshin" className="h-back-link">
            原神ツールへ →
          </Link>
        </header>

        <HsrCalculator />
      </div>
    </main>
  );
}
