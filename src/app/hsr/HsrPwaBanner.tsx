"use client";

import { useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_KEY = "nsproduce_hsr_pwa_dismissed_v1";

export default function HsrPwaBanner() {
  const [show, setShow] = useState(false);
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    try {
      const isStandalone =
        window.matchMedia("(display-mode: standalone)").matches ||
        ("standalone" in window.navigator &&
          Boolean((window.navigator as { standalone?: boolean }).standalone));
      const dismissed = window.localStorage.getItem(DISMISS_KEY) === "1";
      if (!isStandalone && !dismissed) {
        setShow(true);
      }
    } catch {
      // ignore
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      try {
        if (window.localStorage.getItem(DISMISS_KEY) !== "1") {
          setShow(true);
        }
      } catch {
        setShow(true);
      }
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
    };
  }, []);

  if (!show) return null;

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    setShow(false);
  };

  const handleDismiss = () => {
    setShow(false);
    try {
      window.localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // ignore
    }
  };

  return (
    <div
      className="h-panel"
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
      <p className="h-note" style={{ color: "#e2e8f0" }}>
        <strong style={{ color: "#f3dc9b" }}>スマホアプリ化（PWA）対応：</strong>
        ホーム画面に追加すると全画面アプリとしてすぐ開けます（iPhoneは共有→「ホーム画面に追加」）。
      </p>
      <div style={{ display: "flex", gap: 6 }}>
        {deferredPrompt && (
          <button
            type="button"
            className="h-btn h-btn--primary h-btn--mini"
            onClick={handleInstall}
          >
            アプリをインストール
          </button>
        )}
        <button
          type="button"
          className="h-btn h-btn--mini"
          onClick={handleDismiss}
        >
          閉じる
        </button>
      </div>
    </div>
  );
}
