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
      const totalRank = getZzzTotalRank(totalScore);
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
          const sy = 516 + row * 46;
          ctx.fillStyle = "#9ca3af";
          ctx.font = `700 11px ${NUM_FONT}`;
          ctx.fillText(k, sx, sy);
          ctx.fillStyle = k === "CRIT" || k === "AP" ? "#d4ff00" : "#ffffff";
          ctx.font = `700 17px ${NUM_FONT}`;
          ctx.fillText(v, sx, sy + 21);
        });

        if (agent.weapon) {
          ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
          ctx.beginPath();
          ctx.moveTo(44, 602);
          ctx.lineTo(W - 44, 602);
          ctx.stroke();

          const wx = wImg ? 102 : 44;
          if (wImg) ctx.drawImage(wImg, 44, 610, 46, 46);
          ctx.fillStyle = "#d4ff00";
          ctx.font = `700 12px ${NUM_FONT}`;
          ctx.fillText(
            `W-ENGINE  •  Lv.${agent.weapon.level}  •  ★${agent.weapon.star}`,
            wx,
            628
          );
          ctx.fillStyle = "#ffffff";
          ctx.font = `700 16px ${JP_FONT}`;
          ctx.fillText(agent.weapon.name.slice(0, 24), wx, 651);
        }

        // ドライバディスク6枚（2列×3行）
        agent.discs.slice(0, 6).forEach((disc, idx) => {
          const col = idx % 2;
          const row = Math.floor(idx / 2);
          const rw = 342;
          const rh = 172;
          const rx = 26 + col * (rw + 14);
          const ry = 682 + row * (rh + 12);
          const pScore = calcZzzDiscScore(disc, scoreBasis);
          const pRank = getZzzDiscRank(pScore);
          const dImg = discImgs[idx];
          const headX = dImg ? rx + 62 : rx + 16;

          drawRoundedRect(ctx, rx, ry, rw, rh, 14);
          ctx.fillStyle = "rgba(18, 20, 27, 0.94)";
          ctx.fill();
          ctx.strokeStyle =
            pRank.tone === "ss"
              ? "rgba(212, 255, 0, 0.65)"
              : "rgba(255, 255, 255, 0.14)";
          ctx.lineWidth = 1;
          ctx.stroke();

          if (dImg) ctx.drawImage(dImg, rx + 12, ry + 12, 44, 44);

          ctx.fillStyle = "#d4ff00";
          ctx.font = `800 12.5px ${NUM_FONT}`;
          ctx.fillText(`${disc.slotLabel} +${disc.level}`, headX, ry + 28);

          ctx.textAlign = "right";
          ctx.fillStyle = pRank.tone === "ss" ? "#d4ff00" : "#e5e7eb";
          ctx.font = `800 15px ${NUM_FONT}`;
          ctx.fillText(`${pScore.toFixed(1)} ${pRank.rank}`, rx + rw - 14, ry + 28);
          ctx.textAlign = "left";

          ctx.fillStyle = "#ffffff";
          ctx.font = `700 14px ${JP_FONT}`;
          ctx.fillText(disc.mainStat.label.slice(0, 7), headX, ry + 52);
          ctx.textAlign = "right";
          ctx.fillStyle = "#d4ff00";
          ctx.font = `700 15px ${NUM_FONT}`;
          ctx.fillText(disc.mainStat.display, rx + rw - 14, ry + 52);
          ctx.textAlign = "left";

          ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
          ctx.beginPath();
          ctx.moveTo(rx + 14, ry + 66);
          ctx.lineTo(rx + rw - 14, ry + 66);
          ctx.stroke();

          disc.substats.slice(0, 4).forEach((sub, si) => {
            const sy = ry + 90 + si * 22;
            ctx.fillStyle = "#9ca3af";
            ctx.font = `600 13px ${JP_FONT}`;
            ctx.fillText(sub.label, rx + 16, sy);
            ctx.textAlign = "right";
            ctx.fillStyle = "#f8fafc";
            ctx.font = `700 14.5px ${NUM_FONT}`;
            ctx.fillText(sub.display, rx + rw - 16, sy);
            ctx.textAlign = "left";
          });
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

        if (agent.weapon) {
          drawRoundedRect(ctx, 28, 502, 434, 72, 12);
          ctx.fillStyle = "rgba(18, 20, 27, 0.92)";
          ctx.fill();
          ctx.strokeStyle = "rgba(212, 255, 0, 0.45)";
          ctx.lineWidth = 1.2;
          ctx.stroke();

          const wTextX = wImg ? 106 : 46;
          if (wImg) ctx.drawImage(wImg, 40, 510, 56, 56);
          ctx.fillStyle = "#d4ff00";
          ctx.font = `700 11.5px ${NUM_FONT}`;
          ctx.fillText(
            `W-ENGINE  •  Lv.${agent.weapon.level}  •  ★${agent.weapon.star}`,
            wTextX,
            528
          );
          ctx.fillStyle = "#ffffff";
          ctx.font = `700 17px ${JP_FONT}`;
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
          const sx = 876 + col * 146;
          const sy = 48 + row * 34;
          ctx.fillStyle = "#9ca3af";
          ctx.font = `700 10.5px ${NUM_FONT}`;
          ctx.fillText(k, sx, sy);
          ctx.fillStyle = k === "CRIT" || k === "AP" ? "#d4ff00" : "#ffffff";
          ctx.font = `700 14.5px ${NUM_FONT}`;
          ctx.fillText(v, sx, sy + 17);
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
          const dImg = discImgs[idx];
          const headX = dImg ? rx + 58 : rx + 14;

          drawRoundedRect(ctx, rx, ry, rw, rh, 12);
          ctx.fillStyle = "rgba(18, 20, 27, 0.94)";
          ctx.fill();
          ctx.strokeStyle =
            pRank.tone === "ss"
              ? "rgba(212, 255, 0, 0.65)"
              : "rgba(255, 255, 255, 0.14)";
          ctx.lineWidth = 1;
          ctx.stroke();

          if (dImg) ctx.drawImage(dImg, rx + 12, ry + 12, 40, 40);

          ctx.fillStyle = "#d4ff00";
          ctx.font = `800 12px ${NUM_FONT}`;
          ctx.fillText(`${disc.slotLabel}  +${disc.level}`, headX, ry + 26);

          ctx.textAlign = "right";
          ctx.fillStyle = pRank.tone === "ss" ? "#d4ff00" : "#e5e7eb";
          ctx.font = `800 14px ${NUM_FONT}`;
          ctx.fillText(`${pScore.toFixed(1)} ${pRank.rank}`, rx + rw - 14, ry + 26);
          ctx.textAlign = "left";

          ctx.fillStyle = "#ffffff";
          ctx.font = `700 13.5px ${JP_FONT}`;
          ctx.fillText(disc.mainStat.label.slice(0, 7), headX, ry + 50);
          ctx.textAlign = "right";
          ctx.fillStyle = "#d4ff00";
          ctx.font = `700 14px ${NUM_FONT}`;
          ctx.fillText(disc.mainStat.display, rx + rw - 14, ry + 50);
          ctx.textAlign = "left";

          ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
          ctx.beginPath();
          ctx.moveTo(rx + 14, ry + 62);
          ctx.lineTo(rx + rw - 14, ry + 62);
          ctx.stroke();

          disc.substats.slice(0, 4).forEach((sub, si) => {
            const sy = ry + 82 + si * 19;
            ctx.fillStyle = "#9ca3af";
            ctx.font = `600 11.5px ${JP_FONT}`;
            ctx.fillText(sub.label, rx + 14, sy);
            ctx.textAlign = "right";
            ctx.fillStyle = "#f8fafc";
            ctx.font = `700 13px ${NUM_FONT}`;
            ctx.fillText(sub.display, rx + rw - 14, sy);
            ctx.textAlign = "left";
          });
        });
      }

      drawRoundedRect(ctx, 8, 8, W - 16, H - 16, 16);
      ctx.strokeStyle = isSS ? "rgba(212, 255, 0, 0.85)" : "rgba(212, 255, 0, 0.36)";
      ctx.lineWidth = 2;
      ctx.stroke();

      setRendering(false);
    };

    render();
    return () => {
      cancelled = true;
    };
  }, [open, player, agent, scoreBasis, totalScore, hideUid, layout]);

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
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <div className="z-rank-seg" role="tablist" aria-label="カードサイズ切替">
              <button
                type="button"
                className={layout === "pc" ? "is-active" : ""}
                onClick={() => setLayout("pc")}
              >
                PC版 (横)
              </button>
              <button
                type="button"
                className={layout === "mobile" ? "is-active" : ""}
                onClick={() => setLayout("mobile")}
              >
                モバイル版 (縦)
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
