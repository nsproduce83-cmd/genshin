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
      const H = isMobile ? 1360 : 675;
      const topH = isMobile ? 128 : 94;
      const botH = isMobile ? 56 : 52;
      const panelH = H - topH - botH;
      canvas.width = W;
      canvas.height = H;

      ctx.fillStyle = "#080c1c";
      ctx.fillRect(0, 0, W, H);

      const count = Math.min(4, members.length);
      const portraits = await Promise.all(
        members.slice(0, count).map((m) => loadImg(m.portraitUrl || m.iconUrl))
      );
      if (cancelled) return;

      if (isMobile) {
        // 縦4段スタイリッシュバナーカットイン（スマホで見やすい！）
        const rowH = panelH / count;
        members.slice(0, count).forEach((m, i) => {
          const elemColor = HSR_ELEMENT_COLORS[m.element] || "#e4c378";
          const y0 = topH + i * rowH;

          ctx.save();
          ctx.beginPath();
          ctx.rect(0, y0, W, rowH);
          ctx.clip();

          const bg = ctx.createLinearGradient(0, y0, W, y0 + rowH);
          bg.addColorStop(0, "#0b1024");
          bg.addColorStop(0.55, `${elemColor}38`);
          bg.addColorStop(1, "#090e20");
          ctx.fillStyle = bg;
          ctx.fillRect(0, y0, W, rowH);

          const img = portraits[i];
          if (img) {
            // 顔が見切れずバナー右側にしっかり収まる上寄り配置
            const scale = Math.max(480 / img.width, (rowH * 1.42) / img.height);
            const dw = img.width * scale;
            const dh = img.height * scale;
            ctx.drawImage(img, W - dw * 0.64, y0 - dh * 0.08, dw, dh);
          }

          // 左から右へ文字が読みやすいグラデーション
          const fade = ctx.createLinearGradient(0, 0, W * 0.68, 0);
          fade.addColorStop(0, "rgba(8, 12, 26, 0.96)");
          fade.addColorStop(0.55, "rgba(8, 12, 26, 0.72)");
          fade.addColorStop(1, "rgba(8, 12, 26, 0)");
          ctx.fillStyle = fade;
          ctx.fillRect(0, y0, W, rowH);

          const preset = inferHsrPreset(m);
          const charScore = m.relics.reduce(
            (acc, r) => acc + calcHsrRelicScore(r, preset.scoreBasis),
            0
          );

          ctx.fillStyle = elemColor;
          ctx.fillRect(26, y0 + 34, 6, rowH - 68);

          ctx.fillStyle = elemColor;
          ctx.font = `700 16px ${JP_FONT}`;
          ctx.fillText(
            `${m.elementLabel} • ${m.pathLabel}  E${m.rank}  Lv.${m.level}`,
            48,
            y0 + 68
          );
          ctx.fillStyle = "#ffffff";
          ctx.font = `900 38px ${JP_FONT}`;
          ctx.fillText(m.name, 48, y0 + 122);

          ctx.fillStyle = "#fde047";
          ctx.font = `900 28px ${NUM_FONT}`;
          ctx.fillText(`${charScore.toFixed(1)} pt`, 48, y0 + 170);

          ctx.fillStyle = "#dbe4f5";
          ctx.font = `700 19px ${NUM_FONT}`;
          ctx.fillText(`SPD ${m.stats.spd.toFixed(1)}`, 48, y0 + 206);

          ctx.restore();

          if (i > 0) {
            ctx.fillStyle = "rgba(243, 220, 155, 0.55)";
            ctx.fillRect(0, y0, W, 2);
          }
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
          const charScore = m.relics.reduce(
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
