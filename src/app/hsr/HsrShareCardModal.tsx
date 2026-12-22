"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  HSR_ELEMENT_COLORS,
  HSR_SCORE_BASIS_OPTIONS,
  calcHsrRelicScore,
  getHsrPieceRank,
  getHsrTotalRank,
} from "@/libs/hsr/calculator";
import type {
  HsrCharacter,
  HsrPlayerResponse,
  HsrScoreBasis,
} from "@/libs/hsr/types";

type Props = {
  open: boolean;
  onClose: () => void;
  player: HsrPlayerResponse;
  character: HsrCharacter;
  scoreBasis: HsrScoreBasis;
  totalScore: number;
};

type CardLayout = "pc" | "mobile";

const NUM_FONT = '"Inter", "Noto Sans JP", sans-serif';
const JP_FONT = '"Noto Sans JP", "Hiragino Kaku Gothic ProN", sans-serif';

function loadImg(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawOrnateFrame(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  isSS: boolean,
  elemColor: string
) {
  drawRoundedRect(ctx, 10, 10, W - 20, H - 20, 18);
  ctx.strokeStyle = isSS ? "rgba(253, 224, 71, 0.88)" : `${elemColor}aa`;
  ctx.lineWidth = isSS ? 2.6 : 1.8;
  ctx.stroke();

  drawRoundedRect(ctx, 16, 16, W - 32, H - 32, 14);
  ctx.strokeStyle = isSS ? "rgba(253, 224, 71, 0.36)" : "rgba(255, 255, 255, 0.16)";
  ctx.lineWidth = 1;
  ctx.stroke();

  const col = isSS ? "#fde047" : "rgba(228, 195, 120, 0.72)";
  const corners: [number, number, number, number][] = [
    [20, 20, 1, 1],
    [W - 20, 20, -1, 1],
    [20, H - 20, 1, -1],
    [W - 20, H - 20, -1, -1],
  ];
  corners.forEach(([cx, cy, sx, sy]) => {
    ctx.save();
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy + sy * 20);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + sx * 20, cy);
    ctx.stroke();
    ctx.restore();
  });
}

function drawMedallion(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  fill: string,
  ringColor: string,
  accent: boolean
) {
  ctx.save();
  if (accent) {
    const glow = ctx.createRadialGradient(cx, cy, r * 0.35, cx, cy, r * 1.45);
    glow.addColorStop(0, `${ringColor}66`);
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.45, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = ringColor;
  ctx.lineWidth = accent ? 2 : 1.3;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, r - 3.2, 0, Math.PI * 2);
  ctx.strokeStyle = accent ? "rgba(255,255,255,0.48)" : "rgba(255,255,255,0.16)";
  ctx.lineWidth = 0.85;
  ctx.stroke();
  ctx.restore();
}

function drawStarSymbol(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.quadraticCurveTo(size * 0.18, -size * 0.18, size, 0);
  ctx.quadraticCurveTo(size * 0.18, size * 0.18, 0, size);
  ctx.quadraticCurveTo(-size * 0.18, size * 0.18, -size, 0);
  ctx.quadraticCurveTo(-size * 0.18, -size * 0.18, 0, -size);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawLockSymbol(ctx: CanvasRenderingContext2D, cx: number, cy: number, color: string) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(cx, cy - 3, 4, Math.PI, 0);
  ctx.stroke();
  drawRoundedRect(ctx, cx - 5.5, cy - 2, 11, 9, 2);
  ctx.fill();
  ctx.restore();
}

function drawHsrStatIcon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  label: string,
  color: string
) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  if (label === "HP") {
    ctx.beginPath();
    ctx.moveTo(x, y - 5);
    ctx.quadraticCurveTo(x + 5, y + 1, x, y + 5);
    ctx.quadraticCurveTo(x - 5, y + 1, x, y - 5);
    ctx.fill();
  } else if (label === "ATK") {
    ctx.beginPath();
    ctx.moveTo(x - 4, y + 4);
    ctx.lineTo(x + 4, y - 4);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 3, y);
    ctx.lineTo(x, y + 3);
    ctx.stroke();
  } else if (label === "DEF") {
    ctx.beginPath();
    ctx.moveTo(x, y - 5);
    ctx.lineTo(x + 4.5, y - 2.5);
    ctx.lineTo(x + 3.5, y + 2.5);
    ctx.lineTo(x, y + 5);
    ctx.lineTo(x - 3.5, y + 2.5);
    ctx.lineTo(x - 4.5, y - 2.5);
    ctx.closePath();
    ctx.fill();
  } else if (label === "SPD") {
    ctx.beginPath();
    ctx.moveTo(x - 4, y - 3);
    ctx.lineTo(x + 4, y);
    ctx.lineTo(x - 4, y + 3);
    ctx.closePath();
    ctx.fill();
  } else {
    drawStarSymbol(ctx, x, y, 5, color);
  }
  ctx.restore();
}

function isHighlightedSub(field: string, basis: HsrScoreBasis): boolean {
  if (field === "spd") return true;
  if (basis === "crit_atk") {
    return field === "crit_rate" || field === "crit_dmg" || field === "atk_pct";
  }
  if (basis === "crit_hp") {
    return field === "crit_rate" || field === "crit_dmg" || field === "hp_pct";
  }
  if (basis === "crit_def") {
    return field === "crit_rate" || field === "crit_dmg" || field === "def_pct";
  }
  if (basis === "break") return field === "break_dmg" || field === "atk_pct";
  if (basis === "dot") return field === "atk_pct" || field === "effect_hit";
  if (basis === "sup_spd") {
    return field === "hp_pct" || field === "def_pct" || field === "effect_res";
  }
  return false;
}

export default function HsrShareCardModal({
  open,
  onClose,
  player,
  character,
  scoreBasis,
  totalScore,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hideUid, setHideUid] = useState(false);
  const [rendering, setRendering] = useState(false);
  const [layout, setLayout] = useState<CardLayout>(() =>
    typeof window !== "undefined" && window.innerWidth <= 768 ? "mobile" : "pc"
  );
  const [previewRankMode, setPreviewRankMode] = useState<"auto" | "normal" | "s" | "ss">("auto");
  const [showRankDebug, setShowRankDebug] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const pr = new URLSearchParams(window.location.search).get("preview_rank")?.toLowerCase();
    if (pr === "ss" || pr === "s" || pr === "normal" || pr === "1") {
      setShowRankDebug(true);
      if (pr === "ss" || pr === "s" || pr === "normal") setPreviewRankMode(pr);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    const renderCard = async () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      setRendering(true);
      if (typeof document !== "undefined" && "fonts" in document) {
        try {
          await document.fonts.ready;
        } catch {
          // ignore
        }
      }
      if (cancelled) return;

      const isMobile = layout === "mobile";
      const W = isMobile ? 750 : 1200;
      const H = isMobile ? 1280 : 675;
      canvas.width = W;
      canvas.height = H;

      const elemColor = HSR_ELEMENT_COLORS[character.element] || "#e4c378";
      const realTotalRank = getHsrTotalRank(totalScore);
      const totalRank =
        previewRankMode === "ss"
          ? { rank: "SS", tone: "ss" as const }
          : previewRankMode === "s"
            ? { rank: "S", tone: "s" as const }
            : previewRankMode === "normal"
              ? { rank: "A", tone: "a" as const }
              : realTotalRank;
      const isSS = totalRank.tone === "ss";
      const basisLabel =
        HSR_SCORE_BASIS_OPTIONS.find((o) => o.id === scoreBasis)?.label ?? "";

      // 背景ベース
      const bg = ctx.createLinearGradient(0, 0, W, H);
      if (isSS) {
        bg.addColorStop(0, "#12100b");
        bg.addColorStop(0.45, "#0e152c");
        bg.addColorStop(1, "#090e20");
      } else {
        bg.addColorStop(0, "#0b1024");
        bg.addColorStop(0.55, "#101834");
        bg.addColorStop(1, "#090d1e");
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      const [portrait, lcImg, ...relicImgs] = await Promise.all([
        loadImg(character.portraitUrl || character.iconUrl),
        character.lightCone ? loadImg(character.lightCone.iconUrl) : Promise.resolve(null),
        ...character.relics.slice(0, 6).map((r) => loadImg(r.iconUrl)),
      ]);
      if (cancelled) return;

      if (isMobile) {
        // =====================================================
        // モバイル版（縦長 750×1280）：文字が大きくスマホで見やすい設計
        // =====================================================
        const heroH = 420;
        const glow = ctx.createRadialGradient(W / 2, 200, 30, W / 2, 200, 340);
        glow.addColorStop(0, `${elemColor}48`);
        glow.addColorStop(1, "rgba(11, 16, 36, 0)");
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, W, heroH + 60);

        if (portrait) {
          const scale = Math.max(W / portrait.width, heroH / portrait.height);
          const dw = portrait.width * scale;
          const dh = portrait.height * scale;
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, 0, W, heroH);
          ctx.clip();
          ctx.drawImage(portrait, W / 2 - dw / 2, heroH / 2 - dh / 2 + 12, dw, dh);
          ctx.restore();

          const botFade = ctx.createLinearGradient(0, 210, 0, heroH);
          botFade.addColorStop(0, "rgba(11, 16, 36, 0)");
          botFade.addColorStop(0.6, "rgba(11, 16, 36, 0.72)");
          botFade.addColorStop(1, "rgba(11, 16, 36, 1)");
          ctx.fillStyle = botFade;
          ctx.fillRect(0, 210, W, heroH - 210);
        }

        const topFade = ctx.createLinearGradient(0, 0, 0, 120);
        topFade.addColorStop(0, "rgba(11, 16, 36, 0.88)");
        topFade.addColorStop(1, "rgba(11, 16, 36, 0)");
        ctx.fillStyle = topFade;
        ctx.fillRect(0, 0, W, 120);

        // 上部キャラ名＆属性
        ctx.fillStyle = elemColor;
        ctx.fillRect(28, 28, 5, 64);
        ctx.fillStyle = "#e4c378";
        ctx.font = `700 13px ${NUM_FONT}`;
        ctx.fillText(
          `HONKAI: STAR RAIL  /  ${character.elementLabel} • ${character.pathLabel}`,
          44,
          44
        );
        ctx.fillStyle = "#fffdf7";
        ctx.font = `800 38px ${JP_FONT}`;
        ctx.fillText(character.name, 44, 88);

        ctx.fillStyle = "#dbe4f5";
        ctx.font = `700 15px ${NUM_FONT}`;
        ctx.fillText(
          `Lv.${character.level}   E${character.rank}   軌跡 ${character.skillLevels.join("/")}`,
          44,
          118
        );

        // スコア＆ランクカード
        drawRoundedRect(ctx, 26, 340, W - 52, 134, 16);
        ctx.fillStyle = "rgba(16, 22, 46, 0.94)";
        ctx.fill();
        ctx.strokeStyle = isSS ? "rgba(243, 220, 155, 0.85)" : "rgba(216, 180, 103, 0.45)";
        ctx.lineWidth = isSS ? 2 : 1.2;
        ctx.stroke();

        ctx.fillStyle = "#e4c378";
        ctx.font = `700 12px ${NUM_FONT}`;
        ctx.fillText(`RELIC TOTAL SCORE (${basisLabel})`, 46, 368);

        const sGrad = ctx.createLinearGradient(0, 380, 0, 452);
        sGrad.addColorStop(0, "#ffffff");
        sGrad.addColorStop(1, "#f3dc9b");
        ctx.fillStyle = sGrad;
        ctx.font = `800 62px ${NUM_FONT}`;
        const sTxt = totalScore.toFixed(1);
        ctx.fillText(sTxt, 46, 444);
        const sW = ctx.measureText(sTxt).width;
        ctx.fillStyle = "#e4c378";
        ctx.font = `700 22px ${NUM_FONT}`;
        ctx.fillText("pt", 54 + sW, 442);

        // ランクエンブレム
        drawRoundedRect(ctx, W - 134, 378, 88, 66, 12);
        ctx.fillStyle = isSS ? "#e4c378" : elemColor;
        ctx.fill();
        ctx.fillStyle = isSS ? "#161004" : "#ffffff";
        ctx.font = `800 32px ${NUM_FONT}`;
        ctx.textAlign = "center";
        ctx.fillText(totalRank.rank, W - 90, 422);
        ctx.textAlign = "left";

        // 主要ステータス（3列×2行）＋光円錐
        drawRoundedRect(ctx, 26, 488, W - 52, 178, 16);
        ctx.fillStyle = "rgba(13, 19, 40, 0.92)";
        ctx.fill();
        ctx.strokeStyle = "rgba(216, 180, 103, 0.28)";
        ctx.lineWidth = 1;
        ctx.stroke();

        const mStats: [string, string][] = [
          ["HP", character.stats.hp.toLocaleString()],
          ["ATK", character.stats.atk.toLocaleString()],
          ["SPD", character.stats.spd.toFixed(1)],
          ["CRIT", `${character.stats.critRate.toFixed(1)}% / ${character.stats.critDmg.toFixed(1)}%`],
          ["BREAK", `${character.stats.breakEffect.toFixed(1)}%`],
          ["DEF", character.stats.def.toLocaleString()],
        ];
        mStats.forEach(([k, v], i) => {
          const col = i % 3;
          const row = Math.floor(i / 3);
          const sx = 46 + col * 224;
          const sy = 516 + row * 48;
          const isHi = k === "SPD" || k === "CRIT";
          drawHsrStatIcon(ctx, sx + 5, sy - 4, k, isHi ? "#fde047" : "#cbd5e1");
          ctx.fillStyle = "#cbd5e1";
          ctx.font = `700 12px ${NUM_FONT}`;
          ctx.fillText(k, sx + 16, sy);
          ctx.fillStyle = isHi ? "#fde047" : "#ffffff";
          ctx.font = `800 18.5px ${NUM_FONT}`;
          ctx.fillText(v, sx, sy + 23);
        });

        // 光円錐行（背景埋め込みアート＋Sランクバッジ）
        if (character.lightCone) {
          ctx.strokeStyle = "rgba(216, 180, 103, 0.2)";
          ctx.beginPath();
          ctx.moveTo(44, 602);
          ctx.lineTo(W - 44, 602);
          ctx.stroke();

          if (lcImg) {
            ctx.save();
            drawRoundedRect(ctx, 26, 602, W - 52, 64, 16);
            ctx.clip();
            ctx.globalAlpha = 0.88;
            ctx.drawImage(lcImg, 30, 594, 86, 86);
            const lcFade = ctx.createLinearGradient(74, 602, 134, 602);
            lcFade.addColorStop(0, "rgba(13, 19, 40, 0)");
            lcFade.addColorStop(1, "rgba(13, 19, 40, 0.96)");
            ctx.fillStyle = lcFade;
            ctx.fillRect(74, 602, 62, 64);
            ctx.restore();
          }
          ctx.fillStyle = "#e4c378";
          ctx.font = `700 12px ${NUM_FONT}`;
          ctx.fillText(
            `光円錐  •  Lv.${character.lightCone.level}  •  重畳S${character.lightCone.rank}`,
            116,
            628
          );
          ctx.fillStyle = "#fffdf7";
          ctx.font = `800 16.5px ${JP_FONT}`;
          ctx.fillText(character.lightCone.name.slice(0, 24), 116, 652);
        }

        // 遺物6部位（背景埋め込みアート＋進捗ゲージバー付き・2列×3行）
        character.relics.slice(0, 6).forEach((relic, idx) => {
          const col = idx % 2;
          const row = Math.floor(idx / 2);
          const rw = 342;
          const rh = 172;
          const rx = 26 + col * (rw + 14);
          const ry = 682 + row * (rh + 12);
          const pScore = calcHsrRelicScore(relic, scoreBasis);
          const pRank = getHsrPieceRank(pScore);
          const pAccent =
            pRank.tone === "ss"
              ? "#fde047"
              : pRank.tone === "s"
                ? "#e879f9"
                : pRank.tone === "a"
                  ? "#56ccf2"
                  : "#94a3b8";

          drawRoundedRect(ctx, rx, ry, rw, rh, 14);
          ctx.fillStyle = "rgba(13, 19, 40, 0.94)";
          ctx.fill();

          const rImg = relicImgs[idx];
          if (rImg) {
            ctx.save();
            drawRoundedRect(ctx, rx, ry, rw, rh, 14);
            ctx.clip();
            ctx.globalAlpha = 0.82;
            ctx.drawImage(rImg, rx - 8, ry - 10, 96, 96);
            const rFade = ctx.createRadialGradient(rx + 32, ry + 32, 16, rx + 32, ry + 32, 92);
            rFade.addColorStop(0, "rgba(13, 19, 40, 0)");
            rFade.addColorStop(1, "rgba(13, 19, 40, 0.96)");
            ctx.fillStyle = rFade;
            ctx.fillRect(rx, ry, 110, 100);
            ctx.restore();
          }

          drawRoundedRect(ctx, rx, ry, rw, rh, 14);
          ctx.strokeStyle =
            pRank.tone === "ss"
              ? "rgba(253, 224, 71, 0.56)"
              : "rgba(216, 180, 103, 0.26)";
          ctx.lineWidth = 1;
          ctx.stroke();

          ctx.fillStyle = "#cbd5e1";
          ctx.font = `700 12px ${JP_FONT}`;
          ctx.fillText(relic.slotLabel, rx + 72, ry + 26);

          drawRoundedRect(ctx, rx + 114, ry + 13, 32, 16, 4);
          ctx.fillStyle = "rgba(0,0,0,0.8)";
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.font = `800 10.5px ${NUM_FONT}`;
          ctx.textAlign = "center";
          ctx.fillText(`+${relic.level}`, rx + 130, ry + 25);
          ctx.textAlign = "left";

          ctx.fillStyle = "#ffffff";
          ctx.font = `800 15.5px ${JP_FONT}`;
          ctx.fillText(relic.mainStat.label.slice(0, 7), rx + 72, ry + 51);
          ctx.fillStyle = "#fde047";
          ctx.font = `800 16.5px ${NUM_FONT}`;
          const mW = ctx.measureText(relic.mainStat.label.slice(0, 7)).width;
          ctx.fillText(relic.mainStat.display, rx + 78 + mW, ry + 51);

          ctx.textAlign = "right";
          ctx.fillStyle = pAccent;
          ctx.font = `900 16px ${NUM_FONT}`;
          ctx.fillText(`${pScore.toFixed(1)} ${pRank.rank}`, rx + rw - 14, ry + 30);
          ctx.textAlign = "left";

          relic.substats.slice(0, 4).forEach((sub, si) => {
            const sy = ry + 84 + si * 20;
            const hi = isHighlightedSub(sub.field, scoreBasis);
            const ups = sub.count && sub.count > 1 ? sub.count - 1 : 0;
            ctx.fillStyle = hi ? "#ffffff" : "#94a3b8";
            ctx.font = `${hi ? 700 : 500} 13px ${JP_FONT}`;
            ctx.fillText(sub.label, rx + 16, sy);
            if (ups > 0) {
              const lw = ctx.measureText(sub.label).width;
              drawRoundedRect(ctx, rx + 21 + lw, sy - 11, 24, 14, 4);
              ctx.fillStyle = ups >= 3 ? "rgba(253, 224, 71, 0.28)" : "rgba(255, 255, 255, 0.12)";
              ctx.fill();
              ctx.fillStyle = ups >= 3 ? "#fde047" : "#f3dc9b";
              ctx.font = `800 10px ${NUM_FONT}`;
              ctx.textAlign = "center";
              ctx.fillText(`+${ups}`, rx + 33 + lw, sy - 0.5);
              ctx.textAlign = "left";
            }
            ctx.fillStyle = hi ? "#fde047" : "#e2e8f0";
            ctx.font = `800 14.5px ${NUM_FONT}`;
            ctx.textAlign = "right";
            ctx.fillText(sub.display, rx + rw - 16, sy);
            ctx.textAlign = "left";
          });

          // 部位スコア進捗ゲージ
          drawRoundedRect(ctx, rx + 14, ry + rh - 12, rw - 28, 4, 2);
          ctx.fillStyle = "rgba(255,255,255,0.12)";
          ctx.fill();
          drawRoundedRect(ctx, rx + 14, ry + rh - 12, (rw - 28) * Math.min(1, Math.max(0.06, pScore / 45)), 4, 2);
          ctx.fillStyle = pAccent;
          ctx.fill();
        });

        // フッター
        ctx.fillStyle = "#9aa7c4";
        ctx.font = `600 13.5px ${JP_FONT}`;
        ctx.fillText(
          `${player.nickname}${hideUid ? "" : `  |  UID ${player.uid}`}`,
          28,
          H - 26
        );
        ctx.textAlign = "right";
        ctx.fillStyle = "#e4c378";
        ctx.font = `700 13.5px ${NUM_FONT}`;
        ctx.fillText("lab.nsproduce.com/hsr", W - 28, H - 26);
        ctx.textAlign = "left";
      } else {
        // =====================================================
        // PC版（横長 1200×675）
        // =====================================================
        ctx.save();
        ctx.strokeStyle = isSS
          ? "rgba(243, 220, 155, 0.08)"
          : "rgba(216, 180, 103, 0.055)";
        ctx.lineWidth = 1;
        for (let r = 130; r <= 350; r += 55) {
          ctx.beginPath();
          ctx.arc(1070, 110, r, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();

        const glow = ctx.createRadialGradient(255, 320, 30, 255, 320, 420);
        glow.addColorStop(0, `${elemColor}42`);
        glow.addColorStop(0.5, `${elemColor}16`);
        glow.addColorStop(1, "rgba(11, 16, 36, 0)");
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, 660, H);

        if (isSS) {
          const goldGlow = ctx.createRadialGradient(980, 80, 10, 980, 80, 380);
          goldGlow.addColorStop(0, "rgba(243, 220, 155, 0.2)");
          goldGlow.addColorStop(1, "rgba(243, 220, 155, 0)");
          ctx.fillStyle = goldGlow;
          ctx.fillRect(0, 0, W, H);
        }

        if (portrait) {
          const scale = Math.max(520 / portrait.width, 620 / portrait.height);
          const dw = portrait.width * scale;
          const dh = portrait.height * scale;
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, 0, 560, H);
          ctx.clip();
          ctx.drawImage(portrait, 255 - dw / 2, 340 - dh / 2, dw, dh);
          ctx.restore();

          const rightFade = ctx.createLinearGradient(290, 0, 560, 0);
          rightFade.addColorStop(0, "rgba(11, 16, 36, 0)");
          rightFade.addColorStop(0.45, "rgba(11, 16, 36, 0.45)");
          rightFade.addColorStop(0.82, "rgba(11, 16, 36, 0.92)");
          rightFade.addColorStop(1, "rgba(11, 16, 36, 1)");
          ctx.fillStyle = rightFade;
          ctx.fillRect(290, 0, 275, H);

          const leftFade = ctx.createLinearGradient(0, 0, 75, 0);
          leftFade.addColorStop(0, "rgba(11, 16, 36, 0.65)");
          leftFade.addColorStop(1, "rgba(11, 16, 36, 0)");
          ctx.fillStyle = leftFade;
          ctx.fillRect(0, 0, 75, H);
        }

        const topMask = ctx.createLinearGradient(0, 0, 0, 175);
        topMask.addColorStop(0, "rgba(11, 16, 36, 0.9)");
        topMask.addColorStop(0.6, "rgba(11, 16, 36, 0.45)");
        topMask.addColorStop(1, "rgba(11, 16, 36, 0)");
        ctx.fillStyle = topMask;
        ctx.fillRect(0, 0, 560, 175);

        const botMask = ctx.createLinearGradient(0, 420, 0, H);
        botMask.addColorStop(0, "rgba(11, 16, 36, 0)");
        botMask.addColorStop(0.5, "rgba(11, 16, 36, 0.72)");
        botMask.addColorStop(1, "rgba(11, 16, 36, 0.98)");
        ctx.fillStyle = botMask;
        ctx.fillRect(0, 420, 560, H - 420);

        ctx.fillStyle = elemColor;
        ctx.fillRect(30, 30, 4, 82);

        ctx.fillStyle = "#e4c378";
        ctx.font = `700 12.5px ${NUM_FONT}`;
        ctx.fillText(
          `HONKAI: STAR RAIL  /  ${character.elementLabel} • ${character.pathLabel}`,
          46,
          44
        );
        ctx.fillStyle = "#fffdf7";
        ctx.font = `800 40px ${JP_FONT}`;
        ctx.fillText(character.name, 44, 92);

        const badges = [
          `Lv.${character.level}`,
          `E${character.rank}`,
          `軌跡 ${character.skillLevels.join("/")}`,
        ];
        let bx = 46;
        badges.forEach((b, bi) => {
          ctx.font = `700 13px ${bi === 2 ? JP_FONT : NUM_FONT}`;
          const tw = ctx.measureText(b).width;
          drawRoundedRect(ctx, bx, 106, tw + 18, 24, 6);
          ctx.fillStyle = bi === 1 ? `${elemColor}38` : "rgba(255, 255, 255, 0.1)";
          ctx.fill();
          ctx.strokeStyle = bi === 1 ? `${elemColor}bb` : "rgba(255, 255, 255, 0.18)";
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.fillStyle = bi === 1 ? "#fffdf7" : "#dbe4f5";
          ctx.fillText(b, bx + 9, 123);
          bx += tw + 26;
        });

        // 星魂（E0〜E6）丸メダリオン6連（キャラ右側にゆるやかな弧配置）
        const eidolonArcX = [456, 464, 466, 464, 458, 448];
        for (let i = 0; i < 6; i++) {
          const unlocked = i < character.rank;
          const cx = eidolonArcX[i];
          const cy = 148 + i * 50;
          drawMedallion(
            ctx,
            cx,
            cy,
            18,
            unlocked ? "rgba(18, 24, 54, 0.92)" : "rgba(10, 12, 26, 0.72)",
            unlocked ? elemColor : "rgba(255,255,255,0.22)",
            unlocked
          );
          if (unlocked) {
            drawStarSymbol(ctx, cx, cy, 8.5, "#ffffff");
          } else {
            drawLockSymbol(ctx, cx, cy, "rgba(255,255,255,0.62)");
          }
        }

        // 光円錐パネル（枠に背景埋め込み＋Sバッジ）
        if (character.lightCone) {
          drawRoundedRect(ctx, 28, 496, 444, 84, 14);
          ctx.fillStyle = "rgba(11, 16, 35, 0.88)";
          ctx.fill();
          if (lcImg) {
            ctx.save();
            drawRoundedRect(ctx, 28, 496, 444, 84, 14);
            ctx.clip();
            ctx.globalAlpha = 0.92;
            ctx.drawImage(lcImg, 24, 486, 104, 104);
            const lcFade = ctx.createLinearGradient(84, 496, 146, 496);
            lcFade.addColorStop(0, "rgba(11, 16, 35, 0)");
            lcFade.addColorStop(1, "rgba(11, 16, 35, 0.94)");
            ctx.fillStyle = lcFade;
            ctx.fillRect(84, 496, 66, 84);
            ctx.restore();
          }
          drawRoundedRect(ctx, 28, 496, 444, 84, 14);
          ctx.strokeStyle = "rgba(228, 195, 120, 0.48)";
          ctx.lineWidth = 1.2;
          ctx.stroke();

          drawRoundedRect(ctx, 38, 505, 30, 20, 5);
          ctx.fillStyle = "rgba(0,0,0,0.82)";
          ctx.fill();
          ctx.fillStyle = "#fde047";
          ctx.font = `800 11px ${NUM_FONT}`;
          ctx.textAlign = "center";
          ctx.fillText(`S${character.lightCone.rank}`, 53, 519);
          ctx.textAlign = "left";

          ctx.fillStyle = "#e4c378";
          ctx.font = `700 12px ${NUM_FONT}`;
          ctx.fillText(`光円錐  •  Lv.${character.lightCone.level}`, 128, 526);
          ctx.fillStyle = "#ffffff";
          ctx.font = `800 18px ${JP_FONT}`;
          ctx.fillText(character.lightCone.name.slice(0, 18), 128, 556);
        }

        ctx.fillStyle = "#9aa7c4";
        ctx.font = `600 13px ${JP_FONT}`;
        ctx.fillText(
          `${player.nickname}${hideUid ? "" : `  |  UID ${player.uid}`}`,
          32,
          608
        );
        ctx.fillStyle = "rgba(228, 195, 120, 0.85)";
        ctx.font = `700 12.5px ${NUM_FONT}`;
        ctx.fillText("NSPRODUCE LAB  •  lab.nsproduce.com/hsr", 32, 636);

        drawRoundedRect(ctx, 512, 24, 660, 126, 16);
        const heroBg = ctx.createLinearGradient(512, 24, 1172, 150);
        heroBg.addColorStop(0, "rgba(18, 25, 52, 0.94)");
        heroBg.addColorStop(1, "rgba(12, 17, 36, 0.92)");
        ctx.fillStyle = heroBg;
        ctx.fill();
        ctx.strokeStyle = isSS ? "rgba(243, 220, 155, 0.82)" : "rgba(216, 180, 103, 0.42)";
        ctx.lineWidth = isSS ? 1.8 : 1.2;
        ctx.stroke();

        ctx.fillStyle = "#e4c378";
        ctx.font = `700 11.5px ${NUM_FONT}`;
        ctx.fillText("RELIC TOTAL SCORE", 534, 48);
        ctx.fillStyle = "#9aa7c4";
        ctx.font = `600 11px ${JP_FONT}`;
        ctx.fillText(`(${basisLabel})`, 666, 48);

        const scoreGrad = ctx.createLinearGradient(0, 62, 0, 128);
        scoreGrad.addColorStop(0, "#ffffff");
        scoreGrad.addColorStop(1, "#f3dc9b");
        ctx.fillStyle = scoreGrad;
        ctx.font = `700 62px ${NUM_FONT}`;
        const scoreText = totalScore.toFixed(1);
        ctx.fillText(scoreText, 532, 116);
        const scoreW = ctx.measureText(scoreText).width;
        ctx.fillStyle = "#d8b467";
        ctx.font = `700 20px ${NUM_FONT}`;
        ctx.fillText("pt", 538 + scoreW, 114);

        const rankX = 762;
        const rankY = 58;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(rankX + 12, rankY);
        ctx.lineTo(rankX + 86, rankY);
        ctx.lineTo(rankX + 74, rankY + 62);
        ctx.lineTo(rankX, rankY + 62);
        ctx.closePath();
        const rankGrad = ctx.createLinearGradient(rankX, rankY, rankX + 86, rankY + 62);
        if (isSS) {
          rankGrad.addColorStop(0, "#fae7b0");
          rankGrad.addColorStop(1, "#c28c2c");
        } else {
          rankGrad.addColorStop(0, elemColor);
          rankGrad.addColorStop(1, "#1e293b");
        }
        ctx.fillStyle = rankGrad;
        ctx.fill();
        ctx.fillStyle = isSS ? "#161004" : "#ffffff";
        ctx.font = `700 30px ${NUM_FONT}`;
        ctx.textAlign = "center";
        ctx.fillText(totalRank.rank, rankX + 43, rankY + 42);
        ctx.textAlign = "left";
        ctx.restore();

        ctx.strokeStyle = "rgba(216, 180, 103, 0.24)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(868, 40);
        ctx.lineTo(868, 134);
        ctx.stroke();

        const statPairs: [string, string][] = [
          ["HP", character.stats.hp.toLocaleString()],
          ["ATK", character.stats.atk.toLocaleString()],
          ["SPD", character.stats.spd.toFixed(1)],
          ["CRIT", `${character.stats.critRate.toFixed(1)}% / ${character.stats.critDmg.toFixed(1)}%`],
          ["BREAK", `${character.stats.breakEffect.toFixed(1)}%`],
          ["DEF", character.stats.def.toLocaleString()],
        ];
        statPairs.forEach(([label, val], idx) => {
          const col = idx % 2;
          const row = Math.floor(idx / 2);
          const sx = 882 + col * 144;
          const sy = 46 + row * 36;
          const isHi = label === "SPD" || label === "CRIT";
          drawHsrStatIcon(ctx, sx + 5, sy - 4, label, isHi ? "#fde047" : "#cbd5e1");
          ctx.fillStyle = "#cbd5e1";
          ctx.font = `700 11.5px ${NUM_FONT}`;
          ctx.fillText(label, sx + 15, sy);
          ctx.fillStyle = isHi ? "#fde047" : "#ffffff";
          ctx.font = `800 16.5px ${NUM_FONT}`;
          ctx.fillText(val, sx, sy + 19);
        });

        character.relics.slice(0, 6).forEach((relic, idx) => {
          const col = idx % 2;
          const row = Math.floor(idx / 2);
          const rx = 512 + col * 336;
          const ry = 166 + row * 162;
          const rw = 324;
          const rh = 150;
          const pScore = calcHsrRelicScore(relic, scoreBasis);
          const pRank = getHsrPieceRank(pScore);
          const pAccent =
            pRank.tone === "ss"
              ? "#fde047"
              : pRank.tone === "s"
                ? "#e879f9"
                : pRank.tone === "a"
                  ? "#56ccf2"
                  : "#94a3b8";

          drawRoundedRect(ctx, rx, ry, rw, rh, 14);
          ctx.fillStyle = "rgba(13, 19, 40, 0.92)";
          ctx.fill();

          const rImg = relicImgs[idx];
          if (rImg) {
            ctx.save();
            drawRoundedRect(ctx, rx, ry, rw, rh, 14);
            ctx.clip();
            ctx.globalAlpha = 0.84;
            ctx.drawImage(rImg, rx - 8, ry - 10, 92, 92);
            const rFade = ctx.createRadialGradient(rx + 30, ry + 30, 14, rx + 30, ry + 30, 88);
            rFade.addColorStop(0, "rgba(13, 19, 40, 0)");
            rFade.addColorStop(1, "rgba(13, 19, 40, 0.96)");
            ctx.fillStyle = rFade;
            ctx.fillRect(rx, ry, 108, 96);
            ctx.restore();
          }

          drawRoundedRect(ctx, rx, ry, rw, rh, 14);
          ctx.strokeStyle =
            pRank.tone === "ss"
              ? "rgba(253, 224, 71, 0.56)"
              : "rgba(216, 180, 103, 0.24)";
          ctx.lineWidth = 1;
          ctx.stroke();

          ctx.fillStyle = "#cbd5e1";
          ctx.font = `700 11.5px ${JP_FONT}`;
          ctx.fillText(relic.slotLabel, rx + 68, ry + 25);

          drawRoundedRect(ctx, rx + 108, ry + 13, 30, 15, 4);
          ctx.fillStyle = "rgba(0,0,0,0.82)";
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.font = `800 10px ${NUM_FONT}`;
          ctx.textAlign = "center";
          ctx.fillText(`+${relic.level}`, rx + 123, ry + 24);
          ctx.textAlign = "left";

          ctx.fillStyle = "#ffffff";
          ctx.font = `800 14.5px ${JP_FONT}`;
          ctx.fillText(relic.mainStat.label.slice(0, 7), rx + 68, ry + 48);
          ctx.fillStyle = "#fde047";
          ctx.font = `800 15.5px ${NUM_FONT}`;
          const mainLblW = ctx.measureText(relic.mainStat.label.slice(0, 7)).width;
          ctx.fillText(relic.mainStat.display, rx + 74 + mainLblW, ry + 48);

          drawRoundedRect(ctx, rx + rw - 88, ry + 12, 76, 26, 8);
          ctx.fillStyle = "rgba(0, 0, 0, 0.65)";
          ctx.fill();
          ctx.strokeStyle = pAccent;
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.fillStyle = pAccent;
          ctx.font = `800 13.5px ${NUM_FONT}`;
          ctx.textAlign = "center";
          ctx.fillText(`${pScore.toFixed(1)} ${pRank.rank}`, rx + rw - 50, ry + 30);
          ctx.textAlign = "left";

          relic.substats.slice(0, 4).forEach((sub, si) => {
            const sy = ry + 78 + si * 18;
            const hi = isHighlightedSub(sub.field, scoreBasis);
            const ups = sub.count && sub.count > 1 ? sub.count - 1 : 0;
            ctx.fillStyle = hi ? "#ffffff" : "#9aa7c4";
            ctx.font = `${hi ? 700 : 500} 13px ${JP_FONT}`;
            ctx.fillText(sub.label, rx + 16, sy);
            if (ups > 0) {
              const lw = ctx.measureText(sub.label).width;
              drawRoundedRect(ctx, rx + 21 + lw, sy - 11, 24, 14, 4);
              ctx.fillStyle = ups >= 3 ? "rgba(253, 224, 71, 0.28)" : "rgba(255, 255, 255, 0.12)";
              ctx.fill();
              ctx.fillStyle = ups >= 3 ? "#fde047" : "#f3dc9b";
              ctx.font = `800 10px ${NUM_FONT}`;
              ctx.textAlign = "center";
              ctx.fillText(`+${ups}`, rx + 33 + lw, sy - 0.5);
              ctx.textAlign = "left";
            }
            ctx.fillStyle = hi ? "#fde047" : "#e2e8f0";
            ctx.font = `800 14.5px ${NUM_FONT}`;
            ctx.textAlign = "right";
            ctx.fillText(sub.display, rx + rw - 16, sy);
            ctx.textAlign = "left";
          });

          // 部位スコア進捗ゲージ
          drawRoundedRect(ctx, rx + 14, ry + rh - 10, rw - 28, 3.5, 2);
          ctx.fillStyle = "rgba(255,255,255,0.12)";
          ctx.fill();
          drawRoundedRect(ctx, rx + 14, ry + rh - 10, (rw - 28) * Math.min(1, Math.max(0.06, pScore / 45)), 3.5, 2);
          ctx.fillStyle = pAccent;
          ctx.fill();
        });
      }

      // 外枠装飾フレーム（二重線＋四隅フィグリー）
      drawOrnateFrame(ctx, W, H, isSS, elemColor);

      setRendering(false);
    };

    renderCard();
    return () => {
      cancelled = true;
    };
  }, [open, player, character, scoreBasis, totalScore, hideUid, layout, previewRankMode]);

  if (!open || typeof document === "undefined") return null;

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = `hsr-build-${character.name}-${layout}-${totalScore.toFixed(1)}pt.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  return createPortal(
    <div
      className="h-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="スターレイル ビルドカード"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="h-modal">
        <div className="h-modal__head">
          <h3 className="h-panel-title">
            ✦ {character.name} ビルドカード
          </h3>
          <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
            {showRankDebug && (
              <div className="h-rank-seg" role="tablist" aria-label="確認用ランク">
                {(["auto", "normal", "s", "ss"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={previewRankMode === m ? "is-active" : ""}
                    onClick={() => setPreviewRankMode(m)}
                  >
                    {m === "auto" ? "自動" : m === "normal" ? "通常" : m.toUpperCase()}
                  </button>
                ))}
              </div>
            )}
            <div className="h-rank-seg" role="tablist" aria-label="表示切替">
              <button
                type="button"
                className={layout === "pc" ? "is-active" : ""}
                onClick={() => setLayout("pc")}
              >
                横型
              </button>
              <button
                type="button"
                className={layout === "mobile" ? "is-active" : ""}
                onClick={() => setLayout("mobile")}
              >
                縦型
              </button>
            </div>
            <button type="button" className="h-btn h-btn--mini" onClick={onClose}>
              ✕
            </button>
          </div>
        </div>

        <canvas
          ref={canvasRef}
          className={`h-card-preview-canvas ${layout === "mobile" ? "is-mobile" : ""}`}
        />

        <div className="h-modal__actions">
          <label
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              fontSize: 12.5,
              color: "#cbd5e1",
              cursor: "pointer",
            }}
          >
            <input
              type="checkbox"
              checked={hideUid}
              onChange={(e) => setHideUid(e.target.checked)}
            />
            UIDを隠す
          </label>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="button"
              className="h-btn h-btn--primary"
              onClick={handleDownload}
              disabled={rendering}
            >
              {rendering ? "生成中..." : "PNG画像を保存"}
            </button>
            <button type="button" className="h-btn" onClick={onClose}>
              閉じる
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
