"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

const PAGE_URL = "https://lab.nsproduce.com/genshin";
const SHARE_TEXT =
  "UIDを入れるだけで聖遺物スコア・ダメージ計算・立ち絵ビルドカード＆4人編成カードが作れる無料ツール！ #原神 #原神ビルドカード";

export default function FloatingShareWidget() {
  const [mounted, setMounted] = useState(false);
  const [canNativeShare, setCanNativeShare] = useState(false);
  const [urlCopied, setUrlCopied] = useState(false);
  // モバイルではデフォルト閉じ（タップで開閉）
  const [mobileOpen, setMobileOpen] = useState(false);
  // PCではデフォルト展開（右下に追従、必要なら最小化可能）
  const [pcMinimized, setPcMinimized] = useState(false);

  useEffect(() => {
    setMounted(true);
    setCanNativeShare(
      typeof navigator !== "undefined" && typeof navigator.share === "function"
    );
  }, []);

  const handleNativeShare = async () => {
    if (!navigator.share) return;
    try {
      await navigator.share({
        title: "原神 ビルド＆スコア・ダメージ計算機｜NSproduce Lab",
        text: SHARE_TEXT,
        url: PAGE_URL,
      });
    } catch {
      // キャンセル時は無視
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

  if (!mounted) return null;

  return createPortal(
    <>
      {/* PC用：画面右下に追従するシェアウィジェット */}
      <aside
        className={`g-float-share-pc ${pcMinimized ? "is-minimized" : ""}`}
        aria-label="このツールをシェア"
      >
        {pcMinimized ? (
          <button
            type="button"
            className="g-float-share-fab"
            onClick={() => setPcMinimized(false)}
            aria-label="シェアメニューを開く"
            title="このツールをシェア"
          >
            {shareIcon}
            <span>シェア</span>
          </button>
        ) : (
          <div className="g-float-share-card">
            <div className="g-float-share-card__head">
              <span className="g-float-share-card__title">
                {shareIcon}
                ツールをシェア
              </span>
              <button
                type="button"
                className="g-float-share-card__close"
                onClick={() => setPcMinimized(true)}
                aria-label="シェアパネルを小さくする"
                title="小さくする"
              >
                ×
              </button>
            </div>
            <div className="g-float-share-card__btns">
              <button
                type="button"
                className="g-float-share-btn is-x"
                onClick={handleShareX}
              >
                X でシェア ↗
              </button>
              <button
                type="button"
                className="g-float-share-btn is-line"
                onClick={handleShareLine}
              >
                LINE で送る ↗
              </button>
              <button
                type="button"
                className="g-float-share-btn"
                onClick={handleCopyUrl}
              >
                {urlCopied ? "コピー完了 ✓" : "URLをコピー"}
              </button>
            </div>
          </div>
        )}
      </aside>

      {/* スマホ用：普段は閉じていてタップで開閉するフローティングシェアボタン */}
      <div className="g-float-share-mobile">
        {mobileOpen && (
          <div
            className="g-float-share-popover"
            role="dialog"
            aria-label="シェアメニュー"
          >
            <div className="g-float-share-card__head">
              <span className="g-float-share-card__title">
                {shareIcon}
                このツールをシェア
              </span>
              <button
                type="button"
                className="g-float-share-card__close"
                onClick={() => setMobileOpen(false)}
                aria-label="閉じる"
              >
                ×
              </button>
            </div>
            <div className="g-float-share-card__btns">
              {canNativeShare && (
                <button
                  type="button"
                  className="g-float-share-btn is-primary"
                  onClick={handleNativeShare}
                >
                  アプリでシェアする
                </button>
              )}
              <button
                type="button"
                className="g-float-share-btn is-x"
                onClick={handleShareX}
              >
                X でシェア ↗
              </button>
              <button
                type="button"
                className="g-float-share-btn is-line"
                onClick={handleShareLine}
              >
                LINE で送る ↗
              </button>
              <button
                type="button"
                className="g-float-share-btn"
                onClick={handleCopyUrl}
              >
                {urlCopied ? "URLをコピーしました ✓" : "URLをコピー"}
              </button>
            </div>
          </div>
        )}
        <button
          type="button"
          className={`g-float-share-fab is-mobile ${mobileOpen ? "is-open" : ""}`}
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? "シェアメニューを閉じる" : "このツールをシェア"}
        >
          {mobileOpen ? (
            <span className="g-float-share-fab__x" aria-hidden="true">
              ×
            </span>
          ) : (
            shareIcon
          )}
        </button>
      </div>
    </>,
    document.body
  );
}
