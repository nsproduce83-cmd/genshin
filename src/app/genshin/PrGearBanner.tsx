"use client";

import { useState } from "react";
import {
  GENSHIN_AFFILIATE_ITEMS,
  buildAmazonAffiliateUrl,
  buildRakutenAffiliateUrl,
} from "@/libs/genshin/affiliates";

export default function PrGearBanner() {
  const [open, setOpen] = useState(false);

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
          <p className="g-pr-note">
            ※当セクションには広告（Amazonアソシエイト・もしもアフィリエイト等）のPRリンクを含みます。収益はツールのサーバー維持費に充てられます。
          </p>
          <div className="g-pr-grid">
            {GENSHIN_AFFILIATE_ITEMS.map((item) => (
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
