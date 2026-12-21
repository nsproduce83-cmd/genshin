import type { Metadata } from "next";
import Link from "next/link";
import CommunitySection from "./CommunitySection";
import GenshinCalculator from "./GenshinCalculator";
import HelpTip from "./HelpTip";
import PrGearBanner from "./PrGearBanner";

export const metadata: Metadata = {
  title: "原神 ビルド＆スコア・ダメージ計算機",
  description:
    "UIDを入力するだけで原神のキャラクター・武器・聖遺物スコア・期待ダメージを自動計算できる無料Webツールです。",
};

export default function GenshinPage() {
  return (
    <main className="lab-main g-main-compact">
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
