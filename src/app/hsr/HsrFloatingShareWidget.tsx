"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

const PAGE_URL = "https://lab.nsproduce.com/hsr";
const SHARE_TEXT =
  "UIDを入れるだけで崩壊：スターレイルの遺物6部位スコア・裏庭速度チェック・立ち絵ビルドカード＆4人編成カードが作れる無料ツール！ #崩壊スターレイル #スタレ";

export default function HsrFloatingShareWidget() {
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

  const handleNativeShare = async () => {
    if (!navigator.share) return;
    try {
      await navigator.share({
        title: "崩壊：スターレイル 遺物スコア＆速度計算機｜NSproduce Lab",
        text: SHARE_TEXT,
        url: PAGE_URL,
      });
    } catch {
      // ignore
    }
  };

  const handleShareX = () => {
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
      `${SHARE_TEXT}\n${PAGE_URL}`
    )}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleShareLine = () => {
    const url = `https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(
      PAGE_URL
    )}&text=${encodeURIComponent(SHARE_TEXT)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(PAGE_URL);
      setUrlCopied(true);
      setTimeout(() => setUrlCopied(false), 2200);
    } catch {
      setUrlCopied(false);
    }
  };

  const shareIcon = (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
      <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
    </svg>
  );

  return createPortal(
    <>
      <aside className="h-float-share-pc" aria-label="このツールをシェア">
        {pcMinimized ? (
          <button
            type="button"
            className="h-float-share-fab"
            onClick={() => setPcMinimized(false)}
          >
            {shareIcon}
            <span>シェア</span>
          </button>
        ) : (
          <div className="h-float-share-card">
            <div className="h-float-share-card__head">
              <span className="h-float-share-card__title">
                {shareIcon}
                ツールをシェア
              </span>
              <button
                type="button"
                className="h-float-share-card__close"
                onClick={() => setPcMinimized(true)}
                aria-label="小さくする"
              >
                ×
              </button>
            </div>
            <div className="h-float-share-card__btns">
              <button
                type="button"
                className="h-float-share-btn is-x"
                onClick={handleShareX}
              >
                X でシェア ↗
              </button>
              <button
                type="button"
                className="h-float-share-btn is-line"
                onClick={handleShareLine}
              >
                LINE で送る ↗
              </button>
              <button
                type="button"
                className="h-float-share-btn"
                onClick={handleCopyUrl}
              >
                {urlCopied ? "コピー完了 ✓" : "URLをコピー"}
              </button>
            </div>
          </div>
        )}
      </aside>

      <div className="h-float-share-mobile">
        {mobileOpen && (
          <div className="h-float-share-popover" role="dialog" aria-label="シェアメニュー">
            <div className="h-float-share-card__head">
              <span className="h-float-share-card__title">
                {shareIcon}
                このツールをシェア
              </span>
              <button
                type="button"
                className="h-float-share-card__close"
                onClick={() => setMobileOpen(false)}
                aria-label="閉じる"
              >
                ×
              </button>
            </div>
            <div className="h-float-share-card__btns">
              {canNativeShare && (
                <button
                  type="button"
                  className="h-float-share-btn is-primary"
                  onClick={handleNativeShare}
                >
                  アプリでシェアする
                </button>
              )}
              <button
                type="button"
                className="h-float-share-btn is-x"
                onClick={handleShareX}
              >
                X でシェア ↗
              </button>
              <button
                type="button"
                className="h-float-share-btn is-line"
                onClick={handleShareLine}
              >
                LINE で送る ↗
              </button>
              <button
                type="button"
                className="h-float-share-btn"
                onClick={handleCopyUrl}
              >
                {urlCopied ? "URLをコピーしました ✓" : "URLをコピー"}
              </button>
            </div>
          </div>
        )}
        <button
          type="button"
          className="h-float-share-fab is-mobile"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label="このツールをシェア"
        >
          {mobileOpen ? "×" : shareIcon}
        </button>
      </div>
    </>,
    document.body
  );
}
