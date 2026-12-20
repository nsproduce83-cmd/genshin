"use client";

import { useEffect, useState } from "react";
import {
  SCORE_BASIS_OPTIONS,
  getPieceRank,
  getTotalRank,
} from "@/libs/genshin/calculator";
import type {
  GenshinArtifact,
  GenshinCharacter,
  GenshinPlayerResponse,
  ScoreBasis,
} from "@/libs/genshin/types";

type CardTheme = "light" | "dark";

type Props = {
  open: boolean;
  onClose: () => void;
  player: GenshinPlayerResponse;
  character: GenshinCharacter;
  accentColor: string;
  scoreBasis: ScoreBasis;
  totalScore: number;
  artifactScores: { artifact: GenshinArtifact; score: number }[];
};

const SLOT_SHORT_LABELS: Record<string, string> = {
  EQUIP_BRACER: "花",
  EQUIP_NECKLACE: "羽",
  EQUIP_SHOES: "時計",
  EQUIP_RING: "杯",
  EQUIP_DRESS: "冠",
};

function loadProxyImage(url?: string): Promise<HTMLImageElement | null> {
  if (!url) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = `/api/enka/image?url=${encodeURIComponent(url)}`;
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
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function truncateText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let result = text;
  while (result.length > 1 && ctx.measureText(`${result}…`).width > maxWidth) {
    result = result.slice(0, -1);
  }
  return `${result}…`;
}

export default function ScoreShareCardModal({
  open,
  onClose,
  player,
  character,
  accentColor,
  scoreBasis,
  totalScore,
  artifactScores,
}: Props) {
  const [cardTheme, setCardTheme] = useState<CardTheme>("light");
  const [showUid, setShowUid] = useState(true);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const totalRank = getTotalRank(totalScore);
  const basisInfo = SCORE_BASIS_OPTIONS.find((o) => o.id === scoreBasis);
  const basisLabel = basisInfo?.label ?? "攻撃力基準";

  const shareText = [
    `✦ 原神ビルドカード｜${character.name}（Lv.${character.level} / ${character.constellation}凸）`,
    `聖遺物スコア：${totalScore.toFixed(1)}pt【${totalRank.rank}ランク】（${basisLabel}）`,
    `会心率 ${character.stats.critRate.toFixed(1)}% / 会心ダメ ${character.stats.critDmg.toFixed(1)}%`,
    `https://lab.nsproduce.com/genshin #原神 #原神ビルドカード`,
  ].join("\n");

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  const handleShareX = () => {
    const intentUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
      shareText
    )}`;
    window.open(intentUrl, "_blank", "noopener,noreferrer");
  };

  const handleDownloadPng = async () => {
    setSaving(true);
    try {
      const W = 1200;
      const H = 675;
      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const isLight = cardTheme === "light";
      const [charImg, weaponImg] = await Promise.all([
        loadProxyImage(character.iconUrl),
        loadProxyImage(character.weapon?.iconUrl),
      ]);

      // 背景グラデーション
      const bgGrad = ctx.createLinearGradient(0, 0, W, H);
      if (isLight) {
        bgGrad.addColorStop(0, "#e7f3ff");
        bgGrad.addColorStop(0.48, "#fafbff");
        bgGrad.addColorStop(1, "#fcf5e6");
      } else {
        bgGrad.addColorStop(0, "#10182b");
        bgGrad.addColorStop(0.5, "#17223b");
        bgGrad.addColorStop(1, "#1e2038");
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // 元素カラーの柔らかなオーラ
      const orb1 = ctx.createRadialGradient(140, 120, 10, 140, 120, 340);
      orb1.addColorStop(0, isLight ? `${accentColor}2e` : `${accentColor}44`);
      orb1.addColorStop(1, `${accentColor}00`);
      ctx.fillStyle = orb1;
      ctx.fillRect(0, 0, W, H);

      const orb2 = ctx.createRadialGradient(W - 130, H - 100, 10, W - 130, H - 100, 360);
      orb2.addColorStop(0, isLight ? "rgba(212, 175, 90, 0.24)" : "rgba(212, 175, 90, 0.2)");
      orb2.addColorStop(1, "rgba(212, 175, 90, 0)");
      ctx.fillStyle = orb2;
      ctx.fillRect(0, 0, W, H);

      // 外枠・内枠のゴールドライン（名刺フレーム）
      const goldBorder = isLight ? "rgba(197, 155, 72, 0.55)" : "rgba(229, 201, 133, 0.45)";
      const goldSoft = isLight ? "rgba(197, 155, 72, 0.26)" : "rgba(229, 201, 133, 0.22)";
      const cardFill = isLight ? "rgba(255, 255, 255, 0.8)" : "rgba(17, 25, 45, 0.72)";
      const subCardFill = isLight ? "rgba(244, 248, 255, 0.9)" : "rgba(27, 38, 66, 0.82)";
      const textMain = isLight ? "#1e2a42" : "#f1f5f9";
      const textMuted = isLight ? "#5b6a84" : "#94a3b8";
      const goldText = isLight ? "#a67c2e" : "#e5c985";

      drawRoundedRect(ctx, 20, 20, W - 40, H - 40, 24);
      ctx.strokeStyle = goldBorder;
      ctx.lineWidth = 2;
      ctx.stroke();

      drawRoundedRect(ctx, 30, 30, W - 60, H - 60, 18);
      ctx.strokeStyle = goldSoft;
      ctx.lineWidth = 1;
      ctx.stroke();

      // 四隅の✦星マーク
      ctx.fillStyle = goldText;
      ctx.font = "16px serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("✦", 44, 44);
      ctx.fillText("✦", W - 44, 44);
      ctx.fillText("✦", 44, H - 44);
      ctx.fillText("✦", W - 44, H - 44);

      // ヘッダー帯
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = goldText;
      ctx.font = "700 13px 'Montserrat', sans-serif";
      ctx.fillText("✦ GENSHIN BUILD CARD", 60, 74);

      ctx.fillStyle = textMain;
      ctx.font = "700 34px 'Shippori Mincho', 'Noto Sans JP', serif";
      ctx.fillText(character.name, 60, 114);

      ctx.fillStyle = textMuted;
      ctx.font = "600 15px 'Noto Sans JP', sans-serif";
      ctx.fillText(
        `Lv.${character.level}  ／  ${character.constellation}凸  ／  天賦 ${character.talents.join(" / ")}`,
        60,
        142
      );

      // 右上プレイヤー名・UID
      ctx.textAlign = "right";
      ctx.fillStyle = textMain;
      ctx.font = "700 20px 'Shippori Mincho', 'Noto Sans JP', serif";
      ctx.fillText(player.nickname, W - 60, 96);

      ctx.fillStyle = textMuted;
      ctx.font = "600 13px 'Noto Sans JP', sans-serif";
      const playerSub = showUid
        ? `UID: ${player.uid}  |  冒険ランク ${player.level}`
        : `冒険ランク ${player.level}  |  世界ランク ${player.worldLevel}`;
      ctx.fillText(playerSub, W - 60, 122);

      // 区切り線
      ctx.beginPath();
      ctx.moveTo(60, 160);
      ctx.lineTo(W - 60, 160);
      ctx.strokeStyle = goldSoft;
      ctx.lineWidth = 1;
      ctx.stroke();

      // ===== 左カラム（キャラアイコン＆武器＆セット効果）=====
      const col1X = 60;
      const col1W = 310;
      const contentY = 184;
      const contentH = 408;

      drawRoundedRect(ctx, col1X, contentY, col1W, contentH, 16);
      ctx.fillStyle = cardFill;
      ctx.fill();
      ctx.strokeStyle = goldSoft;
      ctx.stroke();

      // キャラアイコン円
      const cx = col1X + col1W / 2;
      const cy = contentY + 86;
      const radius = 58;

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fillStyle = subCardFill;
      ctx.fill();
      ctx.clip();
      if (charImg) {
        ctx.drawImage(charImg, cx - radius, cy - radius, radius * 2, radius * 2);
      } else {
        ctx.fillStyle = accentColor;
        ctx.font = "700 42px serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(character.name.slice(0, 1), cx, cy);
      }
      ctx.restore();

      ctx.beginPath();
      ctx.arc(cx, cy, radius + 2, 0, Math.PI * 2);
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 3;
      ctx.stroke();

      // 装備武器ボックス
      const wBoxX = col1X + 18;
      const wBoxY = contentY + 170;
      const wBoxW = col1W - 36;
      const wBoxH = 112;

      drawRoundedRect(ctx, wBoxX, wBoxY, wBoxW, wBoxH, 12);
      ctx.fillStyle = subCardFill;
      ctx.fill();
      ctx.strokeStyle = goldSoft;
      ctx.stroke();

      if (character.weapon) {
        if (weaponImg) {
          ctx.save();
          drawRoundedRect(ctx, wBoxX + 12, wBoxY + 24, 64, 64, 10);
          ctx.clip();
          ctx.drawImage(weaponImg, wBoxX + 12, wBoxY + 24, 64, 64);
          ctx.restore();
        }
        ctx.textAlign = "left";
        ctx.textBaseline = "alphabetic";
        ctx.fillStyle = goldText;
        ctx.font = "700 10px 'Montserrat', sans-serif";
        ctx.fillText("WEAPON", wBoxX + 86, wBoxY + 32);

        ctx.fillStyle = textMain;
        ctx.font = "700 15px 'Noto Sans JP', sans-serif";
        ctx.fillText(
          truncateText(ctx, character.weapon.name, wBoxW - 98),
          wBoxX + 86,
          wBoxY + 54
        );

        ctx.fillStyle = textMuted;
        ctx.font = "600 12px 'Noto Sans JP', sans-serif";
        ctx.fillText(
          `Lv.${character.weapon.level} / 精錬${character.weapon.refinement}`,
          wBoxX + 86,
          wBoxY + 75
        );

        const subStr = character.weapon.subStat
          ? `基礎ATK ${character.weapon.baseAtk} / ${character.weapon.subStat.label} ${character.weapon.subStat.value}${character.weapon.subStat.isPercent ? "%" : ""}`
          : `基礎攻撃力 ${character.weapon.baseAtk}`;
        ctx.fillText(
          truncateText(ctx, subStr, wBoxW - 98),
          wBoxX + 86,
          wBoxY + 95
        );
      }

      // 聖遺物セット効果
      ctx.textAlign = "left";
      ctx.fillStyle = goldText;
      ctx.font = "700 10px 'Montserrat', sans-serif";
      ctx.fillText("SET BONUS", wBoxX, contentY + 312);

      let setY = contentY + 334;
      const bonuses =
        character.setBonuses.length > 0
          ? character.setBonuses.slice(0, 2)
          : [{ name: "セット効果なし", count: 0 }];
      bonuses.forEach((b) => {
        drawRoundedRect(ctx, wBoxX, setY - 14, wBoxW, 28, 8);
        ctx.fillStyle = subCardFill;
        ctx.fill();
        ctx.fillStyle = textMain;
        ctx.font = "600 12px 'Noto Sans JP', sans-serif";
        const label = b.count > 0 ? `${b.name} (${b.count}セット)` : b.name;
        ctx.fillText(truncateText(ctx, label, wBoxW - 20), wBoxX + 10, setY + 5);
        setY += 36;
      });

      // ===== 中央カラム（主要ステータス）=====
      const col2X = col1X + col1W + 20;
      const col2W = 390;

      drawRoundedRect(ctx, col2X, contentY, col2W, contentH, 16);
      ctx.fillStyle = cardFill;
      ctx.fill();
      ctx.strokeStyle = goldSoft;
      ctx.stroke();

      ctx.textAlign = "left";
      ctx.fillStyle = goldText;
      ctx.font = "700 11px 'Montserrat', sans-serif";
      ctx.fillText("CHARACTER STATUS", col2X + 20, contentY + 30);

      const statRows: [string, string][] = [
        ["HP上限", character.stats.maxHp.toLocaleString()],
        ["攻撃力", character.stats.atk.toLocaleString()],
        ["防御力", character.stats.def.toLocaleString()],
        ["元素熟知", character.stats.em.toLocaleString()],
        ["会心率", `${character.stats.critRate.toFixed(1)}%`],
        ["会心ダメージ", `${character.stats.critDmg.toFixed(1)}%`],
        ["元素チャージ効率", `${character.stats.er.toFixed(1)}%`],
        [
          character.stats.elemDmgLabel,
          `${character.stats.elemDmgBonus.toFixed(1)}%`,
        ],
      ];

      statRows.forEach(([label, val], idx) => {
        const y = contentY + 50 + idx * 43;
        drawRoundedRect(ctx, col2X + 18, y, col2W - 36, 36, 9);
        ctx.fillStyle = subCardFill;
        ctx.fill();

        ctx.textAlign = "left";
        ctx.fillStyle = textMuted;
        ctx.font = "600 13px 'Noto Sans JP', sans-serif";
        ctx.fillText(truncateText(ctx, label, 180), col2X + 32, y + 23);

        ctx.textAlign = "right";
        ctx.fillStyle =
          idx === 4 || idx === 5 ? accentColor : textMain;
        ctx.font = "700 15px 'Montserrat', 'Noto Sans JP', sans-serif";
        ctx.fillText(val, col2X + col2W - 32, y + 23);
      });

      // ===== 右カラム（トータルスコア＆5部位内訳）=====
      const col3X = col2X + col2W + 20;
      const col3W = W - 60 - col3X;

      drawRoundedRect(ctx, col3X, contentY, col3W, contentH, 16);
      ctx.fillStyle = cardFill;
      ctx.fill();
      ctx.strokeStyle = goldSoft;
      ctx.stroke();

      ctx.textAlign = "left";
      ctx.fillStyle = goldText;
      ctx.font = "700 11px 'Montserrat', sans-serif";
      ctx.fillText("ARTIFACT SCORE", col3X + 20, contentY + 30);

      // ランクバッジ
      const badgeW = 58;
      const badgeH = 28;
      const badgeX = col3X + col3W - 20 - badgeW;
      const badgeY = contentY + 18;
      drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 14);
      ctx.fillStyle =
        totalRank.tone === "ss"
          ? "#e59826"
          : totalRank.tone === "s"
            ? "#7c6cf0"
            : totalRank.tone === "a"
              ? "#2f8ee0"
              : "#64748b";
      ctx.fill();

      ctx.textAlign = "center";
      ctx.fillStyle = "#ffffff";
      ctx.font = "800 15px 'Montserrat', sans-serif";
      ctx.fillText(totalRank.rank, badgeX + badgeW / 2, badgeY + 19);

      // トータルスコア数値
      ctx.textAlign = "left";
      ctx.fillStyle = accentColor;
      ctx.font = "800 54px 'Montserrat', sans-serif";
      ctx.fillText(totalScore.toFixed(1), col3X + 20, contentY + 96);

      const scoreWidth = ctx.measureText(totalScore.toFixed(1)).width;
      ctx.fillStyle = textMuted;
      ctx.font = "700 18px 'Montserrat', sans-serif";
      ctx.fillText("pt", col3X + 28 + scoreWidth, contentY + 96);

      ctx.fillStyle = textMuted;
      ctx.font = "600 12px 'Noto Sans JP', sans-serif";
      ctx.fillText(`判定基準：${basisLabel}`, col3X + 20, contentY + 122);

      // 5部位内訳
      artifactScores.slice(0, 5).forEach(({ artifact, score }, idx) => {
        const y = contentY + 142 + idx * 50;
        const pRank = getPieceRank(score);

        drawRoundedRect(ctx, col3X + 18, y, col3W - 36, 42, 10);
        ctx.fillStyle = subCardFill;
        ctx.fill();

        // 部位ピル
        const slotShort = SLOT_SHORT_LABELS[artifact.slot] ?? artifact.slotLabel;
        drawRoundedRect(ctx, col3X + 26, y + 9, 44, 24, 6);
        ctx.fillStyle = isLight ? "rgba(197, 155, 72, 0.16)" : "rgba(229, 201, 133, 0.16)";
        ctx.fill();

        ctx.textAlign = "center";
        ctx.fillStyle = goldText;
        ctx.font = "700 11px 'Noto Sans JP', sans-serif";
        ctx.fillText(slotShort, col3X + 48, y + 25);

        // メインステ
        ctx.textAlign = "left";
        ctx.fillStyle = textMuted;
        ctx.font = "600 11.5px 'Noto Sans JP', sans-serif";
        const mainText = `${artifact.mainStat.label} ${artifact.mainStat.value}${artifact.mainStat.isPercent ? "%" : ""}`;
        ctx.fillText(
          truncateText(ctx, mainText, col3W - 180),
          col3X + 80,
          y + 25
        );

        // スコア＆ランク
        ctx.textAlign = "right";
        ctx.fillStyle = textMain;
        ctx.font = "700 15px 'Montserrat', sans-serif";
        ctx.fillText(score.toFixed(1), col3X + col3W - 60, y + 26);

        ctx.fillStyle =
          pRank.tone === "ss"
            ? "#d98218"
            : pRank.tone === "s"
              ? "#7c6cf0"
              : accentColor;
        ctx.font = "800 12px 'Montserrat', sans-serif";
        ctx.fillText(pRank.rank, col3X + col3W - 28, y + 25);
      });

      // フッター帯
      ctx.textAlign = "left";
      ctx.fillStyle = textMuted;
      ctx.font = "600 12px 'Montserrat', sans-serif";
      ctx.fillText("NSproduce Lab  •  lab.nsproduce.com/genshin", 60, H - 46);

      ctx.textAlign = "right";
      ctx.fillStyle = goldText;
      ctx.font = "600 12px 'Noto Sans JP', sans-serif";
      ctx.fillText("✦ 非公式ファンメイド ビルドカード ✦", W - 60, H - 46);

      // ダウンロード実行
      const dataUrl = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.href = dataUrl;
      link.download = `genshin-card-${character.name}-${totalScore.toFixed(1)}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="g-card-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="ビルドカード・スコアシェアプレビュー"
      onClick={onClose}
    >
      <div
        className="g-card-modal"
        onClick={(e) => e.stopPropagation()}
        style={{ "--elem-color": accentColor } as React.CSSProperties}
      >
        <div className="g-card-modal__head">
          <div>
            <span className="g-kicker">BUILD CARD PREVIEW</span>
            <h2 className="g-card-modal__title">
              スコアシェア用ビルドカード（名刺ビュー）
            </h2>
          </div>
          <button
            type="button"
            className="g-card-modal__close"
            onClick={onClose}
            aria-label="閉じる"
          >
            ✕
          </button>
        </div>

        {/* コントロールバー */}
        <div className="g-card-controls">
          <div className="g-card-controls__group">
            <span className="g-card-controls__label">カードデザイン</span>
            <div className="g-card-segmented">
              <button
                type="button"
                className={cardTheme === "light" ? "is-active" : ""}
                onClick={() => setCardTheme("light")}
              >
                ✦ 幻想ライト
              </button>
              <button
                type="button"
                className={cardTheme === "dark" ? "is-active" : ""}
                onClick={() => setCardTheme("dark")}
              >
                ☾ 星空ダーク
              </button>
            </div>
          </div>

          <label className="g-card-toggle">
            <input
              type="checkbox"
              checked={showUid}
              onChange={(e) => setShowUid(e.target.checked)}
            />
            <span>UIDをカードに表示する</span>
          </label>
        </div>

        {/* 名刺風カード本体プレビュー */}
        <div className="g-card-stage">
          <article className={`g-share-card is-${cardTheme}`}>
            <div className="g-share-card__frame">
              <span className="g-share-card__corner is-tl" aria-hidden="true">✦</span>
              <span className="g-share-card__corner is-tr" aria-hidden="true">✦</span>
              <span className="g-share-card__corner is-bl" aria-hidden="true">✦</span>
              <span className="g-share-card__corner is-br" aria-hidden="true">✦</span>

              {/* ヘッダー */}
              <header className="g-share-card__header">
                <div>
                  <span className="g-share-card__eyebrow">✦ GENSHIN BUILD CARD</span>
                  <h3 className="g-share-card__char-name">{character.name}</h3>
                  <p className="g-share-card__char-sub">
                    Lv.{character.level} ／ {character.constellation}凸 ／ 天賦{" "}
                    {character.talents.join(" / ")}
                  </p>
                </div>
                <div className="g-share-card__player">
                  <strong>{player.nickname}</strong>
                  <span>
                    {showUid
                      ? `UID: ${player.uid} ｜ 冒険ランク ${player.level}`
                      : `冒険ランク ${player.level} ｜ 世界ランク ${player.worldLevel}`}
                  </span>
                </div>
              </header>

              {/* 3カラム本体 */}
              <div className="g-share-card__body">
                {/* 左：キャラ＆武器＆セット */}
                <div className="g-share-card__col g-share-card__profile">
                  <div className="g-share-card__avatar-wrap">
                    {character.iconUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={character.iconUrl}
                        alt={character.name}
                        className="g-share-card__avatar"
                      />
                    )}
                  </div>

                  {character.weapon && (
                    <div className="g-share-card__weapon">
                      {character.weapon.iconUrl && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={character.weapon.iconUrl}
                          alt={character.weapon.name}
                          className="g-share-card__weapon-img"
                        />
                      )}
                      <div className="g-share-card__weapon-info">
                        <span className="g-share-card__mini-kicker">WEAPON</span>
                        <strong>{character.weapon.name}</strong>
                        <span>
                          Lv.{character.weapon.level} / 精錬{character.weapon.refinement}
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="g-share-card__sets">
                    <span className="g-share-card__mini-kicker">SET BONUS</span>
                    {character.setBonuses.length > 0 ? (
                      character.setBonuses.slice(0, 2).map((s) => (
                        <div key={s.name} className="g-share-card__set-pill">
                          {s.name} ({s.count}セット)
                        </div>
                      ))
                    ) : (
                      <div className="g-share-card__set-pill">セット効果なし</div>
                    )}
                  </div>
                </div>

                {/* 中央：ステータス */}
                <div className="g-share-card__col">
                  <span className="g-share-card__mini-kicker">CHARACTER STATUS</span>
                  <dl className="g-share-card__stats">
                    <div>
                      <dt>HP上限</dt>
                      <dd>{character.stats.maxHp.toLocaleString()}</dd>
                    </div>
                    <div>
                      <dt>攻撃力</dt>
                      <dd>{character.stats.atk.toLocaleString()}</dd>
                    </div>
                    <div>
                      <dt>防御力</dt>
                      <dd>{character.stats.def.toLocaleString()}</dd>
                    </div>
                    <div>
                      <dt>元素熟知</dt>
                      <dd>{character.stats.em.toLocaleString()}</dd>
                    </div>
                    <div className="is-accent">
                      <dt>会心率</dt>
                      <dd>{character.stats.critRate.toFixed(1)}%</dd>
                    </div>
                    <div className="is-accent">
                      <dt>会心ダメージ</dt>
                      <dd>{character.stats.critDmg.toFixed(1)}%</dd>
                    </div>
                    <div>
                      <dt>元素チャージ効率</dt>
                      <dd>{character.stats.er.toFixed(1)}%</dd>
                    </div>
                    <div>
                      <dt>{character.stats.elemDmgLabel}</dt>
                      <dd>{character.stats.elemDmgBonus.toFixed(1)}%</dd>
                    </div>
                  </dl>
                </div>

                {/* 右：トータルスコア＆5部位 */}
                <div className="g-share-card__col">
                  <div className="g-share-card__score-top">
                    <span className="g-share-card__mini-kicker">ARTIFACT SCORE</span>
                    <span className={`g-rank-badge is-sm is-${totalRank.tone}`}>
                      {totalRank.rank}
                    </span>
                  </div>
                  <div className="g-share-card__score-num">
                    <strong>{totalScore.toFixed(1)}</strong>
                    <span>pt</span>
                  </div>
                  <p className="g-share-card__basis">判定基準：{basisLabel}</p>

                  <ul className="g-share-card__pieces">
                    {artifactScores.slice(0, 5).map(({ artifact, score }) => {
                      const pRank = getPieceRank(score);
                      return (
                        <li key={artifact.slot}>
                          <span className="g-share-card__slot-tag">
                            {SLOT_SHORT_LABELS[artifact.slot] ?? artifact.slotLabel}
                          </span>
                          <span className="g-share-card__piece-main">
                            {artifact.mainStat.label} {artifact.mainStat.value}
                            {artifact.mainStat.isPercent ? "%" : ""}
                          </span>
                          <strong className="g-share-card__piece-score">
                            {score.toFixed(1)}
                          </strong>
                          <span className={`g-share-card__piece-rank is-${pRank.tone}`}>
                            {pRank.rank}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>

              {/* フッター */}
              <footer className="g-share-card__footer">
                <span>NSproduce Lab • lab.nsproduce.com/genshin</span>
                <span>✦ 非公式ファンメイド ビルドカード ✦</span>
              </footer>
            </div>
          </article>
        </div>

        {/* シェア・保存アクション */}
        <div className="g-card-modal__actions">
          <button
            type="button"
            className="g-btn g-btn--primary"
            onClick={handleDownloadPng}
            disabled={saving}
          >
            {saving ? "画像を生成中..." : "PNG画像として保存（1200×675）"}
          </button>
          <button
            type="button"
            className="g-btn g-btn--ghost"
            onClick={handleCopyText}
          >
            {copied ? "シェア用テキストをコピーしました ✓" : "スコアテキストをコピー"}
          </button>
          <button
            type="button"
            className="g-btn g-btn--ghost"
            onClick={handleShareX}
          >
            X でシェア ↗
          </button>
        </div>
      </div>
    </div>
  );
}
