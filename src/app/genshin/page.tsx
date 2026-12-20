import type { Metadata } from "next";
import Link from "next/link";
import GenshinCalculator from "./GenshinCalculator";

export const metadata: Metadata = {
  title: "原神 ビルド＆スコア・ダメージ計算機",
  description:
    "UIDを入力するだけで原神のキャラクター・武器・聖遺物スコア・期待ダメージを自動計算できる無料Webツールです。",
};

export default function GenshinPage() {
  return (
    <main className="lab-main">
      <div className="lab-container">
        <div className="lab-breadcrumb">
          <Link href="/">← NSproduce Lab トップへ</Link>
        </div>

        <header className="lab-hero">
          <span className="lab-badge">✦ GENSHIN TOOL ✦</span>
          <h1 className="lab-hero__title">
            原神 ビルド＆スコア・ダメージ計算機
          </h1>
          <div className="g-hero-ornament" aria-hidden="true">
            <span className="g-hero-ornament__line" />
            <span className="g-hero-ornament__star">✦</span>
            <span className="g-hero-ornament__line" />
          </div>
          <p className="lab-hero__lead">
            UID を入力するだけでプロフィール公開中のキャラクターを読み込み、聖遺物スコア判定と簡易ダメージ計算を行えます。
          </p>
        </header>

        <GenshinCalculator />
      </div>
    </main>
  );
}
