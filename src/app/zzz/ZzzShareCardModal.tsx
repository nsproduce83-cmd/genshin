"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ZZZ_ELEMENT_COLORS,
  ZZZ_SCORE_BASIS_OPTIONS,
  calcZzzDiscScore,
  getZzzDiscRank,
  getZzzTotalRank,
} from "@/libs/zzz/calculator";
import type {
  ZzzAgent,
  ZzzPlayerResponse,
  ZzzScoreBasis,
} from "@/libs/zzz/types";

type Props = {
  open: boolean;
  onClose: () => void;
  player: ZzzPlayerResponse;
  agent: ZzzAgent;
  scoreBasis: ZzzScoreBasis;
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

function drawOrnateZzzFrame(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  isSS: boolean,
  elemColor: string
) {
  drawRoundedRect(ctx, 10, 10, W - 20, H - 20, 16);
  ctx.strokeStyle = isSS ? "rgba(212, 255, 0, 0.9)" : `${elemColor}aa`;
  ctx.lineWidth = isSS ? 2.6 : 1.8;
  ctx.stroke();

  drawRoundedRect(ctx, 16, 16, W - 32, H - 32, 12);
  ctx.strokeStyle = isSS ? "rgba(212, 255, 0, 0.34)" : "rgba(255, 255, 255, 0.14)";
  ctx.lineWidth = 1;
  ctx.stroke();

  const col = isSS ? "#d4ff00" : "rgba(212, 255, 0, 0.65)";
  const corners: [number, number, number, number][] = [
    [20, 20, 1, 1],
    [W - 20, 20, -1, 1],
    [20, H - 20, 1, -1],
    [W - 20, H - 20, -1, -1],
  ];
  corners.forEach(([cx, cy, sx, sy]) => {
    ctx.save();
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx, cy + sy * 20);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + sx * 20, cy);
    ctx.stroke();
    ctx.restore();
  });
}

function drawZzzMedallion(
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

function drawZzzStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string) {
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

function drawZzzLock(ctx: CanvasRenderingContext2D, cx: number, cy: number, color: string) {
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

function drawFallbackDisc(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  accent: string
) {
  ctx.save();
  const g = ctx.createRadialGradient(cx - r * 0.25, cy - r * 0.25, r * 0.1, cx, cy, r);
  g.addColorStop(0, "#2f3545");
  g.addColorStop(0.6, "#161923");
  g.addColorStop(1, "#0b0c10");
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = `${accent}88`;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.strokeStyle = "rgba(255,255,255,0.14)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.76, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.56, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.34, 0, Math.PI * 2);
  ctx.fillStyle = "#1c202c";
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.11, 0, Math.PI * 2);
  ctx.fillStyle = accent;
  ctx.fill();
  ctx.restore();
}

function drawZzzStatIcon(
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
  } else if (label === "IMPACT") {
    ctx.beginPath();
    ctx.arc(x, y, 4.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, 1.8, 0, Math.PI * 2);
    ctx.fill();
  } else {
    drawZzzStar(ctx, x, y, 5, color);
  }
  ctx.restore();
}

export default function ZzzShareCardModal({
  open,
  onClose,
  player,
  agent,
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

    const render = async () => {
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
      const H = isMobile ? 1460 : 860;
      canvas.width = W;
      canvas.height = H;

      const elemColor = ZZZ_ELEMENT_COLORS[agent.element] || "#d4ff00";
      const realTotalRank = getZzzTotalRank(totalScore);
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
        ZZZ_SCORE_BASIS_OPTIONS.find((o) => o.id === scoreBasis)?.label ?? "";

      const bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, "#0b0c10");
      bg.addColorStop(0.55, "#151721");
      bg.addColorStop(1, "#090a0e");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      const [portrait, wImg, ...discImgs] = await Promise.all([
        loadImg(agent.portraitUrl || agent.iconUrl),
        agent.weapon ? loadImg(agent.weapon.iconUrl) : Promise.resolve(null),
        ...agent.discs.slice(0, 6).map((d) => loadImg(d.iconUrl)),
      ]);
      if (cancelled) return;

      if (isMobile) {
        // =====================================================
        // モバイル版（縦長 820×1460）：大文字＆高視認性レイアウト
        // =====================================================
        const heroH = 440;
        const glow = ctx.createRadialGradient(W / 2, 210, 30, W / 2, 210, 360);
        glow.addColorStop(0, `${elemColor}48`);
        glow.addColorStop(1, "rgba(11, 12, 16, 0)");
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, W, heroH + 60);

        if (portrait) {
          const scale = Math.max(
            (W * 0.95) / portrait.width,
            (heroH * 1.1) / portrait.height
          );
          const dw = portrait.width * scale;
          const dh = portrait.height * scale;
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, 0, W, heroH);
          ctx.clip();
          ctx.drawImage(portrait, W * 0.48 - dw / 2, 22, dw, dh);
          ctx.restore();

          const botFade = ctx.createLinearGradient(0, 240, 0, heroH);
          botFade.addColorStop(0, "rgba(11, 12, 16, 0)");
          botFade.addColorStop(0.65, "rgba(11, 12, 16, 0.75)");
          botFade.addColorStop(1, "rgba(11, 12, 16, 1)");
          ctx.fillStyle = botFade;
          ctx.fillRect(0, 240, W, heroH - 240);
        }

        const topFade = ctx.createLinearGradient(0, 0, 0, 110);
        topFade.addColorStop(0, "rgba(11, 12, 16, 0.82)");
        topFade.addColorStop(1, "rgba(11, 12, 16, 0)");
        ctx.fillStyle = topFade;
        ctx.fillRect(0, 0, W, 110);

        ctx.fillStyle = "#d4ff00";
        ctx.fillRect(30, 30, 6, 72);
        ctx.fillStyle = "#d4ff00";
        ctx.font = `700 15px ${NUM_FONT}`;
        ctx.fillText(
          `${agent.elementLabel} • ${agent.specialtyLabel}`,
          48,
          48
        );
        ctx.fillStyle = "#ffffff";
        ctx.font = `900 44px ${JP_FONT}`;
        ctx.fillText(agent.name, 48, 96);
        ctx.fillStyle = "#d1d5db";
        ctx.font = `700 17px ${NUM_FONT}`;
        ctx.fillText(
          `Lv.${agent.level}   M${agent.mindscape}   CORE ${["-", "A", "B", "C", "D", "E", "F"][agent.coreLevel] ?? "F"}`,
          48,
          128
        );

        // スコアカード
        drawRoundedRect(ctx, 28, 354, W - 56, 146, 16);
        ctx.fillStyle = "rgba(18, 20, 27, 0.95)";
        ctx.fill();
        ctx.strokeStyle = isSS ? "rgba(212, 255, 0, 0.88)" : "rgba(212, 255, 0, 0.45)";
        ctx.lineWidth = isSS ? 2.2 : 1.4;
        ctx.stroke();

        ctx.fillStyle = "#d4ff00";
        ctx.font = `800 15px ${JP_FONT}`;
        ctx.fillText(`総合スコア（${basisLabel}）`, 48, 386);

        ctx.fillStyle = "#d4ff00";
        ctx.font = `900 70px ${NUM_FONT}`;
        const sTxt = totalScore.toFixed(1);
        ctx.fillText(sTxt, 48, 468);
        const sW = ctx.measureText(sTxt).width;
        ctx.fillStyle = "#ffffff";
        ctx.font = `700 24px ${NUM_FONT}`;
        ctx.fillText("pt", 58 + sW, 466);

        drawRoundedRect(ctx, W - 146, 392, 96, 74, 14);
        ctx.fillStyle = "rgba(0, 0, 0, 0.78)";
        ctx.fill();
        ctx.strokeStyle = isSS ? "#d4ff00" : elemColor;
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.fillStyle = isSS ? "#d4ff00" : "#ffffff";
        ctx.font = `900 38px ${NUM_FONT}`;
        ctx.textAlign = "center";
        ctx.fillText(totalRank.rank, W - 98, 442);
        ctx.textAlign = "left";

        // ステータス＆音動機
        drawRoundedRect(ctx, 28, 514, W - 56, 214, 16);
        ctx.fillStyle = "rgba(16, 18, 25, 0.95)";
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
        ctx.lineWidth = 1.2;
        ctx.stroke();

        const mStats: [string, string][] = [
          ["ATK", agent.stats.atk.toLocaleString()],
          ["HP", agent.stats.hp.toLocaleString()],
          ["DEF", agent.stats.def.toLocaleString()],
          ["CRIT", `${agent.stats.critRate.toFixed(1)}% / ${agent.stats.critDmg.toFixed(1)}%`],
          ["AP", String(agent.stats.anomalyProficiency)],
          ["IMPACT", String(agent.stats.impact)],
        ];
        mStats.forEach(([k, v], i) => {
          const col = i % 3;
          const row = Math.floor(i / 3);
          const sx = 48 + col * 246;
          const sy = 548 + row * 56;
          const isHi = k === "CRIT" || k === "AP";
          drawZzzStatIcon(ctx, sx + 6, sy - 5, k, isHi ? "#d4ff00" : "#cbd5e1");
          ctx.fillStyle = "#cbd5e1";
          ctx.font = `700 14px ${NUM_FONT}`;
          ctx.fillText(k, sx + 18, sy);
          ctx.fillStyle = isHi ? "#d4ff00" : "#ffffff";
          ctx.font = `800 21px ${NUM_FONT}`;
          ctx.fillText(v, sx, sy + 27);
        });

        if (agent.weapon) {
          ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
          ctx.beginPath();
          ctx.moveTo(46, 650);
          ctx.lineTo(W - 46, 650);
          ctx.stroke();

          if (wImg) {
            ctx.save();
            drawRoundedRect(ctx, 28, 650, W - 56, 78, 16);
            ctx.clip();
            ctx.globalAlpha = 0.88;
            ctx.drawImage(wImg, 32, 642, 96, 96);
            const wFade = ctx.createLinearGradient(82, 650, 148, 650);
            wFade.addColorStop(0, "rgba(16, 18, 25, 0)");
            wFade.addColorStop(1, "rgba(16, 18, 25, 0.96)");
            ctx.fillStyle = wFade;
            ctx.fillRect(82, 650, 68, 78);
            ctx.restore();
          }
          const wx = wImg ? 126 : 48;
          ctx.fillStyle = "#d4ff00";
          ctx.font = `700 14px ${NUM_FONT}`;
          ctx.fillText(
            `音動機  •  Lv.${agent.weapon.level}  •  ★${agent.weapon.star}`,
            wx,
            680
          );
          ctx.fillStyle = "#ffffff";
          ctx.font = `800 19px ${JP_FONT}`;
          ctx.fillText(agent.weapon.name.slice(0, 24), wx, 708);
        }

        // ドライバディスク6枚（2列×3行・大判＆大文字）
        agent.discs.slice(0, 6).forEach((disc, idx) => {
          const col = idx % 2;
          const row = Math.floor(idx / 2);
          const rw = 374;
          const rh = 204;
          const rx = 28 + col * (rw + 16);
          const ry = 744 + row * (rh + 14);
          const pScore = calcZzzDiscScore(disc, scoreBasis);
          const pRank = getZzzDiscRank(pScore);
          const pAccent =
            pRank.tone === "ss"
              ? "#d4ff00"
              : pRank.tone === "s"
                ? "#e879f9"
                : pRank.tone === "a"
                  ? "#38bdf8"
                  : "#9ca3af";
          const dImg = discImgs[idx];
          const headX = rx + 80;

          drawRoundedRect(ctx, rx, ry, rw, rh, 16);
          ctx.fillStyle = "rgba(18, 20, 27, 0.94)";
          ctx.fill();

          ctx.save();
          drawRoundedRect(ctx, rx, ry, rw, rh, 16);
          ctx.clip();
          ctx.globalAlpha = 0.82;
          if (dImg) {
            ctx.drawImage(dImg, rx - 8, ry - 10, 108, 108);
          } else {
            drawFallbackDisc(ctx, rx + 40, ry + 38, 44, pAccent);
          }
          const dFade = ctx.createRadialGradient(rx + 36, ry + 36, 18, rx + 36, ry + 36, 102);
          dFade.addColorStop(0, "rgba(18, 20, 27, 0)");
          dFade.addColorStop(1, "rgba(18, 20, 27, 0.96)");
          ctx.fillStyle = dFade;
          ctx.fillRect(rx, ry, 120, 110);
          ctx.restore();

          drawRoundedRect(ctx, rx, ry, rw, rh, 16);
          ctx.strokeStyle =
            pRank.tone === "ss"
              ? "rgba(212, 255, 0, 0.65)"
              : "rgba(255, 255, 255, 0.16)";
          ctx.lineWidth = 1.2;
          ctx.stroke();

          ctx.fillStyle = "#d4ff00";
          ctx.font = `800 13.5px ${NUM_FONT}`;
          ctx.fillText(disc.slotLabel, headX, ry + 29);

          drawRoundedRect(ctx, headX + 60, ry + 15, 36, 18, 5);
          ctx.fillStyle = "rgba(0,0,0,0.82)";
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.font = `800 11.5px ${NUM_FONT}`;
          ctx.textAlign = "center";
          ctx.fillText(`+${disc.level}`, headX + 78, ry + 28);
          ctx.textAlign = "left";

          ctx.textAlign = "right";
          ctx.fillStyle = pAccent;
          ctx.font = `900 18px ${NUM_FONT}`;
          ctx.fillText(`${pScore.toFixed(1)} ${pRank.rank}`, rx + rw - 16, ry + 32);
          ctx.textAlign = "left";

          ctx.fillStyle = "#ffffff";
          ctx.font = `800 17px ${JP_FONT}`;
          ctx.fillText(disc.mainStat.label.slice(0, 7), headX, ry + 57);
          ctx.textAlign = "right";
          ctx.fillStyle = "#d4ff00";
          ctx.font = `800 18.5px ${NUM_FONT}`;
          ctx.fillText(disc.mainStat.display, rx + rw - 16, ry + 57);
          ctx.textAlign = "left";

          disc.substats.slice(0, 4).forEach((sub, si) => {
            const sy = ry + 95 + si * 24;
            const ups = sub.rolls && sub.rolls > 1 ? sub.rolls - 1 : 0;
            ctx.fillStyle = ups > 0 ? "#ffffff" : "#cbd5e1";
            ctx.font = `${ups > 0 ? 700 : 600} 15px ${JP_FONT}`;
            ctx.fillText(sub.label, rx + 18, sy);
            if (ups > 0) {
              const lw = ctx.measureText(sub.label).width;
              drawRoundedRect(ctx, rx + 24 + lw, sy - 13, 28, 16, 4);
              ctx.fillStyle = ups >= 3 ? "#d4ff00" : "rgba(212, 255, 0, 0.2)";
              ctx.fill();
              ctx.fillStyle = ups >= 3 ? "#0b0c10" : "#d4ff00";
              ctx.font = `800 11.5px ${NUM_FONT}`;
              ctx.textAlign = "center";
              ctx.fillText(`+${ups}`, rx + 38 + lw, sy - 1);
              ctx.textAlign = "left";
            }
            ctx.textAlign = "right";
            ctx.fillStyle = ups >= 2 ? "#d4ff00" : "#ffffff";
            ctx.font = `800 17px ${NUM_FONT}`;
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

        ctx.fillStyle = "#9ca3af";
        ctx.font = `600 15px ${JP_FONT}`;
        ctx.fillText(
          `${player.nickname}${hideUid ? "" : `  |  UID ${player.uid}`}`,
          30,
          H - 28
        );
        ctx.textAlign = "right";
        ctx.fillStyle = "#d4ff00";
        ctx.font = `700 15px ${NUM_FONT}`;
        ctx.fillText("lab.nsproduce.com/zzz", W - 30, H - 28);
        ctx.textAlign = "left";
      } else {
        // =====================================================
        // PC版（大判 1440×860）：左フル高さ立ち絵 ＋ 右統一幅（スコア帯・ステ＆音動機・ディスク6枚2×3）
        // =====================================================
        const glow = ctx.createRadialGradient(270, 420, 40, 270, 420, 480);
        glow.addColorStop(0, `${elemColor}4c`);
        glow.addColorStop(1, "rgba(11, 12, 16, 0)");
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, 700, H);

        // 左側：カード高さフル（y: 14..846）の迫力立ち絵＋右＆左の滑らかぼかし
        if (portrait) {
          const scale = Math.max(660 / portrait.width, (H - 10) / portrait.height);
          const dw = portrait.width * scale;
          const dh = portrait.height * scale;
          ctx.save();
          ctx.beginPath();
          ctx.rect(14, 14, 620, H - 28);
          ctx.clip();
          ctx.drawImage(portrait, 268 - dw / 2, 24, dw, dh);
          ctx.restore();

          const leftFade = ctx.createLinearGradient(14, 0, 95, 0);
          leftFade.addColorStop(0, "rgba(11, 12, 16, 0.85)");
          leftFade.addColorStop(1, "rgba(11, 12, 16, 0)");
          ctx.fillStyle = leftFade;
          ctx.fillRect(14, 14, 85, H - 28);

          const rightFade = ctx.createLinearGradient(370, 0, 634, 0);
          rightFade.addColorStop(0, "rgba(11, 12, 16, 0)");
          rightFade.addColorStop(0.55, "rgba(11, 12, 16, 0.72)");
          rightFade.addColorStop(1, "rgba(11, 12, 16, 1)");
          ctx.fillStyle = rightFade;
          ctx.fillRect(370, 14, 266, H - 28);
        }

        const topMask = ctx.createLinearGradient(0, 14, 0, 185);
        topMask.addColorStop(0, "rgba(11, 12, 16, 0.88)");
        topMask.addColorStop(1, "rgba(11, 12, 16, 0)");
        ctx.fillStyle = topMask;
        ctx.fillRect(14, 14, 540, 175);

        const botMask = ctx.createLinearGradient(0, H - 150, 0, H - 14);
        botMask.addColorStop(0, "rgba(11, 12, 16, 0)");
        botMask.addColorStop(1, "rgba(11, 12, 16, 0.96)");
        ctx.fillStyle = botMask;
        ctx.fillRect(14, H - 150, 540, 136);

        // 左上：エージェント名・属性・Lv
        ctx.fillStyle = "#d4ff00";
        ctx.fillRect(34, 38, 6, 76);
        ctx.fillStyle = "#d4ff00";
        ctx.font = `700 14.5px ${NUM_FONT}`;
        ctx.fillText(`${agent.elementLabel} • ${agent.specialtyLabel}`, 50, 54);
        ctx.fillStyle = "#ffffff";
        ctx.font = `900 46px ${JP_FONT}`;
        ctx.fillText(agent.name, 50, 104);
        ctx.fillStyle = "#d1d5db";
        ctx.font = `700 16px ${NUM_FONT}`;
        ctx.fillText(
          `Lv.${agent.level}   M${agent.mindscape}   CORE ${["-", "A", "B", "C", "D", "E", "F"][agent.coreLevel] ?? "F"}`,
          50,
          136
        );

        // 心象映画（M0〜M6）丸メダリオン6連（縦長フル活用のゆるやかな弧配置）
        const mindArcX = [466, 476, 480, 480, 476, 466];
        for (let i = 0; i < 6; i++) {
          const unlocked = i < agent.mindscape;
          const cx = mindArcX[i];
          const cy = 228 + i * 74;
          drawZzzMedallion(
            ctx,
            cx,
            cy,
            22,
            unlocked ? "rgba(18, 22, 28, 0.94)" : "rgba(10, 12, 16, 0.78)",
            unlocked ? "#d4ff00" : "rgba(255,255,255,0.24)",
            unlocked
          );
          if (unlocked) {
            drawZzzStar(ctx, cx, cy, 10.5, "#d4ff00");
          } else {
            drawZzzLock(ctx, cx, cy, "rgba(255,255,255,0.68)");
          }
        }

        // 左下：プレイヤー情報＆サイトクレジット
        ctx.fillStyle = "#cbd5e1";
        ctx.font = `700 15px ${JP_FONT}`;
        ctx.fillText(
          `${player.nickname}${hideUid ? "" : `  |  UID ${player.uid}`}`,
          34,
          H - 54
        );
        ctx.fillStyle = "#d4ff00";
        ctx.font = `700 14px ${NUM_FONT}`;
        ctx.fillText("NSproduce Lab  •  lab.nsproduce.com/zzz", 34, H - 28);

        // ===== 右側統一幅エリア（x: 520..1408 / 幅 888px で全パネル完全揃え！）=====
        const dataX = 520;
        const dataW = W - dataX - 32; // 888px

        // 1) 上段：総合スコア帯（高さ 96px）
        const scoreY = 30;
        const scoreH = 96;
        drawRoundedRect(ctx, dataX, scoreY, dataW, scoreH, 16);
        ctx.fillStyle = "rgba(20, 22, 29, 0.95)";
        ctx.fill();
        ctx.strokeStyle = isSS ? "rgba(212, 255, 0, 0.88)" : "rgba(212, 255, 0, 0.38)";
        ctx.lineWidth = isSS ? 2.2 : 1.4;
        ctx.stroke();

        ctx.save();
        drawRoundedRect(ctx, dataX, scoreY, dataW, scoreH, 16);
        ctx.clip();
        ctx.fillStyle = "#d4ff00";
        ctx.fillRect(dataX, scoreY, 6, scoreH);
        ctx.restore();

        ctx.fillStyle = "#e2e8f0";
        ctx.font = `800 18px ${JP_FONT}`;
        ctx.fillText("総合スコア", dataX + 24, scoreY + 36);

        drawRoundedRect(ctx, dataX + 130, scoreY + 16, 160, 28, 7);
        ctx.fillStyle = "rgba(0,0,0,0.52)";
        ctx.fill();
        ctx.fillStyle = "#d4ff00";
        ctx.font = `700 14px ${JP_FONT}`;
        ctx.textAlign = "center";
        ctx.fillText(basisLabel.slice(0, 11), dataX + 210, scoreY + 35);
        ctx.textAlign = "left";

        const tBarW = 290;
        drawRoundedRect(ctx, dataX + 24, scoreY + 62, tBarW, 9, 5);
        ctx.fillStyle = "rgba(255,255,255,0.12)";
        ctx.fill();
        drawRoundedRect(ctx, dataX + 24, scoreY + 62, tBarW * Math.min(1, Math.max(0.06, totalScore / 260)), 9, 5);
        ctx.fillStyle = "#d4ff00";
        ctx.fill();

        ctx.fillStyle = "#d4ff00";
        ctx.textAlign = "right";
        ctx.font = `900 64px ${NUM_FONT}`;
        ctx.fillText(totalScore.toFixed(1), dataX + dataW - 140, scoreY + 72);
        ctx.fillStyle = "#ffffff";
        ctx.font = `700 22px ${NUM_FONT}`;
        ctx.fillText("pt", dataX + dataW - 110, scoreY + 70);

        drawRoundedRect(ctx, dataX + dataW - 96, scoreY + 14, 80, 68, 12);
        ctx.fillStyle = "rgba(0, 0, 0, 0.78)";
        ctx.fill();
        ctx.strokeStyle = isSS ? "#d4ff00" : elemColor;
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.textAlign = "center";
        ctx.fillStyle = isSS ? "#d4ff00" : "#ffffff";
        ctx.font = `900 38px ${NUM_FONT}`;
        ctx.fillText(totalRank.rank, dataX + dataW - 56, scoreY + 62);
        ctx.textAlign = "left";

        // 2) 中段：ステータス6タイル（左 506px）＋音動機＆セット効果（右 370px）＝ 合計幅 888px / 高さ 208px
        const midY = 138;
        const midH = 208;
        const statW = 506;
        const wX = dataX + statW + 12;
        const wW = dataW - statW - 12;

        drawRoundedRect(ctx, dataX, midY, statW, midH, 14);
        ctx.fillStyle = "rgba(18, 20, 27, 0.94)";
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
        ctx.lineWidth = 1.2;
        ctx.stroke();

        const quickStats: [string, string][] = [
          ["ATK", agent.stats.atk.toLocaleString()],
          ["HP", agent.stats.hp.toLocaleString()],
          ["CRIT", `${agent.stats.critRate.toFixed(1)}% / ${agent.stats.critDmg.toFixed(1)}%`],
          ["AP", String(agent.stats.anomalyProficiency)],
          ["IMPACT", String(agent.stats.impact)],
          ["DEF", agent.stats.def.toLocaleString()],
        ];
        const sTileW = (statW - 30) / 2;
        const sTileH = (midH - 32) / 3;
        quickStats.forEach(([k, v], idx) => {
          const col = idx % 2;
          const row = Math.floor(idx / 2);
          const sx = dataX + 10 + col * (sTileW + 10);
          const sy = midY + 10 + row * (sTileH + 6);
          const isHi = k === "CRIT" || k === "AP";

          drawRoundedRect(ctx, sx, sy, sTileW, sTileH, 9);
          ctx.fillStyle = "rgba(255, 255, 255, 0.055)";
          ctx.fill();

          drawZzzStatIcon(ctx, sx + 16, sy + 20, k, isHi ? "#d4ff00" : "#cbd5e1");
          ctx.fillStyle = "#cbd5e1";
          ctx.font = `700 13.5px ${NUM_FONT}`;
          ctx.fillText(k, sx + 28, sy + 24);

          ctx.fillStyle = isHi ? "#d4ff00" : "#ffffff";
          ctx.font = `800 20.5px ${NUM_FONT}`;
          ctx.fillText(v, sx + 12, sy + 50);
        });

        // 音動機パネル（上 132px）
        drawRoundedRect(ctx, wX, midY, wW, 132, 14);
        ctx.fillStyle = "rgba(18, 20, 27, 0.94)";
        ctx.fill();
        if (agent.weapon) {
          if (wImg) {
            ctx.save();
            drawRoundedRect(ctx, wX, midY, wW, 132, 14);
            ctx.clip();
            ctx.globalAlpha = 0.92;
            ctx.drawImage(wImg, wX - 4, midY + 2, 128, 128);
            const wFade = ctx.createLinearGradient(wX + 66, midY, wX + 132, midY);
            wFade.addColorStop(0, "rgba(18, 20, 27, 0)");
            wFade.addColorStop(1, "rgba(18, 20, 27, 0.96)");
            ctx.fillStyle = wFade;
            ctx.fillRect(wX + 66, midY, 72, 132);
            ctx.restore();
          }
          drawRoundedRect(ctx, wX, midY, wW, 132, 14);
          ctx.strokeStyle = "rgba(212, 255, 0, 0.42)";
          ctx.lineWidth = 1.2;
          ctx.stroke();

          drawRoundedRect(ctx, wX + 10, midY + 10, 36, 22, 6);
          ctx.fillStyle = "rgba(0,0,0,0.82)";
          ctx.fill();
          ctx.fillStyle = "#d4ff00";
          ctx.font = `800 12.5px ${NUM_FONT}`;
          ctx.textAlign = "center";
          ctx.fillText(`★${agent.weapon.star}`, wX + 28, midY + 25);
          ctx.textAlign = "left";

          const wTextX = wImg ? wX + 118 : wX + 18;
          ctx.fillStyle = "#d4ff00";
          ctx.font = `700 13px ${NUM_FONT}`;
          ctx.fillText(`音動機  •  Lv.${agent.weapon.level}`, wTextX, midY + 46);
          ctx.fillStyle = "#ffffff";
          ctx.font = `800 19px ${JP_FONT}`;
          ctx.fillText(agent.weapon.name.slice(0, 14), wTextX, midY + 80);
        } else {
          ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }

        // セット効果パネル（下 66px）
        const setY = midY + 142;
        const setH = midH - 142;
        drawRoundedRect(ctx, wX, setY, wW, setH, 12);
        ctx.fillStyle = "rgba(18, 20, 27, 0.94)";
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.fillStyle = "#d4ff00";
        ctx.font = `800 10.5px ${NUM_FONT}`;
        ctx.fillText("DISC SET BONUS", wX + 14, setY + 20);
        if (agent.setBonuses.length > 0) {
          ctx.fillStyle = "#4ade80";
          ctx.font = `800 16.5px ${JP_FONT}`;
          const sLine = agent.setBonuses.map((s) => `${s.name}(${s.count})`).join(" / ");
          ctx.fillText(sLine.slice(0, 21), wX + 14, setY + 48);
        } else {
          ctx.fillStyle = "#94a3b8";
          ctx.font = `600 13.5px ${JP_FONT}`;
          ctx.fillText("セット効果なし", wX + 14, setY + 48);
        }

        // 3) 下段：ドライバディスク6枚（右エリアと同じ幅 888px に 2列×3行 でギュッと整列！）
        const botY = 358;
        const gap = 10;
        const rw = (dataW - gap) / 2; // 439px
        const rh = 152;

        agent.discs.slice(0, 6).forEach((disc, idx) => {
          const col = idx % 2;
          const row = Math.floor(idx / 2);
          const rx = dataX + col * (rw + gap);
          const ry = botY + row * (rh + gap);
          const pScore = calcZzzDiscScore(disc, scoreBasis);
          const pRank = getZzzDiscRank(pScore);
          const pAccent =
            pRank.tone === "ss"
              ? "#d4ff00"
              : pRank.tone === "s"
                ? "#e879f9"
                : pRank.tone === "a"
                  ? "#38bdf8"
                  : "#9ca3af";
          const dImg = discImgs[idx];
          const headX = rx + 74;

          drawRoundedRect(ctx, rx, ry, rw, rh, 14);
          ctx.fillStyle = "rgba(18, 20, 27, 0.94)";
          ctx.fill();

          ctx.save();
          drawRoundedRect(ctx, rx, ry, rw, rh, 14);
          ctx.clip();
          ctx.globalAlpha = 0.84;
          if (dImg) {
            ctx.drawImage(dImg, rx - 8, ry - 10, 96, 96);
          } else {
            drawFallbackDisc(ctx, rx + 34, ry + 32, 40, pAccent);
          }
          const dFade = ctx.createRadialGradient(rx + 32, ry + 32, 16, rx + 32, ry + 32, 92);
          dFade.addColorStop(0, "rgba(18, 20, 27, 0)");
          dFade.addColorStop(1, "rgba(18, 20, 27, 0.96)");
          ctx.fillStyle = dFade;
          ctx.fillRect(rx, ry, 112, 100);
          ctx.restore();

          drawRoundedRect(ctx, rx, ry, rw, rh, 14);
          ctx.strokeStyle =
            pRank.tone === "ss"
              ? "rgba(212, 255, 0, 0.65)"
              : "rgba(255, 255, 255, 0.16)";
          ctx.lineWidth = 1.2;
          ctx.stroke();

          ctx.fillStyle = "#d4ff00";
          ctx.font = `800 13px ${NUM_FONT}`;
          ctx.fillText(disc.slotLabel, headX, ry + 24);

          drawRoundedRect(ctx, headX + 58, ry + 11, 34, 17, 5);
          ctx.fillStyle = "rgba(0,0,0,0.82)";
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.font = `800 11px ${NUM_FONT}`;
          ctx.textAlign = "center";
          ctx.fillText(`+${disc.level}`, headX + 75, ry + 23);
          ctx.textAlign = "left";

          drawRoundedRect(ctx, rx + rw - 100, ry + 10, 86, 28, 8);
          ctx.fillStyle = "rgba(0, 0, 0, 0.72)";
          ctx.fill();
          ctx.strokeStyle = pAccent;
          ctx.lineWidth = 1.4;
          ctx.stroke();
          ctx.textAlign = "center";
          ctx.fillStyle = pAccent;
          ctx.font = `900 15.5px ${NUM_FONT}`;
          ctx.fillText(`${pScore.toFixed(1)} ${pRank.rank}`, rx + rw - 57, ry + 30);
          ctx.textAlign = "left";

          ctx.fillStyle = "#ffffff";
          ctx.font = `800 16.5px ${JP_FONT}`;
          ctx.fillText(disc.mainStat.label.slice(0, 8), headX, ry + 49);
          ctx.textAlign = "right";
          ctx.fillStyle = "#d4ff00";
          ctx.font = `800 17.5px ${NUM_FONT}`;
          ctx.fillText(disc.mainStat.display, rx + rw - 16, ry + 49);
          ctx.textAlign = "left";

          disc.substats.slice(0, 4).forEach((sub, si) => {
            const sy = ry + 76 + si * 18.5;
            const ups = sub.rolls && sub.rolls > 1 ? sub.rolls - 1 : 0;
            ctx.fillStyle = ups > 0 ? "#ffffff" : "#cbd5e1";
            ctx.font = `${ups > 0 ? 700 : 600} 14.5px ${JP_FONT}`;
            ctx.fillText(sub.label, rx + 16, sy);
            if (ups > 0) {
              const lw = ctx.measureText(sub.label).width;
              drawRoundedRect(ctx, rx + 22 + lw, sy - 12, 26, 15, 4);
              ctx.fillStyle = ups >= 3 ? "#d4ff00" : "rgba(212, 255, 0, 0.2)";
              ctx.fill();
              ctx.fillStyle = ups >= 3 ? "#0b0c10" : "#d4ff00";
              ctx.font = `800 11px ${NUM_FONT}`;
              ctx.textAlign = "center";
              ctx.fillText(`+${ups}`, rx + 35 + lw, sy - 0.5);
              ctx.textAlign = "left";
            }
            ctx.textAlign = "right";
            ctx.fillStyle = ups >= 2 ? "#d4ff00" : "#ffffff";
            ctx.font = `800 16.5px ${NUM_FONT}`;
            ctx.fillText(sub.display, rx + rw - 16, sy);
            ctx.textAlign = "left";
          });

          drawRoundedRect(ctx, rx + 14, ry + rh - 9, rw - 28, 3.5, 2);
          ctx.fillStyle = "rgba(255,255,255,0.12)";
          ctx.fill();
          drawRoundedRect(ctx, rx + 14, ry + rh - 9, (rw - 28) * Math.min(1, Math.max(0.06, pScore / 45)), 3.5, 2);
          ctx.fillStyle = pAccent;
          ctx.fill();
        });
      }

      // 外枠装飾フレーム（二重線＋四隅フィグリー）
      drawOrnateZzzFrame(ctx, W, H, isSS, elemColor);

      setRendering(false);
    };

    render();
    return () => {
      cancelled = true;
    };
  }, [open, player, agent, scoreBasis, totalScore, hideUid, layout, previewRankMode]);

  if (!open || typeof document === "undefined") return null;

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = `zzz-build-${agent.name}-${layout}-${totalScore.toFixed(1)}pt.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  return createPortal(
    <div
      className="z-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="ZZZ ビルドカード"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="z-modal">
        <div className="z-modal__head">
          <h3 className="z-panel-title">✦ {agent.name} ビルドカード</h3>
          <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
            {showRankDebug && (
              <div className="z-rank-seg" role="tablist" aria-label="確認用ランク">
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
            <div className="z-rank-seg" role="tablist" aria-label="表示切替">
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
            <button type="button" className="z-btn z-btn--mini" onClick={onClose}>
              ✕
            </button>
          </div>
        </div>

        <canvas
          ref={canvasRef}
          className={`z-card-preview-canvas ${layout === "mobile" ? "is-mobile" : ""}`}
        />

        <div className="z-modal__actions">
          <label
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              fontSize: 12.5,
              color: "#d1d5db",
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
              className="z-btn z-btn--primary"
              onClick={handleDownload}
              disabled={rendering}
            >
              {rendering ? "生成中..." : "PNG画像を保存"}
            </button>
            <button type="button" className="z-btn" onClick={onClose}>
              閉じる
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
