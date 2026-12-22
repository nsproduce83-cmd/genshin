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

      const W = 1200;
      const H = 675;
      canvas.width = W;
      canvas.height = H;

      const elemColor = HSR_ELEMENT_COLORS[character.element] || "#e4c378";
      const totalRank = getHsrTotalRank(totalScore);
      const isSS = totalRank.tone === "ss";
      const basisLabel =
        HSR_SCORE_BASIS_OPTIONS.find((o) => o.id === scoreBasis)?.label ?? "";

      // 1. 背景ベース（星穹ネイビー＆深淵グラデーション）
      const bg = ctx.createLinearGradient(0, 0, W, H);
      if (isSS) {
        bg.addColorStop(0, "#12100b");
        bg.addColorStop(0.45, "#0e152c");
        bg.addColorStop(1, "#090e20");
      } else {
        bg.addColorStop(0, "#0b1024");
        bg.addColorStop(0.55, "#101834");
        bg.addColorStop(1, "#090d1e");
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // 繊細な星図（天球儀リング）装飾（右側のみ控えめに）
      ctx.save();
      ctx.strokeStyle = isSS
        ? "rgba(243, 220, 155, 0.08)"
        : "rgba(216, 180, 103, 0.055)";
      ctx.lineWidth = 1;
      for (let r = 130; r <= 350; r += 55) {
        ctx.beginPath();
        ctx.arc(1070, 110, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      // 立ち絵背後の柔らかい属性オーラ（背景と自然になじませる）
      const glow = ctx.createRadialGradient(255, 320, 30, 255, 320, 420);
      glow.addColorStop(0, `${elemColor}42`);
      glow.addColorStop(0.5, `${elemColor}16`);
      glow.addColorStop(1, "rgba(11, 16, 36, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, 660, H);

      // SSランク時は右上にゴールドグロー
      if (isSS) {
        const goldGlow = ctx.createRadialGradient(980, 80, 10, 980, 80, 380);
        goldGlow.addColorStop(0, "rgba(243, 220, 155, 0.2)");
        goldGlow.addColorStop(1, "rgba(243, 220, 155, 0)");
        ctx.fillStyle = goldGlow;
        ctx.fillRect(0, 0, W, H);
      }

      // 2. 立ち絵描画（境界線が出ないように全周囲を柔らかいグラデーションで溶かす）
      const portrait = await loadImg(character.portraitUrl || character.iconUrl);
      if (cancelled) return;
      if (portrait) {
        const scale = Math.max(520 / portrait.width, 620 / portrait.height);
        const dw = portrait.width * scale;
        const dh = portrait.height * scale;
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, 560, H);
        ctx.clip();
        ctx.drawImage(portrait, 255 - dw / 2, 340 - dh / 2, dw, dh);
        ctx.restore();

        // 右辺を背景色へ滑らかにフェードアウト（パツッと切れないように広く溶かす）
        const rightFade = ctx.createLinearGradient(290, 0, 560, 0);
        rightFade.addColorStop(0, "rgba(11, 16, 36, 0)");
        rightFade.addColorStop(0.45, "rgba(11, 16, 36, 0.45)");
        rightFade.addColorStop(0.82, "rgba(11, 16, 36, 0.92)");
        rightFade.addColorStop(1, "rgba(11, 16, 36, 1)");
        ctx.fillStyle = rightFade;
        ctx.fillRect(290, 0, 275, H);

        // 左端もわずかにビネットを入れてフレームに馴染ませる
        const leftFade = ctx.createLinearGradient(0, 0, 75, 0);
        leftFade.addColorStop(0, "rgba(11, 16, 36, 0.65)");
        leftFade.addColorStop(1, "rgba(11, 16, 36, 0)");
        ctx.fillStyle = leftFade;
        ctx.fillRect(0, 0, 75, H);
      }

      // 上下グラデーションマスク（文字視認性確保＆背景への一体感）
      const topMask = ctx.createLinearGradient(0, 0, 0, 175);
      topMask.addColorStop(0, "rgba(11, 16, 36, 0.9)");
      topMask.addColorStop(0.6, "rgba(11, 16, 36, 0.45)");
      topMask.addColorStop(1, "rgba(11, 16, 36, 0)");
      ctx.fillStyle = topMask;
      ctx.fillRect(0, 0, 560, 175);

      const botMask = ctx.createLinearGradient(0, 420, 0, H);
      botMask.addColorStop(0, "rgba(11, 16, 36, 0)");
      botMask.addColorStop(0.5, "rgba(11, 16, 36, 0.72)");
      botMask.addColorStop(1, "rgba(11, 16, 36, 0.98)");
      ctx.fillStyle = botMask;
      ctx.fillRect(0, 420, 560, H - 420);

      // 3. 左上：属性バー・キャラ名・Lv/星魂バッジ
      ctx.fillStyle = elemColor;
      ctx.fillRect(30, 30, 4, 82);

      ctx.fillStyle = "#e4c378";
      ctx.font = `700 12.5px ${NUM_FONT}`;
      ctx.fillText(
        `HONKAI: STAR RAIL  /  ${character.elementLabel} • ${character.pathLabel}`,
        46,
        44
      );

      ctx.fillStyle = "#fffdf7";
      ctx.font = `800 40px ${JP_FONT}`;
      ctx.fillText(character.name, 44, 92);

      // Lv・星魂ピル
      const badges = [
        `Lv.${character.level}`,
        `E${character.rank}`,
        `軌跡 ${character.skillLevels.join("/")}`,
      ];
      let bx = 46;
      badges.forEach((b, bi) => {
        ctx.font = `700 13px ${bi === 2 ? JP_FONT : NUM_FONT}`;
        const tw = ctx.measureText(b).width;
        drawRoundedRect(ctx, bx, 106, tw + 18, 24, 6);
        ctx.fillStyle =
          bi === 1 ? `${elemColor}38` : "rgba(255, 255, 255, 0.1)";
        ctx.fill();
        ctx.strokeStyle =
          bi === 1 ? `${elemColor}bb` : "rgba(255, 255, 255, 0.18)";
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = bi === 1 ? "#fffdf7" : "#dbe4f5";
        ctx.fillText(b, bx + 9, 123);
        bx += tw + 26;
      });

      // 4. 左下：光円錐グラスカード＆クレジット
      if (character.lightCone) {
        const lcImg = await loadImg(character.lightCone.iconUrl);
        if (cancelled) return;
        drawRoundedRect(ctx, 28, 498, 434, 78, 14);
        ctx.fillStyle = "rgba(11, 16, 35, 0.88)";
        ctx.fill();
        ctx.strokeStyle = "rgba(228, 195, 120, 0.48)";
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // 左端ゴールドバー
        drawRoundedRect(ctx, 28, 498, 5, 78, 3);
        ctx.fillStyle = "#e4c378";
        ctx.fill();

        if (lcImg) {
          ctx.drawImage(lcImg, 44, 508, 58, 58);
        }
        ctx.fillStyle = "#e4c378";
        ctx.font = `700 12px ${NUM_FONT}`;
        ctx.fillText(
          `LIGHT CONE  •  Lv.${character.lightCone.level}  •  S${character.lightCone.rank}`,
          114,
          526
        );
        ctx.fillStyle = "#fffdf7";
        ctx.font = `700 17px ${JP_FONT}`;
        ctx.fillText(character.lightCone.name.slice(0, 18), 114, 554);
      }

      ctx.fillStyle = "#9aa7c4";
      ctx.font = `600 13px ${JP_FONT}`;
      ctx.fillText(
        `${player.nickname}${hideUid ? "" : `  |  UID ${player.uid}`}`,
        32,
        608
      );
      ctx.fillStyle = "rgba(228, 195, 120, 0.85)";
      ctx.font = `700 12.5px ${NUM_FONT}`;
      ctx.fillText("NSPRODUCE LAB  •  lab.nsproduce.com/hsr", 32, 636);

      // 5. 右上ヒーロー：スコア＆ランク＆主要ステ
      drawRoundedRect(ctx, 512, 24, 660, 126, 16);
      const heroBg = ctx.createLinearGradient(512, 24, 1172, 150);
      heroBg.addColorStop(0, "rgba(18, 25, 52, 0.94)");
      heroBg.addColorStop(1, "rgba(12, 17, 36, 0.92)");
      ctx.fillStyle = heroBg;
      ctx.fill();
      ctx.strokeStyle = isSS
        ? "rgba(243, 220, 155, 0.82)"
        : "rgba(216, 180, 103, 0.42)";
      ctx.lineWidth = isSS ? 1.8 : 1.2;
      ctx.stroke();

      // スコアラベル
      ctx.fillStyle = "#e4c378";
      ctx.font = `700 11.5px ${NUM_FONT}`;
      ctx.fillText("RELIC TOTAL SCORE", 534, 48);

      ctx.fillStyle = "#9aa7c4";
      ctx.font = `600 11px ${JP_FONT}`;
      ctx.fillText(`(${basisLabel})`, 666, 48);

      // 特大グラデーションスコア数字
      const scoreGrad = ctx.createLinearGradient(0, 62, 0, 128);
      scoreGrad.addColorStop(0, "#ffffff");
      scoreGrad.addColorStop(1, "#f3dc9b");
      ctx.fillStyle = scoreGrad;
      ctx.font = `700 62px ${NUM_FONT}`;
      const scoreText = totalScore.toFixed(1);
      ctx.fillText(scoreText, 532, 116);
      const scoreW = ctx.measureText(scoreText).width;

      ctx.fillStyle = "#d8b467";
      ctx.font = `700 20px ${NUM_FONT}`;
      ctx.fillText("pt", 538 + scoreW, 114);

      // ランクエンブレム（斜めカット風バッジ）
      const rankX = 762;
      const rankY = 58;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(rankX + 12, rankY);
      ctx.lineTo(rankX + 86, rankY);
      ctx.lineTo(rankX + 74, rankY + 62);
      ctx.lineTo(rankX, rankY + 62);
      ctx.closePath();
      const rankGrad = ctx.createLinearGradient(rankX, rankY, rankX + 86, rankY + 62);
      if (isSS) {
        rankGrad.addColorStop(0, "#fae7b0");
        rankGrad.addColorStop(1, "#c28c2c");
      } else {
        rankGrad.addColorStop(0, elemColor);
        rankGrad.addColorStop(1, "#1e293b");
      }
      ctx.fillStyle = rankGrad;
      ctx.fill();
      ctx.fillStyle = isSS ? "#161004" : "#ffffff";
      ctx.font = `700 30px ${NUM_FONT}`;
      ctx.textAlign = "center";
      ctx.fillText(totalRank.rank, rankX + 43, rankY + 42);
      ctx.textAlign = "left";
      ctx.restore();

      // 縦区切り線
      ctx.strokeStyle = "rgba(216, 180, 103, 0.24)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(868, 40);
      ctx.lineTo(868, 134);
      ctx.stroke();

      // 主要ステータス（2列すっきりグリッド）
      const statPairs: [string, string][] = [
        ["HP", character.stats.hp.toLocaleString()],
        ["ATK", character.stats.atk.toLocaleString()],
        ["SPD", character.stats.spd.toFixed(1)],
        ["CRIT", `${character.stats.critRate.toFixed(1)}% / ${character.stats.critDmg.toFixed(1)}%`],
        ["BREAK", `${character.stats.breakEffect.toFixed(1)}%`],
        ["DEF", character.stats.def.toLocaleString()],
      ];
      statPairs.forEach(([label, val], idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const sx = 886 + col * 140;
        const sy = 48 + row * 34;
        ctx.fillStyle = "#8a99b8";
        ctx.font = `700 10.5px ${NUM_FONT}`;
        ctx.fillText(label, sx, sy);
        ctx.fillStyle = label === "SPD" || label === "CRIT" ? "#f3dc9b" : "#fffdf7";
        ctx.font = `700 14.5px ${NUM_FONT}`;
        ctx.fillText(val, sx, sy + 17);
      });

      // 6. 右下：遺物6部位カード（2列×3行・有効ステハイライト付き）
      const relicImgs = await Promise.all(
        character.relics.slice(0, 6).map((r) => loadImg(r.iconUrl))
      );
      if (cancelled) return;

      character.relics.slice(0, 6).forEach((relic, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const rx = 512 + col * 336;
        const ry = 166 + row * 162;
        const rw = 324;
        const rh = 150;
        const pScore = calcHsrRelicScore(relic, scoreBasis);
        const pRank = getHsrPieceRank(pScore);
        const pAccent =
          pRank.tone === "ss"
            ? "#f3dc9b"
            : pRank.tone === "s"
              ? "#c084fc"
              : pRank.tone === "a"
                ? "#56ccf2"
                : "#64748b";

        drawRoundedRect(ctx, rx, ry, rw, rh, 14);
        ctx.fillStyle = "rgba(13, 19, 40, 0.92)";
        ctx.fill();
        ctx.strokeStyle =
          pRank.tone === "ss"
            ? "rgba(243, 220, 155, 0.52)"
            : "rgba(216, 180, 103, 0.24)";
        ctx.lineWidth = 1;
        ctx.stroke();

        // 左端ランクアクセントバー
        drawRoundedRect(ctx, rx, ry + 12, 4, rh - 24, 2);
        ctx.fillStyle = pAccent;
        ctx.fill();

        const rImg = relicImgs[idx];
        if (rImg) {
          ctx.drawImage(rImg, rx + 12, ry + 11, 44, 44);
        }

        // 部位＆強化Lv
        ctx.fillStyle = "#9aa7c4";
        ctx.font = `700 11px ${JP_FONT}`;
        ctx.fillText(`${relic.slotLabel}`, rx + 64, ry + 26);

        ctx.fillStyle = "#e4c378";
        ctx.font = `700 11px ${NUM_FONT}`;
        ctx.fillText(`+${relic.level}`, rx + 106, ry + 26);

        // メインステ
        ctx.fillStyle = "#fffdf7";
        ctx.font = `700 13.5px ${JP_FONT}`;
        ctx.fillText(relic.mainStat.label.slice(0, 7), rx + 64, ry + 48);

        ctx.fillStyle = "#f3dc9b";
        ctx.font = `700 14.5px ${NUM_FONT}`;
        const mainLblW = ctx.measureText(relic.mainStat.label.slice(0, 7)).width;
        ctx.fillText(relic.mainStat.display, rx + 70 + mainLblW, ry + 48);

        // 部位スコアピル（右上）
        drawRoundedRect(ctx, rx + rw - 88, ry + 12, 76, 26, 8);
        ctx.fillStyle =
          pRank.tone === "ss"
            ? "rgba(243, 220, 155, 0.2)"
            : "rgba(255, 255, 255, 0.06)";
        ctx.fill();
        ctx.fillStyle = pAccent;
        ctx.font = `700 13.5px ${NUM_FONT}`;
        ctx.textAlign = "center";
        ctx.fillText(`${pScore.toFixed(1)} ${pRank.rank}`, rx + rw - 50, ry + 30);
        ctx.textAlign = "left";

        // 区切り線
        ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
        ctx.beginPath();
        ctx.moveTo(rx + 14, ry + 62);
        ctx.lineTo(rx + rw - 14, ry + 62);
        ctx.stroke();

        // サブステ（有効ステはゴールド強調）
        relic.substats.slice(0, 4).forEach((sub, si) => {
          const sy = ry + 82 + si * 19;
          const hi = isHighlightedSub(sub.field, scoreBasis);
          ctx.fillStyle = hi ? "#f4e6c2" : "#8e9db8";
          ctx.font = `${hi ? 700 : 500} 11.5px ${JP_FONT}`;
          ctx.fillText(sub.label, rx + 16, sy);

          ctx.fillStyle = hi ? "#f3dc9b" : "#dce4f2";
          ctx.font = `700 13px ${NUM_FONT}`;
          ctx.textAlign = "right";
          ctx.fillText(sub.display, rx + rw - 16, sy);
          ctx.textAlign = "left";
        });
      });

      // 7. 外枠ゴールドフレーム
      drawRoundedRect(ctx, 8, 8, W - 16, H - 16, 18);
      ctx.strokeStyle = isSS
        ? "rgba(243, 220, 155, 0.85)"
        : "rgba(216, 180, 103, 0.42)";
      ctx.lineWidth = isSS ? 2.2 : 1.5;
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
