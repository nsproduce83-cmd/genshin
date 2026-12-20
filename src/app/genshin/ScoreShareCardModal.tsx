"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  SCORE_BASIS_OPTIONS,
  getPieceRank,
  getTotalRank,
} from "@/libs/genshin/calculator";
import type {
  ElementType,
  GenshinArtifact,
  GenshinCharacter,
  GenshinPlayerResponse,
  ScoreBasis,
} from "@/libs/genshin/types";

type CardTheme = "splash" | "prism" | "celestia";
type RankEffectMode = "auto" | "normal" | "s" | "ss";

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

const ELEMENT_META: Record<
  ElementType,
  { en: string; jp: string; secondary: string; glow: string }
> = {
  Pyro: { en: "PYRO", jp: "炎", secondary: "#f59e0b", glow: "#ff5e3a" },
  Hydro: { en: "HYDRO", jp: "水", secondary: "#06b6d4", glow: "#38bdf8" },
  Electro: { en: "ELECTRO", jp: "雷", secondary: "#ec4899", glow: "#a855f7" },
  Cryo: { en: "CRYO", jp: "氷", secondary: "#6366f1", glow: "#22d3ee" },
  Anemo: { en: "ANEMO", jp: "風", secondary: "#34d399", glow: "#14b8a6" },
  Geo: { en: "GEO", jp: "岩", secondary: "#f97316", glow: "#eab308" },
  Dendro: { en: "DENDRO", jp: "草", secondary: "#eab308", glow: "#22c55e" },
  Unknown: { en: "TEYVAT", jp: "旅", secondary: "#38bdf8", glow: "#64748b" },
};

function deriveSplashUrl(iconUrl?: string): string {
  if (!iconUrl) return "";
  if (iconUrl.includes("UI_AvatarIcon_")) {
    return iconUrl.replace("UI_AvatarIcon_", "UI_Gacha_AvatarImg_");
  }
  return iconUrl;
}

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

function drawMagicCircle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  strokeColor: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = strokeColor;

  // 外円・内円
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.84, 0, Math.PI * 2);
  ctx.stroke();

  ctx.setLineDash([6, 8]);
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // 8芒星の幾何学ライン
  for (let i = 0; i < 8; i++) {
    const angle = (Math.PI * 2 * i) / 8;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * radius * 0.62, Math.sin(angle) * radius * 0.62);
    ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
    ctx.stroke();
  }

  // 2つの回転正方形（星形魔法陣）
  for (let s = 0; s < 2; s++) {
    ctx.save();
    ctx.rotate((Math.PI / 4) * s);
    const side = radius * 0.84 * Math.SQRT2;
    ctx.strokeRect(-side / 2, -side / 2, side, side);
    ctx.restore();
  }

  ctx.restore();
}

function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  alignX = 0.5,
  alignY = 0.28
) {
  const imgRatio = img.width / img.height;
  const boxRatio = dw / dh;
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;

  if (imgRatio > boxRatio) {
    sw = img.height * boxRatio;
    sx = (img.width - sw) * alignX;
  } else {
    sh = img.width / boxRatio;
    sy = (img.height - sh) * alignY;
  }
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

function drawSparkleStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
  alpha = 0.9
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.quadraticCurveTo(size * 0.16, -size * 0.16, size, 0);
  ctx.quadraticCurveTo(size * 0.16, size * 0.16, 0, size);
  ctx.quadraticCurveTo(-size * 0.16, size * 0.16, -size, 0);
  ctx.quadraticCurveTo(-size * 0.16, -size * 0.16, 0, -size);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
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
  const [cardTheme, setCardTheme] = useState<CardTheme>("splash");
  const [rankEffect, setRankEffect] = useState<RankEffectMode>("auto");
  const [showUid, setShowUid] = useState(true);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [splashFallback, setSplashFallback] = useState(false);
  const cardRef = useRef<HTMLElement>(null);

  const handleCardPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const el = cardRef.current;
    if (!el || activeRankTier === "normal") return;
    const rect = el.getBoundingClientRect();
    const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    const rx = (0.5 - py) * 9;
    const ry = (px - 0.5) * 11;
    el.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
    el.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
    el.style.setProperty("--rx", `${rx.toFixed(2)}deg`);
    el.style.setProperty("--ry", `${ry.toFixed(2)}deg`);
    el.style.setProperty("--holo-pos", `${(px * 100).toFixed(1)}% ${(py * 100).toFixed(1)}%`);
    el.classList.add("is-tilting");
  };

  const handleCardPointerLeave = () => {
    const el = cardRef.current;
    if (!el) return;
    el.style.setProperty("--mx", "50%");
    el.style.setProperty("--my", "35%");
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
    el.style.setProperty("--holo-pos", "50% 50%");
    el.classList.remove("is-tilting");
  };

  useEffect(() => {
    setSplashFallback(false);
  }, [character.avatarId, character.iconUrl]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  const elemMeta = ELEMENT_META[character.element];
  const splashUrl = splashFallback
    ? character.iconUrl
    : deriveSplashUrl(character.iconUrl);
  const totalRank = getTotalRank(totalScore);
  const activeRankTier: "normal" | "s" | "ss" =
    rankEffect === "auto"
      ? totalRank.tone === "ss"
        ? "ss"
        : totalRank.tone === "s"
          ? "s"
          : "normal"
      : rankEffect;
  const previewRank =
    rankEffect === "ss"
      ? { rank: "SS", tone: "ss" as const }
      : rankEffect === "s"
        ? { rank: "S", tone: "s" as const }
        : totalRank;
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

      const isCelestia = cardTheme === "celestia";
      const isPrism = cardTheme === "prism";

      const [rawSplashImg, charImg, weaponImg, ...artifactImgs] =
        await Promise.all([
          loadProxyImage(deriveSplashUrl(character.iconUrl)),
          loadProxyImage(character.iconUrl),
          loadProxyImage(character.weapon?.iconUrl),
          ...artifactScores
            .slice(0, 5)
            .map(({ artifact }) => loadProxyImage(artifact.iconUrl)),
        ]);
      const bgArtImg = rawSplashImg ?? charImg;

      // ===== 1. ベース背景グラデーション（S/SSランク特別背景対応）=====
      const bgGrad = ctx.createLinearGradient(0, 0, W, H);
      if (activeRankTier === "ss") {
        // SSランク：プレミアム・ゴールド×ロイヤルプリズム背景
        bgGrad.addColorStop(0, isCelestia ? "#fff5d6" : "#1a1130");
        bgGrad.addColorStop(0.32, isCelestia ? "#eef7ff" : "#241748");
        bgGrad.addColorStop(0.66, isCelestia ? "#fde8f8" : "#152544");
        bgGrad.addColorStop(1, isCelestia ? "#fff1cc" : "#261b12");
      } else if (activeRankTier === "s") {
        // Sランク：特別なロイヤルバイオレット×シャンパンゴールド背景
        bgGrad.addColorStop(0, isCelestia ? "#f3ebff" : "#1b1236");
        bgGrad.addColorStop(0.5, isCelestia ? "#fbf5ff" : "#25184d");
        bgGrad.addColorStop(1, isCelestia ? "#fff6e5" : "#1c1535");
      } else if (isCelestia) {
        bgGrad.addColorStop(0, "#e5f2ff");
        bgGrad.addColorStop(0.5, "#fbf9f2");
        bgGrad.addColorStop(1, "#e7f6f8");
      } else if (isPrism) {
        bgGrad.addColorStop(0, "#140b29");
        bgGrad.addColorStop(0.45, "#1f1142");
        bgGrad.addColorStop(1, "#0b1a2e");
      } else {
        bgGrad.addColorStop(0, "#0b1020");
        bgGrad.addColorStop(0.52, "#131b31");
        bgGrad.addColorStop(1, "#0c1322");
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // Sランク特別オーラ / SSランク虹彩オーラ
      if (activeRankTier === "s") {
        const sOrb = ctx.createRadialGradient(W * 0.72, H * 0.28, 20, W * 0.72, H * 0.28, 420);
        sOrb.addColorStop(0, "rgba(168, 85, 247, 0.32)");
        sOrb.addColorStop(0.55, "rgba(234, 179, 8, 0.14)");
        sOrb.addColorStop(1, "rgba(168, 85, 247, 0)");
        ctx.fillStyle = sOrb;
        ctx.fillRect(0, 0, W, H);
      } else if (activeRankTier === "ss") {
        const holoGrad = ctx.createLinearGradient(0, 0, W, H);
        holoGrad.addColorStop(0, "rgba(251, 191, 36, 0.28)");
        holoGrad.addColorStop(0.25, "rgba(236, 72, 153, 0.24)");
        holoGrad.addColorStop(0.5, "rgba(56, 189, 248, 0.28)");
        holoGrad.addColorStop(0.75, "rgba(168, 85, 247, 0.24)");
        holoGrad.addColorStop(1, "rgba(250, 204, 21, 0.3)");
        ctx.fillStyle = holoGrad;
        ctx.fillRect(0, 0, W, H);
      }

      // ===== 2. 斜めスラッシュ帯＆奇抜グラフィックレイヤー =====
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(540, 0);
      ctx.lineTo(390, H);
      ctx.lineTo(0, H);
      ctx.closePath();
      const slashGrad = ctx.createLinearGradient(0, 0, 520, H);
      if (isPrism) {
        slashGrad.addColorStop(0, `${elemMeta.glow}88`);
        slashGrad.addColorStop(0.55, `${elemMeta.secondary}55`);
        slashGrad.addColorStop(1, "#00e5ff33");
      } else if (isCelestia) {
        slashGrad.addColorStop(0, `${elemMeta.glow}38`);
        slashGrad.addColorStop(1, "rgba(229, 201, 133, 0.26)");
      } else {
        slashGrad.addColorStop(0, `${elemMeta.glow}52`);
        slashGrad.addColorStop(1, `${elemMeta.secondary}18`);
      }
      ctx.fillStyle = slashGrad;
      ctx.fill();
      ctx.restore();

      // 斜めアクセントライン（奇抜なスピード線）
      ctx.save();
      ctx.strokeStyle = isPrism
        ? `${elemMeta.secondary}99`
        : isCelestia
          ? "rgba(197, 155, 72, 0.45)"
          : `${elemMeta.glow}88`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(552, 0);
      ctx.lineTo(402, H);
      ctx.stroke();

      ctx.strokeStyle = isPrism
        ? "#38bdf866"
        : "rgba(255, 255, 255, 0.16)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(568, 0);
      ctx.lineTo(418, H);
      ctx.stroke();
      ctx.restore();

      // 巨大透かし元素タイポグラフィ
      ctx.save();
      ctx.translate(640, 310);
      ctx.rotate(-0.14);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "900 185px 'Montserrat', sans-serif";
      ctx.fillStyle = isCelestia
        ? `${elemMeta.glow}14`
        : isPrism
          ? "rgba(255, 255, 255, 0.08)"
          : "rgba(255, 255, 255, 0.055)";
      ctx.fillText(elemMeta.en, 0, 0);
      ctx.lineWidth = 2;
      ctx.strokeStyle = isPrism
        ? `${elemMeta.secondary}38`
        : `${elemMeta.glow}26`;
      ctx.strokeText(elemMeta.en, 0, 0);
      ctx.restore();

      // 幾何学魔法陣（左側・右下）
      drawMagicCircle(
        ctx,
        240,
        320,
        215,
        isCelestia
          ? "rgba(197, 155, 72, 0.32)"
          : isPrism
            ? `${elemMeta.secondary}45`
            : `${elemMeta.glow}38`
      );
      drawMagicCircle(
        ctx,
        W - 140,
        120,
        140,
        isCelestia
          ? "rgba(56, 163, 232, 0.22)"
          : "rgba(229, 201, 133, 0.2)"
      );

      // ===== 3. キャラ立ち絵アートを背景に大胆配置 =====
      if (bgArtImg) {
        // プリズム時は背面にサイバー残像レイヤー
        if (isPrism) {
          ctx.save();
          ctx.globalAlpha = 0.28;
          drawImageCover(ctx, bgArtImg, -20, -10, 620, H + 40, 0.48, 0.24);
          ctx.restore();
        }

        // メインのキャラ立ち絵（左〜中央に大きく）
        ctx.save();
        ctx.globalAlpha = isCelestia ? 0.88 : 0.94;
        drawImageCover(ctx, bgArtImg, -55, -24, 610, H + 48, 0.5, 0.22);
        ctx.restore();

        // 右側の可読性を保つためのドラマチックなフェードマスク
        const maskGrad = ctx.createLinearGradient(220, 0, 620, 0);
        if (isCelestia) {
          maskGrad.addColorStop(0, "rgba(250, 251, 255, 0)");
          maskGrad.addColorStop(0.65, "rgba(250, 251, 255, 0.72)");
          maskGrad.addColorStop(1, "rgba(250, 251, 255, 0.92)");
        } else if (isPrism) {
          maskGrad.addColorStop(0, "rgba(20, 11, 41, 0)");
          maskGrad.addColorStop(0.65, "rgba(20, 11, 41, 0.72)");
          maskGrad.addColorStop(1, "rgba(15, 16, 40, 0.9)");
        } else {
          maskGrad.addColorStop(0, "rgba(11, 16, 32, 0)");
          maskGrad.addColorStop(0.65, "rgba(11, 16, 32, 0.72)");
          maskGrad.addColorStop(1, "rgba(11, 16, 32, 0.92)");
        }
        ctx.fillStyle = maskGrad;
        ctx.fillRect(220, 0, W - 220, H);

        // 下部グラデーション（キャラ名・武器をくっきり見せる）
        const bottomMask = ctx.createLinearGradient(0, H - 270, 0, H);
        bottomMask.addColorStop(0, "rgba(0,0,0,0)");
        bottomMask.addColorStop(
          1,
          isCelestia ? "rgba(250, 249, 244, 0.94)" : "rgba(8, 12, 24, 0.92)"
        );
        ctx.fillStyle = bottomMask;
        ctx.fillRect(0, H - 270, 560, 270);
      }

      // ===== 4. テーマカラー設定 =====
      const textMain = isCelestia ? "#1c2740" : "#f8fafc";
      const textMuted = isCelestia ? "#53627d" : "#a8b6cf";
      const panelFill = isCelestia
        ? "rgba(255, 255, 255, 0.8)"
        : isPrism
          ? "rgba(22, 16, 48, 0.78)"
          : "rgba(15, 23, 42, 0.76)";
      const subFill = isCelestia
        ? "rgba(241, 246, 255, 0.9)"
        : isPrism
          ? "rgba(38, 25, 76, 0.84)"
          : "rgba(25, 36, 62, 0.86)";
      const borderMain = isPrism
        ? `${elemMeta.secondary}88`
        : isCelestia
          ? "rgba(197, 155, 72, 0.58)"
          : `${elemMeta.glow}80`;
      const borderSoft = isCelestia
        ? "rgba(197, 155, 72, 0.28)"
        : "rgba(255, 255, 255, 0.16)";
      const goldText = isPrism
        ? "#f9a8d4"
        : isCelestia
          ? "#a07424"
          : "#e5c985";
      const highlightColor = isCelestia ? accentColor : elemMeta.glow;

      // 外枠フレーム＆四隅装飾（S/SSランク特別ボーダー発光）
      drawRoundedRect(ctx, 18, 18, W - 36, H - 36, 22);
      if (activeRankTier === "ss") {
        const ssFrameGrad = ctx.createLinearGradient(0, 0, W, H);
        ssFrameGrad.addColorStop(0, "#fde047");
        ssFrameGrad.addColorStop(0.35, "#f472b6");
        ssFrameGrad.addColorStop(0.68, "#38bdf8");
        ssFrameGrad.addColorStop(1, "#fbbf24");
        ctx.strokeStyle = ssFrameGrad;
        ctx.lineWidth = 3.5;
      } else if (activeRankTier === "s") {
        const sFrameGrad = ctx.createLinearGradient(0, 0, W, H);
        sFrameGrad.addColorStop(0, "#c084fc");
        sFrameGrad.addColorStop(0.5, "#f5d0fe");
        sFrameGrad.addColorStop(1, "#fbbf24");
        ctx.strokeStyle = sFrameGrad;
        ctx.lineWidth = 3;
      } else {
        ctx.strokeStyle = borderMain;
        ctx.lineWidth = 2.2;
      }
      ctx.stroke();

      ctx.fillStyle = goldText;
      ctx.font = "16px serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("✦", 36, 36);
      ctx.fillText("✦", W - 36, 36);
      ctx.fillText("✦", 36, H - 36);
      ctx.fillText("✦", W - 36, H - 36);

      // ===== 5. 左側：キャラヒーロー情報＆武器（立ち絵の上に配置）=====
      // 左上元素バッジ
      drawRoundedRect(ctx, 44, 42, 152, 30, 15);
      ctx.fillStyle = isCelestia
        ? "rgba(255, 255, 255, 0.86)"
        : "rgba(11, 16, 32, 0.76)";
      ctx.fill();
      ctx.strokeStyle = borderMain;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = highlightColor;
      ctx.font = "800 12px 'Montserrat', sans-serif";
      ctx.fillText(`✦ ${elemMeta.en} / ${elemMeta.jp}元素`, 58, 62);

      // 左下：キャラ名・Lv・凸・天賦
      ctx.fillStyle = textMain;
      ctx.font = "700 44px 'Noto Sans JP', sans-serif";
      ctx.fillText(character.name, 44, 466);

      ctx.fillStyle = textMuted;
      ctx.font = "700 15px 'Noto Sans JP', sans-serif";
      ctx.fillText(
        `Lv.${character.level}  •  ${character.constellation}凸  •  天賦 ${character.talents.join("/")}`,
        44,
        496
      );

      // 左下：武器＆セット効果のミニパネル
      drawRoundedRect(ctx, 44, 514, 386, 102, 14);
      ctx.fillStyle = panelFill;
      ctx.fill();
      ctx.strokeStyle = borderSoft;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      if (character.weapon) {
        if (weaponImg) {
          ctx.save();
          drawRoundedRect(ctx, 58, 528, 72, 72, 12);
          ctx.fillStyle = subFill;
          ctx.fill();
          ctx.clip();
          ctx.drawImage(weaponImg, 58, 528, 72, 72);
          ctx.restore();
        }
        ctx.fillStyle = goldText;
        ctx.font = "800 10px 'Montserrat', sans-serif";
        ctx.fillText("EQUIPPED WEAPON", 142, 542);

        ctx.fillStyle = textMain;
        ctx.font = "700 16px 'Noto Sans JP', sans-serif";
        ctx.fillText(
          truncateText(ctx, character.weapon.name, 274),
          142,
          566
        );

        ctx.fillStyle = textMuted;
        ctx.font = "600 12px 'Noto Sans JP', sans-serif";
        ctx.fillText(
          `Lv.${character.weapon.level} / 精錬${character.weapon.refinement} / 基礎ATK ${character.weapon.baseAtk}`,
          142,
          586
        );

        const setLine =
          character.setBonuses.length > 0
            ? character.setBonuses.map((s) => `${s.name}(${s.count})`).join(" ・ ")
            : "聖遺物セット効果なし";
        ctx.fillStyle = highlightColor;
        ctx.font = "600 11.5px 'Noto Sans JP', sans-serif";
        ctx.fillText(truncateText(ctx, setLine, 274), 142, 606);
      }

      // ===== 6. 右側上段：プレイヤー名＆トータルスコアのインパクトバナー =====
      const rightX = 456;
      const rightW = W - rightX - 44;

      // プレイヤー情報（最上部右）
      ctx.textAlign = "right";
      ctx.fillStyle = textMain;
      ctx.font = "700 20px 'Noto Sans JP', sans-serif";
      ctx.fillText(player.nickname, W - 44, 62);

      ctx.fillStyle = textMuted;
      ctx.font = "600 12.5px 'Noto Sans JP', sans-serif";
      ctx.fillText(
        showUid
          ? `UID: ${player.uid}  |  冒険ランク ${player.level}`
          : `冒険ランク ${player.level}  |  世界ランク ${player.worldLevel}`,
        W - 44,
        84
      );

      // トータルスコアバナー
      drawRoundedRect(ctx, rightX, 102, rightW, 118, 16);
      ctx.fillStyle = panelFill;
      ctx.fill();
      ctx.strokeStyle = borderMain;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.textAlign = "left";
      ctx.fillStyle = goldText;
      ctx.font = "800 11px 'Montserrat', sans-serif";
      ctx.fillText(`ARTIFACT SCORE  •  ${basisLabel}`, rightX + 22, 130);

      ctx.fillStyle = highlightColor;
      ctx.font = "900 62px 'Montserrat', sans-serif";
      ctx.fillText(totalScore.toFixed(1), rightX + 20, 198);

      const scoreW = ctx.measureText(totalScore.toFixed(1)).width;
      ctx.fillStyle = textMuted;
      ctx.font = "700 20px 'Montserrat', sans-serif";
      ctx.fillText("pt", rightX + 28 + scoreW, 196);

      // 巨大ランクスタンプ
      const badgeX = rightX + rightW - 126;
      const badgeY = 122;
      drawRoundedRect(ctx, badgeX, badgeY, 102, 76, 14);
      const badgeGrad = ctx.createLinearGradient(badgeX, badgeY, badgeX + 102, badgeY + 76);
      if (previewRank.tone === "ss") {
        badgeGrad.addColorStop(0, "#fbbf24");
        badgeGrad.addColorStop(1, "#ea580c");
      } else if (previewRank.tone === "s") {
        badgeGrad.addColorStop(0, "#a855f7");
        badgeGrad.addColorStop(1, "#4f46e5");
      } else if (previewRank.tone === "a") {
        badgeGrad.addColorStop(0, "#38bdf8");
        badgeGrad.addColorStop(1, "#2563eb");
      } else {
        badgeGrad.addColorStop(0, "#64748b");
        badgeGrad.addColorStop(1, "#475569");
      }
      ctx.fillStyle = badgeGrad;
      ctx.fill();

      ctx.textAlign = "center";
      ctx.fillStyle = "#ffffff";
      ctx.font = "800 10px 'Montserrat', sans-serif";
      ctx.fillText("RANK", badgeX + 51, badgeY + 22);
      ctx.font = "900 34px 'Montserrat', sans-serif";
      ctx.fillText(previewRank.rank, badgeX + 51, badgeY + 60);

      // ===== 7. 右側下段：ステータス（左）＋5部位スコア（右）=====
      const subY = 238;
      const subH = 378;
      const statW = 342;
      const artX = rightX + statW + 18;
      const artW = rightW - statW - 18;

      // ステータスパネル
      drawRoundedRect(ctx, rightX, subY, statW, subH, 16);
      ctx.fillStyle = panelFill;
      ctx.fill();
      ctx.strokeStyle = borderSoft;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.textAlign = "left";
      ctx.fillStyle = goldText;
      ctx.font = "800 11px 'Montserrat', sans-serif";
      ctx.fillText("CHARACTER STATUS", rightX + 18, subY + 28);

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
        const y = subY + 42 + idx * 40;
        drawRoundedRect(ctx, rightX + 14, y, statW - 28, 33, 8);
        ctx.fillStyle = subFill;
        ctx.fill();

        ctx.textAlign = "left";
        ctx.fillStyle = textMuted;
        ctx.font = "600 12.5px 'Noto Sans JP', sans-serif";
        ctx.fillText(truncateText(ctx, label, 165), rightX + 26, y + 21);

        ctx.textAlign = "right";
        ctx.fillStyle = idx === 4 || idx === 5 ? highlightColor : textMain;
        ctx.font = "700 14.5px 'Montserrat', 'Noto Sans JP', sans-serif";
        ctx.fillText(val, rightX + statW - 26, y + 22);
      });

      // 5部位パネル
      drawRoundedRect(ctx, artX, subY, artW, subH, 16);
      ctx.fillStyle = panelFill;
      ctx.fill();
      ctx.strokeStyle = borderSoft;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.textAlign = "left";
      ctx.fillStyle = goldText;
      ctx.font = "800 11px 'Montserrat', sans-serif";
      ctx.fillText("5 ARTIFACTS BREAKDOWN", artX + 18, subY + 28);

      artifactScores.slice(0, 5).forEach(({ artifact, score }, idx) => {
        const y = subY + 46 + idx * 64;
        const pRank = getPieceRank(score);
        const artImg = artifactImgs[idx];

        drawRoundedRect(ctx, artX + 14, y, artW - 28, 54, 10);
        ctx.fillStyle = subFill;
        ctx.fill();

        // 聖遺物アイコン（取得不可時は部位文字タグへフォールバック）
        const slotShort = SLOT_SHORT_LABELS[artifact.slot] ?? artifact.slotLabel;
        drawRoundedRect(ctx, artX + 20, y + 6, 42, 42, 9);
        ctx.fillStyle = isCelestia
          ? "rgba(197, 155, 72, 0.16)"
          : `${elemMeta.glow}24`;
        ctx.fill();

        if (artImg) {
          ctx.save();
          drawRoundedRect(ctx, artX + 20, y + 6, 42, 42, 9);
          ctx.clip();
          ctx.drawImage(artImg, artX + 20, y + 6, 42, 42);
          ctx.restore();
        } else {
          ctx.textAlign = "center";
          ctx.fillStyle = highlightColor;
          ctx.font = "700 12px 'Noto Sans JP', sans-serif";
          ctx.fillText(slotShort, artX + 41, y + 31);
        }

        // メインステ
        ctx.textAlign = "left";
        ctx.fillStyle = textMain;
        ctx.font = "600 12px 'Noto Sans JP', sans-serif";
        ctx.fillText(
          truncateText(
            ctx,
            `${artifact.mainStat.label} ${artifact.mainStat.value}${artifact.mainStat.isPercent ? "%" : ""}`,
            artW - 172
          ),
          artX + 72,
          y + 25
        );

        ctx.fillStyle = textMuted;
        ctx.font = "600 10.5px 'Noto Sans JP', sans-serif";
        ctx.fillText(
          truncateText(ctx, `${slotShort} • ${artifact.setName}`, artW - 172),
          artX + 72,
          y + 43
        );

        // スコア＆ランク
        ctx.textAlign = "right";
        ctx.fillStyle = textMain;
        ctx.font = "800 17px 'Montserrat', sans-serif";
        ctx.fillText(score.toFixed(1), artX + artW - 56, y + 34);

        ctx.fillStyle =
          pRank.tone === "ss"
            ? "#f59e0b"
            : pRank.tone === "s"
              ? "#a855f7"
              : highlightColor;
        ctx.font = "800 13px 'Montserrat', sans-serif";
        ctx.fillText(pRank.rank, artX + artW - 24, y + 33);
      });

      // フッタークレジット
      ctx.textAlign = "left";
      ctx.fillStyle = textMuted;
      ctx.font = "600 11.5px 'Montserrat', sans-serif";
      ctx.fillText("NSproduce Lab  •  lab.nsproduce.com/genshin", 44, H - 30);

      ctx.textAlign = "right";
      ctx.fillStyle = goldText;
      ctx.font = "600 11.5px 'Noto Sans JP', sans-serif";
      ctx.fillText("✦ GENSHIN IMPACT FAN-MADE BUILD CARD ✦", W - 44, H - 30);

      // S/SSランク最前面：ポケカ風フォイル斜めエッチング縞＋鋭い「キランッ」鏡面フラッシュ
      if (activeRankTier === "ss") {
        // 1. 微細な斜めホログラム回折縞（フォイルテクスチャ）
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        ctx.lineWidth = 1;
        for (let i = -H; i < W + H; i += 14) {
          ctx.strokeStyle =
            i % 28 === 0
              ? "rgba(255, 255, 255, 0.055)"
              : "rgba(56, 189, 248, 0.045)";
          ctx.beginPath();
          ctx.moveTo(i, 0);
          ctx.lineTo(i - H * 0.7, H);
          ctx.stroke();
        }

        // 2. 虹彩プリズムフォイル（斜めに交差する金属光沢）
        const foil = ctx.createLinearGradient(0, 0, W, H);
        foil.addColorStop(0.0, "rgba(255, 255, 255, 0)");
        foil.addColorStop(0.18, "rgba(255, 110, 199, 0.16)");
        foil.addColorStop(0.32, "rgba(56, 232, 255, 0.18)");
        foil.addColorStop(0.46, "rgba(253, 224, 71, 0.2)");
        foil.addColorStop(0.6, "rgba(168, 85, 247, 0.16)");
        foil.addColorStop(0.76, "rgba(56, 189, 248, 0.14)");
        foil.addColorStop(1.0, "rgba(255, 255, 255, 0)");
        ctx.fillStyle = foil;
        ctx.fillRect(0, 0, W, H);

        // 3. 鋭い「キランッ！」鏡面グレア帯（斜め一閃）
        ctx.save();
        ctx.translate(W * 0.44, H * 0.5);
        ctx.rotate(-0.55);
        const glint = ctx.createLinearGradient(-130, 0, 130, 0);
        glint.addColorStop(0, "rgba(255, 255, 255, 0)");
        glint.addColorStop(0.35, "rgba(255, 255, 255, 0.06)");
        glint.addColorStop(0.48, "rgba(255, 255, 255, 0.34)");
        glint.addColorStop(0.5, "rgba(255, 255, 255, 0.52)");
        glint.addColorStop(0.52, "rgba(255, 255, 255, 0.3)");
        glint.addColorStop(0.65, "rgba(253, 224, 71, 0.08)");
        glint.addColorStop(1, "rgba(255, 255, 255, 0)");
        ctx.fillStyle = glint;
        ctx.fillRect(-130, -H, 260, H * 2);
        ctx.restore();
        ctx.restore();

        // 4. 鋭い十字の閃光スター（要所のみキランと光らせる）
        const sharpFlashes: [number, number, number, string][] = [
          [326, 98, 22, "#ffffff"],
          [1048, 120, 20, "#fef08a"],
          [442, 512, 14, "#ffffff"],
          [1138, 450, 16, "#e0f2fe"],
        ];
        sharpFlashes.forEach(([sx, sy, sz, col]) => {
          drawSparkleStar(ctx, sx, sy, sz, col, 0.95);
        });
      } else if (activeRankTier === "s") {
        // Sランク（SR仕様）：微細な金属ヘアライン＋鋭いシルバーグレア一閃
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        ctx.lineWidth = 1;
        for (let i = -H; i < W + H; i += 18) {
          ctx.strokeStyle = "rgba(226, 232, 240, 0.035)";
          ctx.beginPath();
          ctx.moveTo(i, 0);
          ctx.lineTo(i - H * 0.65, H);
          ctx.stroke();
        }
        ctx.translate(W * 0.42, H * 0.5);
        ctx.rotate(-0.55);
        const sGlint = ctx.createLinearGradient(-90, 0, 90, 0);
        sGlint.addColorStop(0, "rgba(255, 255, 255, 0)");
        sGlint.addColorStop(0.46, "rgba(233, 213, 255, 0.16)");
        sGlint.addColorStop(0.5, "rgba(255, 255, 255, 0.3)");
        sGlint.addColorStop(0.54, "rgba(253, 230, 138, 0.14)");
        sGlint.addColorStop(1, "rgba(255, 255, 255, 0)");
        ctx.fillStyle = sGlint;
        ctx.fillRect(-90, -H, 180, H * 2);
        ctx.restore();
      }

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

  return createPortal(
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
        style={
          {
            "--elem-color": accentColor,
            "--elem-glow": elemMeta.glow,
            "--elem-secondary": elemMeta.secondary,
          } as React.CSSProperties
        }
      >
        <div className="g-card-modal__head">
          <div>
            <span className="g-kicker">BUILD CARD PREVIEW</span>
            <h2 className="g-card-modal__title">
              スコアシェア用ビルドカード（キャラ背景アート）
            </h2>
          </div>
          <button
            type="button"
            className="g-card-modal__close"
            onClick={onClose}
            aria-label="閉じる"
          >
            ✕ <span>閉じる</span>
          </button>
        </div>

        {/* コントロールバー */}
        <div className="g-card-controls">
          <div className="g-card-controls__group">
            <span className="g-card-controls__label">カードスタイル</span>
            <div className="g-card-segmented">
              <button
                type="button"
                className={cardTheme === "splash" ? "is-active" : ""}
                onClick={() => setCardTheme("splash")}
              >
                ✦ 立ち絵インパクト
              </button>
              <button
                type="button"
                className={cardTheme === "prism" ? "is-active" : ""}
                onClick={() => setCardTheme("prism")}
              >
                ⚡ 奇抜プリズム
              </button>
              <button
                type="button"
                className={cardTheme === "celestia" ? "is-active" : ""}
                onClick={() => setCardTheme("celestia")}
              >
                ✧ 幻想ライト
              </button>
            </div>
          </div>

          <div className="g-card-controls__group">
            <span className="g-card-controls__label">ランク演出（確認用）</span>
            <div className="g-card-segmented">
              <button
                type="button"
                className={rankEffect === "auto" ? "is-active" : ""}
                onClick={() => setRankEffect("auto")}
              >
                自動({totalRank.rank})
              </button>
              <button
                type="button"
                className={rankEffect === "normal" ? "is-active" : ""}
                onClick={() => setRankEffect("normal")}
              >
                通常
              </button>
              <button
                type="button"
                className={rankEffect === "s" ? "is-active" : ""}
                onClick={() => setRankEffect("s")}
              >
                ✦ S特別
              </button>
              <button
                type="button"
                className={rankEffect === "ss" ? "is-active" : ""}
                onClick={() => setRankEffect("ss")}
              >
                ✧ SSホロ
              </button>
            </div>
          </div>

          <label className="g-card-toggle">
            <input
              type="checkbox"
              checked={showUid}
              onChange={(e) => setShowUid(e.target.checked)}
            />
            <span>UIDを表示</span>
          </label>
        </div>

        {/* キャラ背景アート多用・奇抜ビルドカードプレビュー（3Dチルト＆ポケカ風フォイル） */}
        <div className="g-card-stage g-card-stage--3d">
          <article
            ref={cardRef}
            className={`g-art-card is-${cardTheme} is-rank-${activeRankTier}`}
            onPointerMove={handleCardPointerMove}
            onPointerLeave={handleCardPointerLeave}
          >
            {/* 多層背景グラフィック */}
            <div className="g-art-card__bg" aria-hidden="true">
              <div className="g-art-card__slash" />
              <div className="g-art-card__slash-line" />
              <span className="g-art-card__watermark">{elemMeta.en}</span>
              <div className="g-art-card__magic-circle is-main" />
              <div className="g-art-card__magic-circle is-sub" />
              {splashUrl && (
                <>
                  {cardTheme === "prism" && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={splashUrl}
                      alt=""
                      className="g-art-card__splash is-echo"
                      onError={() => setSplashFallback(true)}
                    />
                  )}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={splashUrl}
                    alt=""
                    className="g-art-card__splash"
                    onError={() => setSplashFallback(true)}
                  />
                </>
              )}
              <div className="g-art-card__fade" />
            </div>

            {/* Sランク（SR風メタリックフォイル＆キラン閃光） */}
            {activeRankTier === "s" && (
              <div className="g-foil-layer is-s" aria-hidden="true">
                <div className="g-foil-etching" />
                <div className="g-foil-spotlight" />
                <div className="g-foil-glint" />
              </div>
            )}

            {/* SSランク（ポケカSAR/UR風 虹彩回折ホログラム＆キラン閃光） */}
            {activeRankTier === "ss" && (
              <div className="g-foil-layer is-ss" aria-hidden="true">
                <div className="g-foil-rainbow" />
                <div className="g-foil-etching" />
                <div className="g-foil-spotlight" />
                <div className="g-foil-glint" />
                <span className="g-foil-star is-1" />
                <span className="g-foil-star is-2" />
                <span className="g-foil-star is-3" />
              </div>
            )}

            {/* フレーム装飾 */}
            <div className="g-art-card__frame">
              <span className="g-share-card__corner is-tl" aria-hidden="true">✦</span>
              <span className="g-share-card__corner is-tr" aria-hidden="true">✦</span>
              <span className="g-share-card__corner is-bl" aria-hidden="true">✦</span>
              <span className="g-share-card__corner is-br" aria-hidden="true">✦</span>

              <div className="g-art-card__layout">
                {/* 左：キャラアート魅せエリア＆武器 */}
                <div className="g-art-card__hero-col">
                  <div className="g-art-card__elem-badge">
                    ✦ {elemMeta.en} / {elemMeta.jp}元素
                  </div>

                  <div className="g-art-card__hero-bottom">
                    <h3 className="g-art-card__char-name">{character.name}</h3>
                    <p className="g-art-card__char-sub">
                      Lv.{character.level} • {character.constellation}凸 • 天賦{" "}
                      {character.talents.join("/")}
                    </p>

                    {character.weapon && (
                      <div className="g-art-card__weapon">
                        {character.weapon.iconUrl && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={character.weapon.iconUrl}
                            alt={character.weapon.name}
                            className="g-art-card__weapon-img"
                          />
                        )}
                        <div className="g-art-card__weapon-info">
                          <span className="g-share-card__mini-kicker">
                            EQUIPPED WEAPON
                          </span>
                          <strong>{character.weapon.name}</strong>
                          <span>
                            Lv.{character.weapon.level} / 精錬
                            {character.weapon.refinement} / 基礎ATK{" "}
                            {character.weapon.baseAtk}
                          </span>
                          {character.setBonuses.length > 0 && (
                            <span className="g-art-card__set-line">
                              {character.setBonuses
                                .map((s) => `${s.name}(${s.count})`)
                                .join(" ・ ")}
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* 右：プレイヤー・巨大スコア・ステータス＆5部位 */}
                <div className="g-art-card__data-col">
                  <div className="g-art-card__player-top">
                    <strong>{player.nickname}</strong>
                    <span>
                      {showUid
                        ? `UID: ${player.uid} ｜ 冒険ランク ${player.level}`
                        : `冒険ランク ${player.level} ｜ 世界ランク ${player.worldLevel}`}
                    </span>
                  </div>

                  {/* トータルスコア・インパクトバナー */}
                  <div className="g-art-card__score-banner">
                    <div>
                      <span className="g-share-card__mini-kicker">
                        ARTIFACT SCORE • {basisLabel}
                      </span>
                      <div className="g-art-card__score-big">
                        <strong>{totalScore.toFixed(1)}</strong>
                        <span>pt</span>
                      </div>
                    </div>
                    <div
                      className={`g-art-card__rank-stamp is-${previewRank.tone}`}
                    >
                      <small>RANK</small>
                      <strong>{previewRank.rank}</strong>
                    </div>
                  </div>

                  {/* 下段2カラム：ステータス＋5部位 */}
                  <div className="g-art-card__sub-grid">
                    <div className="g-art-card__glass-box">
                      <span className="g-share-card__mini-kicker">
                        CHARACTER STATUS
                      </span>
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

                    <div className="g-art-card__glass-box">
                      <span className="g-share-card__mini-kicker">
                        5 ARTIFACTS BREAKDOWN
                      </span>
                      <ul className="g-art-card__pieces">
                        {artifactScores.slice(0, 5).map(({ artifact, score }) => {
                          const pRank = getPieceRank(score);
                          const slotShort =
                            SLOT_SHORT_LABELS[artifact.slot] ??
                            artifact.slotLabel;
                          return (
                            <li key={artifact.slot}>
                              {artifact.iconUrl ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={artifact.iconUrl}
                                  alt={artifact.slotLabel}
                                  className="g-art-card__piece-icon"
                                />
                              ) : (
                                <span className="g-art-card__slot-tag">
                                  {slotShort}
                                </span>
                              )}
                              <div className="g-art-card__piece-meta">
                                <span>
                                  {artifact.mainStat.label}{" "}
                                  {artifact.mainStat.value}
                                  {artifact.mainStat.isPercent ? "%" : ""}
                                </span>
                                <small>
                                  {slotShort} • {artifact.setName}
                                </small>
                              </div>
                              <strong className="g-share-card__piece-score">
                                {score.toFixed(1)}
                              </strong>
                              <span
                                className={`g-share-card__piece-rank is-${pRank.tone}`}
                              >
                                {pRank.rank}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  </div>
                </div>
              </div>

              <footer className="g-share-card__footer">
                <span>NSproduce Lab • lab.nsproduce.com/genshin</span>
                <span>✦ GENSHIN IMPACT FAN-MADE BUILD CARD ✦</span>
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
          <button
            type="button"
            className="g-btn g-btn--mini g-card-modal__close-foot"
            onClick={onClose}
          >
            ✕ カードを閉じる
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
