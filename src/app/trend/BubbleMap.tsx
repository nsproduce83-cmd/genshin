"use client";

import { useMemo, useState } from "react";
import { CONTEXT_META } from "@/lib/trend/mockData";
import type { ContextType, TimeSlotId, TrendEntity } from "@/lib/trend/types";

interface BubbleMapProps {
  entities: TrendEntity[];
  timeSlot: TimeSlotId;
  selectedId: string | null;
  onSelect: (entity: TrendEntity) => void;
}

interface PlacedBubble {
  entity: TrendEntity;
  x: number;
  y: number;
  r: number;
  score: number;
  delta: number;
  rank: number;
}

const VIEW_W = 920;
const VIEW_H = 540;
const CX = VIEW_W / 2;
const CY = VIEW_H / 2;

const POP_PALETTE: Record<
  ContextType,
  { light: string; mid: string; deep: string; glow: string }
> = {
  music: {
    light: "#ffd6ec",
    mid: "#ff66b5",
    deep: "#db2777",
    glow: "rgba(255, 102, 181, 0.42)",
  },
  tv_drama: {
    light: "#d4f3ff",
    mid: "#38bdf8",
    deep: "#0284c7",
    glow: "rgba(56, 189, 248, 0.42)",
  },
  sns_buzz: {
    light: "#fff1c2",
    mid: "#ff9f43",
    deep: "#ea580c",
    glow: "rgba(255, 159, 67, 0.44)",
  },
  live_event: {
    light: "#eadcff",
    mid: "#a855f7",
    deep: "#7c3aed",
    glow: "rgba(168, 85, 247, 0.42)",
  },
  news_collab: {
    light: "#ccfbee",
    mid: "#10d9a3",
    deep: "#059669",
    glow: "rgba(16, 217, 163, 0.4)",
  },
};

function computeBubbleLayout(
  entities: TrendEntity[],
  timeSlot: TimeSlotId
): PlacedBubble[] {
  const sorted = [...entities].sort(
    (a, b) => b.snapshots[timeSlot].score - a.snapshots[timeSlot].score
  );

  if (sorted.length === 0) return [];

  const maxScore = Math.max(...sorted.map((e) => e.snapshots[timeSlot].score), 1);
  const minScore = Math.min(...sorted.map((e) => e.snapshots[timeSlot].score), 0);
  const scoreSpan = Math.max(maxScore - minScore, 12);

  const isCompact = sorted.length <= 5;
  const minR = isCompact ? 56 : 41;
  const maxR = isCompact ? 88 : 71;

  const placed: PlacedBubble[] = [];

  sorted.forEach((entity, idx) => {
    const snap = entity.snapshots[timeSlot];
    const norm = Math.max(0, Math.min(1, (snap.score - minScore) / scoreSpan));
    const r = Math.round(minR + norm * (maxR - minR));

    if (idx === 0) {
      placed.push({
        entity,
        x: CX,
        y: CY,
        r,
        score: snap.score,
        delta: snap.delta,
        rank: 1,
      });
      return;
    }

    let bestX = CX;
    let bestY = CY;
    let found = false;
    const gap = 14;

    for (let step = 0; step < 960; step++) {
      const angle = step * 0.34 + idx * 1.18;
      const dist = 16 + step * 0.74;
      const candX = CX + Math.cos(angle) * dist * 1.38;
      const candY = CY + Math.sin(angle) * dist * 0.85;

      if (
        candX - r < 20 ||
        candX + r > VIEW_W - 20 ||
        candY - r < 20 ||
        candY + r > VIEW_H - 20
      ) {
        continue;
      }

      const overlaps = placed.some((p) => {
        const dx = candX - p.x;
        const dy = candY - p.y;
        const minDist = r + p.r + gap;
        return dx * dx + dy * dy < minDist * minDist;
      });

      if (!overlaps) {
        bestX = candX;
        bestY = candY;
        found = true;
        break;
      }
    }

    if (!found) {
      bestX = CX + ((idx % 4) - 1.5) * 145;
      bestY = CY + (Math.floor(idx / 4) - 1) * 124;
    }

    placed.push({
      entity,
      x: Math.round(bestX * 10) / 10,
      y: Math.round(bestY * 10) / 10,
      r,
      score: snap.score,
      delta: snap.delta,
      rank: idx + 1,
    });
  });

  if (placed.length > 1) {
    const minX = Math.min(...placed.map((p) => p.x - p.r));
    const maxX = Math.max(...placed.map((p) => p.x + p.r));
    const minY = Math.min(...placed.map((p) => p.y - p.r));
    const maxY = Math.max(...placed.map((p) => p.y + p.r));
    const shiftX = CX - (minX + maxX) / 2;
    const shiftY = CY - (minY + maxY) / 2;

    placed.forEach((p) => {
      p.x = Math.round((p.x + shiftX) * 10) / 10;
      p.y = Math.round((p.y + shiftY) * 10) / 10;
    });
  }

  return placed;
}

export default function BubbleMap({
  entities,
  timeSlot,
  selectedId,
  onSelect,
}: BubbleMapProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const bubbles = useMemo(
    () => computeBubbleLayout(entities, timeSlot),
    [entities, timeSlot]
  );

  const activePreview = useMemo(() => {
    const targetId = hoveredId ?? selectedId ?? bubbles[0]?.entity.id ?? null;
    return bubbles.find((b) => b.entity.id === targetId) ?? null;
  }, [bubbles, hoveredId, selectedId]);

  if (bubbles.length === 0) {
    return (
      <div className="tr-empty">
        該当するトレンドデータがありません。別のカテゴリまたはキーワードをお試しください。
      </div>
    );
  }

  return (
    <div className="tr-map-shell">
      <div className="tr-map-stage">
        <svg
          className="tr-map-svg"
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          role="img"
          aria-label="芸能・推し活トレンド バブルマップ"
        >
          <defs>
            {/* 虹色リング用グラデーション */}
            <linearGradient id="tr-rainbow-ring" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ff5ea8" />
              <stop offset="25%" stopColor="#ffae42" />
              <stop offset="50%" stopColor="#2ee6a6" />
              <stop offset="75%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#a855f7" />
            </linearGradient>

            {/* 背景のパステルオーラ */}
            <radialGradient id="tr-stage-aura-1" cx="24%" cy="28%" r="48%">
              <stop offset="0%" stopColor="#ffd6ec" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#ffd6ec" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="tr-stage-aura-2" cx="78%" cy="24%" r="46%">
              <stop offset="0%" stopColor="#cfefff" stopOpacity="0.68" />
              <stop offset="100%" stopColor="#cfefff" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="tr-stage-aura-3" cx="52%" cy="80%" r="48%">
              <stop offset="0%" stopColor="#fef0c7" stopOpacity="0.62" />
              <stop offset="100%" stopColor="#fef0c7" stopOpacity="0" />
            </radialGradient>

            {/* 各バブルのぷっくりキャンディグラデーション */}
            {bubbles.map((b) => {
              const pal = POP_PALETTE[b.entity.snapshots[timeSlot].primaryContext];
              return (
                <radialGradient
                  key={b.entity.id}
                  id={`tr-bubble-grad-${b.entity.id}`}
                  cx="32%"
                  cy="26%"
                  r="74%"
                >
                  <stop offset="0%" stopColor={pal.light} stopOpacity="0.98" />
                  <stop offset="46%" stopColor={pal.mid} stopOpacity="0.94" />
                  <stop offset="100%" stopColor={pal.deep} stopOpacity="0.96" />
                </radialGradient>
              );
            })}
          </defs>

          {/* ふわっと明るいオーラ背景 */}
          <rect x="0" y="0" width={VIEW_W} height={VIEW_H} fill="url(#tr-stage-aura-1)" />
          <rect x="0" y="0" width={VIEW_W} height={VIEW_H} fill="url(#tr-stage-aura-2)" />
          <rect x="0" y="0" width={VIEW_W} height={VIEW_H} fill="url(#tr-stage-aura-3)" />

          {/* さりげないキラキラ装飾 */}
          <g className="tr-stage-sparkles" aria-hidden="true">
            <circle cx="96" cy="86" r="4" fill="#ff7eb6" opacity="0.45" />
            <circle cx="834" cy="112" r="5" fill="#38bdf8" opacity="0.45" />
            <circle cx="784" cy="462" r="4.5" fill="#fbbf24" opacity="0.55" />
            <circle cx="142" cy="452" r="3.5" fill="#a855f7" opacity="0.4" />
            <circle cx="468" cy="48" r="3.5" fill="#10d9a3" opacity="0.48" />
          </g>

          {/* バブル描画 */}
          {bubbles.map((b, idx) => {
            const snap = b.entity.snapshots[timeSlot];
            const pal = POP_PALETTE[snap.primaryContext];
            const isHovered = hoveredId === b.entity.id;
            const isSelected = selectedId === b.entity.id;
            const isTopOrSurging = b.rank === 1 || b.delta >= 18;
            const topKw = snap.relatedKeywords[0]?.keyword ?? "";
            const nameFontSize =
              b.r >= 68 ? 15 : b.r >= 54 ? 13 : b.r >= 45 ? 11.5 : 10.5;
            const floatClass = idx % 2 === 0 ? "tr-float-a" : "tr-float-b";
            const floatDelay = `${((idx * 0.43) % 3.2).toFixed(2)}s`;
            const floatDuration = `${(4.4 + (idx % 4) * 0.65).toFixed(2)}s`;

            return (
              <g
                key={b.entity.id}
                className={`tr-bubble ${isHovered ? "is-hovered" : ""} ${
                  isSelected ? "is-selected" : ""
                }`}
                style={{
                  transform: `translate(${b.x}px, ${b.y}px)`,
                }}
                role="button"
                tabIndex={0}
                aria-label={`${b.entity.name} スコア${b.score} ${topKw}`}
                onMouseEnter={() => setHoveredId(b.entity.id)}
                onMouseLeave={() => setHoveredId(null)}
                onFocus={() => setHoveredId(b.entity.id)}
                onClick={() => onSelect(b.entity)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelect(b.entity);
                  }
                }}
              >
                <g
                  className={`tr-bubble__float ${floatClass}`}
                  style={{
                    animationDelay: floatDelay,
                    animationDuration: floatDuration,
                  }}
                >
                  <g className="tr-bubble__scale">
                    {/* 急上昇・1位の虹色ハロー */}
                    {isTopOrSurging && (
                      <circle
                        className="tr-bubble__pulse"
                        r={b.r + 7}
                        fill="none"
                        stroke="url(#tr-rainbow-ring)"
                        strokeWidth="3"
                      />
                    )}

                    {/* やわらかい色付きドロップシャドウ */}
                    <circle
                      cy="6"
                      r={b.r - 2}
                      fill={pal.glow}
                      className="tr-bubble__shadow"
                    />

                    {/* ぷっくりメイン球体 */}
                    <circle
                      className="tr-bubble__circle"
                      r={b.r}
                      fill={`url(#tr-bubble-grad-${b.entity.id})`}
                      stroke={isHovered || isSelected ? "#ffffff" : "rgba(255,255,255,0.72)"}
                      strokeWidth={isHovered || isSelected ? 3.5 : 2}
                    />

                    {/* ツヤ感ハイライト（シャボン玉・キャンディ風の光沢） */}
                    <ellipse
                      cx={-b.r * 0.28}
                      cy={-b.r * 0.34}
                      rx={b.r * 0.34}
                      ry={b.r * 0.19}
                      transform={`rotate(-26 ${-b.r * 0.28} ${-b.r * 0.34})`}
                      fill="rgba(255, 255, 255, 0.44)"
                      pointerEvents="none"
                    />
                    <circle
                      cx={b.r * 0.28}
                      cy={b.r * 0.36}
                      r={b.r * 0.08}
                      fill="rgba(255, 255, 255, 0.28)"
                      pointerEvents="none"
                    />

                    {/* ランク＆上昇ピル */}
                    <text
                      y={-b.r * 0.42}
                      textAnchor="middle"
                      className="tr-bubble__meta"
                    >
                      {b.rank === 1 ? "👑 " : `#${b.rank} `}
                      {b.delta >= 0 ? `+${b.delta}` : b.delta}
                    </text>

                    {/* エンティティ名 */}
                    <text
                      y={b.r >= 52 ? 2 : 5}
                      textAnchor="middle"
                      className="tr-bubble__name"
                      style={{ fontSize: `${nameFontSize}px` }}
                    >
                      {b.entity.name.length > 11
                        ? `${b.entity.name.slice(0, 10)}…`
                        : b.entity.name}
                    </text>

                    {/* トップ関連ワード */}
                    {b.r >= 48 && topKw && (
                      <text
                        y={b.r >= 62 ? 22 : 19}
                        textAnchor="middle"
                        className="tr-bubble__kw"
                      >
                        #{topKw.length > 9 ? `${topKw.slice(0, 8)}…` : topKw}
                      </text>
                    )}

                    {/* スコア数値 */}
                    {b.r >= 58 && (
                      <text
                        y={b.r * 0.64}
                        textAnchor="middle"
                        className="tr-bubble__score"
                      >
                        {b.score}pt
                      </text>
                    )}
                  </g>
                </g>
              </g>
            );
          })}
        </svg>

        {/* ホバー／フォーカス中のライブプレビュー帯 */}
        {activePreview && (
          <div className="tr-preview-bar">
            <div className="tr-preview-bar__left">
              <span
                className="tr-preview-bar__dot"
                style={{
                  background:
                    POP_PALETTE[
                      activePreview.entity.snapshots[timeSlot].primaryContext
                    ].mid,
                }}
              />
              <div className="tr-preview-bar__text">
                <div className="tr-preview-bar__title">
                  <strong>{activePreview.entity.name}</strong>
                  <span className="tr-preview-bar__score">
                    熱量 {activePreview.score}pt
                  </span>
                  <span
                    className={`tr-delta ${
                      activePreview.delta >= 0 ? "is-up" : "is-down"
                    }`}
                  >
                    {activePreview.delta >= 0
                      ? `▲ +${activePreview.delta}`
                      : `▼ ${activePreview.delta}`}
                  </span>
                </div>
                <p className="tr-preview-bar__summary">
                  {activePreview.entity.snapshots[timeSlot].hotSummary}
                </p>
              </div>
            </div>

            <div className="tr-preview-bar__right">
              <div className="tr-preview-bar__tags">
                {activePreview.entity.snapshots[timeSlot].relatedKeywords
                  .slice(0, 3)
                  .map((kw) => (
                    <span
                      key={kw.keyword}
                      className="tr-kw-chip"
                      style={{
                        borderColor: CONTEXT_META[kw.contextType].border,
                      }}
                    >
                      #{kw.keyword}
                    </span>
                  ))}
              </div>
              <button
                type="button"
                className="tr-btn-detail"
                onClick={() => onSelect(activePreview.entity)}
              >
                クロニクルを見る ✨
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
