"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  HSR_ELEMENT_COLORS,
  calcHsrRelicScore,
  getHsrTotalRank,
  inferHsrPreset,
} from "@/libs/hsr/calculator";
import type { HsrCharacter, HsrPlayerResponse } from "@/libs/hsr/types";

type Props = {
  open: boolean;
  onClose: () => void;
  player: HsrPlayerResponse;
  members: HsrCharacter[];
  memberScores?: number[];
};

type CardLayout = "pc" | "mobile";

const NUM_FONT = '"Inter", "Noto Sans JP", sans-serif';
const JP_FONT = '"Noto Sans JP", "Hiragino Kaku Gothic ProN", sans-serif';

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

export default function HsrPartyCardModal({
  open,
  onClose,
  player,
  members,
  memberScores,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [title, setTitle] = useState("STAR RAIL PARTY");
  const [hideUid, setHideUid] = useState(false);
  const [rendering, setRendering] = useState(false);
  const [layout, setLayout] = useState<CardLayout>(() =>
    typeof window !== "undefined" && window.innerWidth <= 768 ? "mobile" : "pc"
  );

  useEffect(() => {
    if (!open || members.length === 0) return;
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
      const W = isMobile ? 820 : 1200;
      const H = isMobile ? 1420 : 675;
      const topH = isMobile ? 142 : 94;
      const botH = isMobile ? 58 : 52;
      const panelH = H - topH - botH;
      canvas.width = W;
      canvas.height = H;

      const baseGrad = ctx.createLinearGradient(0, 0, W, H);
      baseGrad.addColorStop(0, "#090d1f");
      baseGrad.addColorStop(0.5, "#101734");
      baseGrad.addColorStop(1, "#070b1a");
      ctx.fillStyle = baseGrad;
      ctx.fillRect(0, 0, W, H);

      // 星穹列車風の淡い軌道リング背景
      ctx.save();
      ctx.strokeStyle = "rgba(228, 195, 120, 0.08)";
      ctx.lineWidth = 1.2;
      for (let r = 180; r <= 520; r += 90) {
        ctx.beginPath();
        ctx.arc(W * 0.85, topH + 120, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      const count = Math.min(4, members.length);
      const portraits = await Promise.all(
        members.slice(0, count).map((m) => loadImg(m.portraitUrl || m.iconUrl))
      );
      if (cancelled) return;

      if (isMobile) {
        // =====================================================
        // モバイル版（820×1420）：星穹列車プレミアム・フローティング4カード構成
        // =====================================================
        const cardGap = 16;
        const padX = 28;
        const cardW = W - padX * 2;
        const cardH = Math.floor((panelH - 28 - cardGap * (count - 1)) / count);

        members.slice(0, count).forEach((m, i) => {
          const elemColor = HSR_ELEMENT_COLORS[m.element] || "#e4c378";
          const y0 = topH + 14 + i * (cardH + cardGap);
          const preset = inferHsrPreset(m);
          const charScore =
            memberScores && typeof memberScores[i] === "number"
              ? memberScores[i]
              : m.relics.reduce(
                  (acc, r) => acc + calcHsrRelicScore(r, preset.scoreBasis),
                  0
                );
          const cRank = getHsrTotalRank(charScore);
          const rAccent =
            cRank.tone === "ss"
              ? "#fde047"
              : cRank.tone === "s"
                ? "#e879f9"
                : cRank.tone === "a"
                  ? "#56ccf2"
                  : "#94a3b8";

          ctx.save();
          drawRoundedRect(ctx, padX, y0, cardW, cardH, 18);
          ctx.clip();

          // カード背景グラデーション
          const bg = ctx.createLinearGradient(padX, y0, padX + cardW, y0 + cardH);
          bg.addColorStop(0, "rgba(14, 20, 44, 0.96)");
          bg.addColorStop(0.55, `${elemColor}32`);
          bg.addColorStop(1, "rgba(10, 14, 32, 0.96)");
          ctx.fillStyle = bg;
          ctx.fillRect(padX, y0, cardW, cardH);

          // 巨大な薄番号透かし（01〜04）
          ctx.fillStyle = "rgba(255, 255, 255, 0.045)";
          ctx.font = `900 132px ${NUM_FONT}`;
          ctx.fillText(`0${i + 1}`, padX + 16, y0 + cardH - 18);

          // 右側立ち絵（右側エリア中央に収め、見切れず左へ自然フェード）
          const img = portraits[i];
          if (img) {
            const scale = (cardH * 1.36) / img.height;
            const dw = img.width * scale;
            const dh = img.height * scale;
            const centerX = padX + cardW * 0.74;
            ctx.drawImage(img, centerX - dw / 2, y0 - dh * 0.08, dw, dh);
          }

          const fade = ctx.createLinearGradient(padX, 0, padX + cardW * 0.62, 0);
          fade.addColorStop(0, "rgba(10, 14, 32, 0.96)");
          fade.addColorStop(0.58, "rgba(10, 14, 32, 0.8)");
          fade.addColorStop(1, "rgba(10, 14, 32, 0)");
          ctx.fillStyle = fade;
          ctx.fillRect(padX, y0, cardW, cardH);

          // 左端エレメント発光ライン
          ctx.fillStyle = elemColor;
          ctx.fillRect(padX, y0, 6, cardH);

          // 属性・運命ピル + E/Lvピル
          const tagText = `${m.elementLabel} • ${m.pathLabel}`;
          ctx.font = `700 13.5px ${JP_FONT}`;
          const tagW = ctx.measureText(tagText).width + 20;
          drawRoundedRect(ctx, padX + 24, y0 + 20, tagW, 26, 13);
          ctx.fillStyle = `${elemColor}2e`;
          ctx.fill();
          ctx.strokeStyle = `${elemColor}aa`;
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.fillStyle = "#ffffff";
          ctx.fillText(tagText, padX + 34, y0 + 38);

          const lvTag = `Lv.${m.level}  E${m.rank}`;
          ctx.font = `800 13.5px ${NUM_FONT}`;
          const lvW = ctx.measureText(lvTag).width + 18;
          drawRoundedRect(ctx, padX + 32 + tagW, y0 + 20, lvW, 26, 13);
          ctx.fillStyle = "rgba(0, 0, 0, 0.52)";
          ctx.fill();
          ctx.fillStyle = "#e4c378";
          ctx.fillText(lvTag, padX + 41 + tagW, y0 + 38);

          // キャラ名（大）
          ctx.fillStyle = "#ffffff";
          ctx.font = `900 38px ${JP_FONT}`;
          ctx.fillText(m.name, padX + 24, y0 + 96);

          // 光円錐名
          if (m.lightCone) {
            ctx.fillStyle = "#cbd5e1";
            ctx.font = `600 14.5px ${JP_FONT}`;
            ctx.fillText(
              `✦ ${m.lightCone.name.slice(0, 18)}  (S${m.lightCone.rank})`,
              padX + 26,
              y0 + 126
            );
          }

          // 下段：ランクバッジ ＋ スコア ＋ SPDチップ
          drawRoundedRect(ctx, padX + 24, y0 + cardH - 68, 56, 44, 10);
          ctx.fillStyle = "rgba(0, 0, 0, 0.72)";
          ctx.fill();
          ctx.strokeStyle = rAccent;
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.textAlign = "center";
          ctx.fillStyle = rAccent;
          ctx.font = `900 24px ${NUM_FONT}`;
          ctx.fillText(cRank.rank, padX + 52, y0 + cardH - 38);
          ctx.textAlign = "left";

          ctx.fillStyle = "#fde047";
          ctx.font = `900 30px ${NUM_FONT}`;
          ctx.fillText(`${charScore.toFixed(1)}`, padX + 92, y0 + cardH - 36);
          const scW = ctx.measureText(`${charScore.toFixed(1)}`).width;
          ctx.fillStyle = "#e4c378";
          ctx.font = `700 15px ${NUM_FONT}`;
          ctx.fillText("pt", padX + 98 + scW, y0 + cardH - 38);

          const spdX = padX + 132 + scW;
          drawRoundedRect(ctx, spdX, y0 + cardH - 60, 114, 30, 8);
          ctx.fillStyle = "rgba(255, 255, 255, 0.1)";
          ctx.fill();
          ctx.fillStyle = "#e2e8f0";
          ctx.font = `700 15px ${NUM_FONT}`;
          ctx.textAlign = "center";
          ctx.fillText(`SPD ${m.stats.spd.toFixed(1)}`, spdX + 57, y0 + cardH - 40);
          ctx.textAlign = "left";

          // 下部スコア進捗バー
          drawRoundedRect(ctx, padX + 24, y0 + cardH - 14, cardW * 0.56, 4, 2);
          ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
          ctx.fill();
          drawRoundedRect(
            ctx,
            padX + 24,
            y0 + cardH - 14,
            cardW * 0.56 * Math.min(1, Math.max(0.08, charScore / 240)),
            4,
            2
          );
          ctx.fillStyle = rAccent;
          ctx.fill();

          ctx.restore();

          // カード外枠
          drawRoundedRect(ctx, padX, y0, cardW, cardH, 18);
          ctx.strokeStyle =
            cRank.tone === "ss"
              ? "rgba(253, 224, 71, 0.65)"
              : "rgba(216, 180, 103, 0.34)";
          ctx.lineWidth = 1.4;
          ctx.stroke();
        });
      } else {
        // PC版：横4分割斜めカットイン
        const segW = W / count;
        const slant = 42;

        members.slice(0, count).forEach((m, i) => {
          const elemColor = HSR_ELEMENT_COLORS[m.element] || "#e4c378";
          const x0 = i * segW;
          const x1 = (i + 1) * segW;
          const topLeft = i === 0 ? 0 : x0 + slant / 2;
          const botLeft = i === 0 ? 0 : x0 - slant / 2;
          const topRight = i === count - 1 ? W : x1 + slant / 2;
          const botRight = i === count - 1 ? W : x1 - slant / 2;

          ctx.save();
          ctx.beginPath();
          ctx.moveTo(topLeft, topH);
          ctx.lineTo(topRight, topH);
          ctx.lineTo(botRight, topH + panelH);
          ctx.lineTo(botLeft, topH + panelH);
          ctx.closePath();
          ctx.clip();

          const bg = ctx.createLinearGradient(x0, topH, x1, topH + panelH);
          bg.addColorStop(0, `${elemColor}4c`);
          bg.addColorStop(0.55, "#101733");
          bg.addColorStop(1, "#070b18");
          ctx.fillStyle = bg;
          ctx.fillRect(x0 - slant, topH, segW + slant * 2, panelH);

          const img = portraits[i];
          if (img) {
            const scale = Math.max(
              (segW + slant * 2) / img.width,
              panelH / img.height
            );
            const dw = img.width * scale;
            const dh = img.height * scale;
            ctx.drawImage(
              img,
              (x0 + x1) / 2 - dw / 2,
              topH + panelH / 2 - dh / 2,
              dw,
              dh
            );
          }

          const fade = ctx.createLinearGradient(0, topH + panelH - 180, 0, topH + panelH);
          fade.addColorStop(0, "rgba(7, 10, 22, 0)");
          fade.addColorStop(0.55, "rgba(7, 10, 22, 0.72)");
          fade.addColorStop(1, "rgba(7, 10, 22, 0.96)");
          ctx.fillStyle = fade;
          ctx.fillRect(x0 - slant, topH + panelH - 180, segW + slant * 2, 180);

          const preset = inferHsrPreset(m);
          const charScore =
            memberScores && typeof memberScores[i] === "number"
              ? memberScores[i]
              : m.relics.reduce(
                  (acc, r) => acc + calcHsrRelicScore(r, preset.scoreBasis),
                  0
                );

          const textX = i === 0 ? 24 : botLeft + 26;
          ctx.fillStyle = elemColor;
          ctx.fillRect(textX, topH + panelH - 86, 3.5, 68);

          ctx.fillStyle = elemColor;
          ctx.font = `700 13px ${JP_FONT}`;
          ctx.fillText(
            `${m.elementLabel} • ${m.pathLabel}  E${m.rank}`,
            textX + 12,
            topH + panelH - 76
          );
          ctx.fillStyle = "#ffffff";
          ctx.font = `900 28px ${JP_FONT}`;
          ctx.fillText(m.name, textX + 12, topH + panelH - 44);
          ctx.fillStyle = "#fde047";
          ctx.font = `800 18px ${NUM_FONT}`;
          ctx.fillText(
            `${charScore.toFixed(1)} pt  /  SPD ${m.stats.spd.toFixed(1)}`,
            textX + 12,
            topH + panelH - 18
          );
          ctx.restore();

          if (i > 0) {
            ctx.beginPath();
            ctx.moveTo(topLeft, topH);
            ctx.lineTo(botLeft, topH + panelH);
            ctx.strokeStyle = "rgba(243, 220, 155, 0.78)";
            ctx.lineWidth = 2.5;
            ctx.stroke();
          }
        });
      }

      // 上部タイトルバー
      const topBarGrad = ctx.createLinearGradient(0, 0, W, 0);
      topBarGrad.addColorStop(0, "#0b1024");
      topBarGrad.addColorStop(1, "#121a38");
      ctx.fillStyle = topBarGrad;
      ctx.fillRect(0, 0, W, topH);
      ctx.fillStyle = "#e4c378";
      ctx.fillRect(0, topH - 2, W, 2);

      ctx.fillStyle = "#e4c378";
      ctx.font = `700 ${isMobile ? 13.5 : 12}px ${NUM_FONT}`;
      ctx.fillText("HONKAI: STAR RAIL  •  4-PARTY CUT-IN CARD", 28, isMobile ? 38 : 32);
      ctx.fillStyle = "#ffffff";
      ctx.font = `900 ${isMobile ? 34 : 32}px ${JP_FONT}`;
      ctx.fillText(title || "STAR RAIL PARTY", 28, isMobile ? 90 : 72);

      const totalPartyScore = members.slice(0, 4).reduce((sum, m, idx) => {
        if (memberScores && typeof memberScores[idx] === "number") {
          return sum + memberScores[idx];
        }
        const preset = inferHsrPreset(m);
        return (
          sum +
          m.relics.reduce(
            (a, r) => a + calcHsrRelicScore(r, preset.scoreBasis),
            0
          )
        );
      }, 0);

      ctx.textAlign = "right";
      ctx.fillStyle = "#9aa7c4";
      ctx.font = `700 ${isMobile ? 13 : 11.5}px ${NUM_FONT}`;
      ctx.fillText("PARTY TOTAL", W - 28, isMobile ? 36 : 30);
      const scoreGrad = ctx.createLinearGradient(0, 34, 0, 92);
      scoreGrad.addColorStop(0, "#ffffff");
      scoreGrad.addColorStop(1, "#fde047");
      ctx.fillStyle = scoreGrad;
      ctx.font = `900 ${isMobile ? 44 : 40}px ${NUM_FONT}`;
      ctx.fillText(`${totalPartyScore.toFixed(1)} pt`, W - 28, isMobile ? 92 : 74);
      ctx.textAlign = "left";

      // 下部バー
      ctx.fillStyle = "#090e21";
      ctx.fillRect(0, H - botH, W, botH);
      ctx.fillStyle = "rgba(216, 180, 103, 0.45)";
      ctx.fillRect(0, H - botH, W, 1.5);
      ctx.fillStyle = "#9aa7c4";
      ctx.font = `600 13.5px ${JP_FONT}`;
      ctx.fillText(
        `${player.nickname}${hideUid ? "" : `  |  UID ${player.uid}`}`,
        28,
        H - 20
      );
      ctx.textAlign = "right";
      ctx.fillStyle = "#e4c378";
      ctx.font = `700 13.5px ${NUM_FONT}`;
      ctx.fillText("lab.nsproduce.com/hsr", W - 28, H - 20);
      ctx.textAlign = "left";

      setRendering(false);
    };

    render();
    return () => {
      cancelled = true;
    };
  }, [open, player, members, title, hideUid, layout]);

  if (!open || typeof document === "undefined") return null;

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = `hsr-party-${layout}-${Date.now()}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  return createPortal(
    <div
      className="h-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="スターレイル 4人編成カットインカード"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="h-modal">
        <div className="h-modal__head">
          <h3 className="h-panel-title">✦ 4人編成カットインカード</h3>
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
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
          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            <input
              type="text"
              className="h-input"
              style={{ maxWidth: 220, padding: "6px 10px", fontSize: 12.5 }}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="編成タイトル"
              maxLength={24}
            />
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
          </div>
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
