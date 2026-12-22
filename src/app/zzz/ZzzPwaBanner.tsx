"use client";

import { useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_KEY = "nsproduce_zzz_pwa_dismissed_v1";

export default function ZzzPwaBanner() {
  const [show, setShow] = useState(false);
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    try {
      const isStandalone =
        window.matchMedia("(display-mode: standalone)").matches ||
        ("standalone" in window.navigator &&
          Boolean((window.navigator as { standalone?: boolean }).standalone));
      if (!isStandalone && window.localStorage.getItem(DISMISS_KEY) !== "1") {
        setShow(true);
      }
    } catch {
      // ignore
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    return () => window.removeEventListener("beforeinstallprompt", onBeforeInstall);
  }, []);

  if (!show) return null;

  return (
    <div
      className="z-panel"
      style={{
        padding: "10px 14px",
        marginBottom: 12,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 10,
        flexWrap: "wrap",
      }}
    >
      <p className="z-note" style={{ color: "#e5e7eb" }}>
        <strong style={{ color: "#d4ff00" }}>アプリ化対応：</strong>
        ホーム画面に追加で全画面起動できます
      </p>
      <div style={{ display: "flex", gap: 6 }}>
        {deferredPrompt && (
          <button
            type="button"
            className="z-btn z-btn--primary z-btn--mini"
            onClick={async () => {
              await deferredPrompt.prompt();
              await deferredPrompt.userChoice;
              setShow(false);
            }}
          >
            インストール
          </button>
        )}
        <button
          type="button"
          className="z-btn z-btn--mini"
          onClick={() => {
            setShow(false);
            try {
              window.localStorage.setItem(DISMISS_KEY, "1");
            } catch {
              // ignore
            }
          }}
        >
          閉じる
        </button>
      </div>
    </div>
  );
}
