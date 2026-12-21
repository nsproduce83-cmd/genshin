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

  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    const renderCard = async () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      setRendering(true);
      const W = 1200;
      const H = 675;
      canvas.width = W;
      canvas.height = H;

      const elemColor = HSR_ELEMENT_COLORS[character.element] || "#e4c378";
      const totalRank = getHsrTotalRank(totalScore);
      const basisLabel =
        HSR_SCORE_BASIS_OPTIONS.find((o) => o.id === scoreBasis)?.label ?? "";

      // 背景グラデーション（星穹宇宙＋属性グロー＋SS時はゴールドオーラ）
      const bg = ctx.createLinearGradient(0, 0, W, H);
      if (totalRank.tone === "ss") {
        bg.addColorStop(0, "#191308");
        bg.addColorStop(0.5, "#151a33");
        bg.addColorStop(1, "#0b0f22");
      } else {
        bg.addColorStop(0, "#0b1024");
        bg.addColorStop(0.55, "#131b38");
        bg.addColorStop(1, "#090d1c");
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      const glow = ctx.createRadialGradient(260, 320, 30, 260, 320, 440);
      glow.addColorStop(0, `${elemColor}55`);
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);

      // 立ち絵描画
      const portrait = await loadImg(character.portraitUrl || character.iconUrl);
      if (cancelled) return;
      if (portrait) {
        const scale = Math.max(540 / portrait.width, 640 / portrait.height);
        const dw = portrait.width * scale;
        const dh = portrait.height * scale;
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, 560, H);
        ctx.clip();
        ctx.drawImage(portrait, 230 - dw / 2, 340 - dh / 2, dw, dh);
        ctx.restore();

        // 右側へフェードマスク
        const mask = ctx.createLinearGradient(340, 0, 560, 0);
        mask.addColorStop(0, "rgba(11,16,36,0)");
        mask.addColorStop(1, "rgba(11,16,36,0.96)");
        ctx.fillStyle = mask;
        ctx.fillRect(340, 0, 220, H);
      }

      // 下部フェード
      const botMask = ctx.createLinearGradient(0, 460, 0, H);
      botMask.addColorStop(0, "rgba(10,14,30,0)");
      botMask.addColorStop(1, "rgba(10,14,30,0.92)");
      ctx.fillStyle = botMask;
      ctx.fillRect(0, 460, 560, H - 460);

      // 左上：キャラ名・運命・属性
      ctx.fillStyle = "#e4c378";
      ctx.font = "700 15px sans-serif";
      ctx.fillText(
        `HONKAI: STAR RAIL  •  ${character.elementLabel} / ${character.pathLabel}`,
        32,
        44
      );
      ctx.fillStyle = "#fffaf0";
      ctx.font = "800 42px sans-serif";
      ctx.fillText(character.name, 32, 94);
      ctx.fillStyle = "#cbd5e1";
      ctx.font = "700 18px sans-serif";
      ctx.fillText(
        `Lv.${character.level}   星魂 ${character.rank}凸   軌跡 ${character.skillLevels.join("/")}`,
        32,
        126
      );

      // 左下：光円錐＆主要ステータス
      if (character.lightCone) {
        const lcImg = await loadImg(character.lightCone.iconUrl);
        if (cancelled) return;
        drawRoundedRect(ctx, 28, 495, 420, 74, 14);
        ctx.fillStyle = "rgba(15, 22, 46, 0.88)";
        ctx.fill();
        ctx.strokeStyle = "rgba(228, 195, 120, 0.45)";
        ctx.lineWidth = 1.2;
        ctx.stroke();

        if (lcImg) {
          ctx.drawImage(lcImg, 40, 505, 54, 54);
        }
        ctx.fillStyle = "#e4c378";
        ctx.font = "700 12px sans-serif";
        ctx.fillText(
          `光円錐  Lv.${character.lightCone.level} / 重畳${character.lightCone.rank}`,
          106,
          524
        );
        ctx.fillStyle = "#fffaf0";
        ctx.font = "800 17px sans-serif";
        ctx.fillText(character.lightCone.name.slice(0, 18), 106, 550);
      }

      // プレイヤー＆UID
      ctx.fillStyle = "#9aa7c4";
      ctx.font = "600 14px sans-serif";
      ctx.fillText(
        `${player.nickname}${hideUid ? "" : `  |  UID: ${player.uid}`}`,
        32,
        604
      );
      ctx.fillStyle = "#e4c378";
      ctx.font = "700 13px sans-serif";
      ctx.fillText("lab.nsproduce.com/hsr", 32, 636);

      // 右上：トータルスコア＆ランク
      drawRoundedRect(ctx, 520, 26, 650, 114, 16);
      ctx.fillStyle = "rgba(18, 25, 50, 0.9)";
      ctx.fill();
      ctx.strokeStyle =
        totalRank.tone === "ss"
          ? "rgba(243, 220, 155, 0.85)"
          : "rgba(216, 180, 103, 0.42)";
      ctx.lineWidth = totalRank.tone === "ss" ? 2 : 1.2;
      ctx.stroke();

      ctx.fillStyle = "#e4c378";
      ctx.font = "700 13px sans-serif";
      ctx.fillText(`RELIC TOTAL SCORE (${basisLabel})`, 544, 56);

      ctx.fillStyle = "#fffaf0";
      ctx.font = "800 50px sans-serif";
      ctx.fillText(`${totalScore.toFixed(1)}`, 544, 116);
      ctx.fillStyle = "#e4c378";
      ctx.font = "700 20px sans-serif";
      ctx.fillText("pt", 700, 114);

      // ランクバッジ
      drawRoundedRect(ctx, 760, 62, 86, 54, 12);
      ctx.fillStyle = totalRank.tone === "ss" ? "#e4c378" : elemColor;
      ctx.fill();
      ctx.fillStyle = "#120d04";
      ctx.font = "800 28px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(totalRank.rank, 803, 99);
      ctx.textAlign = "left";

      // 右上サブステ要約（速度・会心・撃破）
      const quickStats = [
        ["HP", character.stats.hp.toLocaleString()],
        ["攻撃力", character.stats.atk.toLocaleString()],
        ["速度", character.stats.spd.toFixed(1)],
        ["会心率/ダメ", `${character.stats.critRate.toFixed(1)}% / ${character.stats.critDmg.toFixed(1)}%`],
        ["撃破特効", `${character.stats.breakEffect.toFixed(1)}%`],
      ];
      quickStats.forEach(([k, v], i) => {
        const y = 48 + i * 18;
        ctx.fillStyle = "#9aa7c4";
        ctx.font = "600 12px sans-serif";
        ctx.fillText(k, 872, y);
        ctx.fillStyle = "#fffaf0";
        ctx.font = "700 12.5px sans-serif";
        ctx.textAlign = "right";
        ctx.fillText(v, 1148, y);
        ctx.textAlign = "left";
      });

      // 右側：遺物6部位カード（2列×3行）
      const relicImgs = await Promise.all(
        character.relics.slice(0, 6).map((r) => loadImg(r.iconUrl))
      );
      if (cancelled) return;

      character.relics.slice(0, 6).forEach((relic, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const rx = 520 + col * 330;
        const ry = 156 + row * 164;
        const rw = 318;
        const rh = 152;
        const pScore = calcHsrRelicScore(relic, scoreBasis);
        const pRank = getHsrPieceRank(pScore);

        drawRoundedRect(ctx, rx, ry, rw, rh, 14);
        ctx.fillStyle = "rgba(15, 22, 46, 0.9)";
        ctx.fill();
        ctx.strokeStyle = "rgba(216, 180, 103, 0.3)";
        ctx.lineWidth = 1;
        ctx.stroke();

        const rImg = relicImgs[idx];
        if (rImg) {
          ctx.drawImage(rImg, rx + 10, ry + 10, 42, 42);
        }

        ctx.fillStyle = "#e4c378";
        ctx.font = "700 11.5px sans-serif";
        ctx.fillText(`${relic.slotLabel} +${relic.level}`, rx + 60, ry + 26);

        ctx.fillStyle = "#fffaf0";
        ctx.font = "800 14px sans-serif";
        ctx.fillText(
          `${relic.mainStat.label} ${relic.mainStat.display}`,
          rx + 60,
          ry + 47
        );

        // 部位スコア＆ランク
        ctx.textAlign = "right";
        ctx.fillStyle = pRank.tone === "ss" ? "#f3dc9b" : "#cbd5e1";
        ctx.font = "800 15px sans-serif";
        ctx.fillText(`${pScore.toFixed(1)} (${pRank.rank})`, rx + rw - 12, ry + 30);
        ctx.textAlign = "left";

        // サブステ
        relic.substats.slice(0, 4).forEach((sub, si) => {
          const sy = ry + 74 + si * 19;
          ctx.fillStyle = "#9aa7c4";
          ctx.font = "600 12px sans-serif";
          ctx.fillText(sub.label, rx + 14, sy);
          ctx.fillStyle = "#f4f1e8";
          ctx.font = "700 12.5px sans-serif";
          ctx.textAlign = "right";
          ctx.fillText(sub.display, rx + rw - 14, sy);
          ctx.textAlign = "left";
        });
      });

      // 外枠ゴールドライン
      drawRoundedRect(ctx, 8, 8, W - 16, H - 16, 18);
      ctx.strokeStyle =
        totalRank.tone === "ss"
          ? "rgba(243, 220, 155, 0.85)"
          : "rgba(216, 180, 103, 0.45)";
      ctx.lineWidth = 2;
      ctx.stroke();

      setRendering(false);
    };

    renderCard();
    return () => {
      cancelled = true;
    };
  }, [open, player, character, scoreBasis, totalScore, hideUid]);

  if (!open || typeof document === "undefined") return null;

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = `hsr-build-${character.name}-${totalScore.toFixed(1)}pt.png`;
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
            ✦ {character.name} ビルドカード（1200×675 PNG）
          </h3>
          <button type="button" className="h-btn h-btn--mini" onClick={onClose}>
            ✕ 閉じる
          </button>
        </div>

        <canvas ref={canvasRef} className="h-card-preview-canvas" />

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
