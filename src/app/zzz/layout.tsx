import { Inter } from "next/font/google";
import "./zzz.css";

const zzzNumFont = Inter({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-zzz-num",
  display: "swap",
});

export default function ZzzLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className={`z-theme ${zzzNumFont.variable}`}>
      <div className="z-street-backdrop" aria-hidden="true">
        <div className="z-street-glow z-street-glow--1" />
        <div className="z-street-glow z-street-glow--2" />
        <div className="z-street-grid" />
      </div>
      {children}
    </div>
  );
}
