import type { Metadata } from "next";
import VrmStudioClient from "./VrmStudioClient";
import "./vrm.css";

export const metadata: Metadata = {
  title: "VRM Web Studio｜ブラウザで動く無料VRMビューワー＆VTuberトラッキング",
  description:
    "VRMファイル（0.x / 1.0）をドラッグ＆ドロップするだけで即起動する無料Web VTuberスタジオ。身長自動フィット、Webカメラ顔・視線・口パク・腕トラッキング、表情＆腕アクション、OBSクロマキー配信モードに完全ブラウザ内処理で対応。",
  alternates: {
    canonical: "/vrm",
  },
  openGraph: {
    type: "website",
    locale: "ja_JP",
    siteName: "NSproduce Lab",
    title: "VRM Web Studio｜無料VRMビューワー＆VTuberトラッキング",
    description:
      "VRM 0.x / 1.0をドラッグ＆ドロップで即表示。Webカメラ顔＆腕トラッキング、表情・腕アクション、OBSクロマキー配信モード搭載。すべてブラウザ内処理で安心。",
    url: "https://lab.nsproduce.com/vrm",
  },
  twitter: {
    card: "summary_large_image",
    title: "VRM Web Studio｜無料VRMビューワー＆VTuberトラッキング",
    description:
      "VRMをドロップするだけで即動くブラウザVTuberスタジオ。顔・視線・口パク・腕連動＆OBSクロマキー対応（外部送信なし）。",
  },
};

const VRM_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "VRM Web Studio",
  url: "https://lab.nsproduce.com/vrm",
  applicationCategory: "MultimediaApplication",
  operatingSystem: "Any",
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "JPY",
  },
  description:
    "VRM 0.x / 1.0 モデルをドラッグ＆ドロップで読み込み、Webカメラによる顔・視線・口パク・腕トラッキングやOBSクロマキー配信が行える無料ブラウザアプリ。",
  inLanguage: "ja",
};

export default function VrmPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(VRM_JSON_LD) }}
      />
      <VrmStudioClient />
    </>
  );
}
