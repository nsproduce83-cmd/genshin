import { Suspense } from "react";
import type { Metadata } from "next";
import { ASMR_TRACKS } from "@/lib/asmr/tracks";
import AsmrMixerClient from "./AsmrMixerClient";
import "./asmr.css";

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({
  searchParams,
}: PageProps): Promise<Metadata> {
  const resolvedParams = await searchParams;
  const ogQuery = new URLSearchParams();
  const activeLabels: string[] = [];

  ASMR_TRACKS.forEach((track) => {
    const raw = resolvedParams[track.id];
    const valueStr = Array.isArray(raw) ? raw[0] : raw;
    if (valueStr !== undefined) {
      const parsed = parseFloat(valueStr);
      if (!Number.isNaN(parsed) && parsed > 0) {
        const clamped = Math.min(1, Math.max(0, parsed));
        ogQuery.set(track.id, clamped.toFixed(2));
        activeLabels.push(`${track.shortName}(${Math.round(clamped * 100)}%)`);
      }
    }
  });

  const queryString = ogQuery.toString();
  const siteBase = "https://lab.nsproduce.com";
  const ogImageUrl = queryString
    ? `${siteBase}/asmr/og?${queryString}`
    : `${siteBase}/asmr/og`;
  const pageUrl = queryString ? `${siteBase}/asmr?${queryString}` : `${siteBase}/asmr`;

  const title =
    activeLabels.length > 0
      ? `${activeLabels.join(" × ")} のASMRミックス`
      : "ASMR サウンドミキサー｜自分だけの心地よい環境音をブレンド";

  const description =
    activeLabels.length > 0
      ? `ブレンド内容: ${activeLabels.join(" / ")}。URLを開いてそのままバックグラウンド再生できます。`
      : "雨音・焚き火・温泉・深海・電車・氷グラス・美容室シャワーなど全16種類の環境音をリングUIで自由に重ね、イコライザー・リバーブ調整やスリープタイマー付きで無限ループ再生できる無料Webアプリ。";

  return {
    title,
    description,
    alternates: {
      canonical: "/asmr",
    },
    openGraph: {
      title,
      description,
      url: pageUrl,
      type: "website",
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImageUrl],
    },
  };
}

export default function AsmrPage() {
  return (
    <Suspense
      fallback={
        <main className="lab-main">
          <div className="lab-container">
            <p style={{ color: "var(--muted)" }}>ミキサーを読み込み中...</p>
          </div>
        </main>
      }
    >
      <AsmrMixerClient />
    </Suspense>
  );
}
