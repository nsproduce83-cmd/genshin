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

function shortSubLabel(label: string): string {
  return label
    .replace("会心ダメージ", "会心ダメ")
    .replace("元素チャージ効率", "元チャ")
    .replace("元素熟知", "熟知")
    .replace("攻撃力%", "攻撃%")
    .replace("防御力%", "防御%")
    .replace("攻撃力", "攻撃")
    .replace("防御力", "防御");
}

function isScoredSubstat(propId: string, basis: ScoreBasis): boolean {
  if (
    basis === "atk" ||
    basis === "hp" ||
    basis === "def" ||
    basis === "em" ||
    basis === "er" ||
    basis === "crit"
  ) {
    if (
      propId === "FIGHT_PROP_CRITICAL" ||
      propId === "FIGHT_PROP_CRITICAL_HURT"
    ) {
      return true;
    }
  }
  if ((basis === "atk" || basis === "sup_atk") && propId === "FIGHT_PROP_ATTACK_PERCENT") return true;
  if ((basis === "hp" || basis === "sup_hp") && propId === "FIGHT_PROP_HP_PERCENT") return true;
  if ((basis === "def" || basis === "sup_def") && propId === "FIGHT_PROP_DEFENSE_PERCENT") return true;
  if ((basis === "em" || basis === "sup_em") && propId === "FIGHT_PROP_ELEMENT_MASTERY") return true;
  if (
    (basis === "er" || basis.startsWith("sup_")) &&
    propId === "FIGHT_PROP_CHARGE_EFFICIENCY"
  ) {
    return true;
  }
  return false;
}

type StatIconKind = "hp" | "atk" | "def" | "em" | "critRate" | "critDmg" | "er" | "elem";

function TalentIconSvg({ index }: { index: number }) {
  if (index === 0) {
    // 通常攻撃：剣アイコン
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M20.5 3.5 13 6l-5.6 5.6-2.1-2.1-1.4 1.4 2.8 2.8-3.2 3.2 1.6 1.6 3.2-3.2 2.8 2.8 1.4-1.4-2.1-2.1L16 9l2.5-7.5 2 2Z" />
      </svg>
    );
  }
  if (index === 1) {
    // 元素スキル：菱形オーブ＆波紋
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
        <circle cx="12" cy="12" r="8.5" opacity="0.65" />
        <path d="M12 5.5 16.5 12 12 18.5 7.5 12 12 5.5Z" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  // 元素爆発：閃光スター
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="m12 2 2.4 6.6L21 11l-6.6 2.4L12 20l-2.4-6.6L3 11l6.6-2.4L12 2Z" />
    </svg>
  );
}

function ConstellationIconSvg({ unlocked }: { unlocked: boolean }) {
  if (!unlocked) {
    // 未解放：南京錠アイコン
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M17 10h-1V7a4 4 0 0 0-8 0v3H7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2Zm-7-3a2 2 0 1 1 4 0v3h-4V7Zm3 9.7V18h-2v-1.3a1.5 1.5 0 1 1 2 0Z" />
      </svg>
    );
  }
  // 解放済み：命ノ星座スター紋章
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="m12 2.5 2.1 6.4 6.4 2.1-6.4 2.1L12 19.5l-2.1-6.4-6.4-2.1 6.4-2.1L12 2.5Z" />
    </svg>
  );
}

function drawCanvasLockIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  color: string
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy - 3.5, 4.5, Math.PI, 0);
  ctx.stroke();
  drawRoundedRect(ctx, cx - 6.5, cy - 2.5, 13, 10.5, 2.5);
  ctx.fill();
  ctx.restore();
}

function drawCanvasTalentIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  index: number,
  color: string
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  if (index === 0) {
    // 剣のシルエット
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx - 7, cy + 7);
    ctx.lineTo(cx + 8, cy - 8);
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 5, cy + 1);
    ctx.lineTo(cx - 1, cy + 5);
    ctx.stroke();
  } else if (index === 1) {
    // スキル：円＋中央ダイヤ
    ctx.lineWidth = 1.6;
    ctx.globalAlpha = 0.75;
    ctx.beginPath();
    ctx.arc(cx, cy, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 5.5);
    ctx.lineTo(cx + 5, cy);
    ctx.lineTo(cx, cy + 5.5);
    ctx.lineTo(cx - 5, cy);
    ctx.closePath();
    ctx.fill();
  } else {
    // 爆発：4芒星
    drawSparkleStar(ctx, cx, cy, 9.5, color, 0.96);
  }
  ctx.restore();
}

function StatIconSvg({ kind }: { kind: StatIconKind }) {
  switch (kind) {
    case "hp":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12 2.5C12 2.5 5 10.2 5 15a7 7 0 0 0 14 0c0-4.8-7-12.5-7-12.5Zm0 16.5a4 4 0 0 1-4-4c0-1.9 1.6-4.8 4-7.9 2.4 3.1 4 6 4 7.9a4 4 0 0 1-4 4Z" />
        </svg>
      );
    case "atk":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M20.5 3.5 13 6l-5.6 5.6-2.1-2.1-1.4 1.4 2.8 2.8-3.2 3.2 1.6 1.6 3.2-3.2 2.8 2.8 1.4-1.4-2.1-2.1L16 9l2.5-7.5 2 2Z" />
        </svg>
      );
    case "def":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12 2 4 5.2v6.2c0 5.1 3.4 9.6 8 10.8 4.6-1.2 8-5.7 8-10.8V5.2L12 2Z" />
        </svg>
      );
    case "em":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <circle cx="12" cy="7.5" r="3.4" />
          <circle cx="7.5" cy="15.5" r="3.4" />
          <circle cx="16.5" cy="15.5" r="3.4" />
        </svg>
      );
    case "critRate":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="m12 2 2.8 7.2L22 12l-7.2 2.8L12 22l-2.8-7.2L2 12l7.2-2.8L12 2Z" />
        </svg>
      );
    case "critDmg":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12 2 14.4 8.2 21 6.5 16.8 12 21 17.5 14.4 15.8 12 22 9.6 15.8 3 17.5 7.2 12 3 6.5 9.6 8.2 12 2Z" />
        </svg>
      );
    case "er":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
          <path d="M12 4a8 8 0 1 1-7.4 5" />
          <path d="M5 4v5h5" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12 2.5 19.5 12 12 21.5 4.5 12 12 2.5Z" />
        </svg>
      );
  }
}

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
  const [previewRankMode, setPreviewRankMode] = useState<
    "auto" | "normal" | "s" | "ss"
  >("auto");
  const [showRankDebug, setShowRankDebug] = useState(false);
  const cardRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const pr = params.get("preview_rank")?.toLowerCase();
    if (pr === "ss" || pr === "s" || pr === "normal" || pr === "1") {
      setShowRankDebug(true);
      if (pr === "ss" || pr === "s" || pr === "normal") {
        setPreviewRankMode(pr);
      }
    }
  }, []);

  const handleCardPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const el = cardRef.current;
    if (
      !el ||
      activeRankTier === "normal" ||
      cardSize === "mobile" ||
      e.pointerType === "touch" ||
      (typeof window !== "undefined" && window.innerWidth <= 860)
    ) {
      return;
    }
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
  const realTotalRank = getTotalRank(totalScore);
  const activeRankTier: "normal" | "s" | "ss" =
    previewRankMode !== "auto"
      ? previewRankMode
      : realTotalRank.tone === "ss"
        ? "ss"
        : realTotalRank.tone === "s"
          ? "s"
          : "normal";
  const totalRank =
    previewRankMode === "ss"
      ? { rank: "SS", tone: "ss" as const }
      : previewRankMode === "s"
        ? { rank: "S", tone: "s" as const }
        : previewRankMode === "normal"
          ? { rank: "A", tone: "a" as const }
          : realTotalRank;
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

      const [
        rawSplashImg,
        charImg,
        weaponImg,
        talentImgs,
        constImgs,
        artifactImgs,
      ] = await Promise.all([
        loadProxyImage(deriveSplashUrl(character.iconUrl)),
        loadProxyImage(character.iconUrl),
        loadProxyImage(character.weapon?.iconUrl),
        Promise.all(
          [0, 1, 2].map((i) => loadProxyImage(character.talentIcons?.[i]))
        ),
        Promise.all(
          [0, 1, 2, 3, 4, 5].map((i) =>
            loadProxyImage(character.constellationIcons?.[i])
          )
        ),
        Promise.all(
          artifactScores
            .slice(0, 5)
            .map(({ artifact }) => loadProxyImage(artifact.iconUrl))
        ),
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

        // 上部立ち絵（モバイル時に少し下へ下げてキャラ名と重ならずバランスよく配置）
        const heroH = 420;
        if (bgArtImg) {
          const scale = Math.max((W * 0.96) / bgArtImg.width, (heroH * 1.06) / bgArtImg.height);
          const dw = bgArtImg.width * scale;
          const dh = bgArtImg.height * scale;
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, 0, W, heroH);
          ctx.clip();
          ctx.drawImage(bgArtImg, W * 0.54 - dw / 2, 42, dw, dh);
          ctx.restore();

          const botFade = ctx.createLinearGradient(0, 240, 0, heroH);
          botFade.addColorStop(0, "rgba(11, 16, 32, 0)");
          botFade.addColorStop(1, isCelestia && activeRankTier === "normal" ? "rgba(245, 249, 255, 0.96)" : "rgba(11, 16, 32, 0.98)");
          ctx.fillStyle = botFade;
          ctx.fillRect(0, 240, W, heroH - 240);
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
          if (weaponImg) {
            ctx.save();
            drawRoundedRect(ctx, 26, 608, W - 52, 64, 16);
            ctx.clip();
            ctx.globalAlpha = 0.85;
            ctx.drawImage(weaponImg, 32, 600, 84, 84);
            const wFade = ctx.createLinearGradient(70, 608, 130, 608);
            wFade.addColorStop(0, "rgba(11, 16, 32, 0)");
            wFade.addColorStop(1, panelFill);
            ctx.fillStyle = wFade;
            ctx.fillRect(70, 608, 60, 64);
            ctx.restore();
          }
          ctx.fillStyle = "#d9a441";
          ctx.font = "700 12px 'Montserrat', sans-serif";
          ctx.fillText(
            `WEAPON  •  Lv.${character.weapon.level}  •  精錬R${character.weapon.refinement}`,
            116,
            634
          );
          ctx.fillStyle = textMain;
          ctx.font = "700 16px 'Noto Sans JP', sans-serif";
          ctx.fillText(truncateText(ctx, character.weapon.name, W - 170), 116, 657);
        }

        // 聖遺物5部位リスト（背景埋め込みアート＋大きく読みやすい縦5段）
        artifactScores.slice(0, 5).forEach(({ artifact, score }, idx) => {
          const y = 688 + idx * 102;
          const pRank = getPieceRank(score);
          const slotShort = SLOT_SHORT_LABELS[artifact.slot] ?? artifact.slotLabel;
          const artImg = artifactImgs[idx];

          drawRoundedRect(ctx, 26, y, W - 52, 92, 14);
          ctx.fillStyle = panelFill;
          ctx.fill();
          if (artImg) {
            ctx.save();
            drawRoundedRect(ctx, 26, y, W - 52, 92, 14);
            ctx.clip();
            ctx.globalAlpha = 0.82;
            ctx.drawImage(artImg, 18, y - 12, 118, 118);
            const aFade = ctx.createLinearGradient(76, y, 152, y);
            aFade.addColorStop(0, "rgba(11, 16, 32, 0)");
            aFade.addColorStop(1, panelFill);
            ctx.fillStyle = aFade;
            ctx.fillRect(76, y, 80, 92);
            ctx.restore();
          }
          ctx.strokeStyle = borderCol;
          ctx.lineWidth = 1;
          drawRoundedRect(ctx, 26, y, W - 52, 92, 14);
          ctx.stroke();

          ctx.fillStyle = textMain;
          ctx.font = "700 15px 'Noto Sans JP', sans-serif";
          ctx.fillText(
            `${slotShort} +${artifact.level}  ${artifact.mainStat.label} ${artifact.mainStat.value}${artifact.mainStat.isPercent ? "%" : ""}`,
            122,
            y + 34
          );
          ctx.fillStyle = textMuted;
          ctx.font = "600 12.5px 'Noto Sans JP', sans-serif";
          const subLine = artifact.substats
            .map((s) => `${shortSubLabel(s.label)} ${s.value}${s.isPercent ? "%" : ""}`)
            .join("  ");
          ctx.fillText(truncateText(ctx, subLine, W - 270), 122, y + 66);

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

      // ===== 1. ベース背景グラデーション（見やすさ重視の元素ティント＋S/SS特別演出）=====
      const bgGrad = ctx.createLinearGradient(0, 0, W, H);
      if (activeRankTier === "ss") {
        bgGrad.addColorStop(0, elemMeta.sGrad[0]);
        bgGrad.addColorStop(0.45, "#191032");
        bgGrad.addColorStop(1, elemMeta.sGrad[1]);
      } else if (activeRankTier === "s") {
        bgGrad.addColorStop(0, elemMeta.sGrad[0]);
        bgGrad.addColorStop(0.55, elemMeta.sGrad[1]);
        bgGrad.addColorStop(1, elemMeta.sGrad[2]);
      } else if (isCelestia) {
        bgGrad.addColorStop(0, "#e8f3ff");
        bgGrad.addColorStop(0.5, "#fbf9f2");
        bgGrad.addColorStop(1, "#eaf6f8");
      } else if (isPrism) {
        bgGrad.addColorStop(0, "#140b29");
        bgGrad.addColorStop(0.45, "#23124a");
        bgGrad.addColorStop(1, "#0b1a2e");
      } else {
        // 立ち絵インパクト：キャラ元素をベースにした深みのある見やすい背景
        bgGrad.addColorStop(0, elemMeta.sGrad[0]);
        bgGrad.addColorStop(0.58, elemMeta.sGrad[1]);
        bgGrad.addColorStop(1, elemMeta.sGrad[0]);
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // 柔らかい元素オーラ（ノイズになる斜め帯・巨大透かし文字・複数魔法陣は排して視認性を最大化）
      const bgGlow = ctx.createRadialGradient(W * 0.22, H * 0.42, 20, W * 0.22, H * 0.42, 460);
      bgGlow.addColorStop(0, `${elemMeta.glow}55`);
      bgGlow.addColorStop(0.6, `${elemMeta.secondary}18`);
      bgGlow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = bgGlow;
      ctx.fillRect(0, 0, W, H);

      if (activeRankTier === "s") {
        ctx.save();
        ctx.translate(W * 0.66, H * 0.14);
        ctx.scale(4.2, 4.2);
        const p = new Path2D(ELEMENT_EMBLEM_PATHS[character.element]);
        ctx.fillStyle = "rgba(255, 255, 255, 0.09)";
        ctx.fill(p, "evenodd");
        ctx.restore();
      } else if (activeRankTier === "ss") {
        ctx.save();
        const haloX = W * 0.22;
        const haloY = H * 0.38;
        const haloGrad = ctx.createRadialGradient(haloX, haloY, 30, haloX, haloY, 240);
        haloGrad.addColorStop(0, "rgba(255, 224, 120, 0.34)");
        haloGrad.addColorStop(0.55, "rgba(245, 158, 11, 0.10)");
        haloGrad.addColorStop(1, "rgba(245, 158, 11, 0)");
        ctx.fillStyle = haloGrad;
        ctx.fillRect(0, 0, W, H);

        // 右側の黄金アストロラーベ＆元素紋章（控えめな透明度で文字の邪魔をしない）
        const rx = W * 0.84;
        const ry = H * 0.52;
        drawMagicCircle(ctx, rx, ry, 225, "rgba(253, 224, 71, 0.24)");
        drawMagicCircle(ctx, rx, ry, 150, "rgba(255, 243, 176, 0.18)");
        ctx.save();
        ctx.translate(rx - 110, ry - 110);
        ctx.scale(2.2, 2.2);
        const embPath = new Path2D(ELEMENT_EMBLEM_PATHS[character.element]);
        ctx.fillStyle = "rgba(253, 224, 71, 0.10)";
        ctx.fill(embPath, "evenodd");
        ctx.restore();
        ctx.restore();

        const meteors: [number, number, number, number, number][] = [
          [W * 0.96, 30, W * 0.48, 220, 3.5],
          [W * 0.42, 18, W * 0.06, 190, 2.5],
        ];
        meteors.forEach(([x1, y1, x2, y2, lw]) => {
          ctx.save();
          const mGrad = ctx.createLinearGradient(x1, y1, x2, y2);
          mGrad.addColorStop(0, "rgba(255, 255, 255, 0)");
          mGrad.addColorStop(0.65, "rgba(253, 224, 71, 0.45)");
          mGrad.addColorStop(1, "#ffffff");
          ctx.strokeStyle = mGrad;
          ctx.lineWidth = lw;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
          drawSparkleStar(ctx, x2, y2, lw * 2.8, "#fffbeb", 0.92);
          ctx.restore();
        });
      }

      // ===== 3. キャラ立ち絵アートを左側に鮮やかに配置 =====
      if (bgArtImg) {
        if (isPrism) {
          ctx.save();
          ctx.globalAlpha = 0.24;
          drawImageCover(ctx, bgArtImg, -20, -10, 600, H + 40, 0.48, 0.22);
          ctx.restore();
        }

        ctx.save();
        ctx.globalAlpha = isCelestia ? 0.92 : 0.98;
        drawImageCover(ctx, bgArtImg, -48, -20, 580, H + 40, 0.5, 0.2);
        ctx.restore();

        // 右パネル側へ自然になじませるフェード
        const maskGrad = ctx.createLinearGradient(280, 0, 560, 0);
        if (isCelestia) {
          maskGrad.addColorStop(0, "rgba(248, 251, 255, 0)");
          maskGrad.addColorStop(0.7, "rgba(248, 251, 255, 0.72)");
          maskGrad.addColorStop(1, "rgba(248, 251, 255, 0.88)");
        } else {
          maskGrad.addColorStop(0, "rgba(10, 12, 26, 0)");
          maskGrad.addColorStop(0.7, "rgba(10, 12, 26, 0.55)");
          maskGrad.addColorStop(1, "rgba(10, 12, 26, 0.76)");
        }
        ctx.fillStyle = maskGrad;
        ctx.fillRect(280, 0, W - 280, H);

        // 下部・左上グラデーション（キャラ名・武器をくっきり見せる）
        const topLeftMask = ctx.createLinearGradient(0, 0, 0, 130);
        topLeftMask.addColorStop(
          0,
          isCelestia ? "rgba(255,255,255,0.72)" : "rgba(8, 10, 22, 0.72)"
        );
        topLeftMask.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = topLeftMask;
        ctx.fillRect(0, 0, 480, 130);

        const bottomMask = ctx.createLinearGradient(0, H - 240, 0, H);
        bottomMask.addColorStop(0, "rgba(0,0,0,0)");
        bottomMask.addColorStop(
          1,
          isCelestia ? "rgba(250, 249, 244, 0.92)" : "rgba(8, 10, 22, 0.9)"
        );
        ctx.fillStyle = bottomMask;
        ctx.fillRect(0, H - 240, 520, 240);
      }

      // ===== 4. テーマカラー設定（高コントラスト＆クリア）=====
      const textMain = isCelestia ? "#162038" : "#ffffff";
      const textSub = isCelestia ? "#334155" : "rgba(255, 255, 255, 0.86)";
      const textMuted = isCelestia ? "#5b6b84" : "rgba(226, 232, 240, 0.72)";
      const panelFill = isCelestia
        ? "rgba(255, 255, 255, 0.88)"
        : "rgba(12, 14, 28, 0.74)";
      const subFill = isCelestia
        ? "rgba(241, 246, 255, 0.92)"
        : "rgba(255, 255, 255, 0.06)";
      const borderMain = isCelestia
        ? "rgba(197, 155, 72, 0.52)"
        : "rgba(255, 255, 255, 0.2)";
      const borderSoft = isCelestia
        ? "rgba(197, 155, 72, 0.26)"
        : "rgba(255, 255, 255, 0.12)";
      const goldText = isCelestia ? "#9a6c1e" : "#fde047";
      const greenBonus = isCelestia ? "#15803d" : "#4ade80";
      const highlightColor = isCelestia ? accentColor : elemMeta.glow;

      // 外枠フレーム（二重縁＋四隅の原神風フィグリー装飾）
      drawRoundedRect(ctx, 14, 14, W - 28, H - 28, 20);
      if (activeRankTier === "ss") {
        const ssFrameGrad = ctx.createLinearGradient(0, 0, W, H);
        ssFrameGrad.addColorStop(0, "#fff3b0");
        ssFrameGrad.addColorStop(0.3, "#f59e0b");
        ssFrameGrad.addColorStop(0.55, "#fef08a");
        ssFrameGrad.addColorStop(0.8, "#d97706");
        ssFrameGrad.addColorStop(1, "#fff3b0");
        ctx.strokeStyle = ssFrameGrad;
        ctx.lineWidth = 3.5;
      } else if (activeRankTier === "s") {
        const sFrameGrad = ctx.createLinearGradient(0, 0, W, H);
        sFrameGrad.addColorStop(0, elemMeta.glow);
        sFrameGrad.addColorStop(0.5, "#ffffff");
        sFrameGrad.addColorStop(1, elemMeta.secondary);
        ctx.strokeStyle = sFrameGrad;
        ctx.lineWidth = 3;
      } else {
        ctx.strokeStyle = borderMain;
        ctx.lineWidth = 1.8;
      }
      ctx.stroke();

      // 内側の繊細な二重装飾枠
      drawRoundedRect(ctx, 20, 20, W - 40, H - 40, 16);
      ctx.strokeStyle =
        activeRankTier === "ss"
          ? "rgba(253, 224, 71, 0.42)"
          : isCelestia
            ? "rgba(197, 155, 72, 0.35)"
            : "rgba(255, 255, 255, 0.16)";
      ctx.lineWidth = 1;
      ctx.stroke();

      // 四隅のL字フィグリー＋ダイヤ星飾り
      const ornamentCol =
        activeRankTier === "ss"
          ? "#fde047"
          : isCelestia
            ? "#b6862e"
            : "rgba(255, 255, 255, 0.65)";
      const corners: [number, number, number, number][] = [
        [24, 24, 1, 1],
        [W - 24, 24, -1, 1],
        [24, H - 24, 1, -1],
        [W - 24, H - 24, -1, -1],
      ];
      corners.forEach(([cx, cy, sx, sy]) => {
        ctx.save();
        ctx.strokeStyle = ornamentCol;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(cx, cy + sy * 22);
        ctx.lineTo(cx, cy);
        ctx.lineTo(cx + sx * 22, cy);
        ctx.stroke();
        drawSparkleStar(ctx, cx + sx * 6, cy + sy * 6, 4.5, ornamentCol, 0.9);
        ctx.restore();
      });

      // ===== 5. NSproduce Lab オリジナル構成：上段（左:キャラ / 右:上部スコア帯＋下段ステータス＆武器）＋下段5部位ゲージ付き =====
      // トップ帯（オリジナルブランドヘッダー）
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = goldText;
      ctx.font = "800 11.5px 'Montserrat', sans-serif";
      ctx.fillText(`✦ NSproduce Lab  •  ${elemMeta.en} BUILD SHEET`, 32, 42);

      ctx.textAlign = "right";
      ctx.fillStyle = textSub;
      ctx.font = "700 12.5px 'Noto Sans JP', sans-serif";
      ctx.fillText(
        showUid
          ? `${player.nickname}  |  UID: ${player.uid}  |  AR ${player.level}`
          : `${player.nickname}  |  冒険ランク ${player.level}`,
        W - 32,
        42
      );

      // 左上：キャラ名・Lv・好感度
      ctx.textAlign = "left";
      ctx.fillStyle = textMain;
      ctx.font = "900 38px 'Noto Sans JP', sans-serif";
      ctx.fillText(character.name, 32, 86);

      ctx.fillStyle = textSub;
      ctx.font = "800 15.5px 'Montserrat', 'Noto Sans JP', sans-serif";
      const lvLine = `Lv.${character.level}${character.friendship > 0 ? `   ♥ ${character.friendship}` : ""}`;
      ctx.fillText(lvLine, 34, 110);

      // 装飾メダリオン（二重リング＋四方ダイヤ飾り）描画ヘルパー
      const drawOrnateMedallion = (
        cx: number,
        cy: number,
        r: number,
        fill: string,
        ringColor: string,
        accent: boolean
      ) => {
        ctx.save();
        if (accent) {
          const glow = ctx.createRadialGradient(cx, cy, r * 0.4, cx, cy, r * 1.45);
          glow.addColorStop(0, `${ringColor}66`);
          glow.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(cx, cy, r * 1.45, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.strokeStyle = ringColor;
        ctx.lineWidth = accent ? 2.2 : 1.4;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(cx, cy, r - 3.5, 0, Math.PI * 2);
        ctx.strokeStyle = accent
          ? "rgba(255, 255, 255, 0.52)"
          : "rgba(255, 255, 255, 0.18)";
        ctx.lineWidth = 0.85;
        ctx.stroke();

        if (accent) {
          ctx.fillStyle = ringColor;
          [0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2].forEach((ang) => {
            const dx = cx + Math.cos(ang) * (r + 0.5);
            const dy = cy + Math.sin(ang) * (r + 0.5);
            ctx.beginPath();
            ctx.moveTo(dx, dy - 2.4);
            ctx.lineTo(dx + 2.4, dy);
            ctx.lineTo(dx, dy + 2.4);
            ctx.lineTo(dx - 2.4, dy);
            ctx.closePath();
            ctx.fill();
          });
        }
        ctx.restore();
      };

      // 天賦アイコン3連（左端下寄せ）
      const talentArcX = [58, 48, 58];
      character.talents.slice(0, 3).forEach((tLv, idx) => {
        const cx = talentArcX[idx] ?? 54;
        const cy = 208 + idx * 70;
        const tImg = talentImgs[idx];
        const isHigh = tLv >= 10;
        drawOrnateMedallion(
          cx,
          cy,
          21,
          isCelestia ? "rgba(255,255,255,0.9)" : "rgba(12, 14, 28, 0.82)",
          isHigh ? "#38bdf8" : goldText,
          true
        );
        if (tImg) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(cx, cy, 16, 0, Math.PI * 2);
          ctx.clip();
          ctx.drawImage(tImg, cx - 15, cy - 15, 30, 30);
          ctx.restore();
        } else {
          drawCanvasTalentIcon(ctx, cx, cy, idx, textMain);
        }

        ctx.save();
        drawRoundedRect(ctx, cx - 22, cy + 13, 44, 17, 8.5);
        ctx.fillStyle = isHigh ? "#0284c7" : "rgba(0, 0, 0, 0.86)";
        ctx.fill();
        ctx.strokeStyle = isHigh ? "#7dd3fc" : "rgba(255,255,255,0.28)";
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.font = "800 10.5px 'Montserrat', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`Lv.${tLv}`, cx, cy + 25.5);
        ctx.restore();
      });

      // 命ノ星座（凸）アイコン6連（少し下に下げてキャラに被らない弧配置）
      const constArcX = [420, 426, 426, 422, 414, 404];
      for (let i = 0; i < 6; i++) {
        const unlocked = i < character.constellation;
        const cx = constArcX[i] ?? 420;
        const cy = 114 + i * 48;
        const cImg = constImgs[i];
        drawOrnateMedallion(
          cx,
          cy,
          19,
          unlocked
            ? isCelestia
              ? "rgba(255,255,255,0.92)"
              : `${elemMeta.sGrad[1]}d8`
            : "rgba(10, 12, 24, 0.68)",
          unlocked ? elemMeta.glow : "rgba(255,255,255,0.24)",
          unlocked
        );
        if (cImg) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(cx, cy, 15.5, 0, Math.PI * 2);
          ctx.clip();
          ctx.globalAlpha = unlocked ? 0.98 : 0.28;
          ctx.drawImage(cImg, cx - 14.5, cy - 14.5, 29, 29);
          ctx.restore();
          if (!unlocked) {
            drawCanvasLockIcon(ctx, cx, cy, "rgba(255,255,255,0.88)");
          }
        } else if (unlocked) {
          drawSparkleStar(ctx, cx, cy, 9, isCelestia ? elemMeta.sGrad[1] : "#ffffff", 0.96);
        } else {
          drawCanvasLockIcon(ctx, cx, cy, "rgba(255,255,255,0.68)");
        }
      }
      ctx.textAlign = "left";

      // ===== 右上：オリジナル横長「総合スコア＆ランククレスト」帯 =====
      const dataX = 458;
      const dataW = W - dataX - 28;
      const scoreY = 56;
      const scoreH = 82;

      drawRoundedRect(ctx, dataX, scoreY, dataW, scoreH, 14);
      ctx.fillStyle = panelFill;
      ctx.fill();
      ctx.strokeStyle =
        activeRankTier === "ss" ? "rgba(253, 224, 71, 0.78)" : borderMain;
      ctx.lineWidth = activeRankTier === "ss" ? 2 : 1.4;
      ctx.stroke();

      // 左端アクセントバー（NSproduce Lab シグネチャー）
      ctx.save();
      drawRoundedRect(ctx, dataX, scoreY, dataW, scoreH, 14);
      ctx.clip();
      ctx.fillStyle = activeRankTier === "ss" ? "#facc15" : elemMeta.glow;
      ctx.fillRect(dataX, scoreY, 5, scoreH);
      ctx.restore();

      ctx.textAlign = "left";
      ctx.fillStyle = textSub;
      ctx.font = "800 14px 'Noto Sans JP', sans-serif";
      ctx.fillText("総合スコア", dataX + 20, scoreY + 30);

      drawRoundedRect(ctx, dataX + 100, scoreY + 14, 114, 22, 6);
      ctx.fillStyle = isCelestia ? "rgba(15,23,42,0.08)" : "rgba(0,0,0,0.48)";
      ctx.fill();
      ctx.fillStyle = textSub;
      ctx.font = "700 11.5px 'Noto Sans JP', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(truncateText(ctx, basisLabel, 104), dataX + 157, scoreY + 29);
      ctx.textAlign = "left";

      // 総合スコアゲージ（240pt満点目安）
      const totalBarW = 240;
      drawRoundedRect(ctx, dataX + 20, scoreY + 52, totalBarW, 8, 4);
      ctx.fillStyle = isCelestia ? "rgba(15,23,42,0.12)" : "rgba(255,255,255,0.12)";
      ctx.fill();
      const fillRatio = Math.min(1, Math.max(0.06, totalScore / 240));
      drawRoundedRect(ctx, dataX + 20, scoreY + 52, totalBarW * fillRatio, 8, 4);
      const barGrad = ctx.createLinearGradient(dataX + 20, 0, dataX + 20 + totalBarW, 0);
      barGrad.addColorStop(0, elemMeta.glow);
      barGrad.addColorStop(1, activeRankTier === "ss" ? "#fde047" : elemMeta.secondary);
      ctx.fillStyle = barGrad;
      ctx.fill();

      // 巨大スコア数値（右側寄り）
      if (activeRankTier === "ss") {
        const gNum = ctx.createLinearGradient(dataX, scoreY + 16, dataX, scoreY + 70);
        gNum.addColorStop(0, "#ffffff");
        gNum.addColorStop(0.55, "#fef08a");
        gNum.addColorStop(1, "#f59e0b");
        ctx.fillStyle = gNum;
      } else {
        ctx.fillStyle = textMain;
      }
      ctx.textAlign = "right";
      ctx.font = "900 54px 'Montserrat', sans-serif";
      ctx.fillText(totalScore.toFixed(1), dataX + dataW - 116, scoreY + 60);
      ctx.fillStyle = textMuted;
      ctx.font = "700 17px 'Montserrat', sans-serif";
      ctx.fillText("pt", dataX + dataW - 92, scoreY + 58);

      // 右端ランクバッジ
      const badgeX = dataX + dataW - 82;
      const badgeY = scoreY + 13;
      drawRoundedRect(ctx, badgeX, badgeY, 68, 56, 10);
      ctx.fillStyle = isCelestia ? "rgba(15, 23, 42, 0.9)" : "rgba(0, 0, 0, 0.74)";
      ctx.fill();
      ctx.strokeStyle =
        totalRank.tone === "ss"
          ? "#facc15"
          : totalRank.tone === "s"
            ? "#c084fc"
            : totalRank.tone === "a"
              ? "#38bdf8"
              : "#94a3b8";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.fillStyle =
        totalRank.tone === "ss"
          ? "#fde047"
          : totalRank.tone === "s"
            ? "#e879f9"
            : totalRank.tone === "a"
              ? "#7dd3fc"
              : "#e2e8f0";
      ctx.font = "900 32px 'Montserrat', sans-serif";
      ctx.fillText(totalRank.rank, badgeX + 34, badgeY + 40);

      // ===== 右中段2カラム：ステータス（左）＋武器＆セット効果（右）=====
      const midY = 148;
      const midH = 244;
      const statW = 396;
      const wepX = dataX + statW + 12;
      const wepW = dataW - statW - 12;

      // ステータスパネル（2列×4行で見切れゼロ＆スッキリ）
      drawRoundedRect(ctx, dataX, midY, statW, midH, 14);
      ctx.fillStyle = panelFill;
      ctx.fill();
      ctx.strokeStyle = borderSoft;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      const statRows: {
        label: string;
        val: string;
        base?: number;
        bonus?: number;
      }[] = [
        {
          label: "HP",
          val: character.stats.maxHp.toLocaleString(),
          base: character.stats.baseHp,
          bonus: Math.max(0, character.stats.maxHp - character.stats.baseHp),
        },
        {
          label: "攻撃力",
          val: character.stats.atk.toLocaleString(),
          base: character.stats.baseAtk,
          bonus: Math.max(0, character.stats.atk - character.stats.baseAtk),
        },
        {
          label: "防御力",
          val: character.stats.def.toLocaleString(),
          base: character.stats.baseDef,
          bonus: Math.max(0, character.stats.def - character.stats.baseDef),
        },
        { label: "元素熟知", val: character.stats.em.toLocaleString() },
        { label: "会心率", val: `${character.stats.critRate.toFixed(1)}%` },
        { label: "会心ダメージ", val: `${character.stats.critDmg.toFixed(1)}%` },
        { label: "元素チャージ", val: `${character.stats.er.toFixed(1)}%` },
        {
          label: character.stats.elemDmgLabel.replace("元素ダメージ", "ダメ"),
          val: `${character.stats.elemDmgBonus.toFixed(1)}%`,
        },
      ];

      const sColW = (statW - 28) / 2;
      statRows.forEach((row, idx) => {
        const col = idx < 4 ? 0 : 1;
        const rIdx = idx % 4;
        const sx = dataX + 12 + col * (sColW + 4);
        const sy = midY + 12 + rIdx * 57;

        drawRoundedRect(ctx, sx, sy, sColW - 4, 50, 9);
        ctx.fillStyle = subFill;
        ctx.fill();

        ctx.textAlign = "left";
        ctx.fillStyle = textSub;
        ctx.font = "700 12.5px 'Noto Sans JP', sans-serif";
        ctx.fillText(truncateText(ctx, row.label, 96), sx + 10, sy + 29);

        ctx.textAlign = "right";
        ctx.fillStyle = textMain;
        ctx.font = "800 18.5px 'Montserrat', sans-serif";
        const valY = row.base ? sy + 24 : sy + 31;
        ctx.fillText(row.val, sx + sColW - 14, valY);

        if (row.base && row.bonus !== undefined) {
          const bonusTxt = `+${row.bonus.toLocaleString()}`;
          ctx.font = "700 9.5px 'Montserrat', sans-serif";
          const bonusW = ctx.measureText(bonusTxt).width;
          ctx.fillStyle = greenBonus;
          ctx.fillText(bonusTxt, sx + sColW - 14, sy + 40);
          ctx.fillStyle = textMuted;
          ctx.fillText(
            row.base.toLocaleString(),
            sx + sColW - 16 - bonusW,
            sy + 40
          );
        }
      });

      // 右側：武器パネル（上）＋セット効果パネル（下）
      drawRoundedRect(ctx, wepX, midY, wepW, 152, 14);
      ctx.fillStyle = panelFill;
      ctx.fill();
      if (character.weapon) {
        if (weaponImg) {
          ctx.save();
          drawRoundedRect(ctx, wepX, midY, wepW, 152, 14);
          ctx.clip();
          ctx.globalAlpha = 0.92;
          ctx.drawImage(weaponImg, wepX - 4, midY + 12, 126, 126);
          const wFade = ctx.createLinearGradient(wepX + 64, midY, wepX + 130, midY);
          wFade.addColorStop(0, isCelestia ? "rgba(255,255,255,0)" : "rgba(12,14,28,0)");
          wFade.addColorStop(1, panelFill);
          ctx.fillStyle = wFade;
          ctx.fillRect(wepX + 64, midY, 72, 152);
          ctx.restore();
        }
        drawRoundedRect(ctx, wepX, midY, wepW, 152, 14);
        ctx.strokeStyle = borderSoft;
        ctx.lineWidth = 1.2;
        ctx.stroke();

        drawRoundedRect(ctx, wepX + 10, midY + 10, 32, 20, 6);
        ctx.fillStyle = "rgba(0, 0, 0, 0.8)";
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.font = "800 11px 'Montserrat', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`R${character.weapon.refinement}`, wepX + 26, midY + 24);
        ctx.textAlign = "left";

        ctx.fillStyle = "#facc15";
        ctx.font = "700 13.5px sans-serif";
        ctx.fillText(
          "★".repeat(Math.min(5, Math.max(1, character.weapon.rarity || 5))),
          wepX + 10,
          midY + 138
        );

        ctx.fillStyle = textMain;
        ctx.font = "800 17.5px 'Noto Sans JP', sans-serif";
        ctx.fillText(truncateText(ctx, character.weapon.name, wepW - 122), wepX + 112, midY + 38);

        drawRoundedRect(ctx, wepX + 112, midY + 48, 56, 22, 6);
        ctx.fillStyle = isCelestia ? "rgba(15,23,42,0.1)" : "rgba(0,0,0,0.62)";
        ctx.fill();
        ctx.fillStyle = textMain;
        ctx.font = "800 12.5px 'Montserrat', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`Lv.${character.weapon.level}`, wepX + 140, midY + 63);
        ctx.textAlign = "left";

        ctx.fillStyle = textSub;
        ctx.font = "700 13.5px 'Noto Sans JP', sans-serif";
        ctx.fillText(`基礎攻撃力 ${character.weapon.baseAtk}`, wepX + 112, midY + 96);
        if (character.weapon.subStat) {
          ctx.fillText(
            truncateText(
              ctx,
              `${shortSubLabel(character.weapon.subStat.label)} ${character.weapon.subStat.value}${character.weapon.subStat.isPercent ? "%" : ""}`,
              wepW - 122
            ),
            wepX + 112,
            midY + 120
          );
        }
      } else {
        ctx.strokeStyle = borderSoft;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      // セット効果パネル（武器の下）
      const setY = midY + 162;
      const setH = midH - 162;
      drawRoundedRect(ctx, wepX, setY, wepW, setH, 14);
      ctx.fillStyle = panelFill;
      ctx.fill();
      ctx.strokeStyle = borderSoft;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = goldText;
      ctx.font = "800 10px 'Montserrat', sans-serif";
      ctx.fillText("ARTIFACT SET BONUS", wepX + 14, setY + 22);

      if (character.setBonuses.length > 0) {
        const primarySet = character.setBonuses[0];
        ctx.fillStyle = greenBonus;
        ctx.font = "800 15.5px 'Noto Sans JP', sans-serif";
        const setText =
          character.setBonuses.length > 1
            ? character.setBonuses.map((s) => `${s.name}(${s.count})`).join(" / ")
            : primarySet.name;
        ctx.fillText(truncateText(ctx, setText, wepW - 64), wepX + 14, setY + 54);

        drawRoundedRect(ctx, wepX + wepW - 42, setY + 34, 28, 28, 7);
        ctx.fillStyle = isCelestia ? "rgba(15,23,42,0.12)" : "rgba(0,0,0,0.68)";
        ctx.fill();
        ctx.fillStyle = textMain;
        ctx.font = "800 14px 'Montserrat', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(String(primarySet.count), wepX + wepW - 28, setY + 53);
        ctx.textAlign = "left";
      } else {
        ctx.fillStyle = textMuted;
        ctx.font = "600 13.5px 'Noto Sans JP', sans-serif";
        ctx.fillText("セット効果なし", wepX + 14, setY + 54);
      }

      // ===== 下段フル幅：聖遺物5部位カード（オリジナル：部位スコアゲージバー付き！）=====
      const botY = 402;
      const botH = 236;
      const gap = 12;
      const cardW = (W - 56 - gap * 4) / 5;

      artifactScores.slice(0, 5).forEach(({ artifact, score }, idx) => {
        const ax = 28 + idx * (cardW + gap);
        const pRank = getPieceRank(score);
        const artImg = artifactImgs[idx];
        const slotShort = SLOT_SHORT_LABELS[artifact.slot] ?? artifact.slotLabel;

        drawRoundedRect(ctx, ax, botY, cardW, botH, 14);
        ctx.fillStyle = panelFill;
        ctx.fill();

        if (artImg) {
          ctx.save();
          drawRoundedRect(ctx, ax, botY, cardW, botH, 14);
          ctx.clip();
          ctx.globalAlpha = 0.85;
          ctx.drawImage(artImg, ax - 10, botY - 10, 108, 108);
          const aFade = ctx.createRadialGradient(ax + 34, botY + 34, 18, ax + 34, botY + 34, 106);
          aFade.addColorStop(0, "rgba(12,14,28,0)");
          aFade.addColorStop(1, panelFill);
          ctx.fillStyle = aFade;
          ctx.fillRect(ax, botY, 128, 118);
          ctx.restore();
        }
        drawRoundedRect(ctx, ax, botY, cardW, botH, 14);
        ctx.strokeStyle = borderSoft;
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // 右上：メインステ名・大数値・+20ピル
        ctx.textAlign = "right";
        ctx.fillStyle = textSub;
        ctx.font = "700 13px 'Noto Sans JP', sans-serif";
        ctx.fillText(
          truncateText(ctx, shortSubLabel(artifact.mainStat.label), cardW - 60),
          ax + cardW - 12,
          botY + 23
        );

        ctx.fillStyle = textMain;
        ctx.font = "900 24px 'Montserrat', sans-serif";
        ctx.fillText(
          `${artifact.mainStat.value}${artifact.mainStat.isPercent ? "%" : ""}`,
          ax + cardW - 12,
          botY + 50
        );

        drawRoundedRect(ctx, ax + cardW - 44, botY + 56, 32, 16, 4);
        ctx.fillStyle = "rgba(0, 0, 0, 0.82)";
        ctx.fill();
        ctx.textAlign = "center";
        ctx.fillStyle = "#ffffff";
        ctx.font = "800 10px 'Montserrat', sans-serif";
        ctx.fillText(`+${artifact.level}`, ax + cardW - 28, botY + 68);

        // 中段：サブステ4件（1行1サブステ＋右下に伸び幅内訳）
        artifact.substats.slice(0, 4).forEach((st, sIdx) => {
          const sy = botY + 92 + sIdx * 27;
          const isScored = isScoredSubstat(st.propId, scoreBasis);

          ctx.textAlign = "left";
          ctx.fillStyle = isScored ? textMain : textSub;
          ctx.font = isScored
            ? "700 12.5px 'Noto Sans JP', sans-serif"
            : "600 12px 'Noto Sans JP', sans-serif";
          ctx.fillText(truncateText(ctx, shortSubLabel(st.label), 112), ax + 12, sy);

          ctx.textAlign = "right";
          ctx.fillStyle = isScored ? textMain : textSub;
          ctx.font = isScored
            ? "800 14.5px 'Montserrat', sans-serif"
            : "700 13.5px 'Montserrat', sans-serif";
          ctx.fillText(`${st.value}${st.isPercent ? "%" : ""}`, ax + cardW - 12, sy);

          if (st.rolls && st.rolls.length > 0) {
            ctx.fillStyle = textMuted;
            ctx.font = "600 9px 'Montserrat', sans-serif";
            ctx.fillText(
              truncateText(ctx, st.rolls.join("+"), cardW - 24),
              ax + cardW - 12,
              sy + 10.5
            );
          }
        });

        // オリジナル：部位スコア進捗ゲージ（55pt目安）
        const pBarY = botY + botH - 42;
        drawRoundedRect(ctx, ax + 12, pBarY, cardW - 24, 4, 2);
        ctx.fillStyle = isCelestia ? "rgba(15,23,42,0.12)" : "rgba(255,255,255,0.12)";
        ctx.fill();
        const pRatio = Math.min(1, Math.max(0.06, score / 55));
        drawRoundedRect(ctx, ax + 12, pBarY, (cardW - 24) * pRatio, 4, 2);
        ctx.fillStyle =
          pRank.tone === "ss"
            ? "#fde047"
            : pRank.tone === "s"
              ? "#c084fc"
              : elemMeta.glow;
        ctx.fill();

        // 下部バー：部位・ランク・Score
        ctx.save();
        drawRoundedRect(ctx, ax, botY, cardW, botH, 14);
        ctx.clip();
        ctx.fillStyle = isCelestia ? "rgba(15,23,42,0.08)" : "rgba(0,0,0,0.44)";
        ctx.fillRect(ax, botY + botH - 32, cardW, 32);
        ctx.restore();

        ctx.textAlign = "left";
        ctx.fillStyle = textMuted;
        ctx.font = "700 11px 'Noto Sans JP', sans-serif";
        ctx.fillText(slotShort, ax + 12, botY + botH - 11);

        ctx.fillStyle =
          pRank.tone === "ss"
            ? "#fde047"
            : pRank.tone === "s"
              ? "#e879f9"
              : pRank.tone === "a"
                ? "#7dd3fc"
                : textMuted;
        ctx.font = "900 17px 'Montserrat', sans-serif";
        ctx.fillText(pRank.rank, ax + 34, botY + botH - 9);

        ctx.textAlign = "right";
        ctx.fillStyle = textMain;
        ctx.font = "900 17px 'Montserrat', sans-serif";
        const scTxt = score.toFixed(1);
        ctx.fillText(scTxt, ax + cardW - 12, botY + botH - 9);
        const scW = ctx.measureText(scTxt).width;
        ctx.fillStyle = textMuted;
        ctx.font = "700 10.5px 'Montserrat', sans-serif";
        ctx.fillText("Score", ax + cardW - 16 - scW, botY + botH - 10);
      });

      // フッタークレジット
      ctx.textAlign = "left";
      ctx.fillStyle = textMuted;
      ctx.font = "600 11.5px 'Montserrat', sans-serif";
      ctx.fillText("NSproduce Lab  •  lab.nsproduce.com/genshin", 28, H - 18);

      ctx.textAlign = "right";
      ctx.fillStyle = goldText;
      ctx.font = "600 11.5px 'Noto Sans JP', sans-serif";
      ctx.fillText("✦ GENSHIN IMPACT BUILD SHEET ✦", W - 28, H - 18);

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
            <span className="g-card-controls__label">表示</span>
            <div className="g-card-segmented">
              <button
                type="button"
                className={cardSize === "pc" ? "is-active" : ""}
                onClick={() => setCardSize("pc")}
              >
                横型
              </button>
              <button
                type="button"
                className={cardSize === "mobile" ? "is-active" : ""}
                onClick={() => setCardSize("mobile")}
              >
                縦型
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

          {showRankDebug && (
            <div className="g-card-controls__group">
              <span className="g-card-controls__label">確認用ランク</span>
              <div className="g-card-segmented">
                {(["auto", "normal", "s", "ss"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={previewRankMode === m ? "is-active" : ""}
                    onClick={() => setPreviewRankMode(m)}
                  >
                    {m === "auto" ? "自動" : m === "normal" ? "通常" : m.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>
          )}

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

              {/* NSproduce Lab オリジナルヘッダー帯 */}
              <div className="g-art-card__sheet-head">
                <span className="g-art-card__sheet-brand">
                  ✦ NSproduce Lab • {elemMeta.en} BUILD SHEET
                </span>
                <span className="g-art-card__sheet-player">
                  {player.nickname}
                  {showUid ? ` ｜ UID: ${player.uid}` : ""}
                  {` ｜ AR ${player.level}`}
                </span>
              </div>

              {/* 上段：左（キャラ＋天賦・凸）／右（横長スコア帯＋下に2列ステータス＆武器・セット） */}
              <div className="g-art-card__top-row is-original">
                {/* 左：キャラアート魅せエリア */}
                <div className="g-art-card__hero-col">
                  <div className="g-art-card__hero-top">
                    <h3 className="g-art-card__char-name">{character.name}</h3>
                    <div className="g-art-card__char-meta">
                      <span>Lv.{character.level}</span>
                      {character.friendship > 0 && (
                        <span className="g-art-card__friend">
                          ♥ {character.friendship}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* 左端に天賦丸アイコン3連、右端に凸丸アイコン6連 */}
                  <div className="g-art-card__hero-icons">
                    <div className="g-art-card__talents" aria-label="天賦レベル">
                      {character.talents.slice(0, 3).map((tLv, idx) => {
                        const tIconUrl = character.talentIcons?.[idx];
                        return (
                          <div
                            key={idx}
                            className={`g-art-card__talent-node${tLv >= 10 ? " is-max" : ""}`}
                          >
                            <span className="g-art-card__talent-circle">
                              {tIconUrl ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={tIconUrl}
                                  alt=""
                                  className="g-art-card__medallion-img"
                                />
                              ) : (
                                <TalentIconSvg index={idx} />
                              )}
                            </span>
                            <span className="g-art-card__talent-lv">Lv.{tLv}</span>
                          </div>
                        );
                      })}
                    </div>

                    <div
                      className="g-art-card__constellations"
                      aria-label={`命ノ星座 ${character.constellation}凸`}
                    >
                      {Array.from({ length: 6 }, (_, i) => {
                        const unlocked = i < character.constellation;
                        const cIconUrl = character.constellationIcons?.[i];
                        return (
                          <span
                            key={i}
                            className={`g-art-card__const-node${unlocked ? " is-unlocked" : ""}`}
                            title={unlocked ? `${i + 1}凸 解放済み` : `${i + 1}凸 未解放`}
                          >
                            {cIconUrl ? (
                              <>
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={cIconUrl}
                                  alt=""
                                  className={`g-art-card__medallion-img${unlocked ? "" : " is-locked"}`}
                                />
                                {!unlocked && (
                                  <span className="g-art-card__const-lock">
                                    <ConstellationIconSvg unlocked={false} />
                                  </span>
                                )}
                              </>
                            ) : (
                              <ConstellationIconSvg unlocked={unlocked} />
                            )}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* 右側：オリジナル横長スコア帯＋下にステータス（2列）＆武器・セット */}
                <div className="g-art-card__right-stack">
                  <div className="g-art-card__score-strip">
                    <div className="g-art-card__score-strip-info">
                      <div className="g-art-card__score-head">
                        <span className="g-art-card__score-label">総合スコア</span>
                        <span className="g-art-card__basis-pill">{basisLabel}</span>
                      </div>
                      <div className="g-art-card__score-gauge">
                        <span
                          style={{
                            width: `${Math.min(100, Math.max(6, (totalScore / 240) * 100))}%`,
                          }}
                        />
                      </div>
                    </div>
                    <div className="g-art-card__score-strip-right">
                      <div className="g-art-card__score-big">
                        <strong>{totalScore.toFixed(1)}</strong>
                        <span>pt</span>
                      </div>
                      <div
                        className={`g-art-card__rank-stamp is-${totalRank.tone}`}
                      >
                        <strong>{totalRank.rank}</strong>
                      </div>
                    </div>
                  </div>

                  <div className="g-art-card__right-mid">
                    {/* ステータス（2列×4行のタイル構成） */}
                    <div className="g-art-card__glass-box g-art-card__status-tiles-box">
                      <dl className="g-share-card__stats is-grid">
                        <div>
                          <dt>
                            <StatIconSvg kind="hp" />
                            <span>HP</span>
                          </dt>
                          <dd>
                            <strong>{character.stats.maxHp.toLocaleString()}</strong>
                            {character.stats.baseHp > 0 && (
                              <small className="g-stat-breakdown">
                                {character.stats.baseHp.toLocaleString()}
                                <em>
                                  +
                                  {Math.max(
                                    0,
                                    character.stats.maxHp - character.stats.baseHp
                                  ).toLocaleString()}
                                </em>
                              </small>
                            )}
                          </dd>
                        </div>
                        <div>
                          <dt>
                            <StatIconSvg kind="critRate" />
                            <span>会心率</span>
                          </dt>
                          <dd>
                            <strong>{character.stats.critRate.toFixed(1)}%</strong>
                          </dd>
                        </div>
                        <div>
                          <dt>
                            <StatIconSvg kind="atk" />
                            <span>攻撃力</span>
                          </dt>
                          <dd>
                            <strong>{character.stats.atk.toLocaleString()}</strong>
                            {character.stats.baseAtk > 0 && (
                              <small className="g-stat-breakdown">
                                {character.stats.baseAtk.toLocaleString()}
                                <em>
                                  +
                                  {Math.max(
                                    0,
                                    character.stats.atk - character.stats.baseAtk
                                  ).toLocaleString()}
                                </em>
                              </small>
                            )}
                          </dd>
                        </div>
                        <div>
                          <dt>
                            <StatIconSvg kind="critDmg" />
                            <span>会心ダメ</span>
                          </dt>
                          <dd>
                            <strong>{character.stats.critDmg.toFixed(1)}%</strong>
                          </dd>
                        </div>
                        <div>
                          <dt>
                            <StatIconSvg kind="def" />
                            <span>防御力</span>
                          </dt>
                          <dd>
                            <strong>{character.stats.def.toLocaleString()}</strong>
                            {character.stats.baseDef > 0 && (
                              <small className="g-stat-breakdown">
                                {character.stats.baseDef.toLocaleString()}
                                <em>
                                  +
                                  {Math.max(
                                    0,
                                    character.stats.def - character.stats.baseDef
                                  ).toLocaleString()}
                                </em>
                              </small>
                            )}
                          </dd>
                        </div>
                        <div>
                          <dt>
                            <StatIconSvg kind="er" />
                            <span>元チャ</span>
                          </dt>
                          <dd>
                            <strong>{character.stats.er.toFixed(1)}%</strong>
                          </dd>
                        </div>
                        <div>
                          <dt>
                            <StatIconSvg kind="em" />
                            <span>元素熟知</span>
                          </dt>
                          <dd>
                            <strong>{character.stats.em.toLocaleString()}</strong>
                          </dd>
                        </div>
                        <div>
                          <dt>
                            <StatIconSvg kind="elem" />
                            <span>
                              {character.stats.elemDmgLabel.replace(
                                "元素ダメージ",
                                "ダメ"
                              )}
                            </span>
                          </dt>
                          <dd>
                            <strong>
                              {character.stats.elemDmgBonus.toFixed(1)}%
                            </strong>
                          </dd>
                        </div>
                      </dl>
                    </div>

                    {/* 武器＆セット効果 */}
                    <div className="g-art-card__side-col">
                      {character.weapon && (
                        <div className="g-art-card__weapon is-tall">
                          {character.weapon.iconUrl && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={character.weapon.iconUrl}
                              alt=""
                              aria-hidden="true"
                              className="g-art-card__weapon-bg"
                            />
                          )}
                          <span className="g-art-card__weapon-ref">
                            R{character.weapon.refinement}
                          </span>
                          <span className="g-art-card__weapon-stars">
                            {"★".repeat(
                              Math.min(5, Math.max(1, character.weapon.rarity || 5))
                            )}
                          </span>
                          <div className="g-art-card__weapon-info">
                            <strong>{character.weapon.name}</strong>
                            <div className="g-art-card__weapon-subrow">
                              <span className="g-art-card__lv-pill">
                                Lv.{character.weapon.level}
                              </span>
                            </div>
                            <span className="g-art-card__weapon-stats">
                              基礎攻撃力 {character.weapon.baseAtk}
                            </span>
                            {character.weapon.subStat && (
                              <span className="g-art-card__weapon-stats">
                                {shortSubLabel(character.weapon.subStat.label)}{" "}
                                {character.weapon.subStat.value}
                                {character.weapon.subStat.isPercent ? "%" : ""}
                              </span>
                            )}
                          </div>
                        </div>
                      )}

                      <div className="g-art-card__set-bar is-panel">
                        <span className="g-art-card__set-kicker">
                          ARTIFACT SET BONUS
                        </span>
                        <div className="g-art-card__set-row">
                          {character.setBonuses.length > 0 ? (
                            <>
                              <span className="g-art-card__set-name">
                                {character.setBonuses.length > 1
                                  ? character.setBonuses
                                      .map((s) => `${s.name}(${s.count})`)
                                      .join(" / ")
                                  : character.setBonuses[0].name}
                              </span>
                              <span className="g-art-card__set-count">
                                {character.setBonuses[0].count}
                              </span>
                            </>
                          ) : (
                            <span className="g-art-card__set-empty">
                              セット効果なし
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 下段フル幅：5部位聖遺物カード（オリジナル部位スコアゲージ付き） */}
              <div className="g-art-card__artifacts-row">
                {artifactScores.slice(0, 5).map(({ artifact, score }) => {
                  const pRank = getPieceRank(score);
                  const slotShort =
                    SLOT_SHORT_LABELS[artifact.slot] ?? artifact.slotLabel;
                  return (
                    <div key={artifact.slot} className="g-art-card__art-box">
                      {artifact.iconUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={artifact.iconUrl}
                          alt=""
                          aria-hidden="true"
                          className="g-art-card__art-box-bg"
                        />
                      ) : (
                        <span
                          className="g-art-card__slot-bg"
                          aria-hidden="true"
                        >
                          {slotShort}
                        </span>
                      )}

                      <div className="g-art-card__art-box-head">
                        <span className="g-art-card__art-main-lbl">
                          {shortSubLabel(artifact.mainStat.label)}
                        </span>
                        <strong className="g-art-card__art-main-val">
                          {artifact.mainStat.value}
                          {artifact.mainStat.isPercent ? "%" : ""}
                        </strong>
                        <span className="g-art-card__piece-lv">
                          +{artifact.level}
                        </span>
                      </div>

                      <ul className="g-art-card__art-subs">
                        {artifact.substats.slice(0, 4).map((st, sIdx) => (
                          <li
                            key={sIdx}
                            className={
                              isScoredSubstat(st.propId, scoreBasis)
                                ? "is-scored"
                                : ""
                            }
                          >
                            <div className="g-art-card__art-sub-row">
                              <span>{shortSubLabel(st.label)}</span>
                              <b>
                                {st.value}
                                {st.isPercent ? "%" : ""}
                              </b>
                            </div>
                            {st.rolls && st.rolls.length > 0 && (
                              <small className="g-art-card__sub-rolls">
                                {st.rolls.join("+")}
                              </small>
                            )}
                          </li>
                        ))}
                      </ul>

                      <div className="g-art-card__art-gauge">
                        <span
                          className={`is-${pRank.tone}`}
                          style={{
                            width: `${Math.min(100, Math.max(6, (score / 55) * 100))}%`,
                          }}
                        />
                      </div>

                      <div className="g-art-card__art-box-foot">
                        <span className="g-art-card__art-foot-left">
                          <small>{slotShort}</small>
                          <em
                            className={`g-share-card__piece-rank is-${pRank.tone}`}
                          >
                            {pRank.rank}
                          </em>
                        </span>
                        <span className="g-art-card__art-foot-score">
                          <small>Score</small>
                          <strong>{score.toFixed(1)}</strong>
                        </span>
                      </div>
                    </div>
                  );
                })}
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
