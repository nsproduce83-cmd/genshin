import { Shippori_Mincho } from "next/font/google";
import "./genshin.css";

const shipporiMincho = Shippori_Mincho({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-genshin-serif",
  display: "swap",
});

export default function GenshinLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className={`g-theme ${shipporiMincho.variable}`}>
      <div className="g-sky-backdrop" aria-hidden="true">
        <div className="g-sky-orb g-sky-orb--1" />
        <div className="g-sky-orb g-sky-orb--2" />
        <div className="g-sky-orb g-sky-orb--3" />
        <div className="g-sky-stars" />
      </div>
      {children}
    </div>
  );
}
