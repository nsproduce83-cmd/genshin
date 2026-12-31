"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { VRM_AFFILIATE_ITEMS, type VrmPrIconKey } from "@/lib/vrm/affiliates";
import { buildAmazonAffiliateUrl } from "@/libs/genshin/affiliates";

function PrLineIcon({ kind }: { kind: VrmPrIconKey }) {
  const common = {
    width: 18,
    height: 18,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.9,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };

  switch (kind) {
    case "webcam":
      return (
        <svg {...common}>
          <circle cx="12" cy="10" r="6" />
          <circle cx="12" cy="10" r="2.2" />
          <path d="M7 20h10" />
          <path d="M12 16v4" />
        </svg>
      );
    case "mic":
      return (
        <svg {...common}>
          <rect x="9" y="2.5" width="6" height="11" rx="3" />
          <path d="M5 10.5a7 7 0 0 0 14 0" />
          <path d="M12 17.5v4" />
          <path d="M8.5 21.5h7" />
        </svg>
      );
    case "mixer":
      return (
        <svg {...common}>
          <line x1="5" y1="20" x2="5" y2="12" />
          <line x1="5" y1="8" x2="5" y2="4" />
          <line x1="12" y1="20" x2="12" y2="14" />
          <line x1="12" y1="10" x2="12" y2="4" />
          <line x1="19" y1="20" x2="19" y2="9" />
          <line x1="19" y1="5" x2="19" y2="4" />
          <circle cx="5" cy="10" r="2" />
          <circle cx="12" cy="12" r="2" />
          <circle cx="19" cy="7" r="2" />
        </svg>
      );
    case "light":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="5" />
          <path d="M12 2.5v2" />
          <path d="M12 19.5v2" />
          <path d="M4.9 4.9l1.4 1.4" />
          <path d="M17.7 17.7l1.4 1.4" />
          <path d="M2.5 12h2" />
          <path d="M19.5 12h2" />
          <path d="M4.9 19.1l1.4-1.4" />
          <path d="M17.7 6.3l1.4-1.4" />
        </svg>
      );
    case "deck":
      return (
        <svg {...common}>
          <rect x="2.5" y="4.5" width="19" height="15" rx="2.5" />
          <rect x="5.5" y="7.5" width="3.5" height="3.5" rx="0.8" />
          <rect x="10.25" y="7.5" width="3.5" height="3.5" rx="0.8" />
          <rect x="15" y="7.5" width="3.5" height="3.5" rx="0.8" />
          <rect x="5.5" y="13" width="3.5" height="3.5" rx="0.8" />
          <rect x="10.25" y="13" width="3.5" height="3.5" rx="0.8" />
          <rect x="15" y="13" width="3.5" height="3.5" rx="0.8" />
        </svg>
      );
    case "headset":
      return (
        <svg {...common}>
          <path d="M3 14v-2a9 9 0 0 1 18 0v2" />
          <rect x="2.5" y="13" width="4" height="7" rx="1.5" />
          <rect x="17.5" y="13" width="4" height="7" rx="1.5" />
        </svg>
      );
    case "chroma":
      return (
        <svg {...common}>
          <rect x="3" y="4" width="18" height="13" rx="2" />
          <path d="M8 21l4-4 4 4" />
          <path d="M12 17v4" />
        </svg>
      );
    case "book":
      return (
        <svg {...common}>
          <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
          <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
        </svg>
      );
  }
}

type VrmPrToastProps = {
  hidden?: boolean;
};

const INITIAL_DELAY_MS = 3500;
const SHOW_DURATION_MS = 7000;
const REST_DURATION_MS = 4500;

export default function VrmPrToast({ hidden = false }: VrmPrToastProps) {
  const [index, setIndex] = useState(0);
  const [peeking, setPeeking] = useState(false);
  const [hasShownOnce, setHasShownOnce] = useState(false);
  const [paused, setPaused] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  // Peek-up -> stay -> tuck away -> rest -> advance & peek-up
  useEffect(() => {
    if (hidden || dismissed || paused || VRM_AFFILIATE_ITEMS.length === 0) {
      return;
    }

    if (!peeking) {
      const waitMs = hasShownOnce ? REST_DURATION_MS : INITIAL_DELAY_MS;
      const timerId = window.setTimeout(() => {
        if (hasShownOnce) {
          setIndex((prev) => (prev + 1) % VRM_AFFILIATE_ITEMS.length);
        }
        setHasShownOnce(true);
        setPeeking(true);
      }, waitMs);
      return () => window.clearTimeout(timerId);
    }

    const timerId = window.setTimeout(() => {
      setPeeking(false);
    }, SHOW_DURATION_MS);
    return () => window.clearTimeout(timerId);
  }, [hidden, dismissed, paused, peeking, hasShownOnce]);

  const item = VRM_AFFILIATE_ITEMS[index];
  if (!item || hidden || dismissed) return null;

  return (
    <aside
      className={`vrm-pr-toast ${peeking ? "is-peeking" : ""}`}
      style={{ "--vrm-pr-accent": item.accent } as CSSProperties}
      aria-label="VTuber・配信グッズのおすすめ（PR）"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <a
        href={buildAmazonAffiliateUrl(item.amazonQuery)}
        target="_blank"
        rel="noopener noreferrer sponsored"
        className="vrm-pr-toast__link"
      >
        <span className="vrm-pr-toast__icon">
          <PrLineIcon kind={item.icon} />
        </span>

        <span className="vrm-pr-toast__body">
          <span className="vrm-pr-toast__meta">
            <span className="vrm-pr-toast__badge">PR</span>
            <span className="vrm-pr-toast__tag">{item.tag}</span>
          </span>
          <span className="vrm-pr-toast__title">{item.title}</span>
          <span className="vrm-pr-toast__desc">{item.desc}</span>
        </span>

        <span className="vrm-pr-toast__cta" aria-hidden="true">
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M7 17L17 7" />
            <path d="M8 7h9v9" />
          </svg>
        </span>
      </a>

      <button
        type="button"
        className="vrm-pr-toast__close"
        onClick={() => setDismissed(true)}
        aria-label="PRバナーを閉じる"
        title="このセッション中は非表示にする"
      >
        <svg
          width="11"
          height="11"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </button>
    </aside>
  );
}
