"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ZZZ_ELEMENT_COLORS,
  calcZzzDiscScore,
  getZzzTotalRank,
  inferZzzPreset,
} from "@/libs/zzz/calculator";
import type { ZzzAgent, ZzzPlayerResponse } from "@/libs/zzz/types";

type Props = {
  open: boolean;
  onClose: () => void;
  player: ZzzPlayerResponse;
  members: ZzzAgent[];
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

export default function ZzzPartyCardModal({
  open,
  onClose,
  player,
  members,
  memberScores,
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
      const W = isMobile ? 820 : 1440;
      const H = isMobile ? 1340 : 820;
      const topH = isMobile ? 138 : 112;
      const botH = isMobile ? 56 : 54;
      const panelH = H - topH - botH;
      canvas.width = W;
      canvas.height = H;

      // 新エリー都ストリート・カーボンベース
      const baseBg = ctx.createLinearGradient(0, 0, W, H);
      baseBg.addColorStop(0, "#090a0f");
      baseBg.addColorStop(0.5, "#11131b");
      baseBg.addColorStop(1, "#08090d");
      ctx.fillStyle = baseBg;
      ctx.fillRect(0, 0, W, H);

      // 背景にZZZらしい極薄斜めスピードグリッド
      ctx.save();
      ctx.strokeStyle = "rgba(212, 255, 0, 0.045)";
      ctx.lineWidth = 1.5;
      for (let x = -200; x < W + 400; x += 48) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x - 220, H);
        ctx.stroke();
      }
      ctx.restore();

      const count = Math.min(3, members.length);
      const portraits = await Promise.all(
        members.slice(0, count).map((m) => loadImg(m.portraitUrl || m.iconUrl))
      );
      if (cancelled) return;

      if (isMobile) {
        // =====================================================
        // モバイル版（820×1340）：新エリー都ストリート・ポスター3カード構成
        // =====================================================
        const cardGap = 18;
        const padX = 28;
        const cardW = W - padX * 2;
        const cardH = Math.floor((panelH - 32 - cardGap * (count - 1)) / count);

        members.slice(0, count).forEach((m, i) => {
          const elemColor = ZZZ_ELEMENT_COLORS[m.element] || "#d4ff00";
          const y0 = topH + 16 + i * (cardH + cardGap);
          const preset = inferZzzPreset(m);
          const score =
            memberScores && typeof memberScores[i] === "number"
              ? memberScores[i]
              : m.discs.reduce(
                  (acc, d) => acc + calcZzzDiscScore(d, preset.scoreBasis),
                  0
                );
          const cRank = getZzzTotalRank(score);
          const rAccent =
            cRank.tone === "ss"
              ? "#d4ff00"
              : cRank.tone === "s"
                ? "#e879f9"
                : cRank.tone === "a"
                  ? "#38bdf8"
                  : "#9ca3af";

          ctx.save();
          drawRoundedRect(ctx, padX, y0, cardW, cardH, 16);
          ctx.clip();

          const bg = ctx.createLinearGradient(padX, y0, padX + cardW, y0 + cardH);
          bg.addColorStop(0, "#10121a");
          bg.addColorStop(0.6, `${elemColor}32`);
          bg.addColorStop(1, "#0b0c12");
          ctx.fillStyle = bg;
          ctx.fillRect(padX, y0, cardW, cardH);

          // ZZZポスター風・巨大スロット番号（01/02/03）
          ctx.fillStyle = "rgba(255, 255, 255, 0.05)";
          ctx.font = `900 170px ${NUM_FONT}`;
          ctx.fillText(`0${i + 1}`, padX + 14, y0 + cardH - 18);

          const img = portraits[i];
          if (img) {
            const scale = (cardH * 1.18) / img.height;
            const dw = img.width * scale;
            const dh = img.height * scale;
            const centerX = padX + cardW * 0.74;
            ctx.drawImage(img, centerX - dw / 2, y0 + 4, dw, dh);
          }

          const fade = ctx.createLinearGradient(padX, 0, padX + cardW * 0.62, 0);
          fade.addColorStop(0, "rgba(11, 12, 16, 0.96)");
          fade.addColorStop(0.58, "rgba(11, 12, 16, 0.8)");
          fade.addColorStop(1, "rgba(11, 12, 16, 0)");
          ctx.fillStyle = fade;
          ctx.fillRect(padX, y0, cardW, cardH);

          // 左上斜めネオンタグ（AGENT 01）
          ctx.fillStyle = "#d4ff00";
          ctx.beginPath();
          ctx.moveTo(padX, y0);
          ctx.lineTo(padX + 122, y0);
          ctx.lineTo(padX + 106, y0 + 28);
          ctx.lineTo(padX, y0 + 28);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = "#0b0c10";
          ctx.font = `900 13px ${NUM_FONT}`;
          ctx.fillText(`AGENT 0${i + 1}`, padX + 16, y0 + 19);

          // 属性・特性ピル + M/Lv
          const tagText = `${m.elementLabel} • ${m.specialtyLabel}`;
          ctx.font = `700 14px ${JP_FONT}`;
          const tagW = ctx.measureText(tagText).width + 20;
          drawRoundedRect(ctx, padX + 24, y0 + 48, tagW, 28, 7);
          ctx.fillStyle = `${elemColor}30`;
          ctx.fill();
          ctx.strokeStyle = elemColor;
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.fillStyle = "#ffffff";
          ctx.fillText(tagText, padX + 34, y0 + 67);

          const lvTag = `Lv.${m.level}  M${m.mindscape}`;
          ctx.font = `800 14px ${NUM_FONT}`;
          const lvW = ctx.measureText(lvTag).width + 18;
          drawRoundedRect(ctx, padX + 32 + tagW, y0 + 48, lvW, 28, 7);
          ctx.fillStyle = "rgba(0,0,0,0.65)";
          ctx.fill();
          ctx.fillStyle = "#d4ff00";
          ctx.fillText(lvTag, padX + 41 + tagW, y0 + 67);

          // エージェント名（特大）
          ctx.fillStyle = "#ffffff";
          ctx.font = `900 44px ${JP_FONT}`;
          ctx.fillText(m.name, padX + 24, y0 + 132);

          // 音動機
          if (m.weapon) {
            ctx.fillStyle = "#cbd5e1";
            ctx.font = `600 15.5px ${JP_FONT}`;
            ctx.fillText(
              `▶ ${m.weapon.name.slice(0, 18)}  (★${m.weapon.star})`,
              padX + 26,
              y0 + 168
            );
          }

          // 下段：ランクスタンプ ＋ ネオンライムスコア ＋ ゲージ
          drawRoundedRect(ctx, padX + 24, y0 + cardH - 78, 60, 48, 10);
          ctx.fillStyle = rAccent === "#d4ff00" ? "#d4ff00" : "rgba(0,0,0,0.78)";
          ctx.fill();
          ctx.strokeStyle = rAccent;
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.textAlign = "center";
          ctx.fillStyle = rAccent === "#d4ff00" ? "#0b0c10" : rAccent;
          ctx.font = `900 26px ${NUM_FONT}`;
          ctx.fillText(cRank.rank, padX + 54, y0 + cardH - 45);
          ctx.textAlign = "left";

          ctx.fillStyle = "#d4ff00";
          ctx.font = `900 34px ${NUM_FONT}`;
          ctx.fillText(`${score.toFixed(1)}`, padX + 98, y0 + cardH - 42);
          const scW = ctx.measureText(`${score.toFixed(1)}`).width;
          ctx.fillStyle = "#ffffff";
          ctx.font = `700 16px ${NUM_FONT}`;
          ctx.fillText("pt", padX + 104 + scW, y0 + cardH - 44);

          drawRoundedRect(ctx, padX + 24, y0 + cardH - 18, cardW * 0.56, 5, 2.5);
          ctx.fillStyle = "rgba(255,255,255,0.12)";
          ctx.fill();
          drawRoundedRect(
            ctx,
            padX + 24,
            y0 + cardH - 18,
            cardW * 0.56 * Math.min(1, Math.max(0.08, score / 240)),
            5,
            2.5
          );
          ctx.fillStyle = rAccent;
          ctx.fill();

          ctx.restore();

          // ストリート外枠＋右隅アクセント
          drawRoundedRect(ctx, padX, y0, cardW, cardH, 16);
          ctx.strokeStyle =
            cRank.tone === "ss" ? "rgba(212, 255, 0, 0.78)" : "rgba(255, 255, 255, 0.18)";
          ctx.lineWidth = 1.6;
          ctx.stroke();
        });
      } else {
        // =====================================================
        // PC版（1440×820）：新エリー都・3連ワイドポスター構成
        // =====================================================
        const padX = 28;
        const cardGap = 18;
        const cardW = (W - padX * 2 - cardGap * (count - 1)) / count;
        const cardY = topH + 16;
        const cardH = panelH - 32;

        members.slice(0, count).forEach((m, i) => {
          const elemColor = ZZZ_ELEMENT_COLORS[m.element] || "#d4ff00";
          const x0 = padX + i * (cardW + cardGap);
          const preset = inferZzzPreset(m);
          const score =
            memberScores && typeof memberScores[i] === "number"
              ? memberScores[i]
              : m.discs.reduce(
                  (acc, d) => acc + calcZzzDiscScore(d, preset.scoreBasis),
                  0
                );
          const cRank = getZzzTotalRank(score);
          const rAccent =
            cRank.tone === "ss"
              ? "#d4ff00"
              : cRank.tone === "s"
                ? "#e879f9"
                : cRank.tone === "a"
                  ? "#38bdf8"
                  : "#9ca3af";

          ctx.save();
          drawRoundedRect(ctx, x0, cardY, cardW, cardH, 18);
          ctx.clip();

          // 元素グラデーション背景
          const bg = ctx.createLinearGradient(x0, cardY, x0 + cardW, cardY + cardH);
          bg.addColorStop(0, `${elemColor}42`);
          bg.addColorStop(0.5, "#12141e");
          bg.addColorStop(1, "#090a0f");
          ctx.fillStyle = bg;
          ctx.fillRect(x0, cardY, cardW, cardH);

          // 巨大スロット番号（左上透かし）
          ctx.fillStyle = "rgba(255, 255, 255, 0.065)";
          ctx.font = `900 130px ${NUM_FONT}`;
          ctx.fillText(`0${i + 1}`, x0 + 18, cardY + 124);

          // キャラ立ち絵（顔が見切れず迫力ある上寄り配置）
          const img = portraits[i];
          if (img) {
            const scale = Math.max((cardW * 1.1) / img.width, (cardH * 0.96) / img.height);
            const dw = img.width * scale;
            const dh = img.height * scale;
            ctx.drawImage(img, x0 + cardW / 2 - dw / 2, cardY + 12, dw, dh);
          }

          // 下部ダークフェード（情報プレートの視認性を最大化）
          const fade = ctx.createLinearGradient(0, cardY + cardH - 250, 0, cardY + cardH);
          fade.addColorStop(0, "rgba(9, 10, 15, 0)");
          fade.addColorStop(0.45, "rgba(9, 10, 15, 0.82)");
          fade.addColorStop(1, "rgba(9, 10, 15, 0.98)");
          ctx.fillStyle = fade;
          ctx.fillRect(x0, cardY + cardH - 250, cardW, 250);

          // 上部斜めネオンバッジ（AGENT 01〜03）
          ctx.fillStyle = "#d4ff00";
          ctx.beginPath();
          ctx.moveTo(x0, cardY);
          ctx.lineTo(x0 + 124, cardY);
          ctx.lineTo(x0 + 108, cardY + 30);
          ctx.lineTo(x0, cardY + 30);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = "#0b0c10";
          ctx.font = `900 13.5px ${NUM_FONT}`;
          ctx.fillText(`AGENT 0${i + 1}`, x0 + 16, cardY + 20);

          // 右上：M凸・Lvピル
          drawRoundedRect(ctx, x0 + cardW - 114, cardY + 14, 100, 28, 7);
          ctx.fillStyle = "rgba(0, 0, 0, 0.72)";
          ctx.fill();
          ctx.strokeStyle = "rgba(255, 255, 255, 0.2)";
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.textAlign = "center";
          ctx.fillStyle = "#ffffff";
          ctx.font = `800 13.5px ${NUM_FONT}`;
          ctx.fillText(`Lv.${m.level}  M${m.mindscape}`, x0 + cardW - 64, cardY + 33);
          ctx.textAlign = "left";

          // 下部情報エリア
          const infoY = cardY + cardH - 166;
          const tagText = `${m.elementLabel} • ${m.specialtyLabel}`;
          ctx.font = `700 13.5px ${JP_FONT}`;
          const tagW = ctx.measureText(tagText).width + 20;
          drawRoundedRect(ctx, x0 + 20, infoY, tagW, 26, 6);
          ctx.fillStyle = `${elemColor}36`;
          ctx.fill();
          ctx.strokeStyle = elemColor;
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.fillStyle = "#ffffff";
          ctx.fillText(tagText, x0 + 30, infoY + 18);

          // エージェント名
          ctx.fillStyle = "#ffffff";
          ctx.font = `900 34px ${JP_FONT}`;
          ctx.fillText(m.name, x0 + 20, infoY + 66);

          // 音動機名
          if (m.weapon) {
            ctx.fillStyle = "#cbd5e1";
            ctx.font = `600 13.5px ${JP_FONT}`;
            ctx.fillText(`▶ ${m.weapon.name.slice(0, 17)}`, x0 + 22, infoY + 92);
          }

          // スコア＆ランク
          ctx.fillStyle = "#d4ff00";
          ctx.font = `900 30px ${NUM_FONT}`;
          ctx.fillText(`${score.toFixed(1)}`, x0 + 20, infoY + 134);
          const scW = ctx.measureText(`${score.toFixed(1)}`).width;
          ctx.fillStyle = "#ffffff";
          ctx.font = `700 15px ${NUM_FONT}`;
          ctx.fillText("pt", x0 + 26 + scW, infoY + 132);

          drawRoundedRect(ctx, x0 + cardW - 76, infoY + 98, 56, 40, 9);
          ctx.fillStyle = rAccent === "#d4ff00" ? "#d4ff00" : "rgba(0,0,0,0.78)";
          ctx.fill();
          ctx.strokeStyle = rAccent;
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.textAlign = "center";
          ctx.fillStyle = rAccent === "#d4ff00" ? "#0b0c10" : rAccent;
          ctx.font = `900 23px ${NUM_FONT}`;
          ctx.fillText(cRank.rank, x0 + cardW - 48, infoY + 126);
          ctx.textAlign = "left";

          // 下端スコア進捗バー
          drawRoundedRect(ctx, x0 + 20, cardY + cardH - 18, cardW - 40, 4.5, 2);
          ctx.fillStyle = "rgba(255,255,255,0.14)";
          ctx.fill();
          drawRoundedRect(
            ctx,
            x0 + 20,
            cardY + cardH - 18,
            (cardW - 40) * Math.min(1, Math.max(0.08, score / 240)),
            4.5,
            2
          );
          ctx.fillStyle = rAccent;
          ctx.fill();

          ctx.restore();

          // ポスター外枠
          drawRoundedRect(ctx, x0, cardY, cardW, cardH, 18);
          ctx.strokeStyle =
            cRank.tone === "ss" ? "rgba(212, 255, 0, 0.8)" : "rgba(255, 255, 255, 0.2)";
          ctx.lineWidth = 1.6;
          ctx.stroke();
        });
      }

      // 上部バー（ZZZ斜めハザードアクセント付き）
      ctx.fillStyle = "#0e1017";
      ctx.fillRect(0, 0, W, topH);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, topH - 6, W, 6);
      ctx.clip();
      ctx.fillStyle = "#d4ff00";
      ctx.fillRect(0, topH - 6, W, 6);
      ctx.fillStyle = "#0b0c10";
      for (let hx = -20; hx < W + 40; hx += 28) {
        ctx.beginPath();
        ctx.moveTo(hx, topH - 6);
        ctx.lineTo(hx + 12, topH - 6);
        ctx.lineTo(hx + 4, topH);
        ctx.lineTo(hx - 8, topH);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // 左上斜めタグ
      ctx.fillStyle = "#d4ff00";
      ctx.beginPath();
      ctx.moveTo(28, 18);
      ctx.lineTo(188, 18);
      ctx.lineTo(176, 40);
      ctx.lineTo(28, 40);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#0b0c10";
      ctx.font = `900 12.5px ${NUM_FONT}`;
      ctx.fillText("PROXY SQUAD", 42, 34);

      ctx.fillStyle = "#ffffff";
      ctx.font = `900 ${isMobile ? 36 : 38}px ${JP_FONT}`;
      ctx.fillText(title || "ZZZ SQUAD", 28, isMobile ? 96 : 86);

      const totalPartyScore = members.slice(0, 3).reduce((sum, m, idx) => {
        if (memberScores && typeof memberScores[idx] === "number") {
          return sum + memberScores[idx];
        }
        const preset = inferZzzPreset(m);
        return (
          sum +
          m.discs.reduce((a, d) => a + calcZzzDiscScore(d, preset.scoreBasis), 0)
        );
      }, 0);

      ctx.textAlign = "right";
      ctx.fillStyle = "#9ca3af";
      ctx.font = `700 ${isMobile ? 13 : 12.5}px ${NUM_FONT}`;
      ctx.fillText("SQUAD TOTAL", W - 28, isMobile ? 36 : 34);
      ctx.fillStyle = "#d4ff00";
      ctx.font = `900 ${isMobile ? 46 : 46}px ${NUM_FONT}`;
      ctx.fillText(`${totalPartyScore.toFixed(1)} pt`, W - 28, isMobile ? 96 : 86);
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
