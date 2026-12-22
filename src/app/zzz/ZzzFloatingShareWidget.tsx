"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

const PAGE_URL = "https://lab.nsproduce.com/zzz";
const SHARE_TEXT =
  "UID入力だけでゼンレスゾーンゼロのドライバディスク6枚スコア・ビルドカード＆3人編成カットインカードが作れる無料ツール！ #ゼンゼロ #ZZZ";

export default function ZzzFloatingShareWidget() {
  const [mounted, setMounted] = useState(false);
  const [canNativeShare, setCanNativeShare] = useState(false);
  const [urlCopied, setUrlCopied] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [pcMinimized, setPcMinimized] = useState(false);

  useEffect(() => {
    setMounted(true);
    setCanNativeShare(
      typeof navigator !== "undefined" && typeof navigator.share === "function"
    );
  }, []);

  if (!mounted) return null;

  const shareIcon = (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
      <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
    </svg>
  );

  const onShareX = () =>
    window.open(
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(`${SHARE_TEXT}\n${PAGE_URL}`)}`,
      "_blank",
      "noopener,noreferrer"
    );
  const onShareLine = () =>
    window.open(
      `https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(PAGE_URL)}&text=${encodeURIComponent(SHARE_TEXT)}`,
      "_blank",
      "noopener,noreferrer"
    );
  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(PAGE_URL);
      setUrlCopied(true);
      setTimeout(() => setUrlCopied(false), 2200);
    } catch {
      // ignore
    }
  };

  return createPortal(
    <>
      <aside className="z-float-share-pc" aria-label="ツールをシェア">
        {pcMinimized ? (
          <button
            type="button"
            className="z-float-share-fab"
            onClick={() => setPcMinimized(false)}
          >
            {shareIcon}
            <span>シェア</span>
          </button>
        ) : (
          <div className="z-float-share-card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 800, color: "#d4ff00" }}>
                {shareIcon} ツールをシェア
              </span>
              <button
                type="button"
                className="z-btn z-btn--mini"
                style={{ padding: "2px 7px" }}
                onClick={() => setPcMinimized(true)}
              >
                ×
              </button>
            </div>
            <button type="button" className="z-btn z-btn--mini" onClick={onShareX}>
              X でシェア ↗
            </button>
            <button type="button" className="z-btn z-btn--mini" onClick={onShareLine}>
              LINE で送る ↗
            </button>
            <button type="button" className="z-btn z-btn--mini" onClick={onCopy}>
              {urlCopied ? "コピー完了 ✓" : "URLをコピー"}
            </button>
          </div>
        )}
      </aside>

      <div className="z-float-share-mobile">
        {mobileOpen && (
          <div className="z-float-share-popover" role="dialog" aria-label="シェアメニュー">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 12, fontWeight: 800, color: "#d4ff00" }}>
                ツールをシェア
              </span>
              <button
                type="button"
                className="z-btn z-btn--mini"
                style={{ padding: "2px 7px" }}
                onClick={() => setMobileOpen(false)}
              >
                ×
              </button>
            </div>
            {canNativeShare && (
              <button
                type="button"
                className="z-btn z-btn--primary z-btn--mini"
                onClick={() =>
                  navigator
                    .share({ title: "ZZZ ディスクスコア計算機", text: SHARE_TEXT, url: PAGE_URL })
                    .catch(() => {})
                }
              >
                アプリでシェア
              </button>
            )}
            <button type="button" className="z-btn z-btn--mini" onClick={onShareX}>
              X でシェア ↗
            </button>
            <button type="button" className="z-btn z-btn--mini" onClick={onShareLine}>
              LINE で送る ↗
            </button>
            <button type="button" className="z-btn z-btn--mini" onClick={onCopy}>
              {urlCopied ? "コピー完了 ✓" : "URLをコピー"}
            </button>
          </div>
        )}
        <button
          type="button"
          className="z-float-share-fab is-mobile"
          onClick={() => setMobileOpen((p) => !p)}
          aria-expanded={mobileOpen}
          aria-label="ツールをシェア"
        >
          {mobileOpen ? "×" : shareIcon}
        </button>
      </div>
    </>,
    document.body
  );
}
