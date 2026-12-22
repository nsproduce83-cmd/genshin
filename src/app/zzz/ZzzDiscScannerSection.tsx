"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ZZZ_SCORE_BASIS_OPTIONS,
  calcZzzDiscScore,
  getZzzDiscRank,
} from "@/libs/zzz/calculator";
import type {
  ZzzDisc,
  ZzzScoreBasis,
  ZzzStatItem,
} from "@/libs/zzz/types";

const ZZZ_SUBSTAT_CHOICES: {
  propId: number;
  field: string;
  label: string;
  isPercent: boolean;
}[] = [
  { propId: 20103, field: "crit_rate", label: "会心率", isPercent: true },
  { propId: 21103, field: "crit_dmg", label: "会心ダメージ", isPercent: true },
  { propId: 12102, field: "atk_pct", label: "攻撃力%", isPercent: true },
  { propId: 11102, field: "hp_pct", label: "HP%", isPercent: true },
  { propId: 13102, field: "def_pct", label: "防御力%", isPercent: true },
  { propId: 31203, field: "anomaly_prof", label: "異常マスタリー", isPercent: false },
  { propId: 23203, field: "pen", label: "貫通値", isPercent: false },
  { propId: 12103, field: "atk", label: "攻撃力(実数)", isPercent: false },
  { propId: 11103, field: "hp", label: "HP(実数)", isPercent: false },
  { propId: 13103, field: "def", label: "防御力(実数)", isPercent: false },
];

const DEFAULT_SUBSTATS: ZzzStatItem[] = [
  { propId: 20103, field: "crit_rate", label: "会心率", value: 0, display: "0%", isPercent: true },
  { propId: 21103, field: "crit_dmg", label: "会心ダメージ", value: 0, display: "0%", isPercent: true },
  { propId: 12102, field: "atk_pct", label: "攻撃力%", value: 0, display: "0%", isPercent: true },
  { propId: 31203, field: "anomaly_prof", label: "異常マスタリー", value: 0, display: "0", isPercent: false },
];

function compressImageToBase64(
  file: File
): Promise<{ base64: string; dataUrl: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
    if (file.type && !allowedTypes.has(file.type)) {
      return reject(new Error("INVALID_TYPE"));
    }
    if (file.size > 15 * 1024 * 1024) {
      return reject(new Error("TOO_LARGE"));
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("read failed"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("decode failed"));
      img.onload = () => {
        if (img.width < 180 || img.height < 180) {
          return reject(new Error("TOO_SMALL"));
        }
        const ratio = Math.max(img.width / img.height, img.height / img.width);
        if (ratio > 4.2) {
          return reject(new Error("BAD_ASPECT"));
        }
        const maxSide = 960;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("canvas failed"));
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.8);
        const base64 = dataUrl.split(",")[1] ?? "";
        resolve({ base64, dataUrl, mimeType: "image/jpeg" });
      };
      img.src = String(reader.result ?? "");
    };
    reader.readAsDataURL(file);
  });
}

export default function ZzzDiscScannerSection() {
  const [open, setOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [basis, setBasis] = useState<ZzzScoreBasis>("crit_atk");
  const [slotLabel, setSlotLabel] = useState("[1]");
  const [setName, setSetName] = useState("");
  const [substats, setSubstats] = useState<ZzzStatItem[]>(DEFAULT_SUBSTATS);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  const processFile = async (file: File) => {
    setError(null);
    setScanning(true);
    try {
      const { base64, dataUrl, mimeType } = await compressImageToBase64(file);
      setPreviewUrl(dataUrl);

      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 28_000);
      let res: Response;
      try {
        res = await fetch("/api/zzz/scan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ imageBase64: base64, mimeType }),
          signal: controller.signal,
        });
      } finally {
        window.clearTimeout(timeoutId);
      }
      const data = (await res.json()) as {
        disc?: ZzzDisc;
        error?: string;
        notDisc?: boolean;
      };

      if (!res.ok) {
        if (data.notDisc) {
          setPreviewUrl(null);
        }
        setError(data.error || "画像の読み取りに失敗しました。");
        return;
      }

      if (data.disc) {
        setSlotLabel(data.disc.slotLabel || "[1]");
        setSetName(data.disc.setName || "");
        const padded: ZzzStatItem[] = [...data.disc.substats];
        while (padded.length < 4) {
          padded.push({
            propId: 12103,
            field: "atk",
            label: "攻撃力(実数)",
            value: 0,
            display: "0",
            isPercent: false,
          });
        }
        setSubstats(padded.slice(0, 4));
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setError("解析がタイムアウトしました。時間をおいて再度お試しください。");
      } else if (err instanceof Error && err.message === "INVALID_TYPE") {
        setError("JPG / PNG / WebP 形式の画像のみ対応しています。");
      } else if (err instanceof Error && err.message === "TOO_LARGE") {
        setError("画像サイズが大きすぎます（15MB以下にしてください）。");
      } else if (err instanceof Error && err.message === "TOO_SMALL") {
        setError("画像が小さすぎるため解析を中止しました。");
      } else if (err instanceof Error && err.message === "BAD_ASPECT") {
        setError("細長すぎる画像のため解析を中止しました。ディスク詳細画面を選択してください。");
      } else {
        setError("画像の処理に失敗しました。別の画像でお試しください。");
      }
    } finally {
      setScanning(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            processFile(file);
          }
          break;
        }
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [open]);

  const discForCalc: ZzzDisc = useMemo(
    () => ({
      slot: 1,
      slotLabel,
      name: setName || `ドライバディスク ${slotLabel}`,
      setName: setName || "ドライバディスク",
      rarity: 4,
      level: 15,
      iconUrl: "",
      mainStat: {
        propId: 0,
        field: "main",
        label: "",
        value: 0,
        display: "0",
        isPercent: false,
      },
      substats: substats.filter((s) => s.value > 0),
    }),
    [slotLabel, setName, substats]
  );

  const score = useMemo(
    () => calcZzzDiscScore(discForCalc, basis),
    [discForCalc, basis]
  );
  const rank = getZzzDiscRank(score);

  const updateSub = (index: number, patch: Partial<ZzzStatItem>) => {
    setSubstats((prev) =>
      prev.map((item, i) => (i === index ? { ...item, ...patch } : item))
    );
  };

  return (
    <section className="z-panel z-scanner-panel">
      <button
        type="button"
        className="z-scanner-trigger"
        aria-expanded={open}
        onClick={() => setOpen((p) => !p)}
      >
        <div className="z-scanner-trigger__left">
          <span className="z-scanner-icon" aria-hidden="true">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
              <circle cx="12" cy="13" r="4" />
            </svg>
          </span>
          <div className="z-scanner-trigger__titles">
            <span className="z-kicker">SCREENSHOT / CAMERA SCAN</span>
            <h2 className="z-panel-title">スクショ・カメラでディスクスコア判定</h2>
          </div>
        </div>
        <div className="z-scanner-trigger__right">
          <span className="z-scanner-badge">未装備OK</span>
          <span
            className={`z-scanner-chevron ${open ? "is-open" : ""}`}
            aria-hidden="true"
          >
            ▾
          </span>
        </div>
      </button>

      {open && (
        <div className="z-scanner-body">
          <p className="z-note" style={{ marginBottom: 12 }}>
            ドライバディスクのスクショやカメラ写真からAIがサブステを自動読取します（PCは Ctrl+V / Cmd+V 貼付にも対応）。読み取り後の数値微修正も可能です。
          </p>

          <div className="z-scanner-actions">
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="z-sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) processFile(f);
                e.currentTarget.value = "";
              }}
            />
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="z-sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) processFile(f);
                e.currentTarget.value = "";
              }}
            />
            <button
              type="button"
              className="z-btn z-btn--primary"
              disabled={scanning}
              onClick={() => cameraInputRef.current?.click()}
            >
              {scanning ? "解析中..." : "カメラで撮影"}
            </button>
            <button
              type="button"
              className="z-btn z-btn--mini"
              disabled={scanning}
              onClick={() => fileInputRef.current?.click()}
            >
              スクショ・画像を選択
            </button>
          </div>

          {error && (
            <p className="z-alert" role="alert" style={{ marginTop: 10 }}>
              {error}
            </p>
          )}

          <div className="z-scanner-workspace">
            {previewUrl && (
              <div className="z-scanner-preview">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={previewUrl} alt="読み込んだドライバディスク画像" />
              </div>
            )}

            <div className="z-scanner-editor">
              <div className="z-scanner-score-row">
                <div>
                  <span className="z-note">
                    {setName ? `${setName} ${slotLabel}` : "ディスク単体スコア判定"}
                  </span>
                  <div className="z-scanner-score-num">
                    <strong>{score.toFixed(1)}</strong>
                    <span>pt</span>
                  </div>
                </div>
                <span className={`z-rank-badge is-${rank.tone}`}>
                  {rank.rank}
                </span>
              </div>

              <div className="z-basis-select-wrap" style={{ marginBottom: 12 }}>
                <label className="z-basis-select-label" htmlFor="z-scan-basis-select">
                  スコア計算基準
                </label>
                <select
                  id="z-scan-basis-select"
                  className="z-basis-select"
                  value={basis}
                  onChange={(e) => setBasis(e.target.value as ZzzScoreBasis)}
                >
                  {ZZZ_SCORE_BASIS_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="z-scanner-subs">
                {substats.map((sub, idx) => (
                  <div key={idx} className="z-scanner-sub-row">
                    <select
                      value={sub.field}
                      onChange={(e) => {
                        const found = ZZZ_SUBSTAT_CHOICES.find(
                          (c) => c.field === e.target.value
                        );
                        if (found) {
                          updateSub(idx, {
                            propId: found.propId,
                            field: found.field,
                            label: found.label,
                            isPercent: found.isPercent,
                          });
                        }
                      }}
                    >
                      {ZZZ_SUBSTAT_CHOICES.map((c) => (
                        <option key={c.field} value={c.field}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      step={sub.isPercent ? "0.1" : "1"}
                      min="0"
                      value={sub.value}
                      onChange={(e) =>
                        updateSub(idx, { value: Number(e.target.value) || 0 })
                      }
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
