import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Montserrat, Noto_Sans_JP } from "next/font/google";
import LabHeader from "./LabHeader";
import LabFooter from "./LabFooter";
import "./globals.css";

const GA_ID = (process.env.NEXT_PUBLIC_GA_ID ?? "G-M9E8QFHCDF").trim();

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-en",
  display: "swap",
});

const notoSansJP = Noto_Sans_JP({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-jp",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#eef6ff",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://lab.nsproduce.com"),
  title: {
    default: "NSproduce Lab｜無料Webツール・ゲーム計算機・実験室",
    template: "%s | NSproduce Lab",
  },
  description:
    "NSproduce が制作・公開している無料Webツールの実験室。VRM Web Studio、原神・スターレイル・ZZZのビルド＆スコア計算機、攻略動画まとめ、ASMRサウンドミキサー、推し活トレンド視覚化ツールを公開しています。",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "ja_JP",
    siteName: "NSproduce Lab",
    title: "NSproduce Lab｜無料Webツール・ゲーム計算機・実験室",
    description:
      "NSproduce が制作・公開している無料Webツール集。VRM Web Studio、原神・スタレ・ZZZビルド計算機、攻略動画比較、ASMRミキサー、推し活トレンドを公開中。",
    url: "https://lab.nsproduce.com",
  },
  twitter: {
    card: "summary_large_image",
    title: "NSproduce Lab｜無料Webツール・ゲーム計算機",
    description:
      "NSproduce が制作・公開している無料Webツール・ゲーム計算機・ASMRミキサー・推し活トレンドの実験室です。",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "NSproduce Lab",
  },
  other: {
    "google-adsense-account": "ca-pub-4961228348082592",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ja"
      className={`${montserrat.variable} ${notoSansJP.variable}`}
    >
      <body>
        {GA_ID && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
              strategy="afterInteractive"
            />
            <Script id="google-analytics" strategy="afterInteractive">
              {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${GA_ID}');`}
            </Script>
          </>
        )}
        <LabHeader />

        {children}

        <LabFooter />
      </body>
    </html>
  );
}
