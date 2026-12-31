import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "NSproduce Lab｜無料Webツール・ゲーム計算機・実験室",
    short_name: "NSproduce Lab",
    description:
      "VRM Web Studio、原神・崩壊：スターレイル・ZZZのビルド＆スコア計算機、攻略動画まとめ、ASMRサウンドミキサー、オシトレ・クロニクルが使える無料Webアプリ。",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#0e1222",
    theme_color: "#0e1222",
    lang: "ja",
    shortcuts: [
      {
        name: "原神 ビルド＆スコア計算機",
        short_name: "原神ビルド",
        url: "/genshin",
      },
      {
        name: "崩壊：スターレイル 遺物スコア計算機",
        short_name: "スタレビルド",
        url: "/hsr",
      },
      {
        name: "ゼンレスゾーンゼロ ディスクスコア計算機",
        short_name: "ZZZビルド",
        url: "/zzz",
      },
    ],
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
