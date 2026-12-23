import type { Metadata } from "next";
import GuideClient from "./GuideClient";

export const metadata: Metadata = {
  title: "攻略動画 横断まとめ＆比較ガイド",
  description:
    "原神・崩壊スターレイル・ゼンゼロ・モンハンをはじめとするゲームのYouTube攻略動画を自動収集し、複数投稿者の解説を横断比較。タイムスタンプ目次から公式プレイヤーで即再生できる無料ツールです。",
  alternates: {
    canonical: "/guide",
  },
};

export default function GuidePage() {
  return <GuideClient />;
}
