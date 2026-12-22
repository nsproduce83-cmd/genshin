"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export default function LabHeader() {
  const pathname = usePathname();
  const isGenshin = pathname?.startsWith("/genshin");
  const isHsr = pathname?.startsWith("/hsr");
  const [hidden, setHidden] = useState(false);
  const lastScrollY = useRef(0);

  useEffect(() => {
    lastScrollY.current = window.scrollY;

    const handleScroll = () => {
      const currentY = Math.max(0, window.scrollY);
      const delta = currentY - lastScrollY.current;

      if (currentY <= 56) {
        setHidden(false);
        lastScrollY.current = currentY;
        return;
      }

      if (Math.abs(delta) < 6) {
        return;
      }

      if (delta > 0 && currentY > 72) {
        setHidden(true);
      } else if (delta < 0) {
        setHidden(false);
      }

      lastScrollY.current = currentY;
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header className={`lab-header ${hidden ? "is-hidden" : ""}`}>
      <div className="lab-header__inner">
        <Link href="/" className="lab-header__brand">
          <strong>NSproduce</strong>
          <span>LAB</span>
        </Link>
        <nav className="lab-header__nav" aria-label="ラボナビゲーション">
          {isGenshin ? (
            <>
              <a
                href="https://genshin.hoyoverse.com/ja/"
                target="_blank"
                rel="noopener noreferrer"
                className="lab-header__main-site"
              >
                原神公式 ↗
              </a>
              <a
                href="https://sdk.hoyoverse.com/payment/genshin/index.html#/"
                target="_blank"
                rel="noopener noreferrer"
                className="lab-header__main-site"
              >
                チャージ ↗
              </a>
            </>
          ) : isHsr ? (
            <>
              <a
                href="https://hsr.hoyoverse.com/ja-jp/home"
                target="_blank"
                rel="noopener noreferrer"
                className="lab-header__main-site"
              >
                スタレ公式 ↗
              </a>
              <a
                href="https://sdk.hoyoverse.com/payment/hsr/index.html#/"
                target="_blank"
                rel="noopener noreferrer"
                className="lab-header__main-site"
              >
                チャージ ↗
              </a>
            </>
          ) : (
            <>
              <Link href="/genshin">原神</Link>
              <Link href="/hsr">スタレ</Link>
              <a
                href="https://www.nsproduce.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="lab-header__main-site"
              >
                NSproduce ↗
              </a>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
