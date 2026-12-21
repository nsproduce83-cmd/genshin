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

export default function PrGearBanner() {
  const [open, setOpen] = useState(false);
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
    <section className="g-panel g-acc-panel g-pr-panel g-pr-top-banner">
      <button
        type="button"
        className="g-acc-trigger g-pr-top-trigger"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        <div className="g-acc-trigger__left">
          <span className="g-acc-icon is-amber g-pr-top-icon" aria-hidden="true">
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
          <div className="g-acc-trigger__titles">
            <h2 className="g-pr-top-title">
              原神が快適になるおすすめアイテム
            </h2>
          </div>
        </div>
        <div className="g-acc-trigger__right">
          <span className="g-pr-badge">PR</span>
          <span
            className={`g-acc-chevron ${open ? "is-open" : ""}`}
            aria-hidden="true"
          >
            ▾
          </span>
        </div>
      </button>

      {open && (
        <div className="g-acc-body">
          <div className="g-pr-meta-row">
            <p className="g-pr-note">
              ※当セクションには広告（PR）リンクを含みます（全{GENSHIN_AFFILIATE_ITEMS.length}種から2件をピックアップ）。
            </p>
            <button
              type="button"
              className="g-btn g-btn--mini g-pr-shuffle-btn"
              onClick={handleShuffle}
            >
              ↻ 他のアイテムを見る
            </button>
          </div>
          <div className="g-pr-grid">
            {displayedItems.map((item) => (
              <article key={item.id} className="g-pr-card">
                <div className="g-pr-card__top">
                  <div className="g-pr-card__thumb">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.imageUrl} alt={item.title} loading="lazy" />
                  </div>
                  <div className="g-pr-card__body">
                    <span className="g-pr-card__tag">{item.tag}</span>
                    <h3 className="g-pr-card__title">{item.title}</h3>
                    <p className="g-pr-card__desc">{item.desc}</p>
                  </div>
                </div>
                <div className="g-pr-card__links">
                  <a
                    href={buildAmazonAffiliateUrl(item.amazonQuery)}
                    target="_blank"
                    rel="noopener noreferrer sponsored"
                    className="g-pr-link is-amazon"
                  >
                    Amazonで見る ↗
                  </a>
                  <a
                    href={buildRakutenAffiliateUrl(item.rakutenQuery)}
                    target="_blank"
                    rel="noopener noreferrer sponsored"
                    className="g-pr-link is-rakuten"
                  >
                    楽天で見る ↗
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
