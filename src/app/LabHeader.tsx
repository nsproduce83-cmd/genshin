"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export default function LabHeader() {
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
  );
}
