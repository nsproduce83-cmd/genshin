"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  SCORE_BASIS_OPTIONS,
  calcArtifactScore,
  getPieceRank,
} from "@/libs/genshin/calculator";
import type {
  GenshinArtifact,
  ScoreBasis,
  StatItem,
} from "@/libs/genshin/types";

const SUBSTAT_CHOICES: {
  propId: string;
  label: string;
  isPercent: boolean;
}[] = [
  { propId: "FIGHT_PROP_CRITICAL", label: "会心率", isPercent: true },
  { propId: "FIGHT_PROP_CRITICAL_HURT", label: "会心ダメージ", isPercent: true },
  { propId: "FIGHT_PROP_ATTACK_PERCENT", label: "攻撃力%", isPercent: true },
  { propId: "FIGHT_PROP_HP_PERCENT", label: "HP%", isPercent: true },
  { propId: "FIGHT_PROP_DEFENSE_PERCENT", label: "防御力%", isPercent: true },
  { propId: "FIGHT_PROP_ELEMENT_MASTERY", label: "元素熟知", isPercent: false },
  { propId: "FIGHT_PROP_CHARGE_EFFICIENCY", label: "元チャ効率%", isPercent: true },
  { propId: "FIGHT_PROP_ATTACK", label: "攻撃力(実数)", isPercent: false },
  { propId: "FIGHT_PROP_HP", label: "HP(実数)", isPercent: false },
  { propId: "FIGHT_PROP_DEFENSE", label: "防御力(実数)", isPercent: false },
];

const DEFAULT_SUBSTATS: StatItem[] = [
  { propId: "FIGHT_PROP_CRITICAL", label: "会心率", value: 0, isPercent: true },
  { propId: "FIGHT_PROP_CRITICAL_HURT", label: "会心ダメージ", value: 0, isPercent: true },
  { propId: "FIGHT_PROP_ATTACK_PERCENT", label: "攻撃力%", value: 0, isPercent: true },
  { propId: "FIGHT_PROP_CHARGE_EFFICIENCY", label: "元チャ効率%", value: 0, isPercent: true },
];

/** 送信前に形式・解像度・比率をチェックしつつ長辺1280px・JPEGへ軽量圧縮 */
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

export default function ArtifactScannerSection() {
  const [open, setOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [basis, setBasis] = useState<ScoreBasis>("atk");
  const [slotLabel, setSlotLabel] = useState("聖遺物");
  const [setName, setSetName] = useState("");
  const [substats, setSubstats] = useState<StatItem[]>(DEFAULT_SUBSTATS);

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
        res = await fetch("/api/genshin/scan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ imageBase64: base64, mimeType }),
          signal: controller.signal,
        });
      } finally {
        window.clearTimeout(timeoutId);
      }
      const data = (await res.json()) as {
        artifact?: GenshinArtifact;
        error?: string;
        notArtifact?: boolean;
      };

      if (!res.ok) {
        if (data.notArtifact) {
          setPreviewUrl(null);
        }
        setError(data.error || "画像の読み取りに失敗しました。");
        return;
      }

      if (data.artifact) {
        setSlotLabel(data.artifact.slotLabel || "聖遺物");
        setSetName(data.artifact.setName || "");
        const padded: StatItem[] = [...data.artifact.substats];
        while (padded.length < 4) {
          padded.push({
            propId: "FIGHT_PROP_ATTACK",
            label: "攻撃力(実数)",
            value: 0,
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
        setError("細長すぎる画像のため解析を中止しました。聖遺物画面を選択してください。");
      } else {
        setError("画像の処理に失敗しました。別の画像でお試しください。");
      }
    } finally {
      setScanning(false);
    }
  };

  // パネルが開いている間はクリップボード貼り付け（Ctrl+V / Cmd+V）にも対応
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

  const artifactForCalc: GenshinArtifact = useMemo(
    () => ({
      slot: "EQUIP_BRACER",
      slotLabel,
      name: setName || slotLabel,
      setName: setName || slotLabel,
      iconUrl: "",
      level: 20,
      rarity: 5,
      mainStat: { propId: "MAIN", label: "", value: 0, isPercent: false },
      substats: substats.filter((s) => s.value > 0),
    }),
    [slotLabel, setName, substats]
  );

  const score = useMemo(
    () => calcArtifactScore(artifactForCalc, basis),
    [artifactForCalc, basis]
  );
  const rank = getPieceRank(score);

  const updateSub = (index: number, patch: Partial<StatItem>) => {
    setSubstats((prev) =>
      prev.map((item, i) => (i === index ? { ...item, ...patch } : item))
    );
  };

  return (
    <section className="g-panel g-acc-panel g-scanner-panel">
      <button
        type="button"
        className="g-acc-trigger"
        aria-expanded={open}
        onClick={() => setOpen((p) => !p)}
      >
        <div className="g-acc-trigger__left">
          <span className="g-acc-icon is-gold" aria-hidden="true">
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
          <div className="g-acc-trigger__titles">
            <span className="g-kicker">SCREENSHOT / CAMERA SCAN</span>
            <h2 className="g-panel-title">スクショ・カメラで聖遺物スコア判定</h2>
          </div>
        </div>
        <div className="g-acc-trigger__right">
          <span className="g-acc-summary">未装備OK</span>
          <span
            className={`g-acc-chevron ${open ? "is-open" : ""}`}
            aria-hidden="true"
          >
            ▾
          </span>
        </div>
      </button>

      {open && (
        <div className="g-acc-body">
          <p className="g-formula-note" style={{ marginBottom: 10 }}>
            聖遺物のスクショやカメラ写真からAIがサブステを自動読取します（PCは Ctrl+V / Cmd+V 貼付にも対応）。読み取り後の数値微修正も可能です。
          </p>

          {/* 取り込みボタン */}
          <div className="g-scanner-actions">
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="g-sr-only"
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
              className="g-sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) processFile(f);
                e.currentTarget.value = "";
              }}
            />
            <button
              type="button"
              className="g-btn g-btn--primary"
              disabled={scanning}
              onClick={() => cameraInputRef.current?.click()}
            >
              {scanning ? "解析中..." : "カメラで撮影"}
            </button>
            <button
              type="button"
              className="g-btn g-btn--mini"
              disabled={scanning}
              onClick={() => fileInputRef.current?.click()}
            >
              スクショ・画像を選択
            </button>
          </div>

          {error && (
            <p className="g-alert" role="alert" style={{ marginTop: 10 }}>
              {error}
            </p>
          )}

          {/* 結果＆微修正エリア */}
          <div className="g-scanner-workspace">
            {previewUrl && (
              <div className="g-scanner-preview">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={previewUrl} alt="読み込んだ聖遺物画像" />
              </div>
            )}

            <div className="g-scanner-editor">
              <div className="g-scanner-score-row">
                <div>
                  <span className="g-formula-note">
                    {setName ? `${setName}（${slotLabel}）` : "部位スコア判定"}
                  </span>
                  <div className="g-scanner-score-num">
                    <strong>{score.toFixed(1)}</strong>
                    <span>pt</span>
                  </div>
                </div>
                <span className={`g-rank-badge is-${rank.tone}`}>
                  {rank.rank}
                </span>
              </div>

              <div className="g-basis-select-wrap" style={{ marginBottom: 12 }}>
                <label className="g-basis-select-label" htmlFor="g-scan-basis-select">
                  スコア計算基準
                </label>
                <select
                  id="g-scan-basis-select"
                  className="g-basis-select"
                  value={basis}
                  onChange={(e) => setBasis(e.target.value as ScoreBasis)}
                >
                  <optgroup label="アタッカー向け（会心あり）">
                    {SCORE_BASIS_OPTIONS.filter((opt) => opt.category === "dps").map(
                      (opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      )
                    )}
                  </optgroup>
                  <optgroup label="サポート向け（会心なし・必要ステのみ）">
                    {SCORE_BASIS_OPTIONS.filter(
                      (opt) => opt.category === "support"
                    ).map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>

              <div className="g-scanner-subs">
                {substats.map((sub, idx) => (
                  <div key={idx} className="g-scanner-sub-row">
                    <select
                      value={sub.propId}
                      onChange={(e) => {
                        const found = SUBSTAT_CHOICES.find(
                          (c) => c.propId === e.target.value
                        );
                        if (found) {
                          updateSub(idx, {
                            propId: found.propId,
                            label: found.label,
                            isPercent: found.isPercent,
                          });
                        }
                      }}
                    >
                      {SUBSTAT_CHOICES.map((c) => (
                        <option key={c.propId} value={c.propId}>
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
