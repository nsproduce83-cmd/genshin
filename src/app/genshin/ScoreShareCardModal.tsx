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
  {
    en: string;
    jp: string;
    secondary: string;
    glow: string;
    sGrad: [string, string, string];
  }
> = {
  Pyro: {
    en: "PYRO",
    jp: "炎",
    secondary: "#f59e0b",
    glow: "#ff5e3a",
    sGrad: ["#3d0909", "#c82d14", "#f97316"],
  },
  Hydro: {
    en: "HYDRO",
    jp: "水",
    secondary: "#06b6d4",
    glow: "#38bdf8",
    sGrad: ["#061a3a", "#0369a1", "#06b6d4"],
  },
  Electro: {
    en: "ELECTRO",
    jp: "雷",
    secondary: "#ec4899",
    glow: "#a855f7",
    sGrad: ["#190838", "#6d28d9", "#c026d3"],
  },
  Cryo: {
    en: "CRYO",
    jp: "氷",
    secondary: "#6366f1",
    glow: "#22d3ee",
    sGrad: ["#072438", "#0e7490", "#38bdf8"],
  },
  Anemo: {
    en: "ANEMO",
    jp: "風",
    secondary: "#34d399",
    glow: "#14b8a6",
    sGrad: ["#062925", "#0f766e", "#10b981"],
  },
  Geo: {
    en: "GEO",
    jp: "岩",
    secondary: "#f97316",
    glow: "#eab308",
    sGrad: ["#2b1a04", "#a16207", "#f59e0b"],
  },
  Dendro: {
    en: "DENDRO",
    jp: "草",
    secondary: "#eab308",
    glow: "#22c55e",
    sGrad: ["#082911", "#15803d", "#84cc16"],
  },
  Unknown: {
    en: "TEYVAT",
    jp: "旅",
    secondary: "#38bdf8",
    glow: "#64748b",
    sGrad: ["#0f172a", "#334155", "#64748b"],
  },
};

const ELEMENT_EMBLEM_PATHS: Record<ElementType, string> = {
  // 炎：燃え上がる炎の紋章
  Pyro: "M50 8 C64 26 78 38 78 58 C78 76 66 90 50 92 C34 90 22 76 22 58 C22 44 30 34 36 26 C35 36 40 42 44 44 C42 30 46 18 50 8 Z M50 52 C43 60 40 66 42 74 C44 80 56 80 58 74 C60 66 57 60 50 52 Z",
  // 水：雫と波紋の紋章
  Hydro: "M50 10 C64 30 78 46 78 62 C78 78 65 90 50 90 C35 90 22 78 22 62 C22 46 36 30 50 10 Z M50 32 C42 44 34 54 34 63 C34 72 41 79 50 79 C59 79 66 72 66 63 C66 54 58 44 50 32 Z",
  // 雷：稲妻の紋章
  Electro: "M58 8 L24 54 L48 54 L38 92 L76 44 L52 44 Z",
  // 氷：六角雪結晶の紋章
  Cryo: "M50 8 L56 34 L82 22 L66 44 L92 50 L66 56 L82 78 L56 66 L50 92 L44 66 L18 78 L34 56 L8 50 L34 44 L18 22 L44 34 Z",
  // 風：旋風・翼の紋章
  Anemo: "M50 10 C72 10 88 26 88 46 C88 64 74 78 56 80 C68 70 72 58 68 46 C64 34 52 28 38 30 C44 20 46 14 50 10 Z M50 90 C28 90 12 74 12 54 C12 36 26 22 44 20 C32 30 28 42 32 54 C36 66 48 72 62 70 C56 80 54 86 50 90 Z",
  // 岩：菱形結晶の紋章
  Geo: "M50 8 L84 50 L50 92 L16 50 Z M50 24 L30 50 L50 76 L70 50 Z",
  // 草：若葉ハートの紋章
  Dendro: "M50 14 C72 18 86 38 82 60 C78 78 62 88 50 90 C38 88 22 78 18 60 C14 38 28 18 50 14 Z M50 28 L50 78 M50 48 L68 38 M50 60 L32 50",
  Unknown: "M50 8 L61 39 L92 50 L61 61 L50 92 L39 61 L8 50 L39 39 Z",
};

function ElementEmblemSvg({
  element,
  className,
}: {
  element: ElementType;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      fill="currentColor"
      fillRule="evenodd"
      aria-hidden="true"
    >
      <path d={ELEMENT_EMBLEM_PATHS[element]} />
    </svg>
  );
}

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
    img.src = url.startsWith("/api/enka/image")
      ? url
      : `/api/enka/image?url=${encodeURIComponent(url)}`;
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
  const [cardSize, setCardSize] = useState<"pc" | "mobile">(() =>
    typeof window !== "undefined" && window.innerWidth <= 768 ? "mobile" : "pc"
  );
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
    totalRank.tone === "ss"
      ? "ss"
      : totalRank.tone === "s"
        ? "s"
        : "normal";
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

      // ===== モバイル版（縦長 750×1260）PNG出力 =====
      if (cardSize === "mobile") {
        const W = 750;
        const H = 1260;
        const canvas = document.createElement("canvas");
        canvas.width = W;
        canvas.height = H;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        const bgGrad = ctx.createLinearGradient(0, 0, W, H);
        if (activeRankTier === "ss") {
          bgGrad.addColorStop(0, "#120926");
          bgGrad.addColorStop(0.5, "#1b1438");
          bgGrad.addColorStop(1, "#0d1b33");
        } else if (activeRankTier === "s") {
          bgGrad.addColorStop(0, elemMeta.sGrad[0]);
          bgGrad.addColorStop(0.55, elemMeta.sGrad[1]);
          bgGrad.addColorStop(1, elemMeta.sGrad[2]);
        } else if (isCelestia) {
          bgGrad.addColorStop(0, "#e5f2ff");
          bgGrad.addColorStop(0.5, "#fbf9f2");
          bgGrad.addColorStop(1, "#e7f6f8");
        } else if (isPrism) {
          bgGrad.addColorStop(0, "#140b29");
          bgGrad.addColorStop(0.5, "#1f1142");
          bgGrad.addColorStop(1, "#0b1a2e");
        } else {
          bgGrad.addColorStop(0, "#0b1020");
          bgGrad.addColorStop(0.55, "#131b31");
          bgGrad.addColorStop(1, "#0c1322");
        }
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, W, H);

        const textMain = isCelestia && activeRankTier === "normal" ? "#1e293b" : "#ffffff";
        const textMuted = isCelestia && activeRankTier === "normal" ? "#475569" : "#cbd5e1";
        const panelFill = isCelestia && activeRankTier === "normal"
          ? "rgba(255, 255, 255, 0.86)"
          : "rgba(11, 16, 32, 0.84)";
        const borderCol = activeRankTier === "ss"
          ? "rgba(250, 204, 21, 0.85)"
          : "rgba(229, 201, 133, 0.45)";

        // 上部立ち絵（顔が見切れない上寄せ配置）
        const heroH = 420;
        if (bgArtImg) {
          const scale = Math.max((W * 0.96) / bgArtImg.width, (heroH * 1.1) / bgArtImg.height);
          const dw = bgArtImg.width * scale;
          const dh = bgArtImg.height * scale;
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, 0, W, heroH);
          ctx.clip();
          ctx.drawImage(bgArtImg, W * 0.56 - dw / 2, 14, dw, dh);
          ctx.restore();

          const botFade = ctx.createLinearGradient(0, 230, 0, heroH);
          botFade.addColorStop(0, "rgba(11, 16, 32, 0)");
          botFade.addColorStop(1, isCelestia && activeRankTier === "normal" ? "rgba(245, 249, 255, 0.96)" : "rgba(11, 16, 32, 0.98)");
          ctx.fillStyle = botFade;
          ctx.fillRect(0, 230, W, heroH - 230);
        }

        // 上部キャラ名
        ctx.fillStyle = accentColor;
        ctx.fillRect(28, 28, 5, 64);
        ctx.fillStyle = activeRankTier === "ss" ? "#fde047" : "#f6df9d";
        ctx.font = "700 13px 'Montserrat', sans-serif";
        ctx.fillText(`GENSHIN IMPACT  •  ${elemMeta.en}`, 44, 44);
        ctx.fillStyle = "#ffffff";
        ctx.font = "800 38px 'Noto Sans JP', sans-serif";
        ctx.fillText(character.name, 44, 88);
        ctx.fillStyle = "#e2e8f0";
        ctx.font = "700 15px 'Noto Sans JP', sans-serif";
        ctx.fillText(
          `Lv.${character.level}  /  ${character.constellation}凸  /  天賦 ${character.talents.join("/")}`,
          44,
          118
        );

        // スコア＆ランクボックス
        drawRoundedRect(ctx, 26, 340, W - 52, 132, 16);
        ctx.fillStyle = panelFill;
        ctx.fill();
        ctx.strokeStyle = borderCol;
        ctx.lineWidth = activeRankTier === "ss" ? 2 : 1.2;
        ctx.stroke();

        ctx.fillStyle = activeRankTier === "ss" ? "#facc15" : "#d9a441";
        ctx.font = "700 12px 'Montserrat', sans-serif";
        ctx.fillText(`ARTIFACT TOTAL SCORE (${basisLabel})`, 46, 368);

        ctx.fillStyle = textMain;
        ctx.font = "800 60px 'Montserrat', sans-serif";
        const sTxt = totalScore.toFixed(1);
        ctx.fillText(sTxt, 46, 442);
        const sW = ctx.measureText(sTxt).width;
        ctx.fillStyle = "#d9a441";
        ctx.font = "700 22px 'Montserrat', sans-serif";
        ctx.fillText("pt", 54 + sW, 440);

        drawRoundedRect(ctx, W - 134, 376, 88, 66, 12);
        ctx.fillStyle = activeRankTier === "ss" ? "#facc15" : accentColor;
        ctx.fill();
        ctx.fillStyle = activeRankTier === "ss" ? "#1a1204" : "#ffffff";
        ctx.font = "800 32px 'Montserrat', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(totalRank.rank, W - 90, 420);
        ctx.textAlign = "left";

        // ステータス＆武器ボックス
        drawRoundedRect(ctx, 26, 486, W - 52, 186, 16);
        ctx.fillStyle = panelFill;
        ctx.fill();
        ctx.strokeStyle = borderCol;
        ctx.lineWidth = 1;
        ctx.stroke();

        const mStats: [string, string][] = [
          ["HP上限", character.stats.maxHp.toLocaleString()],
          ["攻撃力", character.stats.atk.toLocaleString()],
          ["防御力", character.stats.def.toLocaleString()],
          ["会心率 / ダメ", `${character.stats.critRate.toFixed(1)}% / ${character.stats.critDmg.toFixed(1)}%`],
          ["元素熟知", character.stats.em.toLocaleString()],
          ["元チャ効率", `${character.stats.er.toFixed(1)}%`],
        ];
        mStats.forEach(([k, v], i) => {
          const col = i % 3;
          const row = Math.floor(i / 3);
          const sx = 46 + col * 224;
          const sy = 514 + row * 48;
          ctx.fillStyle = textMuted;
          ctx.font = "600 11.5px 'Noto Sans JP', sans-serif";
          ctx.fillText(k, sx, sy);
          ctx.fillStyle = textMain;
          ctx.font = "800 16.5px 'Montserrat', sans-serif";
          ctx.fillText(v, sx, sy + 21);
        });

        if (character.weapon) {
          ctx.strokeStyle = "rgba(186, 150, 82, 0.25)";
          ctx.beginPath();
          ctx.moveTo(44, 608);
          ctx.lineTo(W - 44, 608);
          ctx.stroke();
          if (weaponImg) ctx.drawImage(weaponImg, 44, 616, 46, 46);
          ctx.fillStyle = "#d9a441";
          ctx.font = "700 12px 'Montserrat', sans-serif";
          ctx.fillText(
            `WEAPON  •  Lv.${character.weapon.level}  •  精錬R${character.weapon.refinement}`,
            102,
            634
          );
          ctx.fillStyle = textMain;
          ctx.font = "700 16px 'Noto Sans JP', sans-serif";
          ctx.fillText(truncateText(ctx, character.weapon.name, W - 160), 102, 657);
        }

        // 聖遺物5部位リスト（大きく読みやすい縦5段）
        artifactScores.slice(0, 5).forEach(({ artifact, score }, idx) => {
          const y = 688 + idx * 102;
          const pRank = getPieceRank(score);
          const slotShort = SLOT_SHORT_LABELS[artifact.slot] ?? artifact.slotLabel;
          const artImg = artifactImgs[idx];

          drawRoundedRect(ctx, 26, y, W - 52, 92, 14);
          ctx.fillStyle = panelFill;
          ctx.fill();
          ctx.strokeStyle = borderCol;
          ctx.lineWidth = 1;
          ctx.stroke();

          if (artImg) ctx.drawImage(artImg, 40, y + 18, 56, 56);
          ctx.fillStyle = textMain;
          ctx.font = "700 15px 'Noto Sans JP', sans-serif";
          ctx.fillText(
            `${slotShort} +${artifact.level}  ${artifact.mainStat.label} ${artifact.mainStat.value}${artifact.mainStat.isPercent ? "%" : ""}`,
            110,
            y + 34
          );
          ctx.fillStyle = textMuted;
          ctx.font = "600 12.5px 'Noto Sans JP', sans-serif";
          const subLine = artifact.substats
            .map((s) => `${s.label.replace("会心", "率/").replace("率/ダメージ", "会ダメ").replace("率/率", "会率")}+${s.value}${s.isPercent ? "%" : ""}`)
            .join("  ");
          ctx.fillText(truncateText(ctx, subLine, W - 260), 110, y + 66);

          ctx.textAlign = "right";
          ctx.fillStyle = textMain;
          ctx.font = "800 24px 'Montserrat', sans-serif";
          ctx.fillText(score.toFixed(1), W - 92, y + 54);
          ctx.fillStyle = pRank.tone === "ss" ? "#f59e0b" : pRank.tone === "s" ? "#a855f7" : accentColor;
          ctx.font = "800 18px 'Montserrat', sans-serif";
          ctx.fillText(pRank.rank, W - 44, y + 54);
          ctx.textAlign = "left";
        });

        // フッター
        ctx.fillStyle = textMuted;
        ctx.font = "600 13.5px 'Noto Sans JP', sans-serif";
        ctx.fillText(
          `${player.nickname}${showUid ? `  |  UID: ${player.uid}` : ""}`,
          28,
          H - 26
        );
        ctx.textAlign = "right";
        ctx.fillStyle = "#d9a441";
        ctx.font = "700 13.5px 'Montserrat', sans-serif";
        ctx.fillText("lab.nsproduce.com/genshin", W - 28, H - 26);
        ctx.textAlign = "left";

        const dataUrl = canvas.toDataURL("image/png");
        const link = document.createElement("a");
        link.href = dataUrl;
        link.download = `genshin-card-${character.name}-mobile-${totalScore.toFixed(1)}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        return;
      }

      const W = 1200;
      const H = 675;
      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      // ===== 1. ベース背景グラデーション（S=各元素グラデ＋紋章 / SS=ビックリマン風放射線ラメ＆プリズムタイル）=====
      const bgGrad = ctx.createLinearGradient(0, 0, W, H);
      if (activeRankTier === "ss") {
        bgGrad.addColorStop(0, "#120926");
        bgGrad.addColorStop(0.5, "#1b1438");
        bgGrad.addColorStop(1, "#0d1b33");
      } else if (activeRankTier === "s") {
        // Sランク：キャラの元素カラーを基調としたビビッドグラデーション
        bgGrad.addColorStop(0, elemMeta.sGrad[0]);
        bgGrad.addColorStop(0.55, elemMeta.sGrad[1]);
        bgGrad.addColorStop(1, elemMeta.sGrad[2]);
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

      if (activeRankTier === "s") {
        // Sランク：背景にうっすら大きく元素マークを描画
        ctx.save();
        ctx.translate(W * 0.66, H * 0.14);
        ctx.scale(4.2, 4.2);
        const p = new Path2D(ELEMENT_EMBLEM_PATHS[character.element]);
        ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
        ctx.fill(p, "evenodd");
        ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
        ctx.lineWidth = 0.8;
        ctx.stroke(p);
        ctx.restore();
      } else if (activeRankTier === "ss") {
        // SSランク：★5セレスティア金色流星 × 限定ポスター仕様
        // 1) 深い夜空＋元素カラーの鮮烈なポスターオーラ
        const elemAura = ctx.createRadialGradient(W * 0.24, H * 0.42, 20, W * 0.24, H * 0.42, 460);
        elemAura.addColorStop(0, `${elemMeta.glow}66`);
        elemAura.addColorStop(0.55, `${elemMeta.secondary}24`);
        elemAura.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = elemAura;
        ctx.fillRect(0, 0, W, H);

        // 2) キャラ背後の黄金の光輪（左側）＋ 反対の右側に巨大な黄金アストロラーベ天球儀＆元素紋章
        ctx.save();
        const haloX = W * 0.24;
        const haloY = H * 0.36;
        const haloGrad = ctx.createRadialGradient(haloX, haloY, 30, haloX, haloY, 240);
        haloGrad.addColorStop(0, "rgba(255, 224, 120, 0.36)");
        haloGrad.addColorStop(0.55, "rgba(245, 158, 11, 0.12)");
        haloGrad.addColorStop(1, "rgba(245, 158, 11, 0)");
        ctx.fillStyle = haloGrad;
        ctx.fillRect(0, 0, W, H);

        ctx.strokeStyle = "rgba(253, 224, 71, 0.62)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(haloX, haloY, 178, 0, Math.PI * 2);
        ctx.stroke();

        // 右側の特別な黄金アストロラーベ天球儀＆元素紋章
        const rx = W * 0.82;
        const ry = H * 0.52;
        const rightAura = ctx.createRadialGradient(rx, ry, 20, rx, ry, 340);
        rightAura.addColorStop(0, "rgba(253, 224, 71, 0.28)");
        rightAura.addColorStop(0.5, "rgba(245, 158, 11, 0.12)");
        rightAura.addColorStop(1, "rgba(245, 158, 11, 0)");
        ctx.fillStyle = rightAura;
        ctx.fillRect(W * 0.38, 0, W * 0.62, H);

        drawMagicCircle(ctx, rx, ry, 245, "rgba(253, 224, 71, 0.45)");
        drawMagicCircle(ctx, rx, ry, 165, "rgba(255, 243, 176, 0.32)");

        // 右側アストロラーベ中心に元素マークの黄金透かし
        ctx.save();
        ctx.translate(rx - 130, ry - 130);
        ctx.scale(2.6, 2.6);
        const embPath = new Path2D(ELEMENT_EMBLEM_PATHS[character.element]);
        ctx.fillStyle = "rgba(253, 224, 71, 0.16)";
        ctx.fill(embPath, "evenodd");
        ctx.strokeStyle = "rgba(254, 240, 138, 0.42)";
        ctx.lineWidth = 0.9;
        ctx.stroke(embPath);
        ctx.restore();
        ctx.restore();

        // 3) ★5ガチャ演出風の黄金の流星ライン（3本）
        const meteors: [number, number, number, number, number][] = [
          [W * 0.96, 34, W * 0.42, 275, 4.5],
          [W * 0.88, 165, W * 0.56, 315, 2.5],
          [W * 0.44, 18, W * 0.06, 200, 3],
        ];
        meteors.forEach(([x1, y1, x2, y2, lw]) => {
          ctx.save();
          const mGrad = ctx.createLinearGradient(x1, y1, x2, y2);
          mGrad.addColorStop(0, "rgba(255, 255, 255, 0)");
          mGrad.addColorStop(0.55, "rgba(253, 224, 71, 0.55)");
          mGrad.addColorStop(0.92, "rgba(255, 251, 210, 0.95)");
          mGrad.addColorStop(1, "#ffffff");
          ctx.strokeStyle = mGrad;
          ctx.lineWidth = lw;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
          drawSparkleStar(ctx, x2, y2, lw * 3.2, "#fffbeb", 0.98);
          ctx.restore();
        });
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

      // 外枠フレーム＆四隅装飾（S=元素グラデ枠 / SS=重厚な24Kゴールド二重枠）
      drawRoundedRect(ctx, 18, 18, W - 36, H - 36, 22);
      if (activeRankTier === "ss") {
        const ssFrameGrad = ctx.createLinearGradient(0, 0, W, H);
        ssFrameGrad.addColorStop(0, "#fff3b0");
        ssFrameGrad.addColorStop(0.28, "#f59e0b");
        ssFrameGrad.addColorStop(0.52, "#fef08a");
        ssFrameGrad.addColorStop(0.78, "#d97706");
        ssFrameGrad.addColorStop(1, "#fff3b0");
        ctx.strokeStyle = ssFrameGrad;
        ctx.lineWidth = 4;
      } else if (activeRankTier === "s") {
        const sFrameGrad = ctx.createLinearGradient(0, 0, W, H);
        sFrameGrad.addColorStop(0, elemMeta.glow);
        sFrameGrad.addColorStop(0.5, "#ffffff");
        sFrameGrad.addColorStop(1, elemMeta.secondary);
        ctx.strokeStyle = sFrameGrad;
        ctx.lineWidth = 3.5;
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

      // SSランクのトータルスコアは24Kゴールドグラデーション極太文字
      if (activeRankTier === "ss") {
        const gNum = ctx.createLinearGradient(rightX + 20, 145, rightX + 20, 202);
        gNum.addColorStop(0, "#fffbeb");
        gNum.addColorStop(0.45, "#fde047");
        gNum.addColorStop(1, "#d97706");
        ctx.fillStyle = gNum;
      } else {
        ctx.fillStyle = highlightColor;
      }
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
      if (totalRank.tone === "ss") {
        badgeGrad.addColorStop(0, "#fbbf24");
        badgeGrad.addColorStop(1, "#ea580c");
      } else if (totalRank.tone === "s") {
        badgeGrad.addColorStop(0, "#a855f7");
        badgeGrad.addColorStop(1, "#4f46e5");
      } else if (totalRank.tone === "a") {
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
      ctx.fillText(totalRank.rank, badgeX + 51, badgeY + 60);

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

      // SSランク：文字を曇らせず外周エッジにだけシャープな4芒星ハイライトを配置
      if (activeRankTier === "ss") {
        const sharpFlashes: [number, number, number, string][] = [
          [44, 44, 14, "#ffd000"],
          [W - 44, 44, 14, "#00e5ff"],
          [44, H - 44, 14, "#ff2e93"],
          [W - 44, H - 44, 14, "#ffd000"],
        ];
        sharpFlashes.forEach(([sx, sy, sz, col]) => {
          drawSparkleStar(ctx, sx, sy, sz, col, 0.96);
        });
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
            "--elem-s1": elemMeta.sGrad[0],
            "--elem-s2": elemMeta.sGrad[1],
            "--elem-s3": elemMeta.sGrad[2],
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
            <span className="g-card-controls__label">サイズ</span>
            <div className="g-card-segmented">
              <button
                type="button"
                className={cardSize === "pc" ? "is-active" : ""}
                onClick={() => setCardSize("pc")}
              >
                PC版 (横)
              </button>
              <button
                type="button"
                className={cardSize === "mobile" ? "is-active" : ""}
                onClick={() => setCardSize("mobile")}
              >
                モバイル版 (縦)
              </button>
            </div>
          </div>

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
            className={`g-art-card is-${cardTheme} is-rank-${activeRankTier} is-size-${cardSize}`}
            onPointerMove={handleCardPointerMove}
            onPointerLeave={handleCardPointerLeave}
          >
            {/* 多層背景グラフィック */}
            <div className="g-art-card__bg" aria-hidden="true">
              {/* Sランク：各元素グラデーション＋元素マークうっすら透かし */}
              {activeRankTier === "s" && (
                <div className="g-rank-s-emblem-layer">
                  <ElementEmblemSvg
                    element={character.element}
                    className="g-rank-s-emblem-svg"
                  />
                </div>
              )}

              {/* SSランク：左側黄金光輪＆流星 ＋ 右側黄金アストロラーベ天球儀＆元素紋章 */}
              {activeRankTier === "ss" && (
                <div className="g-celestial-ss-layer">
                  <div className="g-celestial-ss-aura" />
                  <div className="g-celestial-ss-halo" />
                  <div className="g-celestial-ss-right-bg">
                    <div className="g-celestial-astrolabe" />
                    <ElementEmblemSvg
                      element={character.element}
                      className="g-celestial-right-emblem"
                    />
                  </div>
                  <span className="g-celestial-meteor is-1" />
                  <span className="g-celestial-meteor is-2" />
                  <span className="g-celestial-meteor is-3" />
                </div>
              )}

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

            {/* ホバー・傾き操作時のみさりげなく反応 */}
            {activeRankTier !== "normal" && (
              <div className={`g-foil-layer is-${activeRankTier}`} aria-hidden="true">
                <div className="g-foil-spotlight" />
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
                      className={`g-art-card__rank-stamp is-${totalRank.tone}`}
                    >
                      <small>RANK</small>
                      <strong>{totalRank.rank}</strong>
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
