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
      const W = isMobile ? 820 : 1440;
      const H = isMobile ? 1680 : 860;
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
        bg.addColorStop(0, "#14110b");
        bg.addColorStop(0.45, "#0e152c");
        bg.addColorStop(1, "#090e20");
      } else {
        bg.addColorStop(0, "#0b1024");
        bg.addColorStop(0.55, "#111a38");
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
        // モバイル版（縦長 820×1680）：たっぷり660pxの立ち絵表示エリア
        // =====================================================
        const heroH = 660;
        const glow = ctx.createRadialGradient(W / 2, 310, 30, W / 2, 310, 440);
        glow.addColorStop(0, `${elemColor}4c`);
        glow.addColorStop(1, "rgba(11, 16, 36, 0)");
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, W, heroH + 60);

        if (portrait) {
          const scale = Math.max(
            (W * 1.18) / portrait.width,
            (heroH * 1.05) / portrait.height
          );
          const dw = portrait.width * scale;
          const dh = portrait.height * scale;
          ctx.save();
          ctx.beginPath();
          ctx.rect(12, 12, W - 24, heroH);
          ctx.clip();
          // HSR立ち絵の上部余白を軽く逃がしつつ全身〜上半身をたっぷり見せる
          ctx.drawImage(portrait, W / 2 - dw / 2, -20, dw, dh);
          ctx.restore();

          // 下のフェードをかなり下げて（y=470〜660）見える領域を大幅に拡大
          const botFade = ctx.createLinearGradient(0, heroH - 190, 0, heroH + 12);
          botFade.addColorStop(0, "rgba(11, 16, 36, 0)");
          botFade.addColorStop(0.65, "rgba(11, 16, 36, 0.72)");
          botFade.addColorStop(1, "rgba(11, 16, 36, 1)");
          ctx.fillStyle = botFade;
          ctx.fillRect(0, heroH - 190, W, 206);

          const leftFade = ctx.createLinearGradient(0, 0, 100, 0);
          leftFade.addColorStop(0, "rgba(11, 16, 36, 0.88)");
          leftFade.addColorStop(1, "rgba(11, 16, 36, 0)");
          ctx.fillStyle = leftFade;
          ctx.fillRect(0, 0, 100, heroH + 12);

          const rightFade = ctx.createLinearGradient(W - 100, 0, W, 0);
          rightFade.addColorStop(0, "rgba(11, 16, 36, 0)");
          rightFade.addColorStop(1, "rgba(11, 16, 36, 0.88)");
          ctx.fillStyle = rightFade;
          ctx.fillRect(W - 100, 0, 100, heroH + 12);
        }

        const topFade = ctx.createLinearGradient(0, 0, 0, 100);
        topFade.addColorStop(0, "rgba(11, 16, 36, 0.82)");
        topFade.addColorStop(1, "rgba(11, 16, 36, 0)");
        ctx.fillStyle = topFade;
        ctx.fillRect(0, 0, W, 100);

        ctx.fillStyle = elemColor;
        ctx.fillRect(30, 30, 6, 72);
        ctx.fillStyle = "#e4c378";
        ctx.font = `700 15px ${NUM_FONT}`;
        ctx.fillText(
          `${character.elementLabel} • ${character.pathLabel}`,
          48,
          48
        );
        ctx.fillStyle = "#ffffff";
        ctx.font = `900 44px ${JP_FONT}`;
        ctx.fillText(character.name, 48, 96);

        ctx.fillStyle = "#dbe4f5";
        ctx.font = `700 17px ${NUM_FONT}`;
        ctx.fillText(
          `Lv.${character.level}   E${character.rank}   軌跡 ${character.skillLevels.join("/")}`,
          48,
          128
        );

        // スコア＆ランクカード（立ち絵エリア拡大に合わせて y=574 から配置）
        drawRoundedRect(ctx, 28, 574, W - 56, 146, 18);
        ctx.fillStyle = "rgba(16, 22, 46, 0.94)";
        ctx.fill();
        ctx.strokeStyle = isSS ? "rgba(253, 224, 71, 0.85)" : "rgba(216, 180, 103, 0.45)";
        ctx.lineWidth = isSS ? 2.2 : 1.4;
        ctx.stroke();

        ctx.fillStyle = "#e4c378";
        ctx.font = `800 15px ${JP_FONT}`;
        ctx.fillText(`総合スコア（${basisLabel}）`, 48, 606);

        const sGrad = ctx.createLinearGradient(0, 616, 0, 696);
        sGrad.addColorStop(0, "#ffffff");
        sGrad.addColorStop(1, "#fde047");
        ctx.fillStyle = sGrad;
        ctx.font = `900 70px ${NUM_FONT}`;
        const sTxt = totalScore.toFixed(1);
        ctx.fillText(sTxt, 48, 688);
        const sW = ctx.measureText(sTxt).width;
        ctx.fillStyle = "#e4c378";
        ctx.font = `700 24px ${NUM_FONT}`;
        ctx.fillText("pt", 58 + sW, 686);

        drawRoundedRect(ctx, W - 146, 612, 96, 74, 14);
        ctx.fillStyle = "rgba(0, 0, 0, 0.72)";
        ctx.fill();
        ctx.strokeStyle = isSS ? "#fde047" : elemColor;
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.fillStyle = isSS ? "#fde047" : "#ffffff";
        ctx.font = `900 38px ${NUM_FONT}`;
        ctx.textAlign = "center";
        ctx.fillText(totalRank.rank, W - 98, 662);
        ctx.textAlign = "left";

        // 主要ステータス（3列×2行）＋光円錐
        drawRoundedRect(ctx, 28, 734, W - 56, 214, 18);
        ctx.fillStyle = "rgba(13, 19, 40, 0.94)";
        ctx.fill();
        ctx.strokeStyle = "rgba(216, 180, 103, 0.3)";
        ctx.lineWidth = 1.2;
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
          const sx = 48 + col * 246;
          const sy = 768 + row * 56;
          const isHi = k === "SPD" || k === "CRIT";
          drawHsrStatIcon(ctx, sx + 6, sy - 5, k, isHi ? "#fde047" : "#cbd5e1");
          ctx.fillStyle = "#cbd5e1";
          ctx.font = `700 14px ${NUM_FONT}`;
          ctx.fillText(k, sx + 18, sy);
          ctx.fillStyle = isHi ? "#fde047" : "#ffffff";
          ctx.font = `800 21px ${NUM_FONT}`;
          ctx.fillText(v, sx, sy + 27);
        });

        if (character.lightCone) {
          ctx.strokeStyle = "rgba(216, 180, 103, 0.22)";
          ctx.beginPath();
          ctx.moveTo(46, 870);
          ctx.lineTo(W - 46, 870);
          ctx.stroke();

          if (lcImg) {
            ctx.save();
            drawRoundedRect(ctx, 28, 870, W - 56, 78, 18);
            ctx.clip();
            ctx.globalAlpha = 0.88;
            ctx.drawImage(lcImg, 32, 862, 96, 96);
            const lcFade = ctx.createLinearGradient(82, 870, 148, 870);
            lcFade.addColorStop(0, "rgba(13, 19, 40, 0)");
            lcFade.addColorStop(1, "rgba(13, 19, 40, 0.96)");
            ctx.fillStyle = lcFade;
            ctx.fillRect(82, 870, 68, 78);
            ctx.restore();
          }
          ctx.fillStyle = "#e4c378";
          ctx.font = `700 14px ${NUM_FONT}`;
          ctx.fillText(
            `光円錐  •  Lv.${character.lightCone.level}  •  重畳S${character.lightCone.rank}`,
            126,
            900
          );
          ctx.fillStyle = "#ffffff";
          ctx.font = `800 19px ${JP_FONT}`;
          ctx.fillText(character.lightCone.name.slice(0, 24), 126, 928);
        }

        // 遺物6部位（2列×3行・大判＆大文字）
        character.relics.slice(0, 6).forEach((relic, idx) => {
          const col = idx % 2;
          const row = Math.floor(idx / 2);
          const rw = 374;
          const rh = 204;
          const rx = 28 + col * (rw + 16);
          const ry = 964 + row * (rh + 14);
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

          drawRoundedRect(ctx, rx, ry, rw, rh, 16);
          ctx.fillStyle = "rgba(13, 19, 40, 0.94)";
          ctx.fill();

          const rImg = relicImgs[idx];
          if (rImg) {
            ctx.save();
            drawRoundedRect(ctx, rx, ry, rw, rh, 16);
            ctx.clip();
            ctx.globalAlpha = 0.82;
            ctx.drawImage(rImg, rx - 8, ry - 10, 108, 108);
            const rFade = ctx.createRadialGradient(rx + 36, ry + 36, 18, rx + 36, ry + 36, 102);
            rFade.addColorStop(0, "rgba(13, 19, 40, 0)");
            rFade.addColorStop(1, "rgba(13, 19, 40, 0.96)");
            ctx.fillStyle = rFade;
            ctx.fillRect(rx, ry, 120, 110);
            ctx.restore();
          }

          drawRoundedRect(ctx, rx, ry, rw, rh, 16);
          ctx.strokeStyle =
            pRank.tone === "ss"
              ? "rgba(253, 224, 71, 0.56)"
              : "rgba(216, 180, 103, 0.28)";
          ctx.lineWidth = 1.2;
          ctx.stroke();

          ctx.fillStyle = "#cbd5e1";
          ctx.font = `700 13.5px ${JP_FONT}`;
          ctx.fillText(relic.slotLabel, rx + 80, ry + 29);

          drawRoundedRect(ctx, rx + 126, ry + 15, 36, 18, 5);
          ctx.fillStyle = "rgba(0,0,0,0.82)";
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.font = `800 11.5px ${NUM_FONT}`;
          ctx.textAlign = "center";
          ctx.fillText(`+${relic.level}`, rx + 144, ry + 28);
          ctx.textAlign = "left";

          ctx.fillStyle = "#ffffff";
          ctx.font = `800 17px ${JP_FONT}`;
          ctx.fillText(relic.mainStat.label.slice(0, 7), rx + 80, ry + 57);
          ctx.fillStyle = "#fde047";
          ctx.font = `800 18.5px ${NUM_FONT}`;
          const mW = ctx.measureText(relic.mainStat.label.slice(0, 7)).width;
          ctx.fillText(relic.mainStat.display, rx + 88 + mW, ry + 57);

          ctx.textAlign = "right";
          ctx.fillStyle = pAccent;
          ctx.font = `900 18px ${NUM_FONT}`;
          ctx.fillText(`${pScore.toFixed(1)} ${pRank.rank}`, rx + rw - 16, ry + 32);
          ctx.textAlign = "left";

          relic.substats.slice(0, 4).forEach((sub, si) => {
            const sy = ry + 95 + si * 24;
            const hi = isHighlightedSub(sub.field, scoreBasis);
            const ups = sub.count && sub.count > 1 ? sub.count - 1 : 0;
            ctx.fillStyle = hi ? "#ffffff" : "#9aa7c4";
            ctx.font = `${hi ? 700 : 500} 15px ${JP_FONT}`;
            ctx.fillText(sub.label, rx + 18, sy);
            if (ups > 0) {
              const lw = ctx.measureText(sub.label).width;
              drawRoundedRect(ctx, rx + 24 + lw, sy - 13, 28, 16, 4);
              ctx.fillStyle = ups >= 3 ? "rgba(253, 224, 71, 0.28)" : "rgba(255, 255, 255, 0.14)";
              ctx.fill();
              ctx.fillStyle = ups >= 3 ? "#fde047" : "#f3dc9b";
              ctx.font = `800 11.5px ${NUM_FONT}`;
              ctx.textAlign = "center";
              ctx.fillText(`+${ups}`, rx + 38 + lw, sy - 1);
              ctx.textAlign = "left";
            }
            ctx.fillStyle = hi ? "#fde047" : "#e2e8f0";
            ctx.font = `800 17px ${NUM_FONT}`;
            ctx.textAlign = "right";
            ctx.fillText(sub.display, rx + rw - 18, sy);
            ctx.textAlign = "left";
          });

          drawRoundedRect(ctx, rx + 16, ry + rh - 14, rw - 32, 4.5, 2);
          ctx.fillStyle = "rgba(255,255,255,0.12)";
          ctx.fill();
          drawRoundedRect(ctx, rx + 16, ry + rh - 14, (rw - 32) * Math.min(1, Math.max(0.06, pScore / 45)), 4.5, 2);
          ctx.fillStyle = pAccent;
          ctx.fill();
        });

        ctx.fillStyle = "#9aa7c4";
        ctx.font = `600 15px ${JP_FONT}`;
        ctx.fillText(
          `${player.nickname}${hideUid ? "" : `  |  UID ${player.uid}`}`,
          30,
          H - 28
        );
        ctx.textAlign = "right";
        ctx.fillStyle = "#e4c378";
        ctx.font = `700 15px ${NUM_FONT}`;
        ctx.fillText("lab.nsproduce.com/hsr", W - 30, H - 28);
        ctx.textAlign = "left";
      } else {
        // =====================================================
        // PC版（大判 1440×860）：上段(左キャラ/右スコア帯+ステ+光円錐)＋下段フル幅6遺物(3×2)
        // =====================================================
        const glow = ctx.createRadialGradient(260, 260, 30, 260, 260, 420);
        glow.addColorStop(0, `${elemColor}46`);
        glow.addColorStop(0.55, `${elemColor}14`);
        glow.addColorStop(1, "rgba(11, 16, 36, 0)");
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, 680, 520);

        if (isSS) {
          const goldGlow = ctx.createRadialGradient(1160, 90, 10, 1160, 90, 420);
          goldGlow.addColorStop(0, "rgba(253, 224, 71, 0.22)");
          goldGlow.addColorStop(1, "rgba(253, 224, 71, 0)");
          ctx.fillStyle = goldGlow;
          ctx.fillRect(0, 0, W, H);
        }

        // 左上：キャラ立ち絵（HSR正方形立ち絵の上部余白を逃がしてド迫力サイズ＆四辺ぼかし）
        if (portrait) {
          const scale = Math.max(1120 / portrait.width, 960 / portrait.height);
          const dw = portrait.width * scale;
          const dh = portrait.height * scale;
          ctx.save();
          ctx.beginPath();
          ctx.rect(14, 14, 670, 590);
          ctx.clip();
          ctx.drawImage(portrait, 290 - dw / 2, -65, dw, dh);
          ctx.restore();

          const leftFade = ctx.createLinearGradient(14, 0, 110, 0);
          leftFade.addColorStop(0, "rgba(11, 16, 36, 0.88)");
          leftFade.addColorStop(1, "rgba(11, 16, 36, 0)");
          ctx.fillStyle = leftFade;
          ctx.fillRect(14, 14, 100, 590);

          const rightFade = ctx.createLinearGradient(410, 0, 684, 0);
          rightFade.addColorStop(0, "rgba(11, 16, 36, 0)");
          rightFade.addColorStop(0.62, "rgba(11, 16, 36, 0.72)");
          rightFade.addColorStop(1, "rgba(11, 16, 36, 1)");
          ctx.fillStyle = rightFade;
          ctx.fillRect(410, 14, 276, 590);

          const botFade = ctx.createLinearGradient(0, 420, 0, 604);
          botFade.addColorStop(0, "rgba(11, 16, 36, 0)");
          botFade.addColorStop(0.65, "rgba(11, 16, 36, 0.78)");
          botFade.addColorStop(1, "rgba(11, 16, 36, 1)");
          ctx.fillStyle = botFade;
          ctx.fillRect(14, 420, 670, 186);
        }

        const topMask = ctx.createLinearGradient(0, 0, 0, 150);
        topMask.addColorStop(0, "rgba(11, 16, 36, 0.85)");
        topMask.addColorStop(1, "rgba(11, 16, 36, 0)");
        ctx.fillStyle = topMask;
        ctx.fillRect(16, 16, 510, 150);

        // トップ右：プレイヤー情報
        ctx.textAlign = "right";
        ctx.fillStyle = "#cbd5e1";
        ctx.font = `700 15px ${JP_FONT}`;
        ctx.fillText(
          `${player.nickname}${hideUid ? "" : `  |  UID ${player.uid}`}`,
          W - 34,
          44
        );
        ctx.textAlign = "left";

        // 左上：キャラ名＆属性・レベル・軌跡
        ctx.fillStyle = elemColor;
        ctx.fillRect(34, 38, 5, 76);
        ctx.fillStyle = "#e4c378";
        ctx.font = `700 14.5px ${NUM_FONT}`;
        ctx.fillText(`${character.elementLabel} • ${character.pathLabel}`, 50, 54);
        ctx.fillStyle = "#ffffff";
        ctx.font = `900 46px ${JP_FONT}`;
        ctx.fillText(character.name, 50, 104);

        const badges = [
          `Lv.${character.level}`,
          `E${character.rank}`,
          `軌跡 ${character.skillLevels.join("/")}`,
        ];
        let bx = 50;
        badges.forEach((b, bi) => {
          ctx.font = `700 15px ${bi === 2 ? JP_FONT : NUM_FONT}`;
          const tw = ctx.measureText(b).width;
          drawRoundedRect(ctx, bx, 118, tw + 22, 28, 7);
          ctx.fillStyle = bi === 1 ? `${elemColor}42` : "rgba(0, 0, 0, 0.56)";
          ctx.fill();
          ctx.strokeStyle = bi === 1 ? elemColor : "rgba(255, 255, 255, 0.22)";
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.fillStyle = "#ffffff";
          ctx.fillText(b, bx + 11, 138);
          bx += tw + 30;
        });

        // 星魂（E0〜E6）丸メダリオン6連（キャラ右側にゆるやかな弧配置）
        const eidolonArcX = [476, 484, 486, 484, 478, 468];
        for (let i = 0; i < 6; i++) {
          const unlocked = i < character.rank;
          const cx = eidolonArcX[i];
          const cy = 128 + i * 54;
          drawMedallion(
            ctx,
            cx,
            cy,
            20,
            unlocked ? "rgba(18, 24, 54, 0.94)" : "rgba(10, 12, 26, 0.78)",
            unlocked ? elemColor : "rgba(255,255,255,0.24)",
            unlocked
          );
          if (unlocked) {
            drawStarSymbol(ctx, cx, cy, 9.5, "#ffffff");
          } else {
            drawLockSymbol(ctx, cx, cy, "rgba(255,255,255,0.68)");
          }
        }

        // ===== 右上：総合スコア帯（大判・アクセントバー＆進捗ゲージ付き）=====
        const dataX = 524;
        const dataW = W - dataX - 32;
        const scoreY = 60;
        const scoreH = 104;
        drawRoundedRect(ctx, dataX, scoreY, dataW, scoreH, 16);
        ctx.fillStyle = "rgba(16, 22, 46, 0.94)";
        ctx.fill();
        ctx.strokeStyle = isSS ? "rgba(253, 224, 71, 0.84)" : "rgba(216, 180, 103, 0.44)";
        ctx.lineWidth = isSS ? 2.2 : 1.4;
        ctx.stroke();

        ctx.save();
        drawRoundedRect(ctx, dataX, scoreY, dataW, scoreH, 16);
        ctx.clip();
        ctx.fillStyle = isSS ? "#fde047" : elemColor;
        ctx.fillRect(dataX, scoreY, 6, scoreH);
        ctx.restore();

        ctx.fillStyle = "#e2e8f0";
        ctx.font = `800 18px ${JP_FONT}`;
        ctx.fillText("総合スコア", dataX + 24, scoreY + 38);

        drawRoundedRect(ctx, dataX + 130, scoreY + 18, 160, 28, 7);
        ctx.fillStyle = "rgba(0,0,0,0.48)";
        ctx.fill();
        ctx.fillStyle = "#e4c378";
        ctx.font = `700 14px ${JP_FONT}`;
        ctx.textAlign = "center";
        ctx.fillText(basisLabel.slice(0, 11), dataX + 210, scoreY + 37);
        ctx.textAlign = "left";

        // 総合スコアゲージ
        const tBarW = 300;
        drawRoundedRect(ctx, dataX + 24, scoreY + 66, tBarW, 10, 5);
        ctx.fillStyle = "rgba(255,255,255,0.12)";
        ctx.fill();
        drawRoundedRect(ctx, dataX + 24, scoreY + 66, tBarW * Math.min(1, Math.max(0.06, totalScore / 260)), 10, 5);
        ctx.fillStyle = isSS ? "#fde047" : elemColor;
        ctx.fill();

        const scoreGrad = ctx.createLinearGradient(0, scoreY + 18, 0, scoreY + 86);
        scoreGrad.addColorStop(0, "#ffffff");
        scoreGrad.addColorStop(1, "#fde047");
        ctx.fillStyle = scoreGrad;
        ctx.textAlign = "right";
        ctx.font = `900 68px ${NUM_FONT}`;
        ctx.fillText(totalScore.toFixed(1), dataX + dataW - 144, scoreY + 76);
        ctx.fillStyle = "#e4c378";
        ctx.font = `700 22px ${NUM_FONT}`;
        ctx.fillText("pt", dataX + dataW - 114, scoreY + 74);

        // 右端ランクバッジ
        drawRoundedRect(ctx, dataX + dataW - 100, scoreY + 16, 84, 72, 12);
        ctx.fillStyle = "rgba(0, 0, 0, 0.72)";
        ctx.fill();
        ctx.strokeStyle = isSS ? "#fde047" : elemColor;
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.textAlign = "center";
        ctx.fillStyle = isSS ? "#fde047" : "#ffffff";
        ctx.font = `900 40px ${NUM_FONT}`;
        ctx.fillText(totalRank.rank, dataX + dataW - 58, scoreY + 66);
        ctx.textAlign = "left";

        // ===== 右中段2カラム：ステータス6タイル（左）＋光円錐＆セット効果（右）=====
        const midY = 178;
        const midH = 266;
        const statW = 508;
        const lcX = dataX + statW + 16;
        const lcW = dataW - statW - 16;

        drawRoundedRect(ctx, dataX, midY, statW, midH, 16);
        ctx.fillStyle = "rgba(13, 19, 40, 0.92)";
        ctx.fill();
        ctx.strokeStyle = "rgba(216, 180, 103, 0.26)";
        ctx.lineWidth = 1.2;
        ctx.stroke();

        const statPairs: [string, string][] = [
          ["HP", character.stats.hp.toLocaleString()],
          ["ATK", character.stats.atk.toLocaleString()],
          ["SPD", character.stats.spd.toFixed(1)],
          ["CRIT", `${character.stats.critRate.toFixed(1)}% / ${character.stats.critDmg.toFixed(1)}%`],
          ["BREAK", `${character.stats.breakEffect.toFixed(1)}%`],
          ["DEF", character.stats.def.toLocaleString()],
        ];
        const sTileW = (statW - 34) / 2;
        const sTileH = (midH - 36) / 3;
        statPairs.forEach(([label, val], idx) => {
          const col = idx % 2;
          const row = Math.floor(idx / 2);
          const sx = dataX + 12 + col * (sTileW + 10);
          const sy = midY + 12 + row * (sTileH + 6);
          const isHi = label === "SPD" || label === "CRIT";

          drawRoundedRect(ctx, sx, sy, sTileW, sTileH, 10);
          ctx.fillStyle = "rgba(255, 255, 255, 0.055)";
          ctx.fill();

          drawHsrStatIcon(ctx, sx + 18, sy + 24, label, isHi ? "#fde047" : "#cbd5e1");
          ctx.fillStyle = "#cbd5e1";
          ctx.font = `700 14.5px ${NUM_FONT}`;
          ctx.fillText(label, sx + 30, sy + 29);

          ctx.fillStyle = isHi ? "#fde047" : "#ffffff";
          ctx.font = `800 22px ${NUM_FONT}`;
          ctx.fillText(val, sx + 14, sy + 60);
        });

        // 光円錐パネル（上）
        drawRoundedRect(ctx, lcX, midY, lcW, 170, 16);
        ctx.fillStyle = "rgba(13, 19, 40, 0.92)";
        ctx.fill();
        if (character.lightCone) {
          if (lcImg) {
            ctx.save();
            drawRoundedRect(ctx, lcX, midY, lcW, 170, 16);
            ctx.clip();
            ctx.globalAlpha = 0.92;
            ctx.drawImage(lcImg, lcX - 4, midY + 10, 146, 146);
            const lcFade = ctx.createLinearGradient(lcX + 74, midY, lcX + 148, midY);
            lcFade.addColorStop(0, "rgba(13, 19, 40, 0)");
            lcFade.addColorStop(1, "rgba(13, 19, 40, 0.95)");
            ctx.fillStyle = lcFade;
            ctx.fillRect(lcX + 74, midY, 80, 170);
            ctx.restore();
          }
          drawRoundedRect(ctx, lcX, midY, lcW, 170, 16);
          ctx.strokeStyle = "rgba(228, 195, 120, 0.45)";
          ctx.lineWidth = 1.2;
          ctx.stroke();

          drawRoundedRect(ctx, lcX + 12, midY + 12, 36, 24, 6);
          ctx.fillStyle = "rgba(0,0,0,0.82)";
          ctx.fill();
          ctx.fillStyle = "#fde047";
          ctx.font = `800 13px ${NUM_FONT}`;
          ctx.textAlign = "center";
          ctx.fillText(`S${character.lightCone.rank}`, lcX + 30, midY + 29);
          ctx.textAlign = "left";

          ctx.fillStyle = "#e4c378";
          ctx.font = `700 13.5px ${NUM_FONT}`;
          ctx.fillText(`光円錐  •  Lv.${character.lightCone.level}`, lcX + 132, midY + 46);
          ctx.fillStyle = "#ffffff";
          ctx.font = `800 20px ${JP_FONT}`;
          ctx.fillText(character.lightCone.name.slice(0, 13), lcX + 132, midY + 80);
          ctx.fillStyle = "#cbd5e1";
          ctx.font = `700 14.5px ${NUM_FONT}`;
          ctx.fillText(
            `HP ${character.lightCone.baseHp} / ATK ${character.lightCone.baseAtk}`,
            lcX + 132,
            midY + 114
          );
        } else {
          ctx.strokeStyle = "rgba(216, 180, 103, 0.26)";
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }

        // セット効果パネル（光円錐の下）
        const setY = midY + 182;
        const setH = midH - 182;
        drawRoundedRect(ctx, lcX, setY, lcW, setH, 14);
        ctx.fillStyle = "rgba(13, 19, 40, 0.92)";
        ctx.fill();
        ctx.strokeStyle = "rgba(216, 180, 103, 0.26)";
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.fillStyle = "#e4c378";
        ctx.font = `800 11.5px ${NUM_FONT}`;
        ctx.fillText("RELIC SET BONUS", lcX + 16, setY + 24);
        if (character.setBonuses.length > 0) {
          ctx.fillStyle = "#4ade80";
          ctx.font = `800 17px ${JP_FONT}`;
          const sLine = character.setBonuses.map((s) => `${s.name}(${s.count})`).join(" / ");
          ctx.fillText(sLine.slice(0, 20), lcX + 16, setY + 58);
        } else {
          ctx.fillStyle = "#94a3b8";
          ctx.font = `600 14px ${JP_FONT}`;
          ctx.fillText("セット効果なし", lcX + 16, setY + 58);
        }

        // ===== 下段フル幅：遺物6部位（3列×2行・450×166の大判カード！）=====
        const botY = 460;
        const gap = 14;
        const rw = (W - 64 - gap * 2) / 3;
        const rh = 168;

        character.relics.slice(0, 6).forEach((relic, idx) => {
          const col = idx % 3;
          const row = Math.floor(idx / 3);
          const rx = 32 + col * (rw + gap);
          const ry = botY + row * (rh + 14);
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

          drawRoundedRect(ctx, rx, ry, rw, rh, 15);
          ctx.fillStyle = "rgba(13, 19, 40, 0.94)";
          ctx.fill();

          const rImg = relicImgs[idx];
          if (rImg) {
            ctx.save();
            drawRoundedRect(ctx, rx, ry, rw, rh, 15);
            ctx.clip();
            ctx.globalAlpha = 0.84;
            ctx.drawImage(rImg, rx - 8, ry - 10, 100, 100);
            const rFade = ctx.createRadialGradient(rx + 34, ry + 34, 16, rx + 34, ry + 34, 96);
            rFade.addColorStop(0, "rgba(13, 19, 40, 0)");
            rFade.addColorStop(1, "rgba(13, 19, 40, 0.96)");
            ctx.fillStyle = rFade;
            ctx.fillRect(rx, ry, 116, 104);
            ctx.restore();
          }

          drawRoundedRect(ctx, rx, ry, rw, rh, 15);
          ctx.strokeStyle =
            pRank.tone === "ss"
              ? "rgba(253, 224, 71, 0.56)"
              : "rgba(216, 180, 103, 0.26)";
          ctx.lineWidth = 1.2;
          ctx.stroke();

          ctx.fillStyle = "#cbd5e1";
          ctx.font = `700 13.5px ${JP_FONT}`;
          ctx.fillText(relic.slotLabel, rx + 76, ry + 27);

          drawRoundedRect(ctx, rx + 122, ry + 13, 36, 18, 5);
          ctx.fillStyle = "rgba(0,0,0,0.82)";
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.font = `800 11.5px ${NUM_FONT}`;
          ctx.textAlign = "center";
          ctx.fillText(`+${relic.level}`, rx + 140, ry + 26);
          ctx.textAlign = "left";

          ctx.fillStyle = "#ffffff";
          ctx.font = `800 17.5px ${JP_FONT}`;
          ctx.fillText(relic.mainStat.label.slice(0, 8), rx + 76, ry + 54);
          ctx.fillStyle = "#fde047";
          ctx.font = `800 18.5px ${NUM_FONT}`;
          const mainLblW = ctx.measureText(relic.mainStat.label.slice(0, 8)).width;
          ctx.fillText(relic.mainStat.display, rx + 84 + mainLblW, ry + 54);

          drawRoundedRect(ctx, rx + rw - 102, ry + 12, 88, 30, 8);
          ctx.fillStyle = "rgba(0, 0, 0, 0.68)";
          ctx.fill();
          ctx.strokeStyle = pAccent;
          ctx.lineWidth = 1.4;
          ctx.stroke();
          ctx.fillStyle = pAccent;
          ctx.font = `900 16px ${NUM_FONT}`;
          ctx.textAlign = "center";
          ctx.fillText(`${pScore.toFixed(1)} ${pRank.rank}`, rx + rw - 58, ry + 33);
          ctx.textAlign = "left";

          relic.substats.slice(0, 4).forEach((sub, si) => {
            const sy = ry + 84 + si * 20;
            const hi = isHighlightedSub(sub.field, scoreBasis);
            const ups = sub.count && sub.count > 1 ? sub.count - 1 : 0;
            ctx.fillStyle = hi ? "#ffffff" : "#9aa7c4";
            ctx.font = `${hi ? 700 : 500} 15px ${JP_FONT}`;
            ctx.fillText(sub.label, rx + 18, sy);
            if (ups > 0) {
              const lw = ctx.measureText(sub.label).width;
              drawRoundedRect(ctx, rx + 24 + lw, sy - 13, 28, 16, 4);
              ctx.fillStyle = ups >= 3 ? "rgba(253, 224, 71, 0.28)" : "rgba(255, 255, 255, 0.14)";
              ctx.fill();
              ctx.fillStyle = ups >= 3 ? "#fde047" : "#f3dc9b";
              ctx.font = `800 11.5px ${NUM_FONT}`;
              ctx.textAlign = "center";
              ctx.fillText(`+${ups}`, rx + 38 + lw, sy - 1);
              ctx.textAlign = "left";
            }
            ctx.fillStyle = hi ? "#fde047" : "#e2e8f0";
            ctx.font = `800 17px ${NUM_FONT}`;
            ctx.textAlign = "right";
            ctx.fillText(sub.display, rx + rw - 18, sy);
            ctx.textAlign = "left";
          });

          drawRoundedRect(ctx, rx + 16, ry + rh - 11, rw - 32, 4, 2);
          ctx.fillStyle = "rgba(255,255,255,0.12)";
          ctx.fill();
          drawRoundedRect(ctx, rx + 16, ry + rh - 11, (rw - 32) * Math.min(1, Math.max(0.06, pScore / 45)), 4, 2);
          ctx.fillStyle = pAccent;
          ctx.fill();
        });

        // フッター
        ctx.fillStyle = "#9aa7c4";
        ctx.font = `600 14px ${NUM_FONT}`;
        ctx.fillText("NSproduce Lab  •  lab.nsproduce.com/hsr", 34, H - 22);
        ctx.textAlign = "right";
        ctx.fillStyle = "#e4c378";
        ctx.font = `700 14px ${NUM_FONT}`;
        ctx.fillText("✦ HONKAI: STAR RAIL BUILD CARD ✦", W - 34, H - 22);
        ctx.textAlign = "left";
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
