"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

type Props = {
  label?: string;
  children: React.ReactNode;
  align?: "left" | "right";
};

function canHover(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(hover: hover) and (pointer: fine)").matches;
}

export default function HelpTip({
  label = "使い方・ヘルプ",
  children,
  align = "right",
}: Props) {
  const [open, setOpen] = useState(false);
  const [useMobileSheet, setUseMobileSheet] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const checkViewport = () => {
      setUseMobileSheet(window.innerWidth <= 640 || !canHover());
    };
    checkViewport();
    window.addEventListener("resize", checkViewport);
    return () => window.removeEventListener("resize", checkViewport);
  }, []);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (useMobileSheet) return;
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("touchstart", handleOutside);
    window.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("touchstart", handleOutside);
      window.removeEventListener("keydown", handleKey);
    };
  }, [open, useMobileSheet]);

  const mobileSheet =
    open && useMobileSheet && typeof document !== "undefined"
      ? createPortal(
          <div
            className="g-helptip-modal"
            role="dialog"
            aria-modal="true"
            aria-label={label}
            onClick={() => setOpen(false)}
          >
            <div
              className="g-helptip-modal__card"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                className="g-helptip-modal__close"
                aria-label="閉じる"
                onClick={() => setOpen(false)}
              >
                ✕
              </button>
              {children}
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <div
      ref={wrapRef}
      className={`g-helptip ${open ? "is-open" : ""}`}
      onMouseEnter={() => {
        if (!useMobileSheet && canHover()) setOpen(true);
      }}
      onMouseLeave={() => {
        if (!useMobileSheet && canHover()) setOpen(false);
      }}
    >
      <button
        type="button"
        className="g-helptip__btn"
        aria-label={label}
        aria-expanded={open}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
      >
        ?
      </button>

      {open && !useMobileSheet && (
        <div
          className={`g-helptip__popover is-${align}`}
          role="tooltip"
          onClick={(e) => e.stopPropagation()}
        >
          {children}
        </div>
      )}

      {mobileSheet}
    </div>
  );
}
