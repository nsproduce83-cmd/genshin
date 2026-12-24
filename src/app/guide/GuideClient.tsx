"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { GAME_PRESETS, GAME_PRESET_LIST } from "@/lib/guide/presets";
import type { FreshnessFilter } from "@/lib/guide/youtube";
import type {
  GamePresetId,
  SynthesizedGuide,
  VideoAnalysisResult,
  YouTubeCandidate,
} from "@/lib/guide/types";
import {
  GENSHIN_AFFILIATE_ITEMS,
  type AffiliateItem,
} from "@/libs/genshin/affiliates";
import GuidePrBanner, {
  GuideLoadingPrCarousel,
  GuideNativePrCard,
  pickAffiliateItemsForGame,
} from "./GuidePrBanner";
import {
  AwardIcon,
  CheckIcon,
  ClockIcon,
  CopyIcon,
  ExternalLinkIcon,
  FlameIcon,
  ListOrderedIcon,
  PlayIcon,
  SearchIcon,
  ShareIcon,
  SparklesIcon,
  StarIcon,
  TableIcon,
  XIcon,
} from "./GuideIcons";
import "./guide.css";

interface ActivePlayerState {
  videoId: string;
  channelTitle: string;
  videoTitle: string;
  timeSeconds: number;
  timeLabel: string;
  topic?: string;
}

type VideoProgressStatus = "pending" | "analyzing" | "done" | "error";

interface VideoProgressItem {
  candidate: YouTubeCandidate;
  status: VideoProgressStatus;
  mode?: "video" | "metadata_fallback";
}

function formatNumber(n: number): string {
  if (n >= 10000) {
    return `${(n / 10000).toFixed(1)}万`;
  }
  return n.toLocaleString("ja-JP");
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, "0")}/${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

export default function GuideClient() {
  const [gameId, setGameId] = useState<GamePresetId>("genshin");
  const [query, setQuery] = useState("");
  const [freshness, setFreshness] = useState<FreshnessFilter>("1y");
  const [maxVideos, setMaxVideos] = useState<number>(3);

  const [isLoading, setIsLoading] = useState(false);
  const [phaseMessage, setPhaseMessage] = useState("");
  const [progressItems, setProgressItems] = useState<VideoProgressItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [guide, setGuide] = useState<SynthesizedGuide | null>(null);

  const [selectedCategory, setSelectedCategory] = useState<string>("すべて");
  const [detailTab, setDetailTab] = useState<"compare" | "summary" | "steps">("compare");
  const [activePlayer, setActivePlayer] = useState<ActivePlayerState | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [trendsByGame, setTrendsByGame] = useState<
    Partial<Record<GamePresetId, { queries: string[]; isLive: boolean }>>
  >({});
  const [inlinePrItems, setInlinePrItems] = useState<[AffiliateItem, AffiliateItem]>(() => [
    GENSHIN_AFFILIATE_ITEMS[0],
    GENSHIN_AFFILIATE_ITEMS[1] ?? GENSHIN_AFFILIATE_ITEMS[0],
  ]);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const initialQueryLoadedRef = useRef(false);

  useEffect(() => {
    const picked = pickAffiliateItemsForGame(guide?.gameId ?? gameId, 2);
    if (picked.length >= 2) {
      setInlinePrItems([picked[0], picked[1]]);
    }
  }, [guide?.generatedAt, guide?.gameId, gameId]);

  const preset = GAME_PRESETS[gameId];

  useEffect(() => {
    if (trendsByGame[gameId]) return;
    let cancelled = false;
    fetch(`/api/guide/trends?gameId=${gameId}`)
      .then((res) => res.json())
      .then((data: { queries?: string[]; source?: string }) => {
        if (cancelled) return;
        if (Array.isArray(data.queries) && data.queries.length > 0) {
          setTrendsByGame((prev) => ({
            ...prev,
            [gameId]: {
              queries: data.queries!,
              isLive: data.source === "youtube_suggest",
            },
          }));
        }
      })
      .catch(() => {
        // フォールバックは preset.sampleQueries をそのまま使う
      });
    return () => {
      cancelled = true;
    };
  }, [gameId, trendsByGame]);

  const currentTrends = trendsByGame[gameId];
  const sampleQueries = currentTrends?.queries ?? preset.sampleQueries;

  const openTimestamp = (params: ActivePlayerState) => {
    setActivePlayer(params);
  };

  const runSearch = async (targetQuery: string, targetGameId: GamePresetId = gameId) => {
    const trimmed = targetQuery.trim();
    if (!trimmed) {
      setError("調べたいキャラ名・ボス名・テーマを入力してください。");
      return;
    }

    setIsLoading(true);
    setError(null);
    setGuide(null);
    setActivePlayer(null);
    setSelectedCategory("すべて");
    setDetailTab("compare");
    setProgressItems([]);
    setPhaseMessage("攻略動画を検索中...");

    try {
      // Step 1: YouTube 検索＆定量スコアリング
      const searchRes = await fetch("/api/guide/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gameId: targetGameId,
          query: trimmed,
          freshness,
          maxVideos,
        }),
      });
      const searchJson = (await searchRes.json()) as {
        candidates?: YouTubeCandidate[];
        cachedGuide?: SynthesizedGuide;
        error?: string;
        debug?: string;
      };

      if (!searchRes.ok || searchJson.error) {
        if (searchJson.debug) console.error("[guide/search debug]", searchJson.debug);
        throw new Error(
          searchJson.error ?? "解析中にエラーが起きました。時間をおいて再度お試しください。"
        );
      }

      // キャッシュヒット時は即表示（YouTube / Gemini API 消費ゼロ）
      if (searchJson.cachedGuide) {
        setGuide(searchJson.cachedGuide);
        if (typeof window !== "undefined") {
          const shareUrl = `/guide?game=${encodeURIComponent(targetGameId)}&q=${encodeURIComponent(trimmed)}`;
          window.history.replaceState(null, "", shareUrl);
        }
        return;
      }

      const candidates = searchJson.candidates ?? [];
      if (candidates.length === 0) {
        throw new Error(
          "該当するゲーム攻略動画が見つかりませんでした。ゲーム名やキャラ名・ボス名などを入力し、期間を「全期間」にしてお試しください。（※ゲーム以外の動画は対象外です）"
        );
      }

      setProgressItems(
        candidates.map((candidate) => ({
          candidate,
          status: "analyzing",
        }))
      );
      setPhaseMessage("攻略動画を解析中...");

      // Step 2: 同時接続を最大2本に抑えて安定解析（503/429バースト回避）
      const analyses: VideoAnalysisResult[] = [];
      let nextIdx = 0;
      const worker = async (workerOffset: number) => {
        if (workerOffset > 0) {
          await new Promise((r) => setTimeout(r, workerOffset * 500));
        }
        while (nextIdx < candidates.length) {
          const current = candidates[nextIdx++];
          try {
            const res = await fetch("/api/guide/analyze-video", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                gameId: targetGameId,
                query: trimmed,
                candidate: current,
              }),
            });
            const json = (await res.json()) as {
              analysis?: VideoAnalysisResult;
              error?: string;
              debug?: string;
            };
            if (!res.ok || !json.analysis) {
              if (json.debug) console.error("[guide/analyze debug]", json.debug);
              throw new Error(json.error ?? "解析中にエラーが起きました。");
            }
            analyses.push(json.analysis);
            setProgressItems((prev) =>
              prev.map((item) =>
                item.candidate.videoId === current.videoId
                  ? { ...item, status: "done", mode: json.analysis?.analysisMode }
                  : item
              )
            );
          } catch {
            setProgressItems((prev) =>
              prev.map((item) =>
                item.candidate.videoId === current.videoId
                  ? { ...item, status: "error" }
                  : item
              )
            );
          }
        }
      };

      await Promise.all([worker(0), worker(1)]);

      if (analyses.length === 0) {
        throw new Error("解析中にエラーが起きました。少し時間をおいて再度お試しください。");
      }

      // Step 3: 横断統合レポート生成
      setPhaseMessage("攻略まとめを作成中...");
      const synthRes = await fetch("/api/guide/synthesize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gameId: targetGameId,
          query: trimmed,
          freshness,
          maxVideos,
          candidates,
          analyses,
        }),
      });
      const synthJson = (await synthRes.json()) as {
        guide?: SynthesizedGuide;
        error?: string;
        debug?: string;
      };

      if (!synthRes.ok || !synthJson.guide) {
        if (synthJson.debug) console.error("[guide/synthesize debug]", synthJson.debug);
        throw new Error(
          synthJson.error ?? "解析中にエラーが起きました。時間をおいて再度お試しください。"
        );
      }

      setGuide(synthJson.guide);
      if (typeof window !== "undefined") {
        const shareUrl = `/guide?game=${encodeURIComponent(targetGameId)}&q=${encodeURIComponent(trimmed)}`;
        window.history.replaceState(null, "", shareUrl);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      const isRawJson = msg.trim().startsWith("{") || msg.includes("\"error\"");
      setError(
        !msg || isRawJson
          ? "解析中にエラーが起きました。少し時間をおいて再度お試しください。"
          : msg
      );
    } finally {
      setIsLoading(false);
      setPhaseMessage("");
    }
  };

  // シェアURL（?game=...&q=...）で開かれた場合は自動で読み込み（キャッシュがあれば即表示）
  useEffect(() => {
    if (initialQueryLoadedRef.current || typeof window === "undefined") return;
    initialQueryLoadedRef.current = true;
    const params = new URLSearchParams(window.location.search);
    const qParam = params.get("q")?.trim();
    const gParam = params.get("game") as GamePresetId | null;
    const validGame: GamePresetId =
      gParam && gParam in GAME_PRESETS ? gParam : "genshin";
    if (qParam) {
      setGameId(validGame);
      setQuery(qParam);
      void runSearch(qParam, validGame);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const buildSharePayload = () => {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "https://lab.nsproduce.com";
    if (guide) {
      const url = `${origin}/guide?game=${encodeURIComponent(guide.gameId)}&q=${encodeURIComponent(guide.query)}`;
      const text = `${guide.gameName}「${guide.query}」の人気攻略動画${guide.videoRankings.length}本を横断まとめ＆比較！ #NSproduceLab`;
      return { url, text };
    }
    return {
      url: `${origin}/guide`,
      text: "原神・スタレ・ZZZ・モンハン等のYouTube攻略動画を横断比較＆タイムスタンプ再生できる無料ツール #NSproduceLab",
    };
  };

  const handleCopyShareUrl = async () => {
    const { url } = buildSharePayload();
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2200);
    } catch {
      // clipboard非対応環境は無視
    }
  };

  const sharePayload = buildSharePayload();
  const xShareHref = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
    sharePayload.text
  )}&url=${encodeURIComponent(sharePayload.url)}`;
  const lineShareHref = `https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(
    sharePayload.url
  )}`;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runSearch(query, gameId);
  };

  const categories = guide
    ? ["すべて", ...guide.topicIndex.map((g) => g.category)]
    : [];

  const visibleTopicItems = guide
    ? selectedCategory === "すべて"
      ? guide.topicIndex.flatMap((g) =>
          g.items.map((item) => ({ ...item, category: g.category }))
        )
      : (
          guide.topicIndex.find((g) => g.category === selectedCategory)?.items ?? []
        ).map((item) => ({ ...item, category: selectedCategory }))
    : [];

  const effectivePrFirst: AffiliateItem =
    guide?.contextualPrItems?.[0] ?? inlinePrItems[0];
  const effectivePrSecond: AffiliateItem =
    guide?.contextualPrItems?.[1] ?? inlinePrItems[1];

  return (
    <main
      className="guide-page guide-theme"
      style={{ "--guide-accent": preset.accentColor } as CSSProperties}
    >
      <div className="guide-container">
        <header className="guide-hero">
          <div className="guide-hero__top-row">
            <span className="guide-hero__eyebrow">AI YOUTUBE GUIDE AGGREGATOR</span>
            <div className="guide-share-bar" aria-label="このツールをシェア">
              <a
                href={xShareHref}
                target="_blank"
                rel="noopener noreferrer"
                className="guide-share-btn is-x"
              >
                <ShareIcon size={13} />
                <span>Xでシェア</span>
              </a>
              <a
                href={lineShareHref}
                target="_blank"
                rel="noopener noreferrer"
                className="guide-share-btn is-line"
              >
                <span>LINE</span>
              </a>
              <button
                type="button"
                className="guide-share-btn"
                onClick={handleCopyShareUrl}
              >
                {copiedUrl ? <CheckIcon size={13} /> : <CopyIcon size={13} />}
                <span>{copiedUrl ? "コピー済" : "URLコピー"}</span>
              </button>
            </div>
          </div>
          <h1 className="guide-hero__title">攻略動画 横断まとめ＆比較ガイド</h1>
          <p className="guide-hero__lead">
            ゲーム名とキーワードを入れるだけで人気攻略動画を自動収集し、複数投稿者の解説を横断比較。気になるポイントはタイムスタンプから公式プレイヤーで即再生できます。
          </p>
        </header>

        {/* 検索＆ゲームプリセットパネル */}
        <section className="guide-search-card" aria-label="攻略検索">
          <div className="guide-presets" role="tablist" aria-label="ゲーム選択">
            {GAME_PRESET_LIST.map((p) => (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={gameId === p.id}
                className={`guide-preset-btn ${gameId === p.id ? "is-active" : ""}`}
                style={{ "--preset-color": p.accentColor } as CSSProperties}
                onClick={() => setGameId(p.id)}
              >
                <span className="guide-preset-dot" />
                {p.shortName}
              </button>
            ))}
          </div>

          <div className="guide-preset-desc">
            <span>{preset.description}</span>
            {preset.labLink && (
              <Link href={preset.labLink.href} className="guide-lab-link">
                {preset.labLink.label} →
              </Link>
            )}
          </div>

          <form className="guide-form" onSubmit={handleSubmit}>
            {/* 1段目：キーワード入力＋旬の検索見本 */}
            <div className="guide-form__row">
              <div className="guide-form__label-row">
                <label htmlFor="guide-query-input" className="guide-form__label">
                  {gameId === "general" ? (
                    <>調べたいゲーム名＋攻略キーワード</>
                  ) : (
                    <>
                      今は <span className="guide-active-game-pill">{preset.name}</span> の攻略を検索中
                    </>
                  )}
                </label>
                <span className="guide-game-only-note">ゲーム攻略動画専用</span>
              </div>

              <div className="guide-input-group">
                <span className="guide-input-prefix" aria-hidden="true">
                  {gameId === "general" ? "ゲーム" : preset.shortName}
                </span>
                <input
                  id="guide-query-input"
                  ref={inputRef}
                  type="text"
                  className="guide-form__input guide-form__input--with-prefix"
                  placeholder={
                    gameId === "general"
                      ? "例：エルデンリング メスメル 攻略（ゲーム名を含めて入力）"
                      : `例：${preset.sampleQueries[0]}`
                  }
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  disabled={isLoading}
                />
              </div>
              <div className="guide-samples">
                <span className="guide-samples__label">
                  {currentTrends?.isLive ? (
                    <>
                      <FlameIcon size={14} className="guide-inline-icon" />
                      <span>旬の検索（押すと入力欄に入ります）：</span>
                    </>
                  ) : (
                    <span>入力例（押すと入力欄に入ります）：</span>
                  )}
                </span>
                {sampleQueries.map((sq) => (
                  <button
                    key={sq}
                    type="button"
                    className={`guide-sample-chip ${query === sq ? "is-selected" : ""}`}
                    disabled={isLoading}
                    onClick={() => {
                      setQuery(sq);
                      inputRef.current?.focus();
                    }}
                  >
                    {sq}
                  </button>
                ))}
              </div>
            </div>

            {/* 2段目：検索条件 */}
            <div className="guide-form__row guide-form__conditions">
              <div className="guide-form__field">
                <label htmlFor="guide-freshness-select" className="guide-form__label">
                  動画の投稿期間
                </label>
                <select
                  id="guide-freshness-select"
                  className="guide-form__select"
                  value={freshness}
                  onChange={(e) => setFreshness(e.target.value as FreshnessFilter)}
                  disabled={isLoading}
                >
                  <option value="all">全期間</option>
                  <option value="1y">1年以内</option>
                  <option value="6m">半年以内</option>
                  <option value="3m">3ヶ月以内</option>
                  <option value="1m">1ヶ月以内</option>
                </select>
              </div>

              <div className="guide-form__field">
                <label htmlFor="guide-count-select" className="guide-form__label">
                  横断する動画本数
                </label>
                <select
                  id="guide-count-select"
                  className="guide-form__select"
                  value={maxVideos}
                  onChange={(e) => setMaxVideos(Number(e.target.value))}
                  disabled={isLoading}
                >
                  <option value={3}>3本を横断（速め）</option>
                  <option value={4}>4本を横断（標準）</option>
                  <option value={5}>5本を横断（じっくり比較）</option>
                </select>
              </div>
            </div>

            {/* 3段目：解析実行ボタン */}
            <div className="guide-form__actions">
              <button
                type="submit"
                className="guide-form__submit"
                disabled={isLoading || !query.trim()}
              >
                <SearchIcon size={17} />
                <span>
                  {isLoading
                    ? "解析中..."
                    : gameId === "general"
                    ? "ゲームの攻略動画を横断解説"
                    : `「${preset.shortName}」の攻略動画を横断解説`}
                </span>
              </button>
            </div>
          </form>
        </section>

        <GuidePrBanner gameId={gameId} />

        {error && <div className="guide-error">{error}</div>}

        {/* 解析中オーバーレイモーダル（画面中央＋背景ぼかし） */}
        {isLoading && (
          <div
            className="guide-loading-overlay"
            role="dialog"
            aria-modal="true"
            aria-live="polite"
            aria-label="攻略動画を解析中"
          >
            <div className="guide-loading-modal">
              <div className="guide-loading-modal__top">
                <div className="guide-spinner guide-spinner--lg" />
                <div>
                  <p className="guide-loading-modal__title">{phaseMessage || "解析中..."}</p>
                  <p className="guide-loading-modal__sub">
                    {progressItems.length > 0
                      ? `${progressItems.filter((i) => i.status === "done").length} / ${progressItems.length} 本 完了`
                      : "しばらくお待ちください"}
                  </p>
                </div>
              </div>

              {progressItems.length > 0 && (
                <>
                  <div className="guide-loading-bar" aria-hidden="true">
                    <div
                      className="guide-loading-bar__fill"
                      style={{
                        width: `${Math.max(
                          12,
                          Math.round(
                            (progressItems.filter((i) => i.status !== "analyzing").length /
                              progressItems.length) *
                              100
                          )
                        )}%`,
                      }}
                    />
                  </div>
                  <div className="guide-loading-list">
                    {progressItems.map((item) => (
                      <div key={item.candidate.videoId} className="guide-progress__item">
                        <img
                          src={item.candidate.thumbnailUrl}
                          alt=""
                          className="guide-progress__thumb"
                        />
                        <div className="guide-progress__meta">
                          <div className="guide-progress__vtitle">
                            {item.candidate.channelTitle}
                          </div>
                          <div
                            className={`guide-progress__status ${
                              item.status === "done"
                                ? "is-done"
                                : item.status === "error"
                                ? "is-error"
                                : ""
                            }`}
                          >
                            {item.status === "analyzing" && "解析中..."}
                            {item.status === "done" && (
                              <span className="guide-inline-flex">
                                <CheckIcon size={13} />
                                <span>完了</span>
                              </span>
                            )}
                            {item.status === "error" && (
                              <span className="guide-inline-flex">
                                <XIcon size={13} />
                                <span>スキップ</span>
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}

              <GuideLoadingPrCarousel gameId={gameId} />
            </div>
          </div>
        )}

        {/* タイムスタンプ埋め込みプレイヤー（クリック時に展開） */}
        {activePlayer && (
          <section className="guide-player-dock" aria-label="タイムスタンプ再生プレイヤー">
            <div className="guide-player-dock__top">
              <div className="guide-player-dock__info">
                <div className="guide-player-dock__badge">
                  <PlayIcon size={13} />
                  <span>
                    {activePlayer.timeLabel} から再生中 ／ {activePlayer.channelTitle}
                    {activePlayer.topic ? `「${activePlayer.topic}」` : ""}
                  </span>
                </div>
                <p className="guide-player-dock__title">{activePlayer.videoTitle}</p>
              </div>
              <div className="guide-player-dock__actions">
                <a
                  href={`https://www.youtube.com/watch?v=${activePlayer.videoId}&t=${activePlayer.timeSeconds}s`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="guide-player-dock__ext"
                >
                  <span>YouTubeで見る</span>
                  <ExternalLinkIcon size={12} />
                </a>
                <button
                  type="button"
                  className="guide-player-dock__close"
                  onClick={() => setActivePlayer(null)}
                >
                  閉じる
                </button>
              </div>
            </div>
            <div className="guide-player-dock__frame-wrap">
              <iframe
                key={`${activePlayer.videoId}-${activePlayer.timeSeconds}`}
                src={`https://www.youtube.com/embed/${activePlayer.videoId}?start=${activePlayer.timeSeconds}&autoplay=1&rel=0`}
                title={activePlayer.videoTitle}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </section>
        )}

        {/* 横断まとめ結果 */}
        {guide && (
          <>
            {/* 1. 紹介動画レーティングランキング（最上部・Win-Win主役） */}
            <section className="guide-section">
              <div className="guide-section__head">
                <h2 className="guide-section__title">
                  <AwardIcon size={18} className="guide-section__icon" />
                  <span>
                    {guide.gameName}「{guide.query}」紹介動画 レーティング＆クリエイター一覧
                  </span>
                </h2>
                <div className="guide-share-bar" aria-label="この攻略まとめをシェア">
                  <a
                    href={xShareHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="guide-share-btn is-x"
                  >
                    <ShareIcon size={13} />
                    <span>このまとめをXでシェア</span>
                  </a>
                  <a
                    href={lineShareHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="guide-share-btn is-line"
                  >
                    <span>LINEで送る</span>
                  </a>
                  <button
                    type="button"
                    className="guide-share-btn"
                    onClick={handleCopyShareUrl}
                  >
                    {copiedUrl ? <CheckIcon size={13} /> : <CopyIcon size={13} />}
                    <span>{copiedUrl ? "URLをコピーしました" : "URLコピー"}</span>
                  </button>
                </div>
              </div>
              <p className="guide-section__sub guide-section__sub--block">
                再生数・高評価率・鮮度・チャプター整備度と解説の丁寧さから総合評価。役に立ったら本家で高評価・チャンネル登録を！
              </p>

              <div className="guide-ranking-grid">
                {guide.videoRankings.map((vr, idx) => (
                  <article key={vr.videoId} className="guide-video-card">
                    <div className="guide-video-card__media">
                      <img src={vr.thumbnailUrl} alt={vr.title} />
                      <span className="guide-video-card__rank">
                        <span>#{idx + 1}</span>
                        <StarIcon size={12} />
                        <span>{vr.totalRating}</span>
                      </span>
                      <span className="guide-video-card__dur">
                        {vr.durationFormatted}
                      </span>
                    </div>
                    <div className="guide-video-card__body">
                      <h3 className="guide-video-card__title">{vr.title}</h3>
                      <div className="guide-video-card__channel">
                        {vr.channelTitle}
                      </div>
                      <div className="guide-video-card__stats">
                        <span>再生 {formatNumber(vr.viewCount)}</span>
                        <span>高評価 {formatNumber(vr.likeCount)}</span>
                        <span>投稿 {formatDate(vr.publishedAt)}</span>
                      </div>
                      <div className="guide-video-card__tags">
                        {vr.creatorStyleTags.map((tag) => (
                          <span key={tag} className="guide-tag">
                            {tag}
                          </span>
                        ))}
                      </div>
                      <p className="guide-video-card__reason">{vr.qualityReason}</p>
                      <div className="guide-video-card__scores">
                        <span>人気・鮮度: {vr.quantitativeScore}</span>
                        <span>解説の質: {vr.qualityScore}</span>
                      </div>
                      <div className="guide-video-card__actions">
                        <button
                          type="button"
                          className="guide-btn-secondary"
                          onClick={() =>
                            openTimestamp({
                              videoId: vr.videoId,
                              channelTitle: vr.channelTitle,
                              videoTitle: vr.title,
                              timeSeconds: 0,
                              timeLabel: "0:00",
                            })
                          }
                        >
                          ここで再生
                        </button>
                        <a
                          href={`https://www.youtube.com/watch?v=${vr.videoId}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="guide-btn-yt"
                        >
                          <span>YouTube本家へ</span>
                          <ExternalLinkIcon size={12} />
                        </a>
                      </div>
                    </div>
                  </article>
                ))}
                {guide.videoRankings.length > 0 && (
                  <GuideNativePrCard
                    item={effectivePrSecond}
                    variant="video"
                    siblingCount={guide.videoRankings.length}
                  />
                )}
              </div>
            </section>

            {/* 2. 目次 × タイムスタンプ */}
            {guide.topicIndex.length > 0 && (
              <section className="guide-section">
                <div className="guide-section__head">
                  <h2 className="guide-section__title">
                    <ClockIcon size={18} className="guide-section__icon" />
                    <span>トピック別 タイムスタンプ目次</span>
                  </h2>
                  <span className="guide-section__sub">
                    気になる解説をクリックすると公式プレイヤーでその秒数から再生します
                  </span>
                </div>

                <div className="guide-cat-tabs">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      className={`guide-cat-tab ${
                        selectedCategory === cat ? "is-active" : ""
                      }`}
                      onClick={() => setSelectedCategory(cat)}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <div className="guide-ts-grid">
                  {visibleTopicItems.map((item, idx) => (
                    <button
                      key={`${item.videoId}-${item.timeSeconds}-${idx}`}
                      type="button"
                      className="guide-ts-card"
                      onClick={() =>
                        openTimestamp({
                          videoId: item.videoId,
                          channelTitle: item.channelTitle,
                          videoTitle: item.videoTitle,
                          timeSeconds: item.timeSeconds,
                          timeLabel: item.timeLabel,
                          topic: item.topic,
                        })
                      }
                    >
                      <div className="guide-ts-card__thumb-wrap">
                        <img
                          src={item.thumbnailUrl}
                          alt=""
                          className="guide-ts-card__thumb"
                        />
                        <span className="guide-ts-card__time">
                          <PlayIcon size={10} />
                          <span>{item.timeLabel}</span>
                        </span>
                      </div>
                      <div className="guide-ts-card__body">
                        <div className="guide-ts-card__meta">
                          {item.category} ／ {item.channelTitle}
                        </div>
                        <p className="guide-ts-card__topic">{item.topic}</p>
                        <p className="guide-ts-card__detail">{item.detail}</p>
                      </div>
                    </button>
                  ))}
                  {visibleTopicItems.length > 0 && (
                    <GuideNativePrCard
                      item={effectivePrFirst}
                      variant="timestamp"
                      siblingCount={visibleTopicItems.length}
                    />
                  )}
                </div>
              </section>
            )}

            {/* 3. 詳細解説グループ（比較表・横断まとめ・実践ステップをタブ切り替え） */}
            <section className="guide-section guide-detail-group" aria-label="詳細解説・比較">
              <div className="guide-detail-tabs" role="tablist" aria-label="詳細解説タブ">
                <button
                  type="button"
                  role="tab"
                  aria-selected={detailTab === "compare"}
                  className={`guide-detail-tab ${detailTab === "compare" ? "is-active" : ""}`}
                  onClick={() => setDetailTab("compare")}
                >
                  <TableIcon size={15} />
                  <span>投稿者別 比較表</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={detailTab === "summary"}
                  className={`guide-detail-tab ${detailTab === "summary" ? "is-active" : ""}`}
                  onClick={() => setDetailTab("summary")}
                >
                  <SparklesIcon size={15} />
                  <span>横断まとめ・定石</span>
                </button>
                {guide.actionSteps.length > 0 && (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={detailTab === "steps"}
                    className={`guide-detail-tab ${detailTab === "steps" ? "is-active" : ""}`}
                    onClick={() => setDetailTab("steps")}
                  >
                    <ListOrderedIcon size={15} />
                    <span>実践ステップ</span>
                  </button>
                )}
              </div>

              {detailTab === "compare" && (
                <div className="guide-detail-panel" role="tabpanel">
                  <div className="guide-section__head">
                    <h2 className="guide-section__title">
                      <TableIcon size={18} className="guide-section__icon" />
                      <span>投稿者別 攻略比較表</span>
                    </h2>
                    <span className="guide-section__sub">
                      横スクロールで各チャンネルの推奨内容を一覧比較
                    </span>
                  </div>
                  <div className="guide-table-wrap">
                    <table className="guide-table">
                      <thead>
                        <tr>
                          <th>チャンネル / 評価</th>
                          {guide.comparisonColumns.map((col) => (
                            <th key={col}>{col}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {guide.comparisonRows.map((row) => (
                          <tr key={row.videoId}>
                            <td>
                              <div className="guide-table__channel">{row.channelTitle}</div>
                              <span className="guide-rating-pill">
                                <StarIcon size={12} />
                                <span>{row.totalRating} / 100</span>
                              </span>
                            </td>
                            {guide.comparisonColumns.map((col) => (
                              <td key={col}>{row.values[col] ?? "—"}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {detailTab === "summary" && (
                <div className="guide-detail-panel" role="tabpanel">
                  <div className="guide-section__head">
                    <h2 className="guide-section__title">
                      <SparklesIcon size={18} className="guide-section__icon" />
                      <span>横断まとめ（定石・意見の違い）</span>
                    </h2>
                    <span className="guide-section__sub">
                      {guide.videoRankings.length}本の攻略動画を統合解析
                    </span>
                  </div>

                  <p className="guide-conclusion">{guide.overallConclusion}</p>

                  <div className="guide-two-col">
                    <div className="guide-subpanel">
                      <h3 className="guide-subpanel__title">
                        複数動画で一致している定石
                      </h3>
                      <ul className="guide-list">
                        {guide.consensusPoints.map((pt, idx) => (
                          <li key={idx}>{pt}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="guide-subpanel">
                      <h3 className="guide-subpanel__title">
                        投稿者によって意見・おすすめが分かれる点
                      </h3>
                      {guide.divergentPoints.length === 0 ? (
                        <p className="guide-section__sub">
                          大きな意見の対立はなく、全体的に近い方針が推奨されています。
                        </p>
                      ) : (
                        guide.divergentPoints.map((dp, idx) => (
                          <div key={idx} className="guide-divergent-card">
                            <div className="guide-divergent-card__topic">{dp.topic}</div>
                            <p className="guide-divergent-card__summary">{dp.summary}</p>
                            {dp.viewpoints.map((vp, vIdx) => (
                              <div key={vIdx} className="guide-viewpoint">
                                <strong>{vp.channelTitle}</strong>：{vp.stance}
                              </div>
                            ))}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}

              {detailTab === "steps" && guide.actionSteps.length > 0 && (
                <div className="guide-detail-panel" role="tabpanel">
                  <div className="guide-section__head">
                    <h2 className="guide-section__title">
                      <ListOrderedIcon size={18} className="guide-section__icon" />
                      <span>実践ステップ・手順</span>
                    </h2>
                    <span className="guide-section__sub">
                      タイムスタンプを押すと該当箇所から実演を確認できます
                    </span>
                  </div>
                  <div className="guide-steps">
                    {guide.actionSteps.map((step) => {
                      const refVideo = guide.videoRankings.find(
                        (v) => v.videoId === step.refVideoId
                      );
                      return (
                        <div key={step.step} className="guide-step-card">
                          <div className="guide-step-num">{step.step}</div>
                          <div className="guide-step-body">
                            <h3 className="guide-step-title">{step.title}</h3>
                            <p className="guide-step-detail">{step.detail}</p>
                            {refVideo && typeof step.refTimeSeconds === "number" && (
                              <button
                                type="button"
                                className="guide-ts-btn"
                                onClick={() =>
                                  openTimestamp({
                                    videoId: refVideo.videoId,
                                    channelTitle: refVideo.channelTitle,
                                    videoTitle: refVideo.title,
                                    timeSeconds: step.refTimeSeconds ?? 0,
                                    timeLabel: step.refTimeLabel ?? "0:00",
                                    topic: step.title,
                                  })
                                }
                              >
                                <PlayIcon size={12} />
                                <span>
                                  {step.refTimeLabel ?? "0:00"}〜 {refVideo.channelTitle} の解説を見る
                                </span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}
