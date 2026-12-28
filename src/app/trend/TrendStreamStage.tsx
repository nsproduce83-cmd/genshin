"use client";

import { useEffect, useMemo, useState } from "react";
import { CONTEXT_META } from "@/lib/trend/mockData";
import { TREND_PR_ITEMS, type TrendPrItem } from "@/lib/trend/prItems";
import { buildAmazonAffiliateUrl } from "@/libs/genshin/affiliates";
import type {
  ContextType,
  EntitySnapshot,
  TimeSlotId,
  TrendEntity,
} from "@/lib/trend/types";

interface TrendStreamStageProps {
  entities: TrendEntity[];
  timeSlot: TimeSlotId;
  selectedId: string | null;
  onSelect: (entity: TrendEntity) => void;
}

type StreamNode =
  | { kind: "trend"; entity: TrendEntity; rank: number }
  | { kind: "pr"; pr: TrendPrItem };

const HEADLINE_ACCENT: Record<ContextType, { neon: string; ink: string }> = {
  music: { neon: "#ff2e93", ink: "#ff2e93" },
  tv_drama: { neon: "#00c8ff", ink: "#0284c7" },
  sns_buzz: { neon: "#ff8c00", ink: "#ea580c" },
  live_event: { neon: "#a855f7", ink: "#7c3aed" },
  news_collab: { neon: "#00d68f", ink: "#059669" },
};

/**
 * 雑誌・スポーツ紙の見出し風 3行空欄コピーを生成
 */
function buildMagazineHeadline(entity: TrendEntity, snap: EntitySnapshot) {
  const secondKw = snap.relatedKeywords[1]?.keyword;
  const line1 =
    snap.delta >= 18
      ? `${entity.name} 急上昇!!`
      : `${entity.name} が話題沸騰`;

  let before = "";
  let after = "";
  switch (snap.primaryContext) {
    case "music":
      before = "話題の";
      after = "が再生爆発!!";
      break;
    case "tv_drama":
      before = "注目の";
      after = "で実況騒然!!";
      break;
    case "sns_buzz":
      before = "SNSで";
      after = "が大拡散中!!";
      break;
    case "live_event":
      before = "衝撃の";
      after = "にファン沸騰!!";
      break;
    case "news_collab":
      before = "まさかの";
      after = "で話題独占!!";
      break;
  }

  const line3 = secondKw ? `#${secondKw} ほか` : "詳細をチェック →";
  return { line1, before, after, line3 };
}

/**
 * 画面全体（3行×4列＝12ゾーン）に重ならず広く配置される3D出現スロット
 * 各アイテムは自分のゾーンの奥から手前へ浮かび上がり、画面いっぱいに見出しが並ぶ
 */
const STAGE_SLOTS = [
  // Row 1 (上段)
  { x: 16, y: 17, tilt: -1.6, dur: 19.5, offset: 0.02 },
  { x: 42, y: 15, tilt: 1.1, dur: 22.0, offset: 0.24 },
  { x: 68, y: 18, tilt: -1.2, dur: 20.5, offset: 0.48 },
  { x: 86, y: 16, tilt: 1.5, dur: 23.0, offset: 0.72 },
  // Row 2 (中段)
  { x: 15, y: 50, tilt: 1.4, dur: 21.5, offset: 0.34 },
  { x: 39, y: 48, tilt: -0.9, dur: 18.8, offset: 0.58 },
  { x: 63, y: 51, tilt: 1.2, dur: 22.4, offset: 0.12 },
  { x: 85, y: 49, tilt: -1.5, dur: 20.0, offset: 0.82 },
  // Row 3 (下段)
  { x: 18, y: 82, tilt: -1.3, dur: 22.8, offset: 0.64 },
  { x: 43, y: 84, tilt: 1.0, dur: 19.8, offset: 0.88 },
  { x: 66, y: 81, tilt: -1.4, dur: 21.2, offset: 0.18 },
  { x: 85, y: 83, tilt: 1.3, dur: 23.5, offset: 0.42 },
  // 2周目（同ゾーンでも時間差0.5で被らないように配置）
  { x: 24, y: 33, tilt: 1.2, dur: 21.0, offset: 0.52 },
  { x: 52, y: 32, tilt: -1.1, dur: 22.5, offset: 0.76 },
  { x: 77, y: 34, tilt: 1.4, dur: 19.2, offset: 0.08 },
  { x: 26, y: 66, tilt: -1.2, dur: 20.8, offset: 0.92 },
  { x: 53, y: 67, tilt: 0.9, dur: 23.2, offset: 0.28 },
  { x: 76, y: 65, tilt: -1.5, dur: 20.2, offset: 0.62 },
  { x: 33, y: 17, tilt: 1.1, dur: 22.2, offset: 0.84 },
  { x: 58, y: 82, tilt: -1.0, dur: 21.6, offset: 0.46 },
  { x: 82, y: 50, tilt: 1.3, dur: 19.6, offset: 0.30 },
];

export default function TrendStreamStage({
  entities,
  timeSlot,
  selectedId,
  onSelect,
}: TrendStreamStageProps) {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [hoveredEntityId, setHoveredEntityId] = useState<string | null>(null);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<"stream" | "marquee">("stream");
  const [isMobile, setIsMobile] = useState<boolean>(false);

  // モバイル幅では視認性重視で常に無限横スクロールのみを表示
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 640px)");
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const effectiveMode = isMobile ? "marquee" : viewMode;

  const ranked = useMemo(
    () =>
      [...entities].sort(
        (a, b) => b.snapshots[timeSlot].score - a.snapshots[timeSlot].score
      ),
    [entities, timeSlot]
  );

  // 全ジャンル＋PRを3の倍数で混ぜ込む
  const streamNodes = useMemo<StreamNode[]>(() => {
    const total = ranked.length;
    const rem = total % 3;
    const prCount = Math.min(
      rem === 0 ? 3 : 3 - rem,
      TREND_PR_ITEMS.length
    );
    const step = Math.max(2, Math.floor(total / Math.max(prCount, 1)));
    const nodes: StreamNode[] = [];
    let prIndex = 0;

    ranked.forEach((entity, idx) => {
      nodes.push({ kind: "trend", entity, rank: idx + 1 });
      if ((idx + 1) % step === 0 && prIndex < prCount) {
        nodes.push({ kind: "pr", pr: TREND_PR_ITEMS[prIndex] });
        prIndex += 1;
      }
    });
    return nodes;
  }, [ranked]);

  const activePreview = useMemo(() => {
    const targetId = hoveredEntityId ?? selectedId ?? ranked[0]?.id ?? null;
    const idx = ranked.findIndex((e) => e.id === targetId);
    if (idx === -1) return null;
    return { entity: ranked[idx], rank: idx + 1 };
  }, [ranked, hoveredEntityId, selectedId]);

  // 無限横スクロール用に3レーンへ分割（画面いっぱいに見出しが流れる）
  const marqueeRows = useMemo(() => {
    const rows: [StreamNode[], StreamNode[], StreamNode[]] = [[], [], []];
    streamNodes.forEach((node, idx) => {
      rows[idx % 3].push(node);
    });
    return rows;
  }, [streamNodes]);

  if (ranked.length === 0) return null;

  const switchMode = (nextMode: "stream" | "marquee") => {
    setHoveredKey(null);
    setIsPaused(false);
    setViewMode(nextMode);
  };

  return (
    <div className="tr-stage-shell">
      {/* ミニマル上部バー */}
      <div className="tr-stage-toolbar">
        <div className="tr-stage-toolbar__left">
          <span className="tr-live-dot" aria-hidden="true" />
          <strong>HEADLINE STREAM</strong>
        </div>
        <div className="tr-stage-toolbar__actions">
          <button
            type="button"
            className={`tr-stage-btn ${isPaused ? "is-active" : ""}`}
            onClick={() => setIsPaused((prev) => !prev)}
          >
            {isPaused ? "▶ 再生" : "⏸ 停止"}
          </button>
          <div className="tr-mode-switch" role="tablist" aria-label="表示切替">
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "stream"}
              className={`tr-mode-btn ${viewMode === "stream" ? "is-active" : ""}`}
              onClick={() => switchMode("stream")}
            >
              3D見出し
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "marquee"}
              className={`tr-mode-btn ${viewMode === "marquee" ? "is-active" : ""}`}
              onClick={() => switchMode("marquee")}
            >
              無限横スクロール
            </button>
          </div>
        </div>
      </div>

      {/* メイン表示エリア */}
      {effectiveMode === "stream" ? (
        <div
          className={`tr-depth-stage ${isPaused ? "is-paused" : ""}`}
          role="region"
          aria-label="画面いっぱいに浮かび上がる雑誌風トレンド見出し"
        >
          {streamNodes.map((node, idx) => {
            const slot = STAGE_SLOTS[idx % STAGE_SLOTS.length];
            const delaySec = -(slot.offset * slot.dur);

            if (node.kind === "pr") {
              const { pr } = node;
              const nodeKey = `pr-${pr.id}`;
              const isHovered = hoveredKey === nodeKey;
              return (
                <a
                  key={nodeKey}
                  href={buildAmazonAffiliateUrl(pr.amazonQuery)}
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  className={`tr-mag-headline tr-mag-headline--pr ${
                    isHovered ? "is-hovered" : ""
                  }`}
                  style={
                    {
                      "--slot-x": `${slot.x}%`,
                      "--slot-y": `${slot.y}%`,
                      "--tilt": `${slot.tilt}deg`,
                      animationDuration: `${slot.dur.toFixed(2)}s`,
                      animationDelay: `${delaySec.toFixed(2)}s`,
                    } as React.CSSProperties
                  }
                  onMouseEnter={() => setHoveredKey(nodeKey)}
                  onMouseLeave={() => setHoveredKey(null)}
                  onFocus={() => setHoveredKey(nodeKey)}
                  onBlur={() => setHoveredKey(null)}
                >
                  <span className="tr-mag-kicker tr-mag-kicker--pr">
                    <span className="tr-pr-badge">PR</span>
                    <span>{pr.tag}</span>
                  </span>
                  <span className="tr-mag-line1">{pr.headline}</span>
                  <span className="tr-mag-line2">
                    {pr.blankBefore}
                    <span className="tr-mag-blank tr-mag-blank--pr">
                      {pr.highlight}
                    </span>
                    {pr.blankAfter}
                  </span>
                  <span className="tr-mag-line3">Amazonでチェック ↗</span>
                </a>
              );
            }

            const { entity, rank } = node;
            const snap = entity.snapshots[timeSlot];
            const accent = HEADLINE_ACCENT[snap.primaryContext];
            const ctx = CONTEXT_META[snap.primaryContext];
            const hl = buildMagazineHeadline(entity, snap);
            const nodeKey = `trend-${entity.id}`;
            const isHovered = hoveredKey === nodeKey;
            const isTop = rank <= 3;

            return (
              <button
                key={`${timeSlot}-${entity.id}`}
                type="button"
                className={`tr-mag-headline ${isTop ? "is-featured" : ""} ${
                  isHovered ? "is-hovered" : ""
                }`}
                style={
                  {
                    "--slot-x": `${slot.x}%`,
                    "--slot-y": `${slot.y}%`,
                    "--tilt": `${slot.tilt}deg`,
                    "--hl-neon": accent.neon,
                    animationDuration: `${slot.dur.toFixed(2)}s`,
                    animationDelay: `${delaySec.toFixed(2)}s`,
                  } as React.CSSProperties
                }
                onMouseEnter={() => {
                  setHoveredKey(nodeKey);
                  setHoveredEntityId(entity.id);
                }}
                onMouseLeave={() => {
                  setHoveredKey(null);
                  setHoveredEntityId(null);
                }}
                onFocus={() => {
                  setHoveredKey(nodeKey);
                  setHoveredEntityId(entity.id);
                }}
                onBlur={() => {
                  setHoveredKey(null);
                  setHoveredEntityId(null);
                }}
                onClick={() => onSelect(entity)}
              >
                <span className="tr-mag-kicker">
                  <span className="tr-mag-rank">
                    {rank === 1 ? "👑 No.1" : `No.${rank}`}
                  </span>
                  <span className="tr-mag-genre">{ctx.label}</span>
                  <span className="tr-mag-delta">
                    {snap.delta >= 0 ? `+${snap.delta}` : snap.delta}
                  </span>
                </span>
                <strong className="tr-mag-line1">{hl.line1}</strong>
                <span className="tr-mag-line2">
                  {hl.before}
                  <span className="tr-mag-blank">？？？</span>
                  {hl.after}
                </span>
                <span className="tr-mag-line3">{hl.line3}</span>
              </button>
            );
          })}
        </div>
      ) : (
        /* 無限横スクロール（3段ネオン・ニュースティッカー） */
        <div
          className={`tr-marquee-stage ${isPaused ? "is-paused" : ""}`}
          role="region"
          aria-label="無限横スクロール見出しストリーム"
        >
          {marqueeRows.map((items, rowIdx) => {
            const isReverse = rowIdx === 1;
            const speedSec = rowIdx === 0 ? 34 : rowIdx === 1 ? 40 : 37;
            return (
              <div key={`row-${rowIdx}`} className="tr-marquee-lane">
                <div
                  className={`tr-marquee-track ${isReverse ? "is-reverse" : ""}`}
                  style={{ animationDuration: `${speedSec}s` }}
                >
                  {[0, 1].map((dup) => (
                    <div
                      key={dup}
                      className="tr-marquee-group"
                      aria-hidden={dup === 1}
                    >
                      {items.map((node) => {
                        if (node.kind === "pr") {
                          const { pr } = node;
                          const nodeKey = `mq-pr-${pr.id}-${dup}`;
                          return (
                            <a
                              key={nodeKey}
                              href={buildAmazonAffiliateUrl(pr.amazonQuery)}
                              target="_blank"
                              rel="noopener noreferrer sponsored"
                              className="tr-marquee-item tr-marquee-item--pr"
                              tabIndex={dup === 1 ? -1 : 0}
                              onMouseEnter={() => setHoveredKey(nodeKey)}
                              onMouseLeave={() => setHoveredKey(null)}
                              onFocus={() => setHoveredKey(nodeKey)}
                              onBlur={() => setHoveredKey(null)}
                            >
                              <span className="tr-mag-kicker">
                                <span className="tr-pr-badge">PR</span>
                                <span>{pr.tag}</span>
                              </span>
                              <span className="tr-marquee-line1">
                                {pr.headline}
                              </span>
                              <span className="tr-marquee-line2">
                                {pr.blankBefore}
                                <span className="tr-mag-blank tr-mag-blank--pr">
                                  {pr.highlight}
                                </span>
                              </span>
                            </a>
                          );
                        }

                        const { entity, rank } = node;
                        const snap = entity.snapshots[timeSlot];
                        const accent = HEADLINE_ACCENT[snap.primaryContext];
                        const ctx = CONTEXT_META[snap.primaryContext];
                        const hl = buildMagazineHeadline(entity, snap);
                        const nodeKey = `mq-${entity.id}-${dup}`;

                        return (
                          <button
                            key={nodeKey}
                            type="button"
                            className="tr-marquee-item"
                            style={
                              { "--hl-neon": accent.neon } as React.CSSProperties
                            }
                            tabIndex={dup === 1 ? -1 : 0}
                            onMouseEnter={() => {
                              setHoveredKey(nodeKey);
                              setHoveredEntityId(entity.id);
                            }}
                            onMouseLeave={() => {
                              setHoveredKey(null);
                              setHoveredEntityId(null);
                            }}
                            onFocus={() => {
                              setHoveredKey(nodeKey);
                              setHoveredEntityId(entity.id);
                            }}
                            onBlur={() => {
                              setHoveredKey(null);
                              setHoveredEntityId(null);
                            }}
                            onClick={() => onSelect(entity)}
                          >
                            <span className="tr-mag-kicker">
                              <span className="tr-mag-rank">
                                {rank === 1 ? "👑 No.1" : `No.${rank}`}
                              </span>
                              <span className="tr-mag-genre">{ctx.label}</span>
                              <span className="tr-mag-delta">
                                {snap.delta >= 0 ? `+${snap.delta}` : snap.delta}
                              </span>
                            </span>
                            <strong className="tr-marquee-line1">
                              {hl.line1}
                            </strong>
                            <span className="tr-marquee-line2">
                              {hl.before}
                              <span className="tr-mag-blank">？？？</span>
                              {hl.after}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ホバー中のコンパクトプレビュー帯 */}
      {activePreview && (
        <div className="tr-preview-bar">
          <div className="tr-preview-bar__left">
            <span className="tr-preview-rank">#{activePreview.rank}</span>
            <div className="tr-preview-bar__text">
              <div className="tr-preview-bar__title">
                <strong>{activePreview.entity.name}</strong>
                <span className="tr-preview-bar__score">
                  {activePreview.entity.snapshots[timeSlot].score}pt
                </span>
              </div>
              <p className="tr-preview-bar__summary">
                {activePreview.entity.snapshots[timeSlot].hotSummary}
              </p>
            </div>
          </div>

          <button
            type="button"
            className="tr-btn-detail"
            onClick={() => onSelect(activePreview.entity)}
          >
            答えを見る →
          </button>
        </div>
      )}
    </div>
  );
}
