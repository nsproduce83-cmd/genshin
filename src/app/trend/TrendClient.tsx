"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  buildTimeSlots,
  CONTEXT_META,
  TIME_SLOTS,
  TREND_CATEGORIES,
  TREND_ENTITIES,
} from "@/lib/trend/mockData";
import {
  CATEGORY_COVER_IMAGES,
  TREND_PR_ITEMS,
  type TrendPrItem,
} from "@/lib/trend/prItems";
import { buildAmazonAffiliateUrl } from "@/libs/genshin/affiliates";
import type {
  TimeSlotId,
  TrendCategoryId,
  TrendEntity,
} from "@/lib/trend/types";
import TrendStreamStage from "./TrendStreamStage";
import ChronicleView from "./ChronicleView";
import TrendShareButtons from "./TrendShareButtons";

type ListCardNode =
  | { kind: "trend"; entity: TrendEntity; rank: number }
  | { kind: "pr"; pr: TrendPrItem };

const SEARCH_EXAMPLE_POOL = [
  "WEST.",
  "TWICE",
  "Snow Man",
  "Number_i",
  "SixTONES",
  "BE:FIRST",
  "King & Prince",
  "なにわ男子",
  "星街すいせい",
  "葛葉",
  "宝鐘マリン",
  "Mrs. GREEN APPLE",
  "米津玄師",
  "YOASOBI",
  "Ado",
  "IVE",
  "aespa",
  "SEVENTEEN",
  "Stray Kids",
  "ILLIT",
  "FRUITS ZIPPER",
  "乃木坂46",
  "ME:I",
  "吉沢亮",
  "今田美桜",
  "令和ロマン",
];

function pickRandomExamples(count = 3): string[] {
  const pool = [...SEARCH_EXAMPLE_POOL];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}

const HERO_STARS = [
  { x: 5, y: 12, size: 12, delay: 0.2, dur: 3.2, kind: "sparkle" },
  { x: 14, y: 28, size: 5, delay: 1.1, dur: 2.6, kind: "dot" },
  { x: 22, y: 8, size: 10, delay: 0.6, dur: 3.8, kind: "sparkle" },
  { x: 31, y: 22, size: 4, delay: 1.8, dur: 2.9, kind: "dot" },
  { x: 42, y: 9, size: 6, delay: 0.4, dur: 3.4, kind: "dot" },
  { x: 58, y: 11, size: 13, delay: 1.4, dur: 3.1, kind: "sparkle" },
  { x: 69, y: 24, size: 5, delay: 0.9, dur: 2.8, kind: "dot" },
  { x: 78, y: 10, size: 11, delay: 2.1, dur: 3.6, kind: "sparkle" },
  { x: 89, y: 18, size: 5, delay: 0.3, dur: 2.7, kind: "dot" },
  { x: 94, y: 34, size: 12, delay: 1.7, dur: 3.3, kind: "sparkle" },
  { x: 8, y: 48, size: 10, delay: 0.8, dur: 3.5, kind: "sparkle" },
  { x: 19, y: 62, size: 4, delay: 2.3, dur: 2.5, kind: "dot" },
  { x: 28, y: 44, size: 5, delay: 1.2, dur: 3.0, kind: "dot" },
  { x: 36, y: 74, size: 11, delay: 0.5, dur: 3.9, kind: "sparkle" },
  { x: 48, y: 56, size: 4, delay: 1.9, dur: 2.8, kind: "dot" },
  { x: 61, y: 42, size: 10, delay: 0.7, dur: 3.4, kind: "sparkle" },
  { x: 72, y: 68, size: 5, delay: 1.5, dur: 2.9, kind: "dot" },
  { x: 83, y: 52, size: 12, delay: 2.4, dur: 3.7, kind: "sparkle" },
  { x: 92, y: 72, size: 4, delay: 1.0, dur: 2.6, kind: "dot" },
  { x: 11, y: 86, size: 5, delay: 1.6, dur: 3.1, kind: "dot" },
  { x: 25, y: 90, size: 10, delay: 0.1, dur: 3.6, kind: "sparkle" },
  { x: 52, y: 88, size: 5, delay: 2.0, dur: 2.8, kind: "dot" },
  { x: 76, y: 89, size: 11, delay: 0.9, dur: 3.3, kind: "sparkle" },
  { x: 88, y: 86, size: 4, delay: 1.3, dur: 2.7, kind: "dot" },
];

function filterEntitiesByQuery(
  list: TrendEntity[],
  query: string
): TrendEntity[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return [];

  return list.filter((entity) => {
    if (entity.name.toLowerCase().includes(normalized)) return true;
    if (entity.kana.toLowerCase().includes(normalized)) return true;
    if (entity.aliases.some((a) => a.toLowerCase().includes(normalized))) {
      return true;
    }
    if (
      entity.snapshots.now.relatedKeywords.some((kw) =>
        kw.keyword.toLowerCase().includes(normalized)
      )
    ) {
      return true;
    }
    return false;
  });
}

export default function TrendClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const entityParam = searchParams.get("entity");
  const queryParam = searchParams.get("q");

  const [entities, setEntities] = useState<TrendEntity[]>(TREND_ENTITIES);
  const [customEntities, setCustomEntities] = useState<Record<string, TrendEntity>>({});
  const [dataSource, setDataSource] = useState<"loading" | "live" | "mock_fallback">("loading");
  const [liveUpdatedAt, setLiveUpdatedAt] = useState<string | null>(null);
  const [clientNow, setClientNow] = useState<string | null>(null);

  const [category, setCategory] = useState<TrendCategoryId>("all");
  const [timeSlotIdx, setTimeSlotIdx] = useState<number>(TIME_SLOTS.length - 1);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [searchFocused, setSearchFocused] = useState<boolean>(false);
  const [selectedEntityId, setSelectedEntityId] = useState<string | null>(
    entityParam
  );
  const [helpOpen, setHelpOpen] = useState<boolean>(false);

  // オンデマンド検索状態
  const [searchingLive, setSearchingLive] = useState<boolean>(false);
  const [searchingLabel, setSearchingLabel] = useState<string>("");
  const [searchError, setSearchError] = useState<string | null>(null);
  const [placeholderExamples, setPlaceholderExamples] = useState<string[]>([
    "Snow Man",
    "TWICE",
    "星街すいせい",
  ]);

  useEffect(() => {
    setPlaceholderExamples(pickRandomExamples(3));
    setClientNow(new Date().toISOString());
  }, []);

  const effectiveUpdatedAt = liveUpdatedAt ?? clientNow;
  const timeSlots = useMemo(
    () => buildTimeSlots(effectiveUpdatedAt),
    [effectiveUpdatedAt]
  );

  const currentSlot =
    timeSlots[timeSlotIdx] ?? timeSlots[timeSlots.length - 1];
  const timeSlot: TimeSlotId = currentSlot.id;

  // 1. 起動時に実データ（YouTube急上昇＋GoogleトレンドJP＋ニュースRSS）を非同期取得
  const loadLiveTrends = useCallback(async (forceRefresh = false) => {
    setDataSource("loading");
    try {
      const res = await fetch(
        forceRefresh ? "/api/trend/live?refresh=1" : "/api/trend/live",
        { cache: "no-store" }
      );
      if (!res.ok) throw new Error("fetch failed");
      const json = (await res.json()) as {
        entities?: TrendEntity[];
        source?: "live" | "mock_fallback";
        updatedAt?: string;
      };
      if (Array.isArray(json.entities) && json.entities.length > 0) {
        setEntities(json.entities);
        setDataSource(json.source === "live" ? "live" : "mock_fallback");
        setLiveUpdatedAt(json.updatedAt ?? null);
      } else {
        setDataSource("mock_fallback");
      }
    } catch {
      setDataSource("mock_fallback");
    }
  }, []);

  useEffect(() => {
    loadLiveTrends(false);
  }, [loadLiveTrends]);

  // 2. 任意ワードのリアルタイム解析（WEST. / TWICE 等なんでもOK）
  const runOnDemandSearch = useCallback(
    async (rawQuery: string) => {
      const cleaned = rawQuery.trim();
      if (!cleaned) return;

      setSearchFocused(false);
      setSearchError(null);
      setSearchingLive(true);
      setSearchingLabel(cleaned);

      try {
        const res = await fetch(
          `/api/trend/search?q=${encodeURIComponent(cleaned)}`,
          { cache: "no-store" }
        );
        const json = (await res.json()) as {
          entity?: TrendEntity;
          error?: string;
        };
        if (!res.ok || !json.entity) {
          throw new Error(json.error ?? "解析に失敗しました。");
        }

        const newEntity = json.entity;
        setCustomEntities((prev) => ({
          ...prev,
          [newEntity.id]: newEntity,
        }));
        setSelectedEntityId(newEntity.id);
        setSearchQuery("");
        router.push(`/trend?entity=${encodeURIComponent(newEntity.id)}`, {
          scroll: true,
        });
      } catch (err) {
        setSearchError(
          err instanceof Error
            ? err.message
            : "リアルタイム解析に失敗しました。"
        );
      } finally {
        setSearchingLive(false);
      }
    },
    [router]
  );

  // URLパラメータ同期
  useEffect(() => {
    setSelectedEntityId(entityParam);
  }, [entityParam]);

  // ?q=WEST. のような直リンク検索にも対応
  useEffect(() => {
    if (queryParam && !entityParam) {
      runOnDemandSearch(queryParam);
    }
  }, [queryParam, entityParam, runOnDemandSearch]);

  const goToTrendTop = () => {
    setSelectedEntityId(null);
    setSearchQuery("");
    setSearchFocused(false);
    setSearchError(null);
    router.push("/trend", { scroll: true });
  };

  // 全エンティティ（ライブ＋オンデマンド生成済み）
  const allKnownEntities = useMemo(() => {
    const map = new Map<string, TrendEntity>();
    for (const e of entities) map.set(e.id, e);
    for (const e of Object.values(customEntities)) map.set(e.id, e);
    return Array.from(map.values());
  }, [entities, customEntities]);

  const selectedEntity = useMemo(() => {
    if (!selectedEntityId) return null;
    return (
      customEntities[selectedEntityId] ??
      entities.find((e) => e.id === selectedEntityId) ??
      TREND_ENTITIES.find((e) => e.id === selectedEntityId) ??
      null
    );
  }, [selectedEntityId, customEntities, entities]);

  const filteredEntities = useMemo(() => {
    const byCat =
      category === "all"
        ? entities
        : entities.filter((e) => e.category === category);
    return [...byCat].sort(
      (a, b) => b.snapshots[timeSlot].score - a.snapshots[timeSlot].score
    );
  }, [entities, category, timeSlot]);

  // 下部トレンド一覧：常に3列グリッドで過不足なく揃うようにPRカードを混在させる
  const listCards = useMemo<ListCardNode[]>(() => {
    const totalEntities = filteredEntities.length;
    if (totalEntities === 0) return [];

    const rem = totalEntities % 3;
    let prCount = rem === 0 ? (totalEntities >= 6 ? 3 : 0) : 3 - rem;
    prCount = Math.min(prCount, TREND_PR_ITEMS.length);

    if (prCount === 0) {
      return filteredEntities.map((entity, idx) => ({
        kind: "trend" as const,
        entity,
        rank: idx + 1,
      }));
    }

    const cards: ListCardNode[] = [];
    const step = Math.max(2, Math.floor(totalEntities / prCount));
    let prIdx = 0;

    filteredEntities.forEach((entity, idx) => {
      cards.push({ kind: "trend", entity, rank: idx + 1 });
      if ((idx + 1) % step === 0 && prIdx < prCount) {
        cards.push({ kind: "pr", pr: TREND_PR_ITEMS[prIdx] });
        prIdx += 1;
      }
    });

    while (prIdx < prCount) {
      cards.push({ kind: "pr", pr: TREND_PR_ITEMS[prIdx] });
      prIdx += 1;
    }

    return cards;
  }, [filteredEntities]);

  const searchSuggestions = useMemo(
    () => filterEntitiesByQuery(allKnownEntities, searchQuery).slice(0, 5),
    [allKnownEntities, searchQuery]
  );

  const handleSelectEntity = (entity: TrendEntity) => {
    setSelectedEntityId(entity.id);
    setSearchQuery("");
    setSearchFocused(false);
    setSearchError(null);
    router.push(`/trend?entity=${encodeURIComponent(entity.id)}`, {
      scroll: true,
    });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = searchQuery.trim();
    if (!cleaned) return;
    // 完全一致があればすぐ開く、それ以外はリアルタイム解析を実行
    const exact = allKnownEntities.find(
      (ent) => ent.name.toLowerCase() === cleaned.toLowerCase()
    );
    if (exact) {
      handleSelectEntity(exact);
    } else {
      runOnDemandSearch(cleaned);
    }
  };

  const formattedUpdatedTime = useMemo(() => {
    if (!liveUpdatedAt) return null;
    try {
      const d = new Date(liveUpdatedAt);
      if (Number.isNaN(d.getTime())) return null;
      return new Intl.DateTimeFormat("ja-JP", {
        timeZone: "Asia/Tokyo",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      }).format(d);
    } catch {
      return null;
    }
  }, [liveUpdatedAt]);

  return (
    <main className="lab-main tr-main tr-pop-theme">
      {/* タイトル〜検索〜タイムマシン〜ストリームを一体のフルワイド・シームレス領域に */}
      <section className="tr-hero-unified">
        {/* 背景に輝く星々レイヤー */}
        <div className="tr-starfield" aria-hidden="true">
          {HERO_STARS.map((star, idx) => (
            <span
              key={idx}
              className={`tr-star tr-star--${star.kind}`}
              style={{
                left: `${star.x}%`,
                top: `${star.y}%`,
                fontSize: star.kind === "sparkle" ? `${star.size}px` : undefined,
                width: star.kind === "dot" ? `${star.size}px` : undefined,
                height: star.kind === "dot" ? `${star.size}px` : undefined,
                animationDelay: `${star.delay}s`,
                animationDuration: `${star.dur}s`,
              }}
            >
              {star.kind === "sparkle" ? "✦" : null}
            </span>
          ))}
        </div>

        <div className="tr-hero-unified__inner">
          {/* パンくず + LIVEステータス + ヘルプボタン */}
          <div className="tr-top-utility">
            <nav className="lab-breadcrumb" aria-label="パンくずリスト">
              <Link href="/">NSproduce Lab</Link>
              {" / "}
              {selectedEntity ? (
                <>
                  <button
                    type="button"
                    className="tr-breadcrumb-link"
                    onClick={goToTrendTop}
                  >
                    オシトレ・クロニクル
                  </button>
                  {" / "}
                  <span>{selectedEntity.name}</span>
                </>
              ) : (
                <span>オシトレ・クロニクル</span>
              )}
            </nav>

            <div className="tr-top-utility__right">
              <span
                className={`tr-status-pill ${
                  dataSource === "live"
                    ? "is-live"
                    : dataSource === "loading"
                    ? "is-loading"
                    : "is-demo"
                }`}
              >
                {dataSource === "live"
                  ? `● LIVE${formattedUpdatedTime ? ` ${formattedUpdatedTime}` : ""}`
                  : dataSource === "loading"
                  ? "◌ LIVE取得中…"
                  : "DEMO"}
              </span>
              <TrendShareButtons
                variant="hero"
                shareUrl={
                  selectedEntity
                    ? `https://lab.nsproduce.com/trend?q=${encodeURIComponent(
                        selectedEntity.name
                      )}`
                    : "https://lab.nsproduce.com/trend"
                }
                shareText={
                  selectedEntity
                    ? `「${selectedEntity.name}」の最新トレンドをチェック！🔥 #${
                        selectedEntity.snapshots[timeSlot].relatedKeywords[0]
                          ?.keyword ?? "推し活"
                      }｜オシトレ・クロニクル`
                    : "今だれが・なんでアツい？芸能・推し活トレンドを視覚化！✨｜オシトレ・クロニクル #推し活"
                }
              />
              <button
                type="button"
                className="tr-help-trigger"
                onClick={() => setHelpOpen(true)}
                aria-label="使い方・ヘルプを開く"
              >
                <span>?</span> ヘルプ
              </button>
            </div>
          </div>

          {/* おしゃれな雑誌風タイトル画像 */}
          <header className="tr-masthead">
            <button
              type="button"
              className="tr-masthead__img-btn"
              onClick={goToTrendTop}
              aria-label="オシトレ・クロニクル トップへ"
            >
              <img
                src="/images/trend/oshitore-title-neon.png"
                alt="オシトレ・クロニクル"
                className="tr-masthead__img"
                fetchPriority="high"
                decoding="async"
              />
            </button>
          </header>

          {/* シームレス検索＆タイムマシン操作帯 */}
          <div className="tr-hero-controls">
            <form className="tr-search-wrap" onSubmit={handleSearchSubmit}>
              <div className="tr-search-box">
                <span className="tr-search-icon" aria-hidden="true">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="11" cy="11" r="8" />
                    <path d="m21 21-4.3-4.3" />
                  </svg>
                </span>
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchError(null);
                  }}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                  placeholder={`どんな推しでも検索OK（例：${placeholderExamples.join(" / ")}）`}
                  className="tr-search-input"
                  aria-label="推し・芸能トレンド検索"
                  disabled={searchingLive}
                />
                {searchQuery && !searchingLive && (
                  <button
                    type="button"
                    className="tr-search-clear"
                    onClick={() => setSearchQuery("")}
                    aria-label="検索をクリア"
                  >
                    ×
                  </button>
                )}
                <button
                  type="submit"
                  className="tr-search-submit"
                  disabled={!searchQuery.trim() || searchingLive}
                >
                  {searchingLive ? "解析中…" : "検索"}
                </button>
              </div>

              {searchFocused && searchQuery.trim() !== "" && !searchingLive && (
                <div className="tr-search-dropdown" role="listbox">
                  {searchSuggestions.map((ent) => {
                    const s = ent.snapshots[timeSlot];
                    const c = CONTEXT_META[s.primaryContext];
                    const isCurrent = ent.id === selectedEntityId;
                    return (
                      <button
                        key={ent.id}
                        type="button"
                        className={`tr-search-item ${isCurrent ? "is-current" : ""}`}
                        onMouseDown={() => handleSelectEntity(ent)}
                      >
                        <span
                          className="tr-search-item__avatar"
                          style={{
                            background: `linear-gradient(135deg, ${ent.gradient[0]}, ${ent.gradient[1]})`,
                          }}
                        >
                          {ent.monogram}
                        </span>
                        <span className="tr-search-item__info">
                          <strong>
                            {ent.name}
                            {isCurrent && (
                              <span className="tr-search-current-badge">表示中</span>
                            )}
                          </strong>
                          <small>
                            #{s.relatedKeywords[0]?.keyword} ·{" "}
                            {ent.aliases.slice(0, 3).join(" / ")}
                          </small>
                        </span>
                        <span
                          className="tr-search-item__score"
                          style={{ color: c.color }}
                        >
                          {s.score}pt
                        </span>
                      </button>
                    );
                  })}

                  {/* 任意のアーティストをリアルタイム解析するボタン */}
                  <button
                    type="button"
                    className="tr-search-ondemand"
                    onMouseDown={() => runOnDemandSearch(searchQuery)}
                  >
                    <span className="tr-search-ondemand__icon">✨</span>
                    <span className="tr-search-ondemand__text">
                      <strong>「{searchQuery.trim()}」をリアルタイム解析</strong>
                      <small>YouTube・最新ニュースからクロニクルを即作成</small>
                    </span>
                    <span className="tr-search-ondemand__go">解析 →</span>
                  </button>
                </div>
              )}
            </form>

            {searchingLive && (
              <div className="tr-live-loader" role="status">
                <span className="tr-live-spinner" aria-hidden="true" />
                <span>
                  「<strong>{searchingLabel}</strong>」のYouTube動画・最新ニュースをリアルタイム解析中…
                </span>
              </div>
            )}

            {searchError && (
              <div className="tr-live-error" role="alert">
                {searchError}
              </div>
            )}

            <div className="tr-timemachine" aria-label="タイムマシン">
              <div className="tr-timemachine__head">
                <div className="tr-timemachine__title">
                  <span className="tr-tm-icon" aria-hidden="true">⏱</span>
                  <strong>{currentSlot.label}</strong>
                  {currentSlot.dateLabel && (
                    <span className="tr-tm-date">{currentSlot.dateLabel}</span>
                  )}
                </div>
                <div className="tr-tm-pills" role="tablist" aria-label="時点プリセット">
                  {timeSlots.map((slot, idx) => (
                    <button
                      key={slot.id}
                      type="button"
                      role="tab"
                      aria-selected={idx === timeSlotIdx}
                      className={`tr-tm-pill ${idx === timeSlotIdx ? "is-active" : ""}`}
                      onClick={() => setTimeSlotIdx(idx)}
                    >
                      {slot.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="tr-tm-slider-wrap">
                <input
                  type="range"
                  min={0}
                  max={TIME_SLOTS.length - 1}
                  step={1}
                  value={timeSlotIdx}
                  onChange={(e) => setTimeSlotIdx(Number(e.target.value))}
                  className="tr-tm-slider"
                  aria-label="トレンド時点スライダー"
                />
              </div>
            </div>
          </div>
        </div>

        {/* トップ時はそのまま同じネオン星空空間にフルワイド見出しストリームをシームレス接続 */}
        {!selectedEntity && (
          <TrendStreamStage
            entities={entities}
            timeSlot={timeSlot}
            selectedId={selectedEntityId}
            onSelect={handleSelectEntity}
          />
        )}
      </section>

      <div className="lab-container tr-container tr-lower-section">
        {/* 詳細クロニクルビュー or 下部トレンド一覧 */}
        {selectedEntity ? (
          <ChronicleView
            key={selectedEntity.id}
            entity={selectedEntity}
            allEntities={allKnownEntities}
            timeSlot={timeSlot}
            liveUpdatedAt={effectiveUpdatedAt}
            onSelectEntity={handleSelectEntity}
            onBack={goToTrendTop}
          />
        ) : (
          <div className="tr-workspace">
            {/* 下部トレンド一覧（雰囲気画像＋ファッション/グッズPRカード混在） */}
            <section className="tr-list-section" aria-label="トレンド一覧">
              <div className="tr-list-head">
                <h2 className="tr-panel__title">
                  TREND LIST · {TREND_CATEGORIES.find((c) => c.id === category)?.label}
                </h2>
              </div>

              <div className="tr-cat-tabs" role="tablist" aria-label="カテゴリ切り替え">
                {TREND_CATEGORIES.map((cat) => {
                  const isActive = category === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      className={`tr-cat-tab ${isActive ? "is-active" : ""}`}
                      style={
                        isActive
                          ? {
                              borderColor: cat.accent,
                              background: `${cat.accent}24`,
                            }
                          : undefined
                      }
                      onClick={() => setCategory(cat.id)}
                    >
                      <span
                        className="tr-cat-tab__dot"
                        style={{ background: cat.accent }}
                      />
                      {cat.label}
                    </button>
                  );
                })}
              </div>

              <div className="tr-card-grid">
                {listCards.map((card) => {
                  if (card.kind === "pr") {
                    const { pr } = card;
                    return (
                      <a
                        key={`list-pr-${pr.id}`}
                        href={buildAmazonAffiliateUrl(pr.amazonQuery)}
                        target="_blank"
                        rel="noopener noreferrer sponsored"
                        className="tr-rank-card tr-rank-card--pr"
                      >
                        <div className="tr-rank-card__cover">
                          <img
                            src={pr.imageUrl}
                            alt={pr.highlight}
                            className="tr-rank-card__img"
                            loading="lazy"
                          />
                          <span className="tr-rank-card__badge tr-rank-card__badge--pr">
                            PR
                          </span>
                          <span className="tr-rank-card__cat-tag">
                            {pr.tag}
                          </span>
                        </div>

                        <div className="tr-rank-card__body">
                          <div className="tr-rank-card__head">
                            <strong>{pr.highlight}</strong>
                            <span className="tr-pr-link-tag">Amazon ↗</span>
                          </div>
                          <p className="tr-rank-card__summary">{pr.desc}</p>
                        </div>
                      </a>
                    );
                  }

                  const { entity, rank } = card;
                  const snap = entity.snapshots[timeSlot];
                  const ctx = CONTEXT_META[snap.primaryContext];
                  const coverUrl = CATEGORY_COVER_IMAGES[entity.category];

                  return (
                    <button
                      key={entity.id}
                      type="button"
                      className="tr-rank-card"
                      onClick={() => handleSelectEntity(entity)}
                    >
                      <div className="tr-rank-card__cover">
                        <img
                          src={coverUrl}
                          alt=""
                          className="tr-rank-card__img"
                          loading="lazy"
                        />
                        <span className="tr-rank-card__badge">
                          {rank === 1 ? "👑 #1" : `#${rank}`}
                        </span>
                        <span
                          className="tr-rank-card__cat-tag"
                          style={{ background: ctx.color }}
                        >
                          {ctx.label}
                        </span>
                        <span className="tr-rank-card__score-pill">
                          {snap.score}pt{" "}
                          <em
                            className={snap.delta >= 0 ? "is-up" : "is-down"}
                          >
                            {snap.delta >= 0 ? `+${snap.delta}` : snap.delta}
                          </em>
                        </span>
                      </div>

                      <div className="tr-rank-card__body">
                        <div className="tr-rank-card__head">
                          <strong>{entity.name}</strong>
                        </div>
                        <p className="tr-rank-card__summary">
                          {snap.hotSummary}
                        </p>
                        <div className="tr-rank-card__kws">
                          {snap.relatedKeywords.slice(0, 3).map((kw) => (
                            <span key={kw.keyword} className="tr-kw-chip">
                              #{kw.keyword}
                            </span>
                          ))}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        )}
      </div>

      {/* ヘルプモーダル */}
      {helpOpen && (
        <div
          className="tr-help-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="オシトレ・クロニクルの使い方"
          onClick={() => setHelpOpen(false)}
        >
          <div
            className="tr-help-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="tr-help-modal__head">
              <h3>オシトレ・クロニクル ヘルプ</h3>
              <button
                type="button"
                className="tr-help-close"
                onClick={() => setHelpOpen(false)}
                aria-label="閉じる"
              >
                ×
              </button>
            </div>
            <div className="tr-help-modal__body">
              <div className="tr-help-item">
                <strong>✨ このサービスについて</strong>
                <p>
                  YouTube急上昇・GoogleトレンドJP・エンタメニュースRSSから「今だれが・なんでアツいか」をリアルタイム収集＆AI解析し、関連ワードや過去の変遷（クロニクル）を可視化するWebアプリです。
                </p>
              </div>
              <div className="tr-help-item">
                <strong>🔍 どんな推しでもリアルタイム検索</strong>
                <p>
                  トップに載っていないグループ・アーティスト（例：WEST.、TWICE、インディーズなど）でも、検索バーに入力して「検索」を押すだけでYouTube動画と最新ニュースからその場でクロニクルを生成します。
                </p>
              </div>
              <div className="tr-help-item">
                <strong>📰 見出しストリーム＆「？？？」クイズ</strong>
                <p>
                  「3D見出し」と「無限横スクロール」を切り替え可能。右上の「停止」ボタンで動きを止めることもでき、クリックで「？？？」の正体（関連ワード・媒体別ヒートマップ・関連YouTube動画）を確認できます。
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
