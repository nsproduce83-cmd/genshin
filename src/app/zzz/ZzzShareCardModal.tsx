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
      const W = isMobile ? 750 : 1200;
      const H = isMobile ? 1280 : 675;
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
      bg.addColorStop(0.55, "#14161e");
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
        // モバイル版（縦長 750×1280）
        // =====================================================
        const heroH = 420;
        const glow = ctx.createRadialGradient(W / 2, 200, 30, W / 2, 200, 340);
        glow.addColorStop(0, `${elemColor}48`);
        glow.addColorStop(1, "rgba(11, 12, 16, 0)");
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, W, heroH + 60);

        if (portrait) {
          // ZZZの立ち絵は全身縦長のため、顔（上部）が切れないよう上寄せ＆横幅基準で配置
          const scale = Math.max(
            (W * 0.95) / portrait.width,
            (heroH * 1.12) / portrait.height
          );
          const dw = portrait.width * scale;
          const dh = portrait.height * scale;
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, 0, W, heroH);
          ctx.clip();
          // 頭頂〜顔が上部タイトルのすぐ下（中央〜やや右寄り）に収まるよう上寄せ配置
          ctx.drawImage(portrait, W * 0.56 - dw / 2, 16, dw, dh);
          ctx.restore();

          const botFade = ctx.createLinearGradient(0, 240, 0, heroH);
          botFade.addColorStop(0, "rgba(11, 12, 16, 0)");
          botFade.addColorStop(0.65, "rgba(11, 12, 16, 0.75)");
          botFade.addColorStop(1, "rgba(11, 12, 16, 1)");
          ctx.fillStyle = botFade;
          ctx.fillRect(0, 240, W, heroH - 240);
        } else {
          ctx.save();
          ctx.strokeStyle = `${elemColor}66`;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(W / 2, 210, 110, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = `${elemColor}22`;
          ctx.fill();
          ctx.fillStyle = elemColor;
          ctx.font = `800 84px ${JP_FONT}`;
          ctx.textAlign = "center";
          ctx.fillText(agent.name.slice(0, 1), W / 2, 240);
          ctx.textAlign = "left";
          ctx.restore();
        }

        const topFade = ctx.createLinearGradient(0, 0, 0, 96);
        topFade.addColorStop(0, "rgba(11, 12, 16, 0.78)");
        topFade.addColorStop(1, "rgba(11, 12, 16, 0)");
        ctx.fillStyle = topFade;
        ctx.fillRect(0, 0, W, 96);

        ctx.fillStyle = "#d4ff00";
        ctx.fillRect(28, 28, 5, 64);
        ctx.fillStyle = "#d4ff00";
        ctx.font = `700 13px ${NUM_FONT}`;
        ctx.fillText(
          `ZENLESS ZONE ZERO  /  ${agent.elementLabel} • ${agent.specialtyLabel}`,
          44,
          44
        );
        ctx.fillStyle = "#ffffff";
        ctx.font = `800 38px ${JP_FONT}`;
        ctx.fillText(agent.name, 44, 88);
        ctx.fillStyle = "#d1d5db";
        ctx.font = `700 15px ${NUM_FONT}`;
        ctx.fillText(
          `Lv.${agent.level}   M${agent.mindscape}   CORE ${["-", "A", "B", "C", "D", "E", "F"][agent.coreLevel] ?? "F"}`,
          44,
          118
        );

        // スコアカード
        drawRoundedRect(ctx, 26, 340, W - 52, 134, 14);
        ctx.fillStyle = "rgba(18, 20, 27, 0.95)";
        ctx.fill();
        ctx.strokeStyle = isSS ? "rgba(212, 255, 0, 0.85)" : "rgba(212, 255, 0, 0.42)";
        ctx.lineWidth = isSS ? 2 : 1.2;
        ctx.stroke();

        ctx.fillStyle = "#d4ff00";
        ctx.font = `700 12px ${NUM_FONT}`;
        ctx.fillText(`DRIVE DISC SCORE (${basisLabel})`, 46, 368);

        ctx.fillStyle = "#d4ff00";
        ctx.font = `800 62px ${NUM_FONT}`;
        const sTxt = totalScore.toFixed(1);
        ctx.fillText(sTxt, 46, 444);
        const sW = ctx.measureText(sTxt).width;
        ctx.fillStyle = "#ffffff";
        ctx.font = `700 22px ${NUM_FONT}`;
        ctx.fillText("pt", 54 + sW, 442);

        drawRoundedRect(ctx, W - 134, 378, 88, 66, 12);
        ctx.fillStyle = isSS ? "#d4ff00" : elemColor;
        ctx.fill();
        ctx.fillStyle = "#0b0c10";
        ctx.font = `800 32px ${NUM_FONT}`;
        ctx.textAlign = "center";
        ctx.fillText(totalRank.rank, W - 90, 422);
        ctx.textAlign = "left";

        // ステータス＆音動機
        drawRoundedRect(ctx, 26, 488, W - 52, 178, 14);
        ctx.fillStyle = "rgba(16, 18, 25, 0.94)";
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
        ctx.lineWidth = 1;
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
          const sx = 46 + col * 224;
          const sy = 516 + row * 48;
          const isHi = k === "CRIT" || k === "AP";
          drawZzzStatIcon(ctx, sx + 5, sy - 4, k, isHi ? "#d4ff00" : "#cbd5e1");
          ctx.fillStyle = "#cbd5e1";
          ctx.font = `700 12px ${NUM_FONT}`;
          ctx.fillText(k, sx + 16, sy);
          ctx.fillStyle = isHi ? "#d4ff00" : "#ffffff";
          ctx.font = `800 18.5px ${NUM_FONT}`;
          ctx.fillText(v, sx, sy + 23);
        });

        if (agent.weapon) {
          ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
          ctx.beginPath();
          ctx.moveTo(44, 602);
          ctx.lineTo(W - 44, 602);
          ctx.stroke();

          if (wImg) {
            ctx.save();
            drawRoundedRect(ctx, 26, 602, W - 52, 64, 14);
            ctx.clip();
            ctx.globalAlpha = 0.88;
            ctx.drawImage(wImg, 30, 594, 86, 86);
            const wFade = ctx.createLinearGradient(74, 602, 134, 602);
            wFade.addColorStop(0, "rgba(16, 18, 25, 0)");
            wFade.addColorStop(1, "rgba(16, 18, 25, 0.96)");
            ctx.fillStyle = wFade;
            ctx.fillRect(74, 602, 62, 64);
            ctx.restore();
          }
          const wx = wImg ? 116 : 44;
          ctx.fillStyle = "#d4ff00";
          ctx.font = `700 12px ${NUM_FONT}`;
          ctx.fillText(
            `音動機  •  Lv.${agent.weapon.level}  •  ★${agent.weapon.star}`,
            wx,
            628
          );
          ctx.fillStyle = "#ffffff";
          ctx.font = `800 16.5px ${JP_FONT}`;
          ctx.fillText(agent.weapon.name.slice(0, 24), wx, 652);
        }

        // ドライバディスク6枚（背景埋め込みアート＋進捗ゲージバー付き・2列×3行）
        agent.discs.slice(0, 6).forEach((disc, idx) => {
          const col = idx % 2;
          const row = Math.floor(idx / 2);
          const rw = 342;
          const rh = 172;
          const rx = 26 + col * (rw + 14);
          const ry = 682 + row * (rh + 12);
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
          const headX = rx + 70;

          drawRoundedRect(ctx, rx, ry, rw, rh, 14);
          ctx.fillStyle = "rgba(18, 20, 27, 0.94)";
          ctx.fill();

          ctx.save();
          drawRoundedRect(ctx, rx, ry, rw, rh, 14);
          ctx.clip();
          ctx.globalAlpha = 0.82;
          if (dImg) {
            ctx.drawImage(dImg, rx - 8, ry - 10, 94, 94);
          } else {
            drawFallbackDisc(ctx, rx + 36, ry + 34, 40, pAccent);
          }
          const dFade = ctx.createRadialGradient(rx + 32, ry + 32, 16, rx + 32, ry + 32, 90);
          dFade.addColorStop(0, "rgba(18, 20, 27, 0)");
          dFade.addColorStop(1, "rgba(18, 20, 27, 0.96)");
          ctx.fillStyle = dFade;
          ctx.fillRect(rx, ry, 108, 98);
          ctx.restore();

          drawRoundedRect(ctx, rx, ry, rw, rh, 14);
          ctx.strokeStyle =
            pRank.tone === "ss"
              ? "rgba(212, 255, 0, 0.65)"
              : "rgba(255, 255, 255, 0.14)";
          ctx.lineWidth = 1;
          ctx.stroke();

          ctx.fillStyle = "#d4ff00";
          ctx.font = `800 12.5px ${NUM_FONT}`;
          ctx.fillText(disc.slotLabel, headX, ry + 26);

          drawRoundedRect(ctx, headX + 44, ry + 13, 32, 16, 4);
          ctx.fillStyle = "rgba(0,0,0,0.82)";
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.font = `800 10.5px ${NUM_FONT}`;
          ctx.textAlign = "center";
          ctx.fillText(`+${disc.level}`, headX + 60, ry + 25);
          ctx.textAlign = "left";

          ctx.textAlign = "right";
          ctx.fillStyle = pAccent;
          ctx.font = `900 16px ${NUM_FONT}`;
          ctx.fillText(`${pScore.toFixed(1)} ${pRank.rank}`, rx + rw - 14, ry + 28);
          ctx.textAlign = "left";

          ctx.fillStyle = "#ffffff";
          ctx.font = `800 15px ${JP_FONT}`;
          ctx.fillText(disc.mainStat.label.slice(0, 7), headX, ry + 51);
          ctx.textAlign = "right";
          ctx.fillStyle = "#d4ff00";
          ctx.font = `800 16px ${NUM_FONT}`;
          ctx.fillText(disc.mainStat.display, rx + rw - 14, ry + 51);
          ctx.textAlign = "left";

          disc.substats.slice(0, 4).forEach((sub, si) => {
            const sy = ry + 84 + si * 20;
            const ups = sub.rolls && sub.rolls > 1 ? sub.rolls - 1 : 0;
            ctx.fillStyle = ups > 0 ? "#ffffff" : "#cbd5e1";
            ctx.font = `${ups > 0 ? 700 : 600} 13px ${JP_FONT}`;
            ctx.fillText(sub.label, rx + 16, sy);
            if (ups > 0) {
              const lw = ctx.measureText(sub.label).width;
              drawRoundedRect(ctx, rx + 21 + lw, sy - 11, 24, 14, 4);
              ctx.fillStyle = ups >= 3 ? "#d4ff00" : "rgba(212, 255, 0, 0.2)";
              ctx.fill();
              ctx.fillStyle = ups >= 3 ? "#0b0c10" : "#d4ff00";
              ctx.font = `800 10px ${NUM_FONT}`;
              ctx.textAlign = "center";
              ctx.fillText(`+${ups}`, rx + 33 + lw, sy - 0.5);
              ctx.textAlign = "left";
            }
            ctx.textAlign = "right";
            ctx.fillStyle = ups >= 2 ? "#d4ff00" : "#ffffff";
            ctx.font = `800 14.5px ${NUM_FONT}`;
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

        ctx.fillStyle = "#9ca3af";
        ctx.font = `600 13.5px ${JP_FONT}`;
        ctx.fillText(
          `${player.nickname}${hideUid ? "" : `  |  UID ${player.uid}`}`,
          28,
          H - 26
        );
        ctx.textAlign = "right";
        ctx.fillStyle = "#d4ff00";
        ctx.font = `700 13.5px ${NUM_FONT}`;
        ctx.fillText("lab.nsproduce.com/zzz", W - 28, H - 26);
        ctx.textAlign = "left";
      } else {
        // =====================================================
        // PC版（横長 1200×675）
        // =====================================================
        ctx.save();
        ctx.strokeStyle = "rgba(212, 255, 0, 0.06)";
        ctx.lineWidth = 1;
        for (let x = 520; x < W; x += 36) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x - 120, H);
          ctx.stroke();
        }
        ctx.restore();

        const glow = ctx.createRadialGradient(255, 320, 30, 255, 320, 400);
        glow.addColorStop(0, `${elemColor}45`);
        glow.addColorStop(1, "rgba(11, 12, 16, 0)");
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, 620, H);

        if (portrait) {
          const scale = Math.max(500 / portrait.width, 610 / portrait.height);
          const dw = portrait.width * scale;
          const dh = portrait.height * scale;
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, 0, 550, H);
          ctx.clip();
          ctx.drawImage(portrait, 250 - dw / 2, 340 - dh / 2, dw, dh);
          ctx.restore();

          const rightFade = ctx.createLinearGradient(290, 0, 550, 0);
          rightFade.addColorStop(0, "rgba(11, 12, 16, 0)");
          rightFade.addColorStop(0.65, "rgba(11, 12, 16, 0.72)");
          rightFade.addColorStop(1, "rgba(11, 12, 16, 1)");
          ctx.fillStyle = rightFade;
          ctx.fillRect(290, 0, 265, H);
        } else {
          ctx.save();
          ctx.strokeStyle = `${elemColor}66`;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(245, 320, 125, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = `${elemColor}22`;
          ctx.fill();
          ctx.fillStyle = elemColor;
          ctx.font = `800 88px ${JP_FONT}`;
          ctx.textAlign = "center";
          ctx.fillText(agent.name.slice(0, 1), 245, 352);
          ctx.textAlign = "left";
          ctx.restore();
        }

        const topMask = ctx.createLinearGradient(0, 0, 0, 165);
        topMask.addColorStop(0, "rgba(11, 12, 16, 0.92)");
        topMask.addColorStop(1, "rgba(11, 12, 16, 0)");
        ctx.fillStyle = topMask;
        ctx.fillRect(0, 0, 550, 165);

        const botMask = ctx.createLinearGradient(0, 440, 0, H);
        botMask.addColorStop(0, "rgba(11, 12, 16, 0)");
        botMask.addColorStop(1, "rgba(11, 12, 16, 0.98)");
        ctx.fillStyle = botMask;
        ctx.fillRect(0, 440, 550, H - 440);

        ctx.fillStyle = "#d4ff00";
        ctx.fillRect(30, 30, 5, 82);
        ctx.fillStyle = "#d4ff00";
        ctx.font = `700 12.5px ${NUM_FONT}`;
        ctx.fillText(
          `ZENLESS ZONE ZERO  /  ${agent.elementLabel} • ${agent.specialtyLabel}`,
          46,
          44
        );
        ctx.fillStyle = "#ffffff";
        ctx.font = `800 40px ${JP_FONT}`;
        ctx.fillText(agent.name, 44, 92);
        ctx.fillStyle = "#d1d5db";
        ctx.font = `700 14px ${NUM_FONT}`;
        ctx.fillText(
          `Lv.${agent.level}   M${agent.mindscape}   CORE ${["-", "A", "B", "C", "D", "E", "F"][agent.coreLevel] ?? "F"}`,
          46,
          124
        );

        // 心象映画（M0〜M6）丸メダリオン6連（キャラ右側にゆるやかな弧配置）
        const mindArcX = [456, 464, 466, 464, 458, 448];
        for (let i = 0; i < 6; i++) {
          const unlocked = i < agent.mindscape;
          const cx = mindArcX[i];
          const cy = 148 + i * 50;
          drawZzzMedallion(
            ctx,
            cx,
            cy,
            18,
            unlocked ? "rgba(18, 22, 28, 0.92)" : "rgba(10, 12, 16, 0.72)",
            unlocked ? "#d4ff00" : "rgba(255,255,255,0.22)",
            unlocked
          );
          if (unlocked) {
            drawZzzStar(ctx, cx, cy, 8.5, "#d4ff00");
          } else {
            drawZzzLock(ctx, cx, cy, "rgba(255,255,255,0.62)");
          }
        }

        // 音動機パネル（枠に背景埋め込み＋★バッジ）
        if (agent.weapon) {
          drawRoundedRect(ctx, 28, 496, 444, 84, 14);
          ctx.fillStyle = "rgba(18, 20, 27, 0.92)";
          ctx.fill();
          if (wImg) {
            ctx.save();
            drawRoundedRect(ctx, 28, 496, 444, 84, 14);
            ctx.clip();
            ctx.globalAlpha = 0.92;
            ctx.drawImage(wImg, 24, 486, 104, 104);
            const wFade = ctx.createLinearGradient(84, 496, 146, 496);
            wFade.addColorStop(0, "rgba(18, 20, 27, 0)");
            wFade.addColorStop(1, "rgba(18, 20, 27, 0.95)");
            ctx.fillStyle = wFade;
            ctx.fillRect(84, 496, 66, 84);
            ctx.restore();
          }
          drawRoundedRect(ctx, 28, 496, 444, 84, 14);
          ctx.strokeStyle = "rgba(212, 255, 0, 0.45)";
          ctx.lineWidth = 1.2;
          ctx.stroke();

          drawRoundedRect(ctx, 38, 505, 32, 20, 5);
          ctx.fillStyle = "rgba(0,0,0,0.82)";
          ctx.fill();
          ctx.fillStyle = "#d4ff00";
          ctx.font = `800 11px ${NUM_FONT}`;
          ctx.textAlign = "center";
          ctx.fillText(`★${agent.weapon.star}`, 54, 519);
          ctx.textAlign = "left";

          const wTextX = wImg ? 128 : 46;
          ctx.fillStyle = "#d4ff00";
          ctx.font = `700 12px ${NUM_FONT}`;
          ctx.fillText(`音動機  •  Lv.${agent.weapon.level}`, wTextX, 526);
          ctx.fillStyle = "#ffffff";
          ctx.font = `800 18px ${JP_FONT}`;
          ctx.fillText(agent.weapon.name.slice(0, 18), wTextX, 556);
        }

        ctx.fillStyle = "#9ca3af";
        ctx.font = `600 13px ${JP_FONT}`;
        ctx.fillText(
          `${player.nickname}${hideUid ? "" : `  |  UID ${player.uid}`}`,
          32,
          608
        );
        ctx.fillStyle = "#d4ff00";
        ctx.font = `700 12.5px ${NUM_FONT}`;
        ctx.fillText("NSPRODUCE LAB  •  lab.nsproduce.com/zzz", 32, 636);

        drawRoundedRect(ctx, 512, 24, 660, 126, 14);
        ctx.fillStyle = "rgba(20, 22, 29, 0.95)";
        ctx.fill();
        ctx.strokeStyle = isSS ? "rgba(212, 255, 0, 0.85)" : "rgba(212, 255, 0, 0.36)";
        ctx.lineWidth = isSS ? 2 : 1.2;
        ctx.stroke();

        ctx.fillStyle = "#d4ff00";
        ctx.font = `700 11.5px ${NUM_FONT}`;
        ctx.fillText("DRIVE DISC SCORE", 534, 48);
        ctx.fillStyle = "#9ca3af";
        ctx.font = `600 11px ${JP_FONT}`;
        ctx.fillText(`(${basisLabel})`, 656, 48);

        ctx.fillStyle = "#d4ff00";
        ctx.font = `800 60px ${NUM_FONT}`;
        const scoreText = totalScore.toFixed(1);
        ctx.fillText(scoreText, 532, 116);
        const scoreW = ctx.measureText(scoreText).width;
        ctx.fillStyle = "#ffffff";
        ctx.font = `700 20px ${NUM_FONT}`;
        ctx.fillText("pt", 538 + scoreW, 114);

        drawRoundedRect(ctx, 764, 58, 82, 58, 10);
        ctx.fillStyle = isSS ? "#d4ff00" : elemColor;
        ctx.fill();
        ctx.fillStyle = "#0b0c10";
        ctx.font = `800 28px ${NUM_FONT}`;
        ctx.textAlign = "center";
        ctx.fillText(totalRank.rank, 805, 98);
        ctx.textAlign = "left";

        const quickStats: [string, string][] = [
          ["ATK", agent.stats.atk.toLocaleString()],
          ["HP", agent.stats.hp.toLocaleString()],
          ["CRIT", `${agent.stats.critRate.toFixed(1)}% / ${agent.stats.critDmg.toFixed(1)}%`],
          ["AP", String(agent.stats.anomalyProficiency)],
          ["IMPACT", String(agent.stats.impact)],
          ["DEF", agent.stats.def.toLocaleString()],
        ];
        quickStats.forEach(([k, v], idx) => {
          const col = idx % 2;
          const row = Math.floor(idx / 2);
          const sx = 874 + col * 148;
          const sy = 46 + row * 36;
          const isHi = k === "CRIT" || k === "AP";
          drawZzzStatIcon(ctx, sx + 5, sy - 4, k, isHi ? "#d4ff00" : "#cbd5e1");
          ctx.fillStyle = "#cbd5e1";
          ctx.font = `700 11.5px ${NUM_FONT}`;
          ctx.fillText(k, sx + 15, sy);
          ctx.fillStyle = isHi ? "#d4ff00" : "#ffffff";
          ctx.font = `800 16.5px ${NUM_FONT}`;
          ctx.fillText(v, sx, sy + 19);
        });

        agent.discs.slice(0, 6).forEach((disc, idx) => {
          const col = idx % 2;
          const row = Math.floor(idx / 2);
          const rx = 512 + col * 336;
          const ry = 166 + row * 162;
          const rw = 324;
          const rh = 150;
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
          const headX = rx + 68;

          drawRoundedRect(ctx, rx, ry, rw, rh, 12);
          ctx.fillStyle = "rgba(18, 20, 27, 0.94)";
          ctx.fill();

          ctx.save();
          drawRoundedRect(ctx, rx, ry, rw, rh, 12);
          ctx.clip();
          ctx.globalAlpha = 0.84;
          if (dImg) {
            ctx.drawImage(dImg, rx - 8, ry - 10, 90, 90);
          } else {
            drawFallbackDisc(ctx, rx + 34, ry + 32, 38, pAccent);
          }
          const dFade = ctx.createRadialGradient(rx + 30, ry + 30, 14, rx + 30, ry + 30, 86);
          dFade.addColorStop(0, "rgba(18, 20, 27, 0)");
          dFade.addColorStop(1, "rgba(18, 20, 27, 0.96)");
          ctx.fillStyle = dFade;
          ctx.fillRect(rx, ry, 106, 94);
          ctx.restore();

          drawRoundedRect(ctx, rx, ry, rw, rh, 12);
          ctx.strokeStyle =
            pRank.tone === "ss"
              ? "rgba(212, 255, 0, 0.65)"
              : "rgba(255, 255, 255, 0.14)";
          ctx.lineWidth = 1;
          ctx.stroke();

          ctx.fillStyle = "#d4ff00";
          ctx.font = `800 12px ${NUM_FONT}`;
          ctx.fillText(disc.slotLabel, headX, ry + 25);

          drawRoundedRect(ctx, headX + 42, ry + 13, 30, 15, 4);
          ctx.fillStyle = "rgba(0,0,0,0.82)";
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.font = `800 10px ${NUM_FONT}`;
          ctx.textAlign = "center";
          ctx.fillText(`+${disc.level}`, headX + 57, ry + 24);
          ctx.textAlign = "left";

          drawRoundedRect(ctx, rx + rw - 88, ry + 12, 76, 24, 7);
          ctx.fillStyle = "rgba(0, 0, 0, 0.65)";
          ctx.fill();
          ctx.strokeStyle = pAccent;
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.textAlign = "center";
          ctx.fillStyle = pAccent;
          ctx.font = `800 13.5px ${NUM_FONT}`;
          ctx.fillText(`${pScore.toFixed(1)} ${pRank.rank}`, rx + rw - 50, ry + 29);
          ctx.textAlign = "left";

          ctx.fillStyle = "#ffffff";
          ctx.font = `800 14.5px ${JP_FONT}`;
          ctx.fillText(disc.mainStat.label.slice(0, 7), headX, ry + 49);
          ctx.textAlign = "right";
          ctx.fillStyle = "#d4ff00";
          ctx.font = `800 15px ${NUM_FONT}`;
          ctx.fillText(disc.mainStat.display, rx + rw - 14, ry + 49);
          ctx.textAlign = "left";

          disc.substats.slice(0, 4).forEach((sub, si) => {
            const sy = ry + 78 + si * 18;
            const ups = sub.rolls && sub.rolls > 1 ? sub.rolls - 1 : 0;
            ctx.fillStyle = ups > 0 ? "#ffffff" : "#cbd5e1";
            ctx.font = `${ups > 0 ? 700 : 600} 13px ${JP_FONT}`;
            ctx.fillText(sub.label, rx + 14, sy);
            if (ups > 0) {
              const lw = ctx.measureText(sub.label).width;
              drawRoundedRect(ctx, rx + 19 + lw, sy - 11, 24, 14, 4);
              ctx.fillStyle = ups >= 3 ? "#d4ff00" : "rgba(212, 255, 0, 0.2)";
              ctx.fill();
              ctx.fillStyle = ups >= 3 ? "#0b0c10" : "#d4ff00";
              ctx.font = `800 10px ${NUM_FONT}`;
              ctx.textAlign = "center";
              ctx.fillText(`+${ups}`, rx + 31 + lw, sy - 0.5);
              ctx.textAlign = "left";
            }
            ctx.textAlign = "right";
            ctx.fillStyle = ups >= 2 ? "#d4ff00" : "#ffffff";
            ctx.font = `800 14.5px ${NUM_FONT}`;
            ctx.fillText(sub.display, rx + rw - 14, sy);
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
