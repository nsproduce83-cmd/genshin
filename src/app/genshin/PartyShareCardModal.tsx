"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  SCORE_BASIS_OPTIONS,
  calcArtifactScore,
  getElementalResonances,
  getTotalRank,
} from "@/libs/genshin/calculator";
import type {
  ElementType,
  GenshinCharacter,
  GenshinPlayerResponse,
  ScoreBasis,
} from "@/libs/genshin/types";

type CardTheme = "splash" | "prism" | "celestia";
type PartyLayout = "detail" | "cutin";

type Props = {
  open: boolean;
  onClose: () => void;
  player: GenshinPlayerResponse;
  members: GenshinCharacter[];
  scoreBasis: ScoreBasis;
  initialTitle?: string;
};

const ELEMENT_META: Record<
  ElementType,
  { en: string; jp: string; color: string; glow: string; secondary: string }
> = {
  Pyro: { en: "PYRO", jp: "炎", color: "#e05a2b", glow: "#ff5e3a", secondary: "#f59e0b" },
  Hydro: { en: "HYDRO", jp: "水", color: "#1d8fe1", glow: "#38bdf8", secondary: "#06b6d4" },
  Electro: { en: "ELECTRO", jp: "雷", color: "#8b46d9", glow: "#a855f7", secondary: "#ec4899" },
  Cryo: { en: "CRYO", jp: "氷", color: "#1b9db8", glow: "#22d3ee", secondary: "#6366f1" },
  Anemo: { en: "ANEMO", jp: "風", color: "#16a085", glow: "#14b8a6", secondary: "#34d399" },
  Geo: { en: "GEO", jp: "岩", color: "#c88a14", glow: "#eab308", secondary: "#f97316" },
  Dendro: { en: "DENDRO", jp: "草", color: "#3a9d3f", glow: "#22c55e", secondary: "#eab308" },
  Unknown: { en: "TEYVAT", jp: "旅", color: "#64748b", glow: "#94a3b8", secondary: "#38bdf8" },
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

function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  alignX = 0.5,
  alignY = 0.24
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

export default function PartyShareCardModal({
  open,
  onClose,
  player,
  members,
  scoreBasis,
  initialTitle,
}: Props) {
  const [cardTheme, setCardTheme] = useState<CardTheme>("splash");
  const [cardLayout, setCardLayout] = useState<PartyLayout>("cutin");
  const [cardSize, setCardSize] = useState<"pc" | "mobile">(() =>
    typeof window !== "undefined" && window.innerWidth <= 768 ? "mobile" : "pc"
  );
  const [showUid, setShowUid] = useState(true);
  const [partyTitle, setPartyTitle] = useState(
    initialTitle || "MY PARTY BUILD"
  );
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [fallbackIds, setFallbackIds] = useState<Record<number, boolean>>({});

  useEffect(() => {
    if (open && initialTitle) {
      setPartyTitle(initialTitle);
    }
  }, [open, initialTitle]);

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

  if (!open || members.length === 0 || typeof document === "undefined")
    return null;

  const basisLabel =
    SCORE_BASIS_OPTIONS.find((o) => o.id === scoreBasis)?.label ?? "攻撃力基準";
  const resonances = getElementalResonances(members);

  const memberSummaries = members.map((char) => {
    const score =
      Math.round(
        char.artifacts.reduce(
          (sum, art) => sum + calcArtifactScore(art, scoreBasis),
          0
        ) * 10
      ) / 10;
    const rank = getTotalRank(score);
    return { char, score, rank, elem: ELEMENT_META[char.element] };
  });

  const partyTotalScore =
    Math.round(
      memberSummaries.reduce((acc, item) => acc + item.score, 0) * 10
    ) / 10;
  const partyAvgScore =
    Math.round((partyTotalScore / memberSummaries.length) * 10) / 10;

  const displayTitle = partyTitle.trim() || "MY PARTY BUILD";

  const shareText = [
    `✦ 原神パーティー編成カード｜${displayTitle}`,
    memberSummaries
      .map((m) => `${m.char.name}(${m.score.toFixed(1)}pt/${m.rank.rank})`)
      .join(" / "),
    `合計スコア：${partyTotalScore.toFixed(1)}pt（平均 ${partyAvgScore.toFixed(1)}pt・${basisLabel}）`,
    resonances.length > 0
      ? `元素共鳴：${resonances.map((r) => `${r.name}(${r.shortEffect})`).join("・")}`
      : null,
    `https://lab.nsproduce.com/genshin #原神 #原神編成カード`,
  ]
    .filter(Boolean)
    .join("\n");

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

      // ===== モバイル版（縦長 750×1160）4人縦バナーカットインPNG出力 =====
      if (cardSize === "mobile") {
        const W = 750;
        const H = 1160;
        const topH = 126;
        const botH = 52;
        const panelH = H - topH - botH;
        const canvas = document.createElement("canvas");
        canvas.width = W;
        canvas.height = H;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        ctx.fillStyle = isCelestia ? "#f3f7fc" : "#090e1c";
        ctx.fillRect(0, 0, W, H);

        const count = Math.min(4, memberSummaries.length);
        const splashImgs = await Promise.all(
          memberSummaries
            .slice(0, count)
            .map(async (m) => {
              const sp = await loadProxyImage(deriveSplashUrl(m.char.iconUrl));
              return sp ?? (await loadProxyImage(m.char.iconUrl));
            })
        );

        const rowH = panelH / count;
        memberSummaries.slice(0, count).forEach((m, i) => {
          const y0 = topH + i * rowH;
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, y0, W, rowH);
          ctx.clip();

          const bg = ctx.createLinearGradient(0, y0, W, y0 + rowH);
          bg.addColorStop(0, isCelestia ? "#eef5ff" : "#0a1020");
          bg.addColorStop(0.6, `${m.elem.color}44`);
          bg.addColorStop(1, isCelestia ? "#f8fafc" : "#0c1326");
          ctx.fillStyle = bg;
          ctx.fillRect(0, y0, W, rowH);

          const img = splashImgs[i];
          if (img) {
            const scale = Math.max(460 / img.width, (rowH * 1.28) / img.height);
            const dw = img.width * scale;
            const dh = img.height * scale;
            ctx.drawImage(img, W - dw * 0.72, y0 - dh * 0.04, dw, dh);
          }

          const fade = ctx.createLinearGradient(0, 0, W * 0.72, 0);
          fade.addColorStop(0, isCelestia ? "rgba(255,255,255,0.94)" : "rgba(9,14,28,0.95)");
          fade.addColorStop(0.55, isCelestia ? "rgba(255,255,255,0.68)" : "rgba(9,14,28,0.72)");
          fade.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = fade;
          ctx.fillRect(0, y0, W, rowH);

          ctx.fillStyle = m.elem.color;
          ctx.fillRect(24, y0 + 26, 5, rowH - 52);

          ctx.fillStyle = m.elem.color;
          ctx.font = "700 13px 'Montserrat', sans-serif";
          ctx.fillText(
            `${m.elem.en}  •  Lv.${m.char.level}  •  ${m.char.constellation}凸`,
            42,
            y0 + 52
          );
          ctx.fillStyle = isCelestia ? "#1e293b" : "#ffffff";
          ctx.font = "800 32px 'Noto Sans JP', sans-serif";
          ctx.fillText(m.char.name, 42, y0 + 96);

          ctx.fillStyle = isCelestia ? "#9a6b1c" : "#f6df9d";
          ctx.font = "800 18px 'Montserrat', sans-serif";
          ctx.fillText(
            `SCORE ${m.score.toFixed(1)} pt  (${m.rank.rank})`,
            42,
            y0 + 132
          );
          ctx.restore();

          if (i > 0) {
            ctx.fillStyle = "rgba(229, 201, 133, 0.58)";
            ctx.fillRect(0, y0, W, 2);
          }
        });

        // 上部バー
        ctx.fillStyle = isCelestia ? "#ffffff" : "#0b1122";
        ctx.fillRect(0, 0, W, topH);
        ctx.fillStyle = "#c59b48";
        ctx.fillRect(0, topH - 2, W, 2);

        ctx.fillStyle = "#c59b48";
        ctx.font = "700 12px 'Montserrat', sans-serif";
        ctx.fillText(`GENSHIN PARTY CARD  •  ${basisLabel}`, 28, 32);
        ctx.fillStyle = isCelestia ? "#1e293b" : "#ffffff";
        ctx.font = "800 28px 'Noto Sans JP', sans-serif";
        ctx.fillText(truncateText(ctx, displayTitle, 440), 28, 72);

        if (resonances.length > 0) {
          ctx.fillStyle = isCelestia ? "#475569" : "#cbd5e1";
          ctx.font = "600 12.5px 'Noto Sans JP', sans-serif";
          ctx.fillText(
            truncateText(
              ctx,
              resonances.map((r) => `✦ ${r.name}`).join("  "),
              460
            ),
            28,
            102
          );
        }

        ctx.textAlign = "right";
        ctx.fillStyle = "#94a3b8";
        ctx.font = "700 11px 'Montserrat', sans-serif";
        ctx.fillText("PARTY TOTAL", W - 28, 34);
        ctx.fillStyle = isCelestia ? "#9a6b1c" : "#f6df9d";
        ctx.font = "800 32px 'Montserrat', sans-serif";
        ctx.fillText(`${partyTotalScore.toFixed(1)} pt`, W - 28, 76);
        ctx.textAlign = "left";

        // 下部バー
        ctx.fillStyle = isCelestia ? "#f8fafc" : "#090e1c";
        ctx.fillRect(0, H - botH, W, botH);
        ctx.fillStyle = "rgba(197, 155, 72, 0.45)";
        ctx.fillRect(0, H - botH, W, 1.5);
        ctx.fillStyle = isCelestia ? "#475569" : "#94a3b8";
        ctx.font = "600 13.5px 'Noto Sans JP', sans-serif";
        ctx.fillText(
          `${player.nickname}${showUid ? `  |  UID: ${player.uid}` : ""}`,
          28,
          H - 20
        );
        ctx.textAlign = "right";
        ctx.fillStyle = "#c59b48";
        ctx.font = "700 13.5px 'Montserrat', sans-serif";
        ctx.fillText("lab.nsproduce.com/genshin", W - 28, H - 20);
        ctx.textAlign = "left";

        const dataUrl = canvas.toDataURL("image/png");
        const link = document.createElement("a");
        link.href = dataUrl;
        link.download = `genshin-party-mobile-${partyTotalScore.toFixed(1)}.png`;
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
      const isPrism = cardTheme === "prism";

      const loadedAssets = await Promise.all(
        memberSummaries.map(async ({ char }) => {
          const [splash, icon, weapon] = await Promise.all([
            loadProxyImage(deriveSplashUrl(char.iconUrl)),
            loadProxyImage(char.iconUrl),
            loadProxyImage(char.weapon?.iconUrl),
          ]);
          return { art: splash ?? icon, weapon };
        })
      );

      // 背景ベース
      const bgGrad = ctx.createLinearGradient(0, 0, W, H);
      if (isCelestia) {
        bgGrad.addColorStop(0, "#e5f2ff");
        bgGrad.addColorStop(0.5, "#fbf9f2");
        bgGrad.addColorStop(1, "#e7f6f8");
      } else if (isPrism) {
        bgGrad.addColorStop(0, "#140a2c");
        bgGrad.addColorStop(0.5, "#21114a");
        bgGrad.addColorStop(1, "#0b1a30");
      } else {
        bgGrad.addColorStop(0, "#090e1c");
        bgGrad.addColorStop(0.5, "#11192e");
        bgGrad.addColorStop(1, "#0a1120");
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      const textMain = isCelestia ? "#1c2740" : "#f8fafc";
      const textMuted = isCelestia ? "#53627d" : "#a8b6cf";
      const goldText = isPrism
        ? "#f9a8d4"
        : isCelestia
          ? "#a07424"
          : "#e5c985";
      const borderMain = isPrism
        ? "rgba(236, 72, 153, 0.65)"
        : isCelestia
          ? "rgba(197, 155, 72, 0.55)"
          : "rgba(229, 201, 133, 0.45)";
      const borderSoft = isCelestia
        ? "rgba(197, 155, 72, 0.25)"
        : "rgba(255, 255, 255, 0.16)";

      // 外枠
      drawRoundedRect(ctx, 16, 16, W - 32, H - 32, 22);
      ctx.strokeStyle = borderMain;
      ctx.lineWidth = 2;
      ctx.stroke();

      // 四隅の✦
      ctx.fillStyle = goldText;
      ctx.font = "15px serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("✦", 34, 34);
      ctx.fillText("✦", W - 34, 34);
      ctx.fillText("✦", 34, H - 34);
      ctx.fillText("✦", W - 34, H - 34);

      // ヘッダー
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = goldText;
      ctx.font = "800 11px 'Montserrat', sans-serif";
      ctx.fillText(`✦ GENSHIN PARTY BUILD CARD  •  ${basisLabel}`, 44, 58);

      ctx.fillStyle = textMain;
      ctx.font = "700 30px 'Noto Sans JP', sans-serif";
      ctx.fillText(truncateText(ctx, displayTitle, 440), 44, 94);

      // 元素共鳴バッジ（ヘッダー中央〜左）
      let resX = 44;
      const resY = 108;
      if (resonances.length > 0) {
        resonances.forEach((res) => {
          const label = `✦ ${res.name}：${res.shortEffect}`;
          ctx.font = "700 11.5px 'Noto Sans JP', sans-serif";
          const w = ctx.measureText(label).width + 22;
          drawRoundedRect(ctx, resX, resY, w, 26, 13);
          ctx.fillStyle = isCelestia
            ? `${res.color}1e`
            : `${res.color}36`;
          ctx.fill();
          ctx.strokeStyle = `${res.color}99`;
          ctx.lineWidth = 1;
          ctx.stroke();

          ctx.fillStyle = isCelestia ? res.color : "#ffffff";
          ctx.fillText(label, resX + 11, resY + 17);
          resX += w + 8;
        });
      } else {
        ctx.fillStyle = textMuted;
        ctx.font = "600 11.5px 'Noto Sans JP', sans-serif";
        ctx.fillText("元素共鳴：なし（4人編成または同元素2人で発動）", resX, resY + 17);
      }

      // ヘッダー右：プレイヤー名＆編成トータルスコア
      ctx.textAlign = "right";
      ctx.fillStyle = textMain;
      ctx.font = "700 18px 'Noto Sans JP', sans-serif";
      ctx.fillText(player.nickname, W - 44, 62);

      ctx.fillStyle = textMuted;
      ctx.font = "600 12px 'Noto Sans JP', sans-serif";
      ctx.fillText(
        showUid
          ? `UID: ${player.uid}  |  冒険ランク ${player.level}`
          : `冒険ランク ${player.level}  |  世界ランク ${player.worldLevel}`,
        W - 44,
        82
      );

      ctx.fillStyle = goldText;
      ctx.font = "800 15px 'Montserrat', 'Noto Sans JP', sans-serif";
      ctx.fillText(
        `TOTAL ${partyTotalScore.toFixed(1)} pt  (AVG ${partyAvgScore.toFixed(1)} pt)`,
        W - 44,
        124
      );

      // ===== メインレイアウト分岐：迫力カットイン（全面アート） vs 詳細ステータス =====
      const count = memberSummaries.length;

      if (cardLayout === "cutin") {
        // 迫力カットイン：上部ヘッダー帯（112px）を分離し、その下（563px）を4人の全面斜めカットインに
        const headerH = 112;
        const cutH = H - headerH;
        const slant = count > 1 ? 52 : 0;
        const sliceW = (W + slant) / count;

        // 上部専用ヘッダー帯（キャラの顔に一切かぶらない）
        ctx.fillStyle = isCelestia ? "#f4f8ff" : isPrism ? "#140a2c" : "#090e1c";
        ctx.fillRect(0, 0, W, headerH);

        ctx.textAlign = "left";
        ctx.textBaseline = "alphabetic";
        ctx.fillStyle = goldText;
        ctx.font = "800 11px 'Montserrat', sans-serif";
        ctx.fillText(`✦ GENSHIN PARTY CUT-IN  •  ${basisLabel}`, 34, 34);

        ctx.fillStyle = textMain;
        ctx.font = "800 26px 'Noto Sans JP', sans-serif";
        ctx.fillText(truncateText(ctx, displayTitle, 460), 34, 68);

        if (resonances.length > 0) {
          let rX = 34;
          resonances.forEach((res) => {
            const label = `✦ ${res.name}：${res.shortEffect}`;
            ctx.font = "700 11px 'Noto Sans JP', sans-serif";
            const rw = ctx.measureText(label).width + 20;
            drawRoundedRect(ctx, rX, 78, rw, 23, 11.5);
            ctx.fillStyle = isCelestia ? "rgba(255,255,255,0.92)" : "rgba(255,255,255,0.08)";
            ctx.fill();
            ctx.strokeStyle = res.color;
            ctx.lineWidth = 1.2;
            ctx.stroke();
            ctx.fillStyle = isCelestia ? res.color : "#ffffff";
            ctx.fillText(label, rX + 10, 93);
            rX += rw + 8;
          });
        }

        ctx.textAlign = "right";
        ctx.fillStyle = textMain;
        ctx.font = "700 17px 'Noto Sans JP', sans-serif";
        ctx.fillText(player.nickname, W - 34, 42);

        ctx.fillStyle = textMuted;
        ctx.font = "600 12px 'Noto Sans JP', sans-serif";
        ctx.fillText(
          showUid ? `UID: ${player.uid}` : `冒険ランク ${player.level}`,
          W - 34,
          62
        );

        ctx.fillStyle = isCelestia ? "#a07424" : "#fde047";
        ctx.font = "900 18px 'Montserrat', sans-serif";
        ctx.fillText(`TOTAL ${partyTotalScore.toFixed(1)} pt`, W - 34, 92);

        // 下部全面：4人の斜めカットイン
        memberSummaries.forEach(({ char, score, rank, elem }, idx) => {
          const asset = loadedAssets[idx];
          const topLeft = idx === 0 ? 0 : idx * sliceW;
          const topRight = idx === count - 1 ? W : (idx + 1) * sliceW;
          const botLeft = idx === 0 ? 0 : topLeft - slant;
          const botRight = idx === count - 1 ? W : topRight - slant;

          ctx.save();
          ctx.beginPath();
          ctx.moveTo(topLeft, headerH);
          ctx.lineTo(topRight, headerH);
          ctx.lineTo(botRight, H);
          ctx.lineTo(botLeft, H);
          ctx.closePath();
          ctx.clip();

          // 各キャラの元素背景グラデーション
          const cGrad = ctx.createLinearGradient(topLeft, headerH, botRight, H);
          if (isCelestia) {
            cGrad.addColorStop(0, `${elem.glow}45`);
            cGrad.addColorStop(0.55, "#ffffff");
            cGrad.addColorStop(1, `${elem.secondary}30`);
          } else if (isPrism) {
            cGrad.addColorStop(0, `${elem.glow}85`);
            cGrad.addColorStop(0.5, `${elem.secondary}45`);
            cGrad.addColorStop(1, "#120829");
          } else {
            cGrad.addColorStop(0, `${elem.glow}55`);
            cGrad.addColorStop(0.5, "#11192e");
            cGrad.addColorStop(1, "#080d1a");
          }
          ctx.fillStyle = cGrad;
          ctx.fillRect(0, headerH, W, cutH);

          // 巨大縦向き元素英字透かし
          const midX = (topLeft + topRight + botLeft + botRight) / 4;
          ctx.save();
          ctx.translate(midX + sliceW * 0.2, headerH + cutH * 0.45);
          ctx.rotate(Math.PI / 2);
          ctx.textAlign = "center";
          ctx.font = "900 66px 'Montserrat', sans-serif";
          ctx.fillStyle = isCelestia
            ? `${elem.color}1e`
            : "rgba(255, 255, 255, 0.11)";
          ctx.fillText(elem.en, 0, 0);
          ctx.restore();

          // 立ち絵アートを全面に大きくドーンと描画
          const boxLeft = Math.min(topLeft, botLeft) - 20;
          const boxW = Math.max(topRight, botRight) - boxLeft + 20;
          if (asset?.art) {
            if (isPrism) {
              ctx.save();
              ctx.globalAlpha = 0.3;
              drawImageCover(ctx, asset.art, boxLeft + 12, headerH - 6, boxW, cutH + 16, 0.5, 0.15);
              ctx.restore();
            }
            ctx.save();
            ctx.globalAlpha = 0.98;
            drawImageCover(ctx, asset.art, boxLeft, headerH - 8, boxW, cutH + 20, 0.5, 0.15);
            ctx.restore();
          }

          // 下部のみのシャープな可読性グラデーション
          const botShade = ctx.createLinearGradient(0, H - 195, 0, H);
          botShade.addColorStop(0, "rgba(0, 0, 0, 0)");
          botShade.addColorStop(
            0.55,
            isCelestia ? "rgba(250, 251, 255, 0.84)" : "rgba(6, 10, 22, 0.78)"
          );
          botShade.addColorStop(
            1,
            isCelestia ? "rgba(250, 249, 244, 0.96)" : "rgba(6, 10, 22, 0.95)"
          );
          ctx.fillStyle = botShade;
          ctx.fillRect(0, H - 195, W, 195);

          // 下部：キャラ名・凸数・スコア・ランク（左端にしっかり余白確保）
          const labelX = idx === 0 ? 34 : botLeft + 24;
          const maxLabelW = Math.max(140, botRight - labelX - 24);

          ctx.textAlign = "left";
          ctx.fillStyle = isCelestia ? elem.color : elem.glow;
          ctx.font = "800 11px 'Montserrat', 'Noto Sans JP', sans-serif";
          ctx.fillText(`#${idx + 1} ${elem.en} / ${char.constellation}凸`, labelX, H - 108);

          ctx.fillStyle = textMain;
          ctx.font = "800 26px 'Noto Sans JP', sans-serif";
          ctx.fillText(truncateText(ctx, char.name, maxLabelW), labelX, H - 76);

          // スコア＆ランク
          ctx.fillStyle = isCelestia ? elem.color : "#fde047";
          ctx.font = "900 30px 'Montserrat', sans-serif";
          const scText = `${score.toFixed(1)}`;
          ctx.fillText(scText, labelX, H - 40);
          const scW = ctx.measureText(scText).width;
          ctx.fillStyle = textMuted;
          ctx.font = "700 12px 'Montserrat', sans-serif";
          ctx.fillText("pt", labelX + scW + 4, H - 41);

          // ランクピル
          const rBadgeX = labelX + scW + 26;
          drawRoundedRect(ctx, rBadgeX, H - 62, 44, 24, 12);
          ctx.fillStyle =
            rank.tone === "ss"
              ? "#ea580c"
              : rank.tone === "s"
                ? "#7c3aed"
                : rank.tone === "a"
                  ? "#2563eb"
                  : "#475569";
          ctx.fill();
          ctx.textAlign = "center";
          ctx.fillStyle = "#ffffff";
          ctx.font = "800 12px 'Montserrat', sans-serif";
          ctx.fillText(rank.rank, rBadgeX + 22, H - 45);

          ctx.restore();

          // カットイン境界の鋭い斜め閃光ライン
          if (idx > 0) {
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(topLeft, headerH);
            ctx.lineTo(botLeft, H);
            ctx.strokeStyle = isCelestia
              ? "rgba(255, 255, 255, 0.95)"
              : "rgba(255, 255, 255, 0.85)";
            ctx.lineWidth = 4;
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(topLeft + 4, headerH);
            ctx.lineTo(botLeft + 4, H);
            ctx.strokeStyle = elem.glow;
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.restore();
          }
        });

        // ヘッダー区切り線＆外枠
        ctx.beginPath();
        ctx.moveTo(0, headerH);
        ctx.lineTo(W, headerH);
        ctx.strokeStyle = borderMain;
        ctx.lineWidth = 2;
        ctx.stroke();

        drawRoundedRect(ctx, 12, 12, W - 24, H - 24, 18);
        ctx.strokeStyle = borderMain;
        ctx.lineWidth = 2.4;
        ctx.stroke();

        ctx.textAlign = "right";
        ctx.fillStyle = textMuted;
        ctx.font = "600 11px 'Montserrat', sans-serif";
        ctx.fillText("lab.nsproduce.com/genshin", W - 26, H - 18);

        const dataUrl = canvas.toDataURL("image/png");
        const link = document.createElement("a");
        link.href = dataUrl;
        link.download = `genshin-party-cutin-${partyTotalScore.toFixed(1)}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        return;
      }

      // ===== 4カラム（詳細ステータスモード）=====
      const gap = 14;
      const areaX = 44;
      const areaY = 148;
      const areaW = W - 88;
      const areaH = 472;
      const cardW = (areaW - gap * (count - 1)) / count;

      memberSummaries.forEach(({ char, score, rank, elem }, idx) => {
        const x = areaX + idx * (cardW + gap);
        const y = areaY;
        const asset = loadedAssets[idx];

        ctx.save();
        drawRoundedRect(ctx, x, y, cardW, areaH, 16);
        ctx.clip();

        // パネル背景グラデーション
        const pGrad = ctx.createLinearGradient(x, y, x + cardW, y + areaH);
        if (isCelestia) {
          pGrad.addColorStop(0, `${elem.glow}34`);
          pGrad.addColorStop(0.55, "#ffffff");
          pGrad.addColorStop(1, "#f7f3e8");
        } else if (isPrism) {
          pGrad.addColorStop(0, `${elem.glow}62`);
          pGrad.addColorStop(0.5, `${elem.secondary}35`);
          pGrad.addColorStop(1, "#130b29");
        } else {
          pGrad.addColorStop(0, `${elem.glow}45`);
          pGrad.addColorStop(0.55, "#111a30");
          pGrad.addColorStop(1, "#090f1e");
        }
        ctx.fillStyle = pGrad;
        ctx.fillRect(x, y, cardW, areaH);

        // 巨大元素英字透かし（縦回転）
        ctx.save();
        ctx.translate(x + cardW - 26, y + 115);
        ctx.rotate(Math.PI / 2);
        ctx.textAlign = "center";
        ctx.font = "900 46px 'Montserrat', sans-serif";
        ctx.fillStyle = isCelestia
          ? `${elem.color}18`
          : "rgba(255, 255, 255, 0.09)";
        ctx.fillText(elem.en, 0, 0);
        ctx.restore();

        // キャラ立ち絵アート
        if (asset?.art) {
          if (isPrism) {
            ctx.save();
            ctx.globalAlpha = 0.28;
            drawImageCover(ctx, asset.art, x + 10, y - 6, cardW, 290, 0.5, 0.18);
            ctx.restore();
          }
          ctx.save();
          ctx.globalAlpha = isCelestia ? 0.9 : 0.95;
          drawImageCover(ctx, asset.art, x - 8, y - 10, cardW + 16, 295, 0.5, 0.18);
          ctx.restore();
        }

        // 下部グラデーションフェード
        const fadeGrad = ctx.createLinearGradient(x, y + 140, x, y + areaH);
        if (isCelestia) {
          fadeGrad.addColorStop(0, "rgba(255, 255, 255, 0)");
          fadeGrad.addColorStop(0.45, "rgba(252, 253, 255, 0.92)");
          fadeGrad.addColorStop(1, "rgba(252, 251, 247, 0.98)");
        } else if (isPrism) {
          fadeGrad.addColorStop(0, "rgba(20, 10, 44, 0)");
          fadeGrad.addColorStop(0.45, "rgba(20, 10, 44, 0.9)");
          fadeGrad.addColorStop(1, "rgba(16, 9, 36, 0.97)");
        } else {
          fadeGrad.addColorStop(0, "rgba(10, 15, 30, 0)");
          fadeGrad.addColorStop(0.45, "rgba(10, 15, 30, 0.88)");
          fadeGrad.addColorStop(1, "rgba(9, 14, 28, 0.97)");
        }
        ctx.fillStyle = fadeGrad;
        ctx.fillRect(x, y + 140, cardW, areaH - 140);

        // 左上スロット番号＆元素ピル
        drawRoundedRect(ctx, x + 12, y + 12, 66, 22, 11);
        ctx.fillStyle = isCelestia
          ? "rgba(255, 255, 255, 0.88)"
          : "rgba(9, 14, 28, 0.78)";
        ctx.fill();
        ctx.textAlign = "center";
        ctx.fillStyle = isCelestia ? elem.color : elem.glow;
        ctx.font = "800 10.5px 'Montserrat', 'Noto Sans JP', sans-serif";
        ctx.fillText(`#${idx + 1} ${elem.jp}`, x + 45, y + 27);

        // 右上ランクバッジ
        drawRoundedRect(ctx, x + cardW - 56, y + 12, 44, 22, 11);
        ctx.fillStyle =
          rank.tone === "ss"
            ? "#ea580c"
            : rank.tone === "s"
              ? "#7c3aed"
              : rank.tone === "a"
                ? "#2563eb"
                : "#475569";
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.font = "800 11px 'Montserrat', sans-serif";
        ctx.fillText(rank.rank, x + cardW - 34, y + 27);

        // キャラ名＆Lv/凸
        ctx.textAlign = "left";
        ctx.fillStyle = textMain;
        ctx.font = "700 22px 'Noto Sans JP', sans-serif";
        ctx.fillText(truncateText(ctx, char.name, cardW - 28), x + 14, y + 244);

        ctx.fillStyle = textMuted;
        ctx.font = "600 11.5px 'Noto Sans JP', sans-serif";
        ctx.fillText(
          `Lv.${char.level} / ${char.constellation}凸 / 天賦 ${char.talents.join("/")}`,
          x + 14,
          y + 264
        );

        // スコア帯
        const scoreBoxY = y + 276;
        drawRoundedRect(ctx, x + 12, scoreBoxY, cardW - 24, 48, 10);
        ctx.fillStyle = isCelestia
          ? "rgba(241, 246, 255, 0.92)"
          : "rgba(255, 255, 255, 0.08)";
        ctx.fill();

        ctx.fillStyle = textMuted;
        ctx.font = "700 10px 'Montserrat', sans-serif";
        ctx.fillText("SCORE", x + 22, scoreBoxY + 19);

        ctx.textAlign = "right";
        ctx.fillStyle = isCelestia ? elem.color : elem.glow;
        ctx.font = "900 28px 'Montserrat', sans-serif";
        ctx.fillText(`${score.toFixed(1)}`, x + cardW - 38, scoreBoxY + 35);
        ctx.fillStyle = textMuted;
        ctx.font = "700 11px 'Montserrat', sans-serif";
        ctx.fillText("pt", x + cardW - 20, scoreBoxY + 34);

        // 武器行
        const wY = y + 334;
        ctx.textAlign = "left";
        if (char.weapon) {
          if (asset?.weapon) {
            ctx.save();
            drawRoundedRect(ctx, x + 12, wY, 38, 38, 8);
            ctx.fillStyle = isCelestia ? "#eef4fc" : "rgba(255,255,255,0.1)";
            ctx.fill();
            ctx.clip();
            ctx.drawImage(asset.weapon, x + 12, wY, 38, 38);
            ctx.restore();
          }
          ctx.fillStyle = textMain;
          ctx.font = "700 12px 'Noto Sans JP', sans-serif";
          ctx.fillText(
            truncateText(ctx, char.weapon.name, cardW - 68),
            x + 56,
            wY + 16
          );
          ctx.fillStyle = textMuted;
          ctx.font = "600 10.5px 'Noto Sans JP', sans-serif";
          ctx.fillText(
            `Lv.${char.weapon.level} / 精錬${char.weapon.refinement}`,
            x + 56,
            wY + 33
          );
        }

        // ステータスミニ2x2グリッド
        const stY = y + 382;
        const miniStats: [string, string][] = [
          ["会心率", `${char.stats.critRate.toFixed(1)}%`],
          ["会心ダメ", `${char.stats.critDmg.toFixed(1)}%`],
          ["攻撃力", char.stats.atk.toLocaleString()],
          ["元チャ", `${char.stats.er.toFixed(0)}%`],
        ];
        const cellW = (cardW - 30) / 2;
        miniStats.forEach(([k, v], sIdx) => {
          const cx = x + 12 + (sIdx % 2) * (cellW + 6);
          const cy = stY + Math.floor(sIdx / 2) * 32;
          drawRoundedRect(ctx, cx, cy, cellW, 27, 6);
          ctx.fillStyle = isCelestia
            ? "rgba(241, 246, 255, 0.9)"
            : "rgba(255, 255, 255, 0.07)";
          ctx.fill();

          ctx.textAlign = "left";
          ctx.fillStyle = textMuted;
          ctx.font = "600 9.5px 'Noto Sans JP', sans-serif";
          ctx.fillText(k, cx + 6, cy + 17);

          ctx.textAlign = "right";
          ctx.fillStyle = textMain;
          ctx.font = "700 11px 'Montserrat', sans-serif";
          ctx.fillText(v, cx + cellW - 6, cy + 17);
        });

        // セット効果
        const setStr =
          char.setBonuses.length > 0
            ? char.setBonuses.map((s) => `${s.name}(${s.count})`).join("・")
            : "セット効果なし";
        ctx.textAlign = "left";
        ctx.fillStyle = goldText;
        ctx.font = "600 10px 'Noto Sans JP', sans-serif";
        ctx.fillText(truncateText(ctx, setStr, cardW - 24), x + 14, y + areaH - 12);

        ctx.restore();

        // パネル枠線
        drawRoundedRect(ctx, x, y, cardW, areaH, 16);
        ctx.strokeStyle = isCelestia ? borderSoft : `${elem.glow}66`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      });

      // フッター
      ctx.textAlign = "left";
      ctx.fillStyle = textMuted;
      ctx.font = "600 11.5px 'Montserrat', sans-serif";
      ctx.fillText("NSproduce Lab  •  lab.nsproduce.com/genshin", 44, H - 28);

      ctx.textAlign = "right";
      ctx.fillStyle = goldText;
      ctx.font = "600 11.5px 'Noto Sans JP', sans-serif";
      ctx.fillText("✦ GENSHIN PARTY BUILD CARD ✦", W - 44, H - 28);

      const dataUrl = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.href = dataUrl;
      link.download = `genshin-party-${partyTotalScore.toFixed(1)}.png`;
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
      aria-label="4人編成ビルドカードプレビュー"
      onClick={onClose}
    >
      <div
        className="g-card-modal g-card-modal--wide"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="g-card-modal__head">
          <div>
            <span className="g-kicker">PARTY BUILD CARD</span>
            <h2 className="g-card-modal__title">
              編成ビルドカード＆元素共鳴プレビュー（{members.length}人編成）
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
            <span className="g-card-controls__label">レイアウト</span>
            <div className="g-card-segmented">
              <button
                type="button"
                className={cardLayout === "cutin" ? "is-active" : ""}
                onClick={() => setCardLayout("cutin")}
              >
                ⚡ 迫力カットイン
              </button>
              <button
                type="button"
                className={cardLayout === "detail" ? "is-active" : ""}
                onClick={() => setCardLayout("detail")}
              >
                📊 詳細ステータス
              </button>
            </div>
          </div>

          <div className="g-card-controls__group">
            <span className="g-card-controls__label">スタイル</span>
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
            <label className="g-party-title-input">
              <span>編成名</span>
              <input
                type="text"
                value={partyTitle}
                onChange={(e) => setPartyTitle(e.target.value)}
                maxLength={28}
                placeholder="例：雷電ナショナル"
              />
            </label>

            <label className="g-card-toggle">
              <input
                type="checkbox"
                checked={showUid}
                onChange={(e) => setShowUid(e.target.checked)}
              />
              <span>UID表示</span>
            </label>
          </div>
        </div>

        {/* 4人編成ビルドカード本体（迫力カットイン / 詳細ステータス切替） */}
        <div className="g-card-stage">
          {cardLayout === "cutin" ? (
            <article className={`g-party-cutin is-${cardTheme} is-size-${cardSize}`}>
              {/* 独立した上部ヘッダー帯（キャラの顔に一切かぶらない） */}
              <header className="g-party-cutin__top-bar">
                <div>
                  <span className="g-share-card__mini-kicker">
                    ✦ GENSHIN PARTY CUT-IN • {basisLabel}
                  </span>
                  <h3 className="g-party-card__title">{displayTitle}</h3>
                  {resonances.length > 0 && (
                    <div className="g-party-card__resonances">
                      {resonances.map((r) => (
                        <span
                          key={r.id}
                          className="g-party-card__res-pill"
                          style={{ "--res-color": r.color } as React.CSSProperties}
                        >
                          ✦ {r.name}：{r.shortEffect}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="g-party-card__meta-right">
                  <strong>{player.nickname}</strong>
                  <span>
                    {showUid
                      ? `UID: ${player.uid}`
                      : `冒険ランク ${player.level}`}
                  </span>
                  <div className="g-party-card__totals">
                    TOTAL <strong>{partyTotalScore.toFixed(1)}</strong> pt
                  </div>
                </div>
              </header>

              {/* 4人全面斜めカットインステージ */}
              <div className="g-party-cutin__stage">
                <div
                  className="g-party-cutin__slices"
                  style={
                    {
                      "--party-cols": Math.min(4, memberSummaries.length),
                    } as React.CSSProperties
                  }
                >
                  {memberSummaries.map(({ char, score, rank, elem }, idx) => {
                    const artUrl = fallbackIds[char.avatarId]
                      ? char.iconUrl
                      : deriveSplashUrl(char.iconUrl);
                    return (
                      <div
                        key={`cutin-${char.avatarId}-${idx}`}
                        className="g-cutin-slice"
                        style={
                          {
                            "--slot-color": elem.color,
                            "--slot-glow": elem.glow,
                            "--slot-secondary": elem.secondary,
                          } as React.CSSProperties
                        }
                      >
                        <span className="g-cutin-slice__wm" aria-hidden="true">
                          {elem.en}
                        </span>
                        {artUrl && (
                          <>
                            {cardTheme === "prism" && (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={artUrl}
                                alt=""
                                className="g-cutin-slice__art is-echo"
                                onError={() =>
                                  setFallbackIds((prev) => ({
                                    ...prev,
                                    [char.avatarId]: true,
                                  }))
                                }
                              />
                            )}
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={artUrl}
                              alt={char.name}
                              className="g-cutin-slice__art"
                              onError={() =>
                                setFallbackIds((prev) => ({
                                  ...prev,
                                  [char.avatarId]: true,
                                }))
                              }
                            />
                          </>
                        )}
                        <div
                          className="g-cutin-slice__shade"
                          aria-hidden="true"
                        />
                        <div className="g-cutin-slice__caption">
                          <span className="g-cutin-slice__elem">
                            #{idx + 1} {elem.en} / {char.constellation}凸
                          </span>
                          <h4>{char.name}</h4>
                          <div className="g-cutin-slice__score">
                            <strong>
                              {score.toFixed(1)}
                              <small>pt</small>
                            </strong>
                            <span
                              className={`g-rank-badge is-sm is-${rank.tone}`}
                            >
                              {rank.rank}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <span className="g-party-cutin__watermark">
                  lab.nsproduce.com/genshin
                </span>
              </div>
            </article>
          ) : (
          <article className={`g-party-card is-${cardTheme} is-size-${cardSize}`}>
            <div className="g-party-card__frame">
              <span className="g-share-card__corner is-tl" aria-hidden="true">✦</span>
              <span className="g-share-card__corner is-tr" aria-hidden="true">✦</span>
              <span className="g-share-card__corner is-bl" aria-hidden="true">✦</span>
              <span className="g-share-card__corner is-br" aria-hidden="true">✦</span>

              <header className="g-party-card__header">
                <div>
                  <span className="g-share-card__mini-kicker">
                    ✦ GENSHIN PARTY BUILD CARD • {basisLabel}
                  </span>
                  <h3 className="g-party-card__title">{displayTitle}</h3>
                  <div className="g-party-card__resonances">
                    {resonances.length > 0 ? (
                      resonances.map((r) => (
                        <span
                          key={r.id}
                          className="g-party-card__res-pill"
                          style={{ "--res-color": r.color } as React.CSSProperties}
                        >
                          ✦ {r.name}：{r.shortEffect}
                        </span>
                      ))
                    ) : (
                      <span className="g-party-card__res-empty">
                        元素共鳴なし（同元素2人 または 4人異元素で発動）
                      </span>
                    )}
                  </div>
                </div>

                <div className="g-party-card__meta-right">
                  <strong>{player.nickname}</strong>
                  <span>
                    {showUid
                      ? `UID: ${player.uid} ｜ 冒険ランク ${player.level}`
                      : `冒険ランク ${player.level} ｜ 世界ランク ${player.worldLevel}`}
                  </span>
                  <div className="g-party-card__totals">
                    TOTAL <strong>{partyTotalScore.toFixed(1)}</strong> pt ／ AVG{" "}
                    <strong>{partyAvgScore.toFixed(1)}</strong> pt
                  </div>
                </div>
              </header>

              {/* メンバー4分割立ち絵パネル */}
              <div
                className="g-party-card__grid"
                style={
                  {
                    "--party-cols": Math.min(4, memberSummaries.length),
                  } as React.CSSProperties
                }
              >
                {memberSummaries.map(({ char, score, rank, elem }, idx) => {
                  const artUrl = fallbackIds[char.avatarId]
                    ? char.iconUrl
                    : deriveSplashUrl(char.iconUrl);

                  return (
                    <div
                      key={`${char.avatarId}-${idx}`}
                      className="g-party-slot-card"
                      style={
                        {
                          "--slot-color": elem.color,
                          "--slot-glow": elem.glow,
                          "--slot-secondary": elem.secondary,
                        } as React.CSSProperties
                      }
                    >
                      <div className="g-party-slot-card__bg" aria-hidden="true">
                        <span className="g-party-slot-card__wm">{elem.en}</span>
                        {artUrl && (
                          <>
                            {cardTheme === "prism" && (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={artUrl}
                                alt=""
                                className="g-party-slot-card__art is-echo"
                                onError={() =>
                                  setFallbackIds((prev) => ({
                                    ...prev,
                                    [char.avatarId]: true,
                                  }))
                                }
                              />
                            )}
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={artUrl}
                              alt=""
                              className="g-party-slot-card__art"
                              onError={() =>
                                setFallbackIds((prev) => ({
                                  ...prev,
                                  [char.avatarId]: true,
                                }))
                              }
                            />
                          </>
                        )}
                        <div className="g-party-slot-card__fade" />
                      </div>

                      <div className="g-party-slot-card__content">
                        <div className="g-party-slot-card__top">
                          <span className="g-party-slot-card__idx">
                            #{idx + 1} {elem.jp}
                          </span>
                          <span className={`g-rank-badge is-sm is-${rank.tone}`}>
                            {rank.rank}
                          </span>
                        </div>

                        <div className="g-party-slot-card__bottom">
                          <h4 className="g-party-slot-card__name">{char.name}</h4>
                          <p className="g-party-slot-card__sub">
                            Lv.{char.level} / {char.constellation}凸 / 天賦{" "}
                            {char.talents.join("/")}
                          </p>

                          <div className="g-party-slot-card__score-row">
                            <span>SCORE</span>
                            <strong>
                              {score.toFixed(1)}
                              <small>pt</small>
                            </strong>
                          </div>

                          {char.weapon && (
                            <div className="g-party-slot-card__weapon">
                              {char.weapon.iconUrl && (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={char.weapon.iconUrl}
                                  alt={char.weapon.name}
                                />
                              )}
                              <div>
                                <strong>{char.weapon.name}</strong>
                                <span>
                                  Lv.{char.weapon.level} / 精錬
                                  {char.weapon.refinement}
                                </span>
                              </div>
                            </div>
                          )}

                          <dl className="g-party-slot-card__stats">
                            <div>
                              <dt>会心率</dt>
                              <dd>{char.stats.critRate.toFixed(1)}%</dd>
                            </div>
                            <div>
                              <dt>会心ダメ</dt>
                              <dd>{char.stats.critDmg.toFixed(1)}%</dd>
                            </div>
                            <div>
                              <dt>攻撃力</dt>
                              <dd>{char.stats.atk.toLocaleString()}</dd>
                            </div>
                            <div>
                              <dt>元チャ</dt>
                              <dd>{char.stats.er.toFixed(0)}%</dd>
                            </div>
                          </dl>

                          <p className="g-party-slot-card__sets">
                            {char.setBonuses.length > 0
                              ? char.setBonuses
                                  .map((s) => `${s.name}(${s.count})`)
                                  .join("・")
                              : "セット効果なし"}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <footer className="g-share-card__footer">
                <span>NSproduce Lab • lab.nsproduce.com/genshin</span>
                <span>✦ GENSHIN PARTY BUILD CARD ✦</span>
              </footer>
            </div>
          </article>
          )}
        </div>

        {/* アクション */}
        <div className="g-card-modal__actions">
          <button
            type="button"
            className="g-btn g-btn--primary"
            onClick={handleDownloadPng}
            disabled={saving}
          >
            {saving ? "編成画像を生成中..." : "編成PNG画像を保存（1200×675）"}
          </button>
          <button
            type="button"
            className="g-btn g-btn--ghost"
            onClick={handleCopyText}
          >
            {copied ? "編成テキストをコピーしました ✓" : "編成テキストをコピー"}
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
