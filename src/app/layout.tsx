import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Montserrat, Noto_Sans_JP } from "next/font/google";
import LabHeader from "./LabHeader";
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
    "NSproduce が制作・公開している無料Webツール・原神ビルド＆聖遺物スコア計算機・インタラクティブコンテンツの実験室です。",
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
      "NSproduce が制作・公開している無料Webツール・原神ビルド＆聖遺物スコア計算機・実験コンテンツ集。",
    url: "https://lab.nsproduce.com",
  },
  twitter: {
    card: "summary_large_image",
    title: "NSproduce Lab｜無料Webツール・ゲーム計算機",
    description:
      "NSproduce が制作・公開している無料Webツール・原神ビルド＆聖遺物スコア計算機の実験室です。",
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

        <footer className="lab-footer">
          <div className="lab-footer__inner">
            <p className="lab-footer__disclaimer">
              ※原神・崩壊：スターレイル・ゼンレスゾーンゼロ関連ツールは HoYoverse（COGNOSPHERE）非公式のファンメイドツールです。
              <br />
              キャラクター・装備データの取得には{" "}
              <a
                href="https://enka.network/"
                target="_blank"
                rel="noopener noreferrer"
              >
                Enka.Network
              </a>{" "}
              および Mihomo API（StarRailRes）を利用しています。
            </p>
            <p className="lab-footer__copy">
              &copy; {new Date().getFullYear()}{" "}
              <a
                href="https://www.nsproduce.com/"
                target="_blank"
                rel="noopener noreferrer"
              >
                NSproduce
              </a>
              {" ／ "}
              <a href="/privacy">プライバシーポリシー・免責事項</a>
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
