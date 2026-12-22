"use client";

import { useEffect, useState } from "react";
import {
  type AffiliateItem,
  GENSHIN_AFFILIATE_ITEMS,
  buildAmazonAffiliateUrl,
  buildRakutenAffiliateUrl,
} from "@/libs/genshin/affiliates";

function pickRandom(pool: AffiliateItem[], count: number, exclude: string[] = []) {
  const pref = pool.filter((i) => !exclude.includes(i.id));
  const src = pref.length >= count ? [...pref] : [...pool];
  for (let i = src.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [src[i], src[j]] = [src[j], src[i]];
  }
  return src.slice(0, count);
}

export default function ZzzPrBanner() {
  const [open, setOpen] = useState(true);
  const [items, setItems] = useState<AffiliateItem[]>(() =>
    GENSHIN_AFFILIATE_ITEMS.slice(0, 2)
  );

  useEffect(() => {
    setItems(pickRandom(GENSHIN_AFFILIATE_ITEMS, 2));
  }, []);

  return (
    <section className="z-panel z-pr-panel">
      <button
        type="button"
        className="z-pr-trigger"
        aria-expanded={open}
        onClick={() => setOpen((p) => !p)}
      >
        <span style={{ fontWeight: 800, fontSize: 13.5 }}>
          快適プレイおすすめアイテム
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
          <span
            style={{
              padding: "2px 7px",
              borderRadius: 6,
              background: "rgba(212,255,0,0.16)",
              color: "#d4ff00",
              fontSize: 10,
              fontWeight: 800,
            }}
          >
            PR
          </span>
          <span style={{ color: "#d4ff00" }}>{open ? "▴" : "▾"}</span>
        </span>
      </button>

      {open && (
        <div
          style={{
            marginTop: 12,
            paddingTop: 12,
            borderTop: "1px solid rgba(212,255,0,0.16)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 8,
              flexWrap: "wrap",
              marginBottom: 10,
            }}
          >
            <p className="z-note">
              PR：全{GENSHIN_AFFILIATE_ITEMS.length}種から2件表示
            </p>
            <button
              type="button"
              className="z-btn z-btn--mini"
              onClick={() =>
                setItems(pickRandom(GENSHIN_AFFILIATE_ITEMS, 2, items.map((i) => i.id)))
              }
            >
              ↻ 他のアイテム
            </button>
          </div>

          <div className="z-pr-grid">
            {items.map((item) => (
              <article key={item.id} className="z-pr-card">
                <div style={{ display: "flex", gap: 10 }}>
                  <div
                    style={{
                      width: 64,
                      height: 64,
                      borderRadius: 9,
                      overflow: "hidden",
                      flexShrink: 0,
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      loading="lazy"
                      style={{ width: "100%", height: "100%", objectFit: "cover" }}
                    />
                  </div>
                  <div>
                    <span style={{ fontSize: 10, color: "#d4ff00", fontWeight: 700 }}>
                      {item.tag}
                    </span>
                    <h3 style={{ margin: "2px 0 3px", fontSize: 13 }}>{item.title}</h3>
                    <p className="z-note" style={{ fontSize: 11.5 }}>{item.desc}</p>
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  <a
                    href={buildAmazonAffiliateUrl(item.amazonQuery)}
                    target="_blank"
                    rel="noopener noreferrer sponsored"
                    style={{
                      padding: "7px 8px",
                      borderRadius: 8,
                      background: "#e5a93c",
                      color: "#161004",
                      fontSize: 11.5,
                      fontWeight: 700,
                      textAlign: "center",
                      textDecoration: "none",
                    }}
                  >
                    Amazon ↗
                  </a>
                  <a
                    href={buildRakutenAffiliateUrl(item.rakutenQuery)}
                    target="_blank"
                    rel="noopener noreferrer sponsored"
                    style={{
                      padding: "7px 8px",
                      borderRadius: 8,
                      background: "#bf2828",
                      color: "#ffffff",
                      fontSize: 11.5,
                      fontWeight: 700,
                      textAlign: "center",
                      textDecoration: "none",
                    }}
                  >
                    楽天市場 ↗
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
