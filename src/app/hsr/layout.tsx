import { Space_Grotesk } from "next/font/google";
import "./hsr.css";

const hsrNumFont = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-hsr-num",
  display: "swap",
});

export default function HsrLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className={`h-theme ${hsrNumFont.variable}`}>
      <div className="h-cosmos-backdrop" aria-hidden="true">
        <div className="h-cosmos-orb h-cosmos-orb--1" />
        <div className="h-cosmos-orb h-cosmos-orb--2" />
        <div className="h-cosmos-stars" />
      </div>
      {children}
    </div>
  );
}
