"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  HSR_ELEMENT_COLORS,
  calcHsrRelicScore,
  inferHsrPreset,
} from "@/libs/hsr/calculator";
import type { HsrCharacter, HsrPlayerResponse } from "@/libs/hsr/types";

type Props = {
  open: boolean;
  onClose: () => void;
  player: HsrPlayerResponse;
  members: HsrCharacter[];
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

export default function HsrPartyCardModal({
  open,
  onClose,
  player,
  members,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [title, setTitle] = useState("STAR RAIL PARTY");
  const [hideUid, setHideUid] = useState(false);
  const [rendering, setRendering] = useState(false);

  useEffect(() => {
    if (!open || members.length === 0) return;
    let cancelled = false;

    const render = async () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      setRendering(true);
      const W = 1200;
      const H = 675;
      const topH = 84;
      const botH = 54;
      const panelH = H - topH - botH;
      canvas.width = W;
      canvas.height = H;

      ctx.fillStyle = "#090d1c";
      ctx.fillRect(0, 0, W, H);

      const portraits = await Promise.all(
        members.slice(0, 4).map((m) => loadImg(m.portraitUrl || m.iconUrl))
      );
      if (cancelled) return;

      const count = Math.min(4, members.length);
      const segW = W / count;
      const slant = 38;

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
        bg.addColorStop(0, `${elemColor}44`);
        bg.addColorStop(1, "#0b1024");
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

        // 下部グラデーション
        const fade = ctx.createLinearGradient(0, topH + panelH - 160, 0, topH + panelH);
        fade.addColorStop(0, "rgba(8, 12, 26, 0)");
        fade.addColorStop(1, "rgba(8, 12, 26, 0.92)");
        ctx.fillStyle = fade;
        ctx.fillRect(x0 - slant, topH + panelH - 160, segW + slant * 2, 160);

        const preset = inferHsrPreset(m);
        const charScore = m.relics.reduce(
          (acc, r) => acc + calcHsrRelicScore(r, preset.scoreBasis),
          0
        );

        const textX = i === 0 ? 22 : botLeft + 24;
        ctx.fillStyle = elemColor;
        ctx.font = "700 13px sans-serif";
        ctx.fillText(`${m.elementLabel} • ${m.pathLabel}`, textX, topH + panelH - 66);

        ctx.fillStyle = "#fffaf0";
        ctx.font = "800 24px sans-serif";
        ctx.fillText(m.name, textX, topH + panelH - 38);

        ctx.fillStyle = "#e4c378";
        ctx.font = "700 13.5px sans-serif";
        ctx.fillText(
          `SPD ${m.stats.spd.toFixed(1)}  /  ${charScore.toFixed(1)}pt`,
          textX,
          topH + panelH - 15
        );

        ctx.restore();

        // 斜めゴールド区切り線
        if (i > 0) {
          ctx.beginPath();
          ctx.moveTo(topLeft, topH);
          ctx.lineTo(botLeft, topH + panelH);
          ctx.strokeStyle = "rgba(228, 195, 120, 0.72)";
          ctx.lineWidth = 2.5;
          ctx.stroke();
        }
      });

      // 上部タイトルバー
      ctx.fillStyle = "#0b1024";
      ctx.fillRect(0, 0, W, topH);
      ctx.fillStyle = "#e4c378";
      ctx.font = "700 12px sans-serif";
      ctx.fillText("HONKAI: STAR RAIL  •  4-PARTY CUT-IN CARD", 28, 30);
      ctx.fillStyle = "#fffaf0";
      ctx.font = "800 28px sans-serif";
      ctx.fillText(title || "STAR RAIL PARTY", 28, 66);

      const totalPartyScore = members.slice(0, 4).reduce((sum, m) => {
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
      ctx.fillStyle = "#e4c378";
      ctx.font = "800 24px sans-serif";
      ctx.fillText(`TOTAL ${totalPartyScore.toFixed(1)} pt`, W - 28, 56);
      ctx.textAlign = "left";

      // 下部フッターバー
      ctx.fillStyle = "#0b1024";
      ctx.fillRect(0, H - botH, W, botH);
      ctx.fillStyle = "#9aa7c4";
      ctx.font = "600 14px sans-serif";
      ctx.fillText(
        `${player.nickname}${hideUid ? "" : `  |  UID: ${player.uid}`}`,
        28,
        H - 22
      );
      ctx.textAlign = "right";
      ctx.fillStyle = "#e4c378";
      ctx.font = "700 14px sans-serif";
      ctx.fillText("lab.nsproduce.com/hsr", W - 28, H - 22);
      ctx.textAlign = "left";

      setRendering(false);
    };

    render();
    return () => {
      cancelled = true;
    };
  }, [open, player, members, title, hideUid]);

  if (!open || typeof document === "undefined") return null;

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = `hsr-party-${Date.now()}.png`;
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
          <h3 className="h-panel-title">✦ 4人編成カットインカード（1200×675 PNG）</h3>
          <button type="button" className="h-btn h-btn--mini" onClick={onClose}>
            ✕ 閉じる
          </button>
        </div>

        <canvas ref={canvasRef} className="h-card-preview-canvas" />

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
