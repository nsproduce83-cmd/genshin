import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "原神ビルド＆スコア計算機｜NSproduce Lab",
    short_name: "原神ビルド",
    description:
      "UID入力だけで原神の聖遺物スコア判定・簡易ダメージ計算・立ち絵ビルドカード＆4人編成カードを作成できる無料Webアプリ。",
    start_url: "/genshin",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#eef6ff",
    theme_color: "#eef6ff",
    lang: "ja",
    icons: [
      {
        src: "/apple-icon",
        sizes: "180x180",
        type: "image/png",
      },
      {
        src: "/icon",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
