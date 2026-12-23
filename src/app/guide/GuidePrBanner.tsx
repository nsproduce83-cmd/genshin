"use client";

import { useEffect, useState } from "react";
import type { GamePresetId } from "@/lib/guide/types";
import {
  type AffiliateItem,
  GENSHIN_AFFILIATE_ITEMS,
  buildAmazonAffiliateUrl,
} from "@/libs/genshin/affiliates";
import { ChevronDownIcon, ExternalLinkIcon, RefreshIcon } from "./GuideIcons";

const PREFERRED_IDS_BY_GAME: Record<GamePresetId, string[]> = {
  genshin: ["mobile-controller", "phone-cooler", "gaming-tablet", "pd-battery", "gaming-earbuds", "desk-stand"],
  hsr: ["gaming-tablet", "pd-battery", "gaming-earbuds", "phone-cooler", "desk-stand", "mobile-controller"],
  zzz: ["mobile-controller", "phone-cooler", "gaming-earbuds", "gaming-mouse", "gaming-keyboard", "gaming-monitor"],
  mh: ["gaming-monitor", "gaming-headset", "gaming-mouse", "gaming-keyboard", "gaming-earbuds", "mobile-controller"],
  general: [],
};

export function pickAffiliateItemsForGame(
  gameId: GamePresetId,
  count: number,
  excludeIds: string[] = []
): AffiliateItem[] {
  const preferredIds = PREFERRED_IDS_BY_GAME[gameId] ?? [];
  const basePool =
    preferredIds.length > 0
      ? GENSHIN_AFFILIATE_ITEMS.filter((i) => preferredIds.includes(i.id))
      : GENSHIN_AFFILIATE_ITEMS;

  const filtered = basePool.filter((i) => !excludeIds.includes(i.id));
  const source =
    filtered.length >= count
      ? [...filtered]
      : [
          ...filtered,
          ...GENSHIN_AFFILIATE_ITEMS.filter(
            (i) => !excludeIds.includes(i.id) && !filtered.some((f) => f.id === i.id)
          ),
        ];

  const finalPool = source.length >= count ? source : [...GENSHIN_AFFILIATE_ITEMS];
  for (let i = finalPool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [finalPool[i], finalPool[j]] = [finalPool[j], finalPool[i]];
  }
  return finalPool.slice(0, count);
}

export function GuideLoadingPrCarousel({ gameId }: { gameId: GamePresetId }) {
  const [pool] = useState<AffiliateItem[]>(() =>
    pickAffiliateItemsForGame(gameId, Math.min(5, GENSHIN_AFFILIATE_ITEMS.length))
  );
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (pool.length <= 1) return;
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % pool.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [pool.length]);

  const item = pool[index];
  if (!item) return null;

  return (
    <aside className="guide-loading-pr" aria-label="解析中のおすすめアイテム（PR）">
      <div className="guide-loading-pr__head">
        <span className="guide-loading-pr__label">
          <span className="guide-pr-badge">PR</span>
          <span>解析中にチェック・快適プレイアイテム</span>
        </span>
        <div className="guide-loading-pr__dots" aria-hidden="true">
          {pool.map((p, i) => (
            <button
              key={p.id}
              type="button"
              className={`guide-loading-pr__dot ${i === index ? "is-active" : ""}`}
              onClick={() => setIndex(i)}
              aria-label={`おすすめアイテム ${i + 1}`}
            />
          ))}
        </div>
      </div>

      <div key={item.id} className="guide-loading-pr__card">
        <div className="guide-loading-pr__thumb">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={item.imageUrl} alt={item.title} />
        </div>
        <div className="guide-loading-pr__body">
          <div className="guide-loading-pr__tag">{item.tag}</div>
          <p className="guide-loading-pr__title">{item.title}</p>
          <p className="guide-loading-pr__desc">{item.desc}</p>
          <div className="guide-inline-pr-links">
            <a
              href={buildAmazonAffiliateUrl(item.amazonQuery)}
              target="_blank"
              rel="noopener noreferrer sponsored"
              className="guide-inline-pr-link is-amazon"
            >
              <span>Amazonで見る</span>
              <ExternalLinkIcon size={11} />
            </a>
          </div>
        </div>
      </div>
    </aside>
  );
}

export function GuideNativePrCard({
  item,
  variant,
  siblingCount = 0,
}: {
  item: AffiliateItem;
  variant: "timestamp" | "video";
  siblingCount?: number;
}) {
  if (variant === "timestamp") {
    const isEven = siblingCount % 2 === 0;
    return (
      <aside
        className={`guide-ts-card guide-ts-card--pr ${isEven ? "guide-ts-card--pr-wide" : ""}`}
        aria-label="おすすめアイテム（PR）"
      >
        <div className="guide-ts-card__thumb-wrap guide-ts-card__thumb-wrap--pr">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={item.imageUrl}
            alt={item.title}
            loading="lazy"
            className="guide-ts-card__thumb"
          />
          <span className="guide-ts-card__pr-badge">PR</span>
        </div>
        <div className="guide-ts-card__body">
          <div className="guide-ts-card__meta guide-ts-card__meta--pr">
            PR ／ {item.tag}
          </div>
          <p className="guide-ts-card__topic">{item.title}</p>
          <p className="guide-ts-card__detail">{item.desc}</p>
          <div className="guide-inline-pr-links">
            <a
              href={buildAmazonAffiliateUrl(item.amazonQuery)}
              target="_blank"
              rel="noopener noreferrer sponsored"
              className="guide-inline-pr-link is-amazon"
            >
              <span>Amazonで見る</span>
              <ExternalLinkIcon size={11} />
            </a>
          </div>
        </div>
      </aside>
    );
  }

  return (
    <aside
      className="guide-video-card guide-video-card--pr"
      data-mod3={siblingCount % 3}
      data-mod2={siblingCount % 2}
      aria-label="おすすめアイテム（PR）"
    >
      <div className="guide-video-card__media guide-video-card__media--pr">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={item.imageUrl} alt={item.title} loading="lazy" />
        <span className="guide-video-card__pr-badge">PR / おすすめアイテム</span>
      </div>
      <div className="guide-video-card__body">
        <h3 className="guide-video-card__title">{item.title}</h3>
        <div className="guide-video-card__channel guide-video-card__channel--pr">
          {item.tag}
        </div>
        <p className="guide-video-card__reason">{item.desc}</p>
        <p className="guide-pr-note">※広告（PR）リンクを含みます</p>
        <div className="guide-video-card__actions">
          <a
            href={buildAmazonAffiliateUrl(item.amazonQuery)}
            target="_blank"
            rel="noopener noreferrer sponsored"
            className="guide-pr-link is-amazon"
          >
            <span>Amazonで見る</span>
            <ExternalLinkIcon size={12} />
          </a>
        </div>
      </div>
    </aside>
  );
}

export default function GuidePrBanner({ gameId = "genshin" }: { gameId?: GamePresetId }) {
  const [open, setOpen] = useState(true);
  const [displayedItems, setDisplayedItems] = useState<AffiliateItem[]>(() =>
    GENSHIN_AFFILIATE_ITEMS.slice(0, 2)
  );

  useEffect(() => {
    setDisplayedItems(pickAffiliateItemsForGame(gameId, 2));
  }, [gameId]);

  const handleShuffle = () => {
    const currentIds = displayedItems.map((i) => i.id);
    setDisplayedItems(pickAffiliateItemsForGame(gameId, 2, currentIds));
  };

  return (
    <section className="guide-pr-panel" aria-label="おすすめアイテム（PR）">
      <button
        type="button"
        className="guide-pr-trigger"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        <div className="guide-pr-trigger__left">
          <span className="guide-pr-icon" aria-hidden="true">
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
          <h2 className="guide-pr-title">ゲーム攻略・プレイが快適になるおすすめアイテム</h2>
        </div>
        <div className="guide-pr-trigger__right">
          <span className="guide-pr-badge">PR</span>
          <span className={`guide-pr-chevron ${open ? "is-open" : ""}`} aria-hidden="true">
            <ChevronDownIcon size={16} />
          </span>
        </div>
      </button>

      {open && (
        <div className="guide-pr-body">
          <div className="guide-pr-meta-row">
            <p className="guide-pr-note">
              ※当セクションには広告（PR）リンクを含みます（全{GENSHIN_AFFILIATE_ITEMS.length}種から2件をピックアップ）。
            </p>
            <button
              type="button"
              className="guide-pr-shuffle-btn"
              onClick={handleShuffle}
            >
              <RefreshIcon size={13} />
              <span>他のアイテムを見る</span>
            </button>
          </div>
          <div className="guide-pr-grid">
            {displayedItems.map((item) => (
              <article key={item.id} className="guide-pr-card">
                <div className="guide-pr-card__top">
                  <div className="guide-pr-card__thumb">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.imageUrl} alt={item.title} loading="lazy" />
                  </div>
                  <div className="guide-pr-card__body">
                    <span className="guide-pr-card__tag">{item.tag}</span>
                    <h3 className="guide-pr-card__title">{item.title}</h3>
                    <p className="guide-pr-card__desc">{item.desc}</p>
                  </div>
                </div>
                <div className="guide-pr-card__links">
                  <a
                    href={buildAmazonAffiliateUrl(item.amazonQuery)}
                    target="_blank"
                    rel="noopener noreferrer sponsored"
                    className="guide-pr-link is-amazon"
                  >
                    <span>Amazonで見る</span>
                    <ExternalLinkIcon size={12} />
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
