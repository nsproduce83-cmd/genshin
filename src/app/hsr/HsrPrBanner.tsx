"use client";

import { useEffect, useState } from "react";
import {
  type AffiliateItem,
  GENSHIN_AFFILIATE_ITEMS,
  buildAmazonAffiliateUrl,
  buildRakutenAffiliateUrl,
} from "@/libs/genshin/affiliates";

function pickRandomItems(
  pool: AffiliateItem[],
  count: number,
  excludeIds: string[] = []
): AffiliateItem[] {
  const preferred = pool.filter((item) => !excludeIds.includes(item.id));
  const source = preferred.length >= count ? [...preferred] : [...pool];
  for (let i = source.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [source[i], source[j]] = [source[j], source[i]];
  }
  return source.slice(0, count);
}

export default function HsrPrBanner() {
  const [open, setOpen] = useState(true);
  const [displayedItems, setDisplayedItems] = useState<AffiliateItem[]>(() =>
    GENSHIN_AFFILIATE_ITEMS.slice(0, 2)
  );

  useEffect(() => {
    setDisplayedItems(pickRandomItems(GENSHIN_AFFILIATE_ITEMS, 2));
  }, []);

  const handleShuffle = () => {
    const currentIds = displayedItems.map((i) => i.id);
    setDisplayedItems(pickRandomItems(GENSHIN_AFFILIATE_ITEMS, 2, currentIds));
  };

  return (
    <section className="h-panel h-pr-panel">
      <button
        type="button"
        className="h-pr-trigger"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        <div className="h-pr-trigger__left">
          <span className="h-pr-icon" aria-hidden="true">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
              <line x1="3" y1="6" x2="21" y2="6" />
              <path d="M16 10a4 4 0 0 1-8 0" />
            </svg>
          </span>
          <h2 className="h-pr-title">スターレイルが快適になるおすすめアイテム</h2>
        </div>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
          <span className="h-pr-badge">PR</span>
          <span style={{ color: "#e4c378", fontSize: 13 }} aria-hidden="true">
            {open ? "▴" : "▾"}
          </span>
        </div>
      </button>

      {open && (
        <div className="h-pr-body">
          <div className="h-pr-meta">
            <p className="h-note">
              ※広告（PR）リンクを含みます（全{GENSHIN_AFFILIATE_ITEMS.length}種から2件をピックアップ）。
            </p>
            <button
              type="button"
              className="h-btn h-btn--mini"
              onClick={handleShuffle}
            >
              ↻ 他のアイテムを見る
            </button>
          </div>
          <div className="h-pr-grid">
            {displayedItems.map((item) => (
              <article key={item.id} className="h-pr-card">
                <div className="h-pr-card__top">
                  <div className="h-pr-card__thumb">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.imageUrl} alt={item.title} loading="lazy" />
                  </div>
                  <div>
                    <span className="h-pr-card__tag">{item.tag}</span>
                    <h3 className="h-pr-card__title">{item.title}</h3>
                    <p className="h-pr-card__desc">{item.desc}</p>
                  </div>
                </div>
                <div className="h-pr-card__links">
                  <a
                    href={buildAmazonAffiliateUrl(item.amazonQuery)}
                    target="_blank"
                    rel="noopener noreferrer sponsored"
                    className="h-pr-link is-amazon"
                  >
                    Amazonで見る ↗
                  </a>
                  <a
                    href={buildRakutenAffiliateUrl(item.rakutenQuery)}
                    target="_blank"
                    rel="noopener noreferrer sponsored"
                    className="h-pr-link is-rakuten"
                  >
                    楽天市場で見る ↗
                  </a>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
