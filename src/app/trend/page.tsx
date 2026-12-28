import { Suspense } from "react";
import type { Metadata } from "next";
import TrendClient from "./TrendClient";
import "./trend.css";

export const metadata: Metadata = {
  title: "オシトレ・クロニクル｜芸能・推し活トレンド視覚化",
  description:
    "アイドル・K-POP・VTuber・俳優など芸能全般の「今アツい話題」を見出しストリームと関連ワードで視覚化。タイムマシンで過去の推しの盛り上がりも振り返れるWebアプリです。",
  alternates: {
    canonical: "/trend",
  },
  openGraph: {
    type: "website",
    locale: "ja_JP",
    siteName: "NSproduce Lab",
    title: "オシトレ・クロニクル｜芸能・推し活トレンド視覚化",
    description:
      "今だれが・なんでアツい？アイドル・K-POP・VTuber・俳優のトレンドを見出しストリームと関連ワードで視覚化。任意の推し検索にも対応。",
    url: "https://lab.nsproduce.com/trend",
  },
  twitter: {
    card: "summary_large_image",
    title: "オシトレ・クロニクル｜芸能・推し活トレンド視覚化",
    description:
      "今だれが・なんでアツい？芸能・推し活トレンドを見出しストリーム＆関連ワード相関図でひと目チェック。",
  },
};

export default function TrendPage() {
  return (
    <Suspense
      fallback={
        <main className="lab-main">
          <div className="lab-container">
            <p style={{ color: "var(--muted)" }}>トレンドマップを読み込み中...</p>
          </div>
        </main>
      }
    >
      <TrendClient />
    </Suspense>
  );
}
