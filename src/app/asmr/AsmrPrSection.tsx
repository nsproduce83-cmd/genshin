"use client";

import React, { useEffect, useState } from "react";
import { ASMR_AFFILIATE_ITEMS } from "@/lib/asmr/affiliates";
import { buildAmazonAffiliateUrl } from "@/libs/genshin/affiliates";

export default function AsmrPrSection() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || ASMR_AFFILIATE_ITEMS.length <= 1) return;
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % ASMR_AFFILIATE_ITEMS.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [paused]);

  const item = ASMR_AFFILIATE_ITEMS[index];
  if (!item) return null;

  return (
    <aside
      className="asmr-pr-float"
      aria-label="快眠・リラクゼーション関連アイテム（PR）"
      style={{ "--pr-accent": item.accent } as React.CSSProperties}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <a
        key={item.id}
        href={buildAmazonAffiliateUrl(item.amazonQuery)}
        target="_blank"
        rel="noopener noreferrer sponsored"
        className="asmr-pr-float__banner"
      >
        {/* 全面ぼかし背景画像 */}
        <span className="asmr-pr-float__bg" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={item.imageUrl} alt="" loading="lazy" />
        </span>
        <span className="asmr-pr-float__scrim" aria-hidden="true" />

        <div className="asmr-pr-float__content">
          <div className="asmr-pr-float__meta">
            <span className="asmr-pr-float__badge">PR</span>
            <span className="asmr-pr-float__tag">{item.tag}</span>
          </div>
          <span className="asmr-pr-float__title">{item.title}</span>
          <span className="asmr-pr-float__cta">Amazonで見る ↗</span>
        </div>
      </a>

      <div className="asmr-pr-float__dots" role="tablist" aria-label="PR切替">
        {ASMR_AFFILIATE_ITEMS.map((it, i) => (
          <button
            key={it.id}
            type="button"
            role="tab"
            aria-selected={i === index}
            aria-label={it.title}
            onClick={() => setIndex(i)}
            className={`asmr-pr-float__dot ${i === index ? "is-active" : ""}`}
          />
        ))}
      </div>
    </aside>
  );
}
