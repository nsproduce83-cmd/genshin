"use client";

import { useEffect, useRef, useState } from "react";

type Props = {
  label?: string;
  children: React.ReactNode;
  align?: "left" | "right";
};

export default function HelpTip({
  label = "使い方・ヘルプ",
  children,
  align = "right",
}: Props) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("touchstart", handleOutside);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("touchstart", handleOutside);
    };
  }, [open]);

  return (
    <div
      ref={wrapRef}
      className={`g-helptip ${open ? "is-open" : ""}`}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        className="g-helptip__btn"
        aria-label={label}
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        ?
      </button>
      {open && (
        <div
          className={`g-helptip__popover is-${align}`}
          role="tooltip"
        >
          {children}
        </div>
      )}
    </div>
  );
}
