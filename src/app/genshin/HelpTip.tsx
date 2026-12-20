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
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(
    null
  );
  const btnRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const checkViewport = () => {
      setUseMobileSheet(window.innerWidth <= 640 || !canHover());
    };
    checkViewport();
    window.addEventListener("resize", checkViewport);
    return () => window.removeEventListener("resize", checkViewport);
  }, []);

  const updatePosition = () => {
    if (!btnRef.current) return;
    const rect = btnRef.current.getBoundingClientRect();
    const popW = 280;
    const margin = 12;
    const top = rect.bottom + 8;
    let left = align === "right" ? rect.right - popW : rect.left;
    left = Math.max(margin, Math.min(left, window.innerWidth - popW - margin));
    setCoords({ top, left });
  };

  useEffect(() => {
    if (!open || useMobileSheet) return;
    updatePosition();
    const handleReposition = () => updatePosition();
    window.addEventListener("scroll", handleReposition, { passive: true });
    window.addEventListener("resize", handleReposition);
    return () => {
      window.removeEventListener("scroll", handleReposition);
      window.removeEventListener("resize", handleReposition);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, useMobileSheet, align]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (useMobileSheet) return;
      const target = e.target as Node;
      if (
        btnRef.current?.contains(target) ||
        popoverRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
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

  const portalContent =
    open && typeof document !== "undefined"
      ? useMobileSheet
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
        : coords
          ? createPortal(
              <div
                ref={popoverRef}
                className="g-helptip__popover is-portal"
                style={{ top: coords.top, left: coords.left }}
                role="tooltip"
                onMouseEnter={() => setOpen(true)}
                onMouseLeave={() => setOpen(false)}
                onClick={(e) => e.stopPropagation()}
              >
                {children}
              </div>,
              document.body
            )
          : null
      : null;

  return (
    <div
      className={`g-helptip ${open ? "is-open" : ""}`}
      onMouseEnter={() => {
        if (!useMobileSheet && canHover()) {
          updatePosition();
          setOpen(true);
        }
      }}
      onMouseLeave={() => {
        if (!useMobileSheet && canHover()) setOpen(false);
      }}
    >
      <button
        ref={btnRef}
        type="button"
        className="g-helptip__btn"
        aria-label={label}
        aria-expanded={open}
        onClick={(e) => {
          e.stopPropagation();
          if (!useMobileSheet) updatePosition();
          setOpen((prev) => !prev);
        }}
      >
        ?
      </button>

      {portalContent}
    </div>
  );
}
