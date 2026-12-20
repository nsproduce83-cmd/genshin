import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Montserrat, Noto_Sans_JP } from "next/font/google";
import "./globals.css";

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
    default: "NSproduce Lab｜Webツール・計算機・実験室",
    template: "%s | NSproduce Lab",
  },
  description:
    "NSproduce が制作・公開している無料Webツール・ゲーム計算機・診断コンテンツの実験室です。",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "原神ビルド",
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
        <header className="lab-header">
          <div className="lab-header__inner">
            <Link href="/" className="lab-header__brand">
              <strong>NSproduce</strong>
              <span>LAB</span>
            </Link>
            <nav className="lab-header__nav" aria-label="ラボナビゲーション">
              <Link href="/genshin">原神計算機</Link>
              <a
                href="https://www.nsproduce.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="lab-header__main-site"
              >
                公式サイト ↗
              </a>
            </nav>
          </div>
        </header>

        {children}

        <footer className="lab-footer">
          <div className="lab-footer__inner">
            <p className="lab-footer__disclaimer">
              ※原神関連ツールは HoYoverse（COGNOSPHERE）非公式のファンメイドツールです。キャラクター・装備データの取得には{" "}
              <a
                href="https://enka.network/"
                target="_blank"
                rel="noopener noreferrer"
              >
                Enka.Network
              </a>{" "}
              API を利用しています。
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
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
