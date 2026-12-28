"use client";

import { useState } from "react";

interface TrendShareButtonsProps {
  shareText: string;
  shareUrl: string;
  variant?: "hero" | "chronicle";
}

export default function TrendShareButtons({
  shareText,
  shareUrl,
  variant = "hero",
}: TrendShareButtonsProps) {
  const [copied, setCopied] = useState(false);

  const xHref = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
    shareText
  )}&url=${encodeURIComponent(shareUrl)}`;

  const lineHref = `https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(
    shareUrl
  )}&text=${encodeURIComponent(shareText)}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // クリップボード非対応時はフォールバック
      window.prompt("シェア用URLをコピーしてください", shareUrl);
    }
  };

  return (
    <div
      className={`tr-share-group tr-share-group--${variant}`}
      aria-label="SNSシェア"
    >
      <a
        href={xHref}
        target="_blank"
        rel="noopener noreferrer"
        className="tr-share-btn tr-share-btn--x"
        aria-label="Xでシェア"
        title="Xでシェア"
      >
        <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
        <span>シェア</span>
      </a>

      <a
        href={lineHref}
        target="_blank"
        rel="noopener noreferrer"
        className="tr-share-btn tr-share-btn--line"
        aria-label="LINEでシェア"
        title="LINEでシェア"
      >
        <span>LINE</span>
      </a>

      <button
        type="button"
        className={`tr-share-btn tr-share-btn--copy ${copied ? "is-copied" : ""}`}
        onClick={handleCopy}
        aria-label="URLをコピー"
        title="URLをコピー"
      >
        <span>{copied ? "✓ コピー済" : "URLコピー"}</span>
      </button>
    </div>
  );
}
