"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ZZZ_ELEMENT_COLORS,
  calcZzzDiscScore,
  inferZzzPreset,
} from "@/libs/zzz/calculator";
import type { ZzzAgent, ZzzPlayerResponse } from "@/libs/zzz/types";

type Props = {
  open: boolean;
  onClose: () => void;
  player: ZzzPlayerResponse;
  members: ZzzAgent[];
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

export default function ZzzPartyCardModal({
  open,
  onClose,
  player,
  members,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [title, setTitle] = useState("ZZZ SQUAD");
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
      const H = isMobile ? 1260 : 675;
      const topH = isMobile ? 128 : 94;
      const botH = isMobile ? 56 : 52;
      const panelH = H - topH - botH;
      canvas.width = W;
      canvas.height = H;

      ctx.fillStyle = "#0b0c10";
      ctx.fillRect(0, 0, W, H);

      const count = Math.min(3, members.length);
      const portraits = await Promise.all(
        members.slice(0, count).map((m) => loadImg(m.portraitUrl || m.iconUrl))
      );
      if (cancelled) return;

      if (isMobile) {
        // 縦3段ワイドバナーカットイン（スマホ特化）
        const rowH = panelH / count;
        members.slice(0, count).forEach((m, i) => {
          const elemColor = ZZZ_ELEMENT_COLORS[m.element] || "#d4ff00";
          const y0 = topH + i * rowH;

          ctx.save();
          ctx.beginPath();
          ctx.rect(0, y0, W, rowH);
          ctx.clip();

          const bg = ctx.createLinearGradient(0, y0, W, y0 + rowH);
          bg.addColorStop(0, "#0b0c10");
          bg.addColorStop(0.6, `${elemColor}3a`);
          bg.addColorStop(1, "#101218");
          ctx.fillStyle = bg;
          ctx.fillRect(0, y0, W, rowH);

          const img = portraits[i];
          if (img) {
            // 顔（立ち絵上部）がバナー右側に綺麗に収まるよう上寄せ配置
            const scale = Math.max(460 / img.width, (rowH * 1.24) / img.height);
            const dw = img.width * scale;
            const dh = img.height * scale;
            ctx.drawImage(img, W - dw * 0.66, y0 + 6, dw, dh);
          } else {
            ctx.fillStyle = `${elemColor}26`;
            ctx.beginPath();
            ctx.arc(W - 150, y0 + rowH / 2, 86, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = elemColor;
            ctx.font = `800 68px ${JP_FONT}`;
            ctx.textAlign = "center";
            ctx.fillText(m.name.slice(0, 1), W - 150, y0 + rowH / 2 + 24);
            ctx.textAlign = "left";
          }

          const fade = ctx.createLinearGradient(0, 0, W * 0.7, 0);
          fade.addColorStop(0, "rgba(11, 12, 16, 0.96)");
          fade.addColorStop(0.55, "rgba(11, 12, 16, 0.72)");
          fade.addColorStop(1, "rgba(11, 12, 16, 0)");
          ctx.fillStyle = fade;
          ctx.fillRect(0, y0, W, rowH);

          const preset = inferZzzPreset(m);
          const score = m.discs.reduce(
            (acc, d) => acc + calcZzzDiscScore(d, preset.scoreBasis),
            0
          );

          ctx.fillStyle = "#d4ff00";
          ctx.fillRect(28, y0 + 44, 6, rowH - 88);

          ctx.fillStyle = elemColor;
          ctx.font = `700 17px ${JP_FONT}`;
          ctx.fillText(
            `${m.elementLabel} • ${m.specialtyLabel}  M${m.mindscape}  Lv.${m.level}`,
            50,
            y0 + 90
          );
          ctx.fillStyle = "#ffffff";
          ctx.font = `900 42px ${JP_FONT}`;
          ctx.fillText(m.name, 50, y0 + 150);

          ctx.fillStyle = "#d4ff00";
          ctx.font = `900 30px ${NUM_FONT}`;
          ctx.fillText(`${score.toFixed(1)} pt`, 50, y0 + 206);
          ctx.restore();

          if (i > 0) {
            ctx.fillStyle = "#d4ff00";
            ctx.fillRect(0, y0, W, 2.5);
          }
        });
      } else {
        // PC版：横3分割斜めカットイン
        const segW = W / count;
        const slant = 48;

        members.slice(0, count).forEach((m, i) => {
          const elemColor = ZZZ_ELEMENT_COLORS[m.element] || "#d4ff00";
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
          bg.addColorStop(1, "#0e1017");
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
          } else {
            ctx.fillStyle = `${elemColor}26`;
            ctx.beginPath();
            ctx.arc((x0 + x1) / 2, topH + panelH / 2 - 20, 96, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = elemColor;
            ctx.font = `800 76px ${JP_FONT}`;
            ctx.textAlign = "center";
            ctx.fillText(m.name.slice(0, 1), (x0 + x1) / 2, topH + panelH / 2 + 8);
            ctx.textAlign = "left";
          }

          const fade = ctx.createLinearGradient(0, topH + panelH - 180, 0, topH + panelH);
          fade.addColorStop(0, "rgba(11, 12, 16, 0)");
          fade.addColorStop(1, "rgba(11, 12, 16, 0.96)");
          ctx.fillStyle = fade;
          ctx.fillRect(x0 - slant, topH + panelH - 180, segW + slant * 2, 180);

          const preset = inferZzzPreset(m);
          const score = m.discs.reduce(
            (acc, d) => acc + calcZzzDiscScore(d, preset.scoreBasis),
            0
          );

          const textX = i === 0 ? 28 : botLeft + 28;
          ctx.fillStyle = "#d4ff00";
          ctx.fillRect(textX, topH + panelH - 86, 4, 68);
          ctx.fillStyle = elemColor;
          ctx.font = `700 13px ${JP_FONT}`;
          ctx.fillText(
            `${m.elementLabel} • ${m.specialtyLabel}  M${m.mindscape}`,
            textX + 14,
            topH + panelH - 70
          );
          ctx.fillStyle = "#ffffff";
          ctx.font = `900 30px ${JP_FONT}`;
          ctx.fillText(m.name, textX + 14, topH + panelH - 42);
          ctx.fillStyle = "#d4ff00";
          ctx.font = `800 20px ${NUM_FONT}`;
          ctx.fillText(`SCORE ${score.toFixed(1)} pt`, textX + 14, topH + panelH - 16);
          ctx.restore();

          if (i > 0) {
            ctx.beginPath();
            ctx.moveTo(topLeft, topH);
            ctx.lineTo(botLeft, topH + panelH);
            ctx.strokeStyle = "#d4ff00";
            ctx.lineWidth = 3;
            ctx.stroke();
          }
        });
      }

      // 上部バー
      ctx.fillStyle = "#0e1017";
      ctx.fillRect(0, 0, W, topH);
      ctx.fillStyle = "#d4ff00";
      ctx.fillRect(0, topH - 2, W, 2);
      ctx.fillStyle = "#d4ff00";
      ctx.font = `700 ${isMobile ? 13.5 : 12}px ${NUM_FONT}`;
      ctx.fillText("ZENLESS ZONE ZERO  •  3-AGENT CUT-IN CARD", 28, isMobile ? 38 : 32);
      ctx.fillStyle = "#ffffff";
      ctx.font = `900 ${isMobile ? 34 : 32}px ${JP_FONT}`;
      ctx.fillText(title || "ZZZ SQUAD", 28, isMobile ? 90 : 72);

      const totalPartyScore = members.slice(0, 3).reduce((sum, m) => {
        const preset = inferZzzPreset(m);
        return (
          sum +
          m.discs.reduce((a, d) => a + calcZzzDiscScore(d, preset.scoreBasis), 0)
        );
      }, 0);

      ctx.textAlign = "right";
      ctx.fillStyle = "#9ca3af";
      ctx.font = `700 ${isMobile ? 13 : 11.5}px ${NUM_FONT}`;
      ctx.fillText("SQUAD TOTAL", W - 28, isMobile ? 36 : 30);
      ctx.fillStyle = "#d4ff00";
      ctx.font = `900 ${isMobile ? 44 : 40}px ${NUM_FONT}`;
      ctx.fillText(`${totalPartyScore.toFixed(1)} pt`, W - 28, isMobile ? 92 : 74);
      ctx.textAlign = "left";

      // 下部バー
      ctx.fillStyle = "#0b0c10";
      ctx.fillRect(0, H - botH, W, botH);
      ctx.fillStyle = "rgba(212, 255, 0, 0.35)";
      ctx.fillRect(0, H - botH, W, 1.5);
      ctx.fillStyle = "#9ca3af";
      ctx.font = `600 13.5px ${JP_FONT}`;
      ctx.fillText(
        `${player.nickname}${hideUid ? "" : `  |  UID ${player.uid}`}`,
        28,
        H - 20
      );
      ctx.textAlign = "right";
      ctx.fillStyle = "#d4ff00";
      ctx.font = `700 13.5px ${NUM_FONT}`;
      ctx.fillText("lab.nsproduce.com/zzz", W - 28, H - 20);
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
    link.download = `zzz-squad-${layout}-${Date.now()}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  return createPortal(
    <div
      className="z-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="ZZZ 3人編成カットインカード"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="z-modal">
        <div className="z-modal__head">
          <h3 className="z-panel-title">✦ 3人編成カットインカード</h3>
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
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
          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            <input
              type="text"
              className="z-input"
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
          </div>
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
