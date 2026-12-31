"use client";

import { useEffect, useMemo, useState } from "react";
import {
  buildTimeSlots,
  CONTEXT_META,
  TREND_CATEGORIES,
} from "@/lib/trend/mockData";
import {
  CATEGORY_COVER_IMAGES,
  pickContextualTrendPrLinks,
  type ContextualPrLink,
} from "@/lib/trend/prItems";
import { buildAmazonAffiliateUrl } from "@/libs/genshin/affiliates";
import type { RelatedKeyword, TimeSlotId, TrendEntity } from "@/lib/trend/types";
import TrendShareButtons from "./TrendShareButtons";

interface ChronicleViewProps {
  entity: TrendEntity;
  allEntities: TrendEntity[];
  timeSlot: TimeSlotId;
  liveUpdatedAt?: string | null;
  onSelectEntity: (entity: TrendEntity) => void;
  onBack: () => void;
}

const PLATFORM_DEFS = [
  {
    key: "xSns" as const,
    label: "X (SNS実況・ファンダム)",
    gradient: "linear-gradient(90deg, #38bdf8, #6366f1)",
    desc: "ハッシュタグ実況・切り抜き・推し語り熱量",
  },
  {
    key: "youtube" as const,
    label: "YouTube (MV・切り抜き)",
    gradient: "linear-gradient(90deg, #ff5ea8, #ff7849)",
    desc: "急上昇動画・プレミア同接・再生数の伸び",
  },
  {
    key: "search" as const,
    label: "検索トレンド",
    gradient: "linear-gradient(90deg, #a855f7, #ec4899)",
    desc: "ライト層・一般視聴者からの関心度",
  },
  {
    key: "news" as const,
    label: "エンタメニュース",
    gradient: "linear-gradient(90deg, #10d9a3, #38bdf8)",
    desc: "メディア記事化・テレビ露出・公式発表",
  },
];

function getHeatBadge(value: number): { label: string; tone: string } {
  if (value >= 90) return { label: "🔥 沸騰中", tone: "is-hot" };
  if (value >= 78) return { label: "✨ 高熱", tone: "is-warm" };
  if (value >= 65) return { label: "💫 注目", tone: "is-mid" };
  return { label: "🫧 安定", tone: "is-cool" };
}

function getPlatformInsight(metrics: {
  xSns: number;
  youtube: number;
  search: number;
  news: number;
}): string {
  const fandomAvg = (metrics.xSns + metrics.youtube) / 2;
  const massAvg = (metrics.search + metrics.news) / 2;
  if (fandomAvg - massAvg >= 12) {
    return "X・YouTube主導の「ファンダム沸騰型」。コア層の熱量と切り抜き・動画再生が牽引しています。";
  }
  if (massAvg - fandomAvg >= 8) {
    return "検索・ニュース主導の「お茶の間波及型」。テレビ露出や公式発表をきっかけに一般層へ広がっています。";
  }
  return "SNS・動画・ニュースがバランスよく高い「全方位ブレイク型」。界隈を超えて広く話題化しています。";
}

/**
 * 滑らかなラウンド曲線（Catmull-Rom → Cubic Bezier）を生成
 */
function buildSmoothCurvePath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;

  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  const tension = 0.22;

  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];

    const cp1x = p1.x + (p2.x - p0.x) * tension;
    const cp1y = p1.y + (p2.y - p0.y) * tension;
    const cp2x = p2.x - (p3.x - p1.x) * tension;
    const cp2y = p2.y - (p3.y - p1.y) * tension;

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }

  return d;
}

export default function ChronicleView({
  entity,
  allEntities,
  timeSlot,
  liveUpdatedAt,
  onSelectEntity,
  onBack,
}: ChronicleViewProps) {
  const snap = entity.snapshots[timeSlot];
  const ctx = CONTEXT_META[snap.primaryContext];
  const timeSlots = useMemo(
    () => buildTimeSlots(entity.updatedAt ?? liveUpdatedAt),
    [entity.updatedAt, liveUpdatedAt]
  );
  const slotMeta =
    timeSlots.find((s) => s.id === timeSlot) ?? timeSlots[timeSlots.length - 1];
  const catMeta = TREND_CATEGORIES.find((c) => c.id === entity.category);

  const quickSwitchList = useMemo(() => {
    const others = allEntities.filter((e) => e.id !== entity.id);
    const sameCat = others
      .filter((e) => e.category === entity.category)
      .sort((a, b) => b.snapshots[timeSlot].score - a.snapshots[timeSlot].score);
    const topOthers = others
      .filter((e) => e.category !== entity.category)
      .sort((a, b) => b.snapshots[timeSlot].score - a.snapshots[timeSlot].score)
      .slice(0, 6);
    return { sameCat, topOthers };
  }, [allEntities, entity.id, entity.category, timeSlot]);

  const [activeKw, setActiveKw] = useState<RelatedKeyword | null>(
    snap.relatedKeywords[0] ?? null
  );
  const [activeTimelineIdx, setActiveTimelineIdx] = useState<number>(
    entity.timeline.length - 1
  );
  const [contextualPrLinks, setContextualPrLinks] = useState<ContextualPrLink[]>([]);

  // 関連ワード・文脈に基づいてPRリンクをランダム選出（クライアント側で更新）
  useEffect(() => {
    setContextualPrLinks(pickContextualTrendPrLinks(entity, snap, 4));
  }, [entity, snap]);

  const currentKw =
    activeKw && snap.relatedKeywords.some((k) => k.keyword === activeKw.keyword)
      ? activeKw
      : snap.relatedKeywords[0] ?? null;

  // 放射状相関図（ふわふわ浮遊＋柔らかな曲線リンク）
  const kwCount = snap.relatedKeywords.length;
  const radialNodes = snap.relatedKeywords.map((kw, idx) => {
    const angle = (idx / Math.max(kwCount, 1)) * Math.PI * 2 - Math.PI / 2;
    const radius = 124 + (idx % 2 === 0 ? 12 : -6);
    const x = 230 + Math.cos(angle) * radius * 1.22;
    const y = 178 + Math.sin(angle) * radius * 0.86;
    const r = Math.round(30 + (kw.weight / 100) * 18);
    // ゆるやかにカーブする制御点
    const midX = (230 + x) / 2 + Math.cos(angle + Math.PI / 2) * 18;
    const midY = (178 + y) / 2 + Math.sin(angle + Math.PI / 2) * 18;
    return { kw, x, y, r, midX, midY, idx };
  });

  // タイムラインSVG座標計算（滑らかなベジェ曲線）
  const tlW = 720;
  const tlH = 264;
  const padX = 52;
  const padTop = 68;
  const padBottom = 40;
  const plotW = tlW - padX * 2;
  const plotH = tlH - padTop - padBottom;

  const tlPoints = entity.timeline.map((pt, idx) => {
    const x =
      padX + (idx / Math.max(entity.timeline.length - 1, 1)) * plotW;
    const norm = Math.max(0, Math.min(1, (pt.score - 45) / 58));
    const y = padTop + plotH - norm * plotH;
    return { ...pt, x, y, idx };
  });

  const smoothLinePath = buildSmoothCurvePath(tlPoints);
  const smoothAreaPath =
    tlPoints.length > 0
      ? `${smoothLinePath} L ${tlPoints[tlPoints.length - 1].x.toFixed(1)} ${(
          padTop + plotH
        ).toFixed(1)} L ${tlPoints[0].x.toFixed(1)} ${(padTop + plotH).toFixed(
          1
        )} Z`
      : "";

  const selectedPoint =
    tlPoints[activeTimelineIdx] ?? tlPoints[tlPoints.length - 1];

  return (
    <section className="tr-chronicle" aria-label={`${entity.name} クロニクル詳細`}>
      <div className="tr-chronicle__topbar">
        <button type="button" className="tr-back-btn" onClick={onBack}>
          ← トレンドマップに戻る
        </button>
        <div className="tr-chronicle__topbar-right">
          <TrendShareButtons
            variant="chronicle"
            shareUrl={`https://lab.nsproduce.com/trend?q=${encodeURIComponent(
              entity.name
            )}`}
            shareText={`「${entity.name}」が熱量${snap.score}ptで話題！🔥 #${
              snap.relatedKeywords[0]?.keyword ?? "推し活"
            }｜オシトレ・クロニクル`}
          />
          <span className="tr-chronicle__slot-pill">
            ⏱ {slotMeta.label}
            {slotMeta.dateLabel ? `（${slotMeta.dateLabel}）` : ""}
          </span>
        </div>
      </div>

      {/* 横断クイック切り替えバー */}
      <div className="tr-quick-jump" aria-label="別のトレンドへ横断移動">
        <span className="tr-quick-jump__label">横断ジャンプ</span>
        <div className="tr-quick-jump__chips">
          <button
            type="button"
            className="tr-jump-chip is-top"
            onClick={onBack}
          >
            <span>🗺 トレンドトップ</span>
          </button>
          {quickSwitchList.sameCat.map((item) => {
            const s = item.snapshots[timeSlot];
            return (
              <button
                key={item.id}
                type="button"
                className="tr-jump-chip is-same-cat"
                onClick={() => onSelectEntity(item)}
              >
                <span
                  className="tr-jump-chip__dot"
                  style={{ background: catMeta?.accent ?? "#38bdf8" }}
                />
                <span>{item.name}</span>
                <small>{s.score}pt</small>
              </button>
            );
          })}
          {quickSwitchList.topOthers.map((item) => {
            const s = item.snapshots[timeSlot];
            const itemCtx = CONTEXT_META[s.primaryContext];
            return (
              <button
                key={item.id}
                type="button"
                className="tr-jump-chip"
                onClick={() => onSelectEntity(item)}
              >
                <span
                  className="tr-jump-chip__dot"
                  style={{ background: itemCtx.color }}
                />
                <span>{item.name}</span>
                <small>{s.score}pt</small>
              </button>
            );
          })}
        </div>
      </div>

      {/* エンティティヒーロー（雰囲気カバー画像つき） */}
      <div className="tr-entity-hero">
        <div
          className="tr-entity-hero__cover"
          style={{
            backgroundImage: `url(${CATEGORY_COVER_IMAGES[entity.category]})`,
          }}
          aria-hidden="true"
        />
        <div className="tr-entity-hero__inner">
          <div
            className="tr-entity-avatar"
            style={{
              background: `linear-gradient(135deg, ${entity.gradient[0]}, ${entity.gradient[1]})`,
            }}
            aria-hidden="true"
          >
            {entity.monogram}
          </div>
          <div className="tr-entity-hero__body">
            <div className="tr-entity-hero__badges">
              {catMeta && (
                <span
                  className="tr-cat-badge"
                  style={{
                    borderColor: `${catMeta.accent}99`,
                    color: "#ffffff",
                    background: `${catMeta.accent}cc`,
                  }}
                >
                  {catMeta.label}
                </span>
              )}
              <span
                className="tr-ctx-badge"
                style={{
                  color: "#ffffff",
                  background: "rgba(15, 23, 42, 0.55)",
                  borderColor: "rgba(255, 255, 255, 0.4)",
                }}
              >
                {ctx.label}
              </span>
            </div>
            <h2 className="tr-entity-hero__name">{entity.name}</h2>
            <p className="tr-entity-hero__summary">{snap.hotSummary}</p>
            <div className="tr-entity-hero__aliases">
              {entity.aliases.map((alias) => (
                <span key={alias} className="tr-alias-tag">
                  #{alias}
                </span>
              ))}
            </div>
          </div>
          <div className="tr-entity-hero__scorebox">
            <span className="tr-entity-hero__scorelabel">SCORE</span>
            <strong className="tr-entity-hero__scoreval">
              {snap.score}
              <span>pt</span>
            </strong>
            <span
              className={`tr-delta ${snap.delta >= 0 ? "is-up" : "is-down"}`}
            >
              {snap.delta >= 0 ? `▲ +${snap.delta}` : `▼ ${snap.delta}`}
            </span>
          </div>
        </div>
      </div>

      {/* さりげないテキストのみのPRバー（関連ワード連動・ランダム選出） */}
      {contextualPrLinks.length > 0 && (
        <aside className="tr-chronicle-pr-inline" aria-label="関連おすすめアイテム（PR）">
          <span className="tr-chronicle-pr-inline__badge">PR</span>
          <div className="tr-chronicle-pr-inline__links">
            {contextualPrLinks.map((pr) => (
              <a
                key={pr.id}
                href={buildAmazonAffiliateUrl(pr.amazonQuery)}
                target="_blank"
                rel="noopener noreferrer sponsored"
                className="tr-chronicle-pr-inline__link"
              >
                {pr.label} ↗
              </a>
            ))}
          </div>
        </aside>
      )}

      {/* 2カラム: 関連ワード相関図 + 媒体別ヒートマップ */}
      <div className="tr-chronicle__grid">
        {/* 1. 関連ワード相関図 */}
        <div className="tr-panel">
          <div className="tr-panel__head">
            <span className="tr-kicker">✨ HOT CONTEXT NETWORK</span>
            <h3 className="tr-panel__title">今のHOT要因（関連ワードオービット）</h3>
          </div>

          <div className="tr-radial-wrap">
            <svg
              className="tr-radial-svg"
              viewBox="0 0 460 356"
              role="img"
              aria-label={`${entity.name}の関連ワード相関図`}
            >
              <defs>
                <linearGradient id="tr-center-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={entity.gradient[0]} />
                  <stop offset="100%" stopColor={entity.gradient[1]} />
                </linearGradient>
                <radialGradient id="tr-radial-bg" cx="50%" cy="50%" r="55%">
                  <stop offset="0%" stopColor="#fde7f6" stopOpacity="0.65" />
                  <stop offset="65%" stopColor="#e8f6ff" stopOpacity="0.4" />
                  <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                </radialGradient>
              </defs>

              <rect x="0" y="0" width="460" height="356" fill="url(#tr-radial-bg)" />

              {/* やわらかな同心オービット */}
              <circle
                cx="230"
                cy="178"
                r="116"
                fill="none"
                stroke="rgba(168, 85, 247, 0.14)"
                strokeWidth="1.5"
                strokeDasharray="6 8"
              />

              {/* 柔らかなカーブ接続線 */}
              {radialNodes.map((node) => {
                const kwCtx = CONTEXT_META[node.kw.contextType];
                const isActive = currentKw?.keyword === node.kw.keyword;
                return (
                  <path
                    key={`curve-${node.kw.keyword}`}
                    d={`M 230 178 Q ${node.midX.toFixed(1)} ${node.midY.toFixed(1)} ${node.x.toFixed(1)} ${node.y.toFixed(1)}`}
                    fill="none"
                    stroke={kwCtx.color}
                    strokeOpacity={isActive ? 0.85 : 0.36}
                    strokeWidth={isActive ? 3.2 : 2}
                    strokeLinecap="round"
                  />
                );
              })}

              {/* 中心オーブ */}
              <g className="tr-float-a" style={{ animationDuration: "5.2s" }}>
                <circle
                  cx="230"
                  cy="178"
                  r="48"
                  fill="url(#tr-center-grad)"
                  stroke="#ffffff"
                  strokeWidth="3.5"
                />
                <ellipse
                  cx="216"
                  cy="161"
                  rx="16"
                  ry="8"
                  transform="rotate(-24 216 161)"
                  fill="rgba(255,255,255,0.36)"
                />
                <text
                  x="230"
                  y="175"
                  textAnchor="middle"
                  className="tr-radial-center-name"
                >
                  {entity.name.length > 9
                    ? `${entity.name.slice(0, 8)}…`
                    : entity.name}
                </text>
                <text
                  x="230"
                  y="194"
                  textAnchor="middle"
                  className="tr-radial-center-sub"
                >
                  {snap.score}pt
                </text>
              </g>

              {/* 関連ワードオーブ */}
              {radialNodes.map((node) => {
                const kwCtx = CONTEXT_META[node.kw.contextType];
                const isActive = currentKw?.keyword === node.kw.keyword;
                return (
                  <g
                    key={node.kw.keyword}
                    className={`tr-radial-node ${isActive ? "is-active" : ""}`}
                    role="button"
                    tabIndex={0}
                    onClick={() => setActiveKw(node.kw)}
                    onMouseEnter={() => setActiveKw(node.kw)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setActiveKw(node.kw);
                      }
                    }}
                  >
                    <g
                      className={node.idx % 2 === 0 ? "tr-float-b" : "tr-float-a"}
                      style={{
                        animationDelay: `${(node.idx * 0.5).toFixed(2)}s`,
                        animationDuration: `${(4.5 + (node.idx % 3) * 0.7).toFixed(2)}s`,
                      }}
                    >
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={node.r}
                        fill={isActive ? kwCtx.color : "#ffffff"}
                        stroke={kwCtx.color}
                        strokeWidth={isActive ? 3 : 2.2}
                      />
                      <text
                        x={node.x}
                        y={node.y - 1}
                        textAnchor="middle"
                        className={`tr-radial-kw-label ${isActive ? "is-active" : ""}`}
                      >
                        {node.kw.keyword.length > 8
                          ? `${node.kw.keyword.slice(0, 7)}…`
                          : node.kw.keyword}
                      </text>
                      <text
                        x={node.x}
                        y={node.y + 14}
                        textAnchor="middle"
                        className={`tr-radial-kw-weight ${isActive ? "is-active" : ""}`}
                        fill={isActive ? "#ffffff" : kwCtx.color}
                      >
                        {node.kw.weight}
                      </text>
                    </g>
                  </g>
                );
              })}
            </svg>
          </div>

          {currentKw && (
            <div className="tr-kw-detail">
              <div className="tr-kw-detail__head">
                <strong>#{currentKw.keyword}</strong>
                <span
                  className="tr-ctx-badge"
                  style={{
                    color: CONTEXT_META[currentKw.contextType].color,
                    background: CONTEXT_META[currentKw.contextType].bg,
                    borderColor: CONTEXT_META[currentKw.contextType].border,
                  }}
                >
                  {CONTEXT_META[currentKw.contextType].label}
                </span>
                <span className="tr-kw-detail__weight">
                  関連度 {currentKw.weight}/100
                </span>
              </div>
              <p className="tr-kw-detail__note">{currentKw.note}</p>
            </div>
          )}
        </div>

        {/* 2. 媒体別ヒートマップ */}
        <div className="tr-panel">
          <div className="tr-panel__head">
            <span className="tr-kicker">🔥 PLATFORM HEATMAP</span>
            <h3 className="tr-panel__title">媒体別ヒートマップ（温度差チェック）</h3>
          </div>

          <div className="tr-heatmap-list">
            {PLATFORM_DEFS.map((pf) => {
              const val = snap.platformMetrics[pf.key];
              const heat = getHeatBadge(val);
              return (
                <div key={pf.key} className="tr-heat-row">
                  <div className="tr-heat-row__top">
                    <div>
                      <strong className="tr-heat-row__label">{pf.label}</strong>
                      <span className="tr-heat-row__desc">{pf.desc}</span>
                    </div>
                    <div className="tr-heat-row__nums">
                      <span className={`tr-heat-badge ${heat.tone}`}>
                        {heat.label}
                      </span>
                      <strong className="tr-heat-row__val">{val}</strong>
                    </div>
                  </div>
                  <div className="tr-heat-bar">
                    <div
                      className={`tr-heat-bar__fill ${val >= 90 ? "is-shimmer" : ""}`}
                      style={{
                        width: `${val}%`,
                        background: pf.gradient,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="tr-insight-box">
            <span className="tr-insight-box__label">💡 温度差インサイト</span>
            <p>{getPlatformInsight(snap.platformMetrics)}</p>
          </div>
        </div>
      </div>

      {/* 3. 過去の盛り上がり推移グラフ（滑らかなラウンド曲線） */}
      <div className="tr-panel">
        <div className="tr-panel__head tr-panel__head--row">
          <div>
            <span className="tr-kicker">🌈 CHRONICLE WAVE</span>
            <h3 className="tr-panel__title">
              過去の盛り上がり推移グラフ（ピン留め話題つき）
            </h3>
          </div>
          <span className="tr-panel__hint">
            各ポイントをタップ・ホバーすると当時の話題が見られます
          </span>
        </div>

        <div className="tr-timeline-wrap">
          <svg
            className="tr-timeline-svg"
            viewBox={`0 0 ${tlW} ${tlH}`}
            role="img"
            aria-label={`${entity.name}の過去トレンド推移グラフ`}
          >
            <defs>
              <linearGradient id="tr-tl-stroke" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#ff5ea8" />
                <stop offset="35%" stopColor="#ff9f43" />
                <stop offset="68%" stopColor="#38bdf8" />
                <stop offset="100%" stopColor="#a855f7" />
              </linearGradient>
              <linearGradient id="tr-tl-area" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ff66b5" stopOpacity="0.28" />
                <stop offset="55%" stopColor="#38bdf8" stopOpacity="0.14" />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="0.02" />
              </linearGradient>
            </defs>

            {/* 横ガイド線 */}
            {[60, 75, 90].map((v) => {
              const norm = (v - 45) / 58;
              const y = padTop + plotH - norm * plotH;
              return (
                <g key={v}>
                  <line
                    x1={padX}
                    y1={y}
                    x2={tlW - padX}
                    y2={y}
                    stroke="rgba(148, 163, 184, 0.24)"
                    strokeDasharray="4 6"
                  />
                  <text
                    x={padX - 12}
                    y={y + 4}
                    textAnchor="end"
                    className="tr-tl-axis"
                  >
                    {v}
                  </text>
                </g>
              );
            })}

            {/* 柔らかなエリア＆虹色ウェーブ曲線 */}
            <path d={smoothAreaPath} fill="url(#tr-tl-area)" />
            <path
              d={smoothLinePath}
              fill="none"
              stroke="url(#tr-tl-stroke)"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* 各データポイント＆丸い吹き出しピン */}
            {tlPoints.map((pt) => {
              const isSelected = selectedPoint?.idx === pt.idx;
              const pinColor = pt.pinnedContext
                ? CONTEXT_META[pt.pinnedContext].color
                : "#ff5ea8";
              const pinText = pt.pinnedKeyword
                ? pt.pinnedKeyword.length > 9
                  ? `${pt.pinnedKeyword.slice(0, 8)}…`
                  : pt.pinnedKeyword
                : "";
              const pillW = Math.max(66, pinText.length * 10.5 + 18);

              return (
                <g
                  key={pt.dateLabel}
                  className="tr-tl-point"
                  role="button"
                  tabIndex={0}
                  onMouseEnter={() => setActiveTimelineIdx(pt.idx)}
                  onClick={() => setActiveTimelineIdx(pt.idx)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setActiveTimelineIdx(pt.idx);
                    }
                  }}
                >
                  {pt.pinnedKeyword && (
                    <g>
                      <line
                        x1={pt.x}
                        y1={pt.y - 9}
                        x2={pt.x}
                        y2={pt.y - 24}
                        stroke={pinColor}
                        strokeWidth="2"
                        strokeLinecap="round"
                      />
                      <rect
                        x={pt.x - pillW / 2}
                        y={pt.y - 46}
                        width={pillW}
                        height="22"
                        rx="11"
                        fill="#ffffff"
                        stroke={pinColor}
                        strokeWidth="1.6"
                      />
                      <text
                        x={pt.x}
                        y={pt.y - 31.5}
                        textAnchor="middle"
                        className="tr-tl-pin-label"
                        fill="#1e293b"
                      >
                        {pinText}
                      </text>
                    </g>
                  )}

                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isSelected ? 8.5 : pt.pinnedKeyword ? 6 : 4.5}
                    fill="#ffffff"
                    stroke={pinColor}
                    strokeWidth={isSelected ? 4 : 2.8}
                  />

                  <text
                    x={pt.x}
                    y={tlH - 12}
                    textAnchor="middle"
                    className={`tr-tl-date ${isSelected ? "is-active" : ""}`}
                  >
                    {pt.dateLabel}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {selectedPoint && (
          <div className="tr-tl-detail">
            <span className="tr-tl-detail__date">{selectedPoint.dateLabel}</span>
            <strong className="tr-tl-detail__score">
              熱量 {selectedPoint.score}pt
            </strong>
            <span className="tr-tl-detail__topic">
              {selectedPoint.pinnedKeyword
                ? `📌 ${selectedPoint.pinnedKeyword}`
                : "🫧 通常推移期"}
            </span>
            {selectedPoint.summary && (
              <span className="tr-tl-detail__summary">
                — {selectedPoint.summary}
              </span>
            )}
          </div>
        )}
      </div>

      {/* 4. 関連YouTube動画（実データ取得時） */}
      {entity.relatedVideos && entity.relatedVideos.length > 0 && (
        <div className="tr-panel">
          <div className="tr-panel__head">
            <span className="tr-kicker">🎬 RELATED YOUTUBE</span>
            <h3 className="tr-panel__title">関連YouTube動画（リアルタイム取得）</h3>
          </div>
          <div className="tr-video-grid">
            {entity.relatedVideos.map((vid) => (
              <a
                key={vid.videoId}
                href={`https://www.youtube.com/watch?v=${vid.videoId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="tr-video-card"
              >
                <div className="tr-video-card__thumb">
                  <img
                    src={vid.thumbnailUrl}
                    alt={vid.title}
                    loading="lazy"
                  />
                  {vid.viewCount ? (
                    <span className="tr-video-card__views">
                      ▶ {vid.viewCount.toLocaleString()}回
                    </span>
                  ) : null}
                </div>
                <div className="tr-video-card__body">
                  <strong>{vid.title}</strong>
                  <span>{vid.channelTitle}</span>
                </div>
              </a>
            ))}
          </div>
        </div>
      )}

      <div className="tr-chronicle__bottombar">
        <button type="button" className="tr-back-btn" onClick={onBack}>
          ← トレンドマップのトップへ戻る
        </button>
      </div>
    </section>
  );
}
