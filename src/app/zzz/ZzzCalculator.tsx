"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ZZZ_DEMO_PLAYER,
  ZZZ_ELEMENT_COLORS,
  ZZZ_SCORE_BASIS_OPTIONS,
  calcZzzDiscScore,
  calculateZzzDamage,
  getZzzDiscRank,
  getZzzTotalRank,
  inferZzzPreset,
} from "@/libs/zzz/calculator";
import type {
  ZzzDamageMode,
  ZzzPlayerResponse,
  ZzzScoreBasis,
} from "@/libs/zzz/types";
import {
  ZZZ_EFFECTIVE_STAT_META,
  ZZZ_FLAT_STAT_KEYS,
  type ZzzEffectiveStatKey,
  calcZzzCustomDiscScore,
  getZzzEffectiveGuide,
  getZzzFlatStatWeight,
  getZzzStatsForBasis,
} from "@/libs/zzz/effectiveStats";
import ZzzDiscScannerSection from "./ZzzDiscScannerSection";
import ZzzPartyCardModal from "./ZzzPartyCardModal";
import ZzzRankingSection from "./ZzzRankingSection";
import ZzzShareCardModal from "./ZzzShareCardModal";

type MainTab = "agent" | "squad" | "ranking";
type SubTab = "score" | "stats" | "discs" | "damage";

const STORAGE_UIDS_KEY = "nsproduce_zzz_uids_v1";
const STORAGE_LAST_KEY = "nsproduce_zzz_last_player_v1";

/** ディスク画像が取得できない場合の仮ドライバディスクSVG（ZZZレコード風） */
const ZZZ_FALLBACK_DISC_SVG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
      <defs>
        <radialGradient id="g" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stop-color="#303647"/>
          <stop offset="55%" stop-color="#151821"/>
          <stop offset="100%" stop-color="#0b0c10"/>
        </radialGradient>
      </defs>
      <circle cx="40" cy="40" r="37" fill="url(#g)" stroke="#d4ff00" stroke-opacity="0.55" stroke-width="2"/>
      <circle cx="40" cy="40" r="29" fill="none" stroke="#ffffff" stroke-opacity="0.14" stroke-width="1.2"/>
      <circle cx="40" cy="40" r="22" fill="none" stroke="#ffffff" stroke-opacity="0.12" stroke-width="1.2"/>
      <circle cx="40" cy="40" r="14" fill="#1e222e" stroke="#d4ff00" stroke-width="2.2"/>
      <circle cx="40" cy="40" r="4.5" fill="#d4ff00"/>
    </svg>`
  );

type SavedUid = { uid: string; nickname: string };

export default function ZzzCalculator() {
  const [uidInput, setUidInput] = useState("");
  const [player, setPlayer] = useState<ZzzPlayerResponse | null>(null);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSearchOpen, setIsSearchOpen] = useState(true);
  const [savedUids, setSavedUids] = useState<SavedUid[]>([]);

  const [mainTab, setMainTab] = useState<MainTab>("agent");
  const [subTab, setSubTab] = useState<SubTab>("score");
  const [scoreBasis, setScoreBasis] = useState<ZzzScoreBasis>("crit_atk");
  const [squadIndices, setSquadIndices] = useState<number[]>([]);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [isSquadCardOpen, setIsSquadCardOpen] = useState(false);

  // ダメ計算
  const [damageMode, setDamageMode] = useState<ZzzDamageMode>("normal");
  const [skillMultiplier, setSkillMultiplier] = useState(600);
  const [extraFlatAtk, setExtraFlatAtk] = useState(0);
  const [extraAtkPct, setExtraAtkPct] = useState(0);
  const [extraDmgBonus, setExtraDmgBonus] = useState(0);
  const [defShred, setDefShred] = useState(0);
  const [stunMultiplier, setStunMultiplier] = useState(150);
  const [enemyRes, setEnemyRes] = useState(0);

  useEffect(() => {
    try {
      const rawUids = window.localStorage.getItem(STORAGE_UIDS_KEY);
      if (rawUids) {
        const parsed = JSON.parse(rawUids) as SavedUid[];
        if (Array.isArray(parsed)) {
          setSavedUids(parsed);
          if (parsed[0]) setUidInput(parsed[0].uid);
        }
      }
      const rawLast = window.localStorage.getItem(STORAGE_LAST_KEY);
      if (rawLast) {
        const parsed = JSON.parse(rawLast) as
          | { schemaVersion?: number; fetchedAt?: number; data?: ZzzPlayerResponse }
          | ZzzPlayerResponse;
        let last: ZzzPlayerResponse | undefined;
        let needsRefresh = true;
        if ("agents" in parsed && Array.isArray(parsed.agents)) {
          last = parsed;
          needsRefresh = true;
        } else if ("data" in parsed && parsed.data) {
          last = parsed.data;
          needsRefresh =
            parsed.schemaVersion !== 3 ||
            !parsed.fetchedAt ||
            Date.now() - parsed.fetchedAt > 60 * 60 * 1000;
        }

        if (last && Array.isArray(last.agents) && last.agents.length > 0) {
          setPlayer(last);
          setIsSearchOpen(false);
          setSelectedIndex(0);
          setSquadIndices(last.agents.slice(0, 3).map((_, i) => i));
          const preset = inferZzzPreset(last.agents[0]);
          setScoreBasis(preset.scoreBasis);
          setDamageMode(preset.damageMode);

          if (needsRefresh && !last.isDemo && /^\d{9,10}$/.test(last.uid)) {
            fetch(`/api/zzz/${last.uid}`)
              .then((r) => (r.ok ? r.json() : null))
              .then((fresh: ZzzPlayerResponse | null) => {
                if (fresh && Array.isArray(fresh.agents) && fresh.agents.length > 0) {
                  setPlayer(fresh);
                  try {
                    window.localStorage.setItem(
                      STORAGE_LAST_KEY,
                      JSON.stringify({ schemaVersion: 3, fetchedAt: Date.now(), data: fresh })
                    );
                  } catch {
                    // ignore
                  }
                }
              })
              .catch(() => {
                // ignore
              });
          }
        }
      }
    } catch {
      // ignore
    }
  }, []);

  const selectedAgent = player?.agents[selectedIndex] ?? null;

  const applyPreset = (idx: number, src: ZzzPlayerResponse) => {
    const ag = src.agents[idx];
    if (!ag) return;
    const preset = inferZzzPreset(ag);
    setScoreBasis(preset.scoreBasis);
    setDamageMode(preset.damageMode);
    if (preset.damageMode === "anomaly") setSkillMultiplier(713);
  };

  const fetchByUid = async (targetUid: string) => {
    const cleaned = targetUid.trim();
    if (!/^\d{9,10}$/.test(cleaned)) {
      setError("UIDは9〜10桁の半角数字で入力してください。");
      setIsSearchOpen(true);
      return;
    }

    setUidInput(cleaned);
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/zzz/${cleaned}`);
      const data = (await res.json()) as ZzzPlayerResponse & { error?: string };
      if (!res.ok) {
        setError(data.error || "データの取得に失敗しました。");
        setIsSearchOpen(true);
        return;
      }
      setPlayer(data);
      setIsSearchOpen(false);
      setSelectedIndex(0);
      setSquadIndices(data.agents.slice(0, 3).map((_, i) => i));
      applyPreset(0, data);

      try {
        window.localStorage.setItem(
          STORAGE_LAST_KEY,
          JSON.stringify({ schemaVersion: 3, fetchedAt: Date.now(), data })
        );
        const nextUids = [
          { uid: data.uid, nickname: data.nickname },
          ...savedUids.filter((u) => u.uid !== data.uid),
        ].slice(0, 6);
        setSavedUids(nextUids);
        window.localStorage.setItem(STORAGE_UIDS_KEY, JSON.stringify(nextUids));
      } catch {
        // ignore
      }
    } catch {
      setError("通信エラーが発生しました。時間をおいて再度お試しください。");
      setIsSearchOpen(true);
    } finally {
      setLoading(false);
    }
  };

  const handleLoadDemo = () => {
    setError(null);
    setPlayer(ZZZ_DEMO_PLAYER);
    setIsSearchOpen(false);
    setSelectedIndex(0);
    setSquadIndices([0, 1, 2]);
    applyPreset(0, ZZZ_DEMO_PLAYER);
  };

  const handleSelectAgent = (idx: number) => {
    setSelectedIndex(idx);
    if (player) applyPreset(idx, player);
  };

  const handleToggleSquad = (idx: number) => {
    setSquadIndices((prev) => {
      if (prev.includes(idx)) return prev.filter((i) => i !== idx);
      if (prev.length >= 3) return prev;
      return [...prev, idx];
    });
  };

  const [useCustomEffective, setUseCustomEffective] = useState(false);
  const [customEffectiveStats, setCustomEffectiveStats] = useState<
    ZzzEffectiveStatKey[]
  >(["crit_rate", "crit_dmg", "atk_pct", "atk"]);

  const effectiveGuide = useMemo(
    () => (selectedAgent ? getZzzEffectiveGuide(selectedAgent) : null),
    [selectedAgent]
  );

  useEffect(() => {
    if (!selectedAgent || !effectiveGuide) return;
    try {
      const raw = window.localStorage.getItem("nsproduce_zzz_custom_stats_v1");
      const map = raw ? (JSON.parse(raw) as Record<string, ZzzEffectiveStatKey[]>) : {};
      const saved = map[String(selectedAgent.id)];
      if (Array.isArray(saved) && saved.length > 0) {
        setCustomEffectiveStats(saved.slice(0, 3));
        setUseCustomEffective(true);
        return;
      }
    } catch {
      // ignore
    }
    setCustomEffectiveStats(effectiveGuide.effectiveStats);
    setUseCustomEffective(false);
  }, [selectedAgent, effectiveGuide]);

  const handleToggleEffectiveStat = (key: ZzzEffectiveStatKey) => {
    if (!selectedAgent) return;
    setCustomEffectiveStats((prev) => {
      let next: ZzzEffectiveStatKey[];
      if (prev.includes(key)) {
        next = prev.filter((k) => k !== key);
      } else {
        if (ZZZ_FLAT_STAT_KEYS.has(key) && getZzzFlatStatWeight(prev) === 0) {
          return prev;
        }
        const candidate = [...prev, key];
        next =
          getZzzFlatStatWeight(candidate) === 0
            ? candidate.filter((k) => !ZZZ_FLAT_STAT_KEYS.has(k))
            : candidate;
        if (next.length > 3) return prev;
      }
      setUseCustomEffective(true);
      try {
        const raw = window.localStorage.getItem("nsproduce_zzz_custom_stats_v1");
        const map = raw ? (JSON.parse(raw) as Record<string, ZzzEffectiveStatKey[]>) : {};
        map[String(selectedAgent.id)] = next;
        window.localStorage.setItem("nsproduce_zzz_custom_stats_v1", JSON.stringify(map));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleResetEffectiveStats = () => {
    if (!selectedAgent || !effectiveGuide) return;
    setCustomEffectiveStats(effectiveGuide.effectiveStats);
    setUseCustomEffective(false);
    try {
      const raw = window.localStorage.getItem("nsproduce_zzz_custom_stats_v1");
      if (raw) {
        const map = JSON.parse(raw) as Record<string, ZzzEffectiveStatKey[]>;
        delete map[String(selectedAgent.id)];
        window.localStorage.setItem("nsproduce_zzz_custom_stats_v1", JSON.stringify(map));
      }
    } catch {
      // ignore
    }
  };

  const discScores = useMemo(() => {
    if (!selectedAgent) return [];
    return selectedAgent.discs.map((disc) => ({
      disc,
      score: useCustomEffective
        ? calcZzzCustomDiscScore(disc, customEffectiveStats)
        : calcZzzDiscScore(disc, scoreBasis),
    }));
  }, [selectedAgent, scoreBasis, useCustomEffective, customEffectiveStats]);

  const totalScore = useMemo(() => {
    const sum = discScores.reduce((acc, d) => acc + d.score, 0);
    return Math.round(sum * 10) / 10;
  }, [discScores]);

  const totalRank = getZzzTotalRank(totalScore);

  const damageResult = useMemo(() => {
    if (!selectedAgent) return null;
    return calculateZzzDamage({
      agentLevel: selectedAgent.level,
      mode: damageMode,
      atk: selectedAgent.stats.atk,
      def: selectedAgent.stats.def,
      extraFlatAtk,
      extraAtkPct,
      skillMultiplier,
      critRate: selectedAgent.stats.critRate,
      critDmg: selectedAgent.stats.critDmg,
      anomalyProficiency: selectedAgent.stats.anomalyProficiency,
      elemDmgBonus: selectedAgent.stats.elemDmgBonus,
      extraDmgBonus,
      penRatio: selectedAgent.stats.penRatio,
      defShred,
      stunMultiplier,
      enemyRes,
    });
  }, [
    selectedAgent,
    damageMode,
    extraFlatAtk,
    extraAtkPct,
    skillMultiplier,
    extraDmgBonus,
    defShred,
    stunMultiplier,
    enemyRes,
  ]);

  const squadMembers = useMemo(() => {
    if (!player) return [];
    return squadIndices
      .map((i) => player.agents[i])
      .filter((a): a is NonNullable<typeof a> => Boolean(a));
  }, [player, squadIndices]);

  const squadMemberScores = useMemo(() => {
    let customMap: Record<string, ZzzEffectiveStatKey[]> = {};
    if (typeof window !== "undefined") {
      try {
        const raw = window.localStorage.getItem("nsproduce_zzz_custom_stats_v1");
        if (raw) customMap = JSON.parse(raw) as Record<string, ZzzEffectiveStatKey[]>;
      } catch {
        // ignore
      }
    }
    return squadMembers.map((m) => {
      if (selectedAgent && m.id === selectedAgent.id) {
        return totalScore;
      }
      const savedKeys = customMap[String(m.id)];
      if (Array.isArray(savedKeys) && savedKeys.length > 0) {
        return (
          Math.round(
            m.discs.reduce(
              (a, d) => a + calcZzzCustomDiscScore(d, savedKeys),
              0
            ) * 10
          ) / 10
        );
      }
      const preset = inferZzzPreset(m);
      return (
        Math.round(
          m.discs.reduce(
            (a, d) => a + calcZzzDiscScore(d, preset.scoreBasis),
            0
          ) * 10
        ) / 10
      );
    });
  }, [squadMembers, selectedAgent, totalScore, useCustomEffective, customEffectiveStats]);

  const squadTotalScore = useMemo(() => {
    return (
      Math.round(squadMemberScores.reduce((sum, s) => sum + s, 0) * 10) / 10
    );
  }, [squadMemberScores]);

  return (
    <div className="z-app">
      {/* UID検索フォーム（取得済み時は自動折りたたみ） */}
      <section className={`z-panel ${player && !isSearchOpen ? "is-collapsed" : ""}`}>
        {player && !isSearchOpen ? (
          <div className="z-collapsed-bar">
            <div className="z-collapsed-info">
              <span className="z-done-badge">✓ 取得済み</span>
              <strong>{player.nickname}</strong>
              <span className="z-note">
                {player.isDemo ? "デモ" : `UID: ${player.uid}`} ／ インターノットLv.{player.level}
              </span>
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {!player.isDemo && (
                <button
                  type="button"
                  className="z-btn z-btn--mini"
                  onClick={() => fetchByUid(player.uid)}
                  disabled={loading}
                >
                  {loading ? "更新中..." : "↻ 更新"}
                </button>
              )}
              <button
                type="button"
                className="z-btn z-btn--mini"
                onClick={() => setIsSearchOpen(true)}
              >
                UID変更 ▾
              </button>
            </div>
          </div>
        ) : (
          <>
            {player && (
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 10,
                }}
              >
                <span className="z-note">別のUIDを検索</span>
                <button
                  type="button"
                  className="z-btn z-btn--mini"
                  onClick={() => setIsSearchOpen(false)}
                >
                  閉じる ▴
                </button>
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                fetchByUid(uidInput);
              }}
              className="z-search-form"
            >
              <div className="z-search-row">
                <input
                  type="text"
                  inputMode="numeric"
                  className="z-input"
                  value={uidInput}
                  onChange={(e) => setUidInput(e.target.value)}
                  placeholder="UID（9〜10桁）を入力"
                  maxLength={10}
                />
                <button
                  type="submit"
                  className="z-btn z-btn--primary"
                  disabled={loading}
                >
                  {loading ? "取得中..." : "取得"}
                </button>
              </div>
              <div className="z-search-sub">
                <button
                  type="button"
                  className="z-btn z-btn--mini"
                  onClick={handleLoadDemo}
                >
                  サンプルで試す
                </button>
                <p className="z-note">※ゲーム内公開エージェントを取得</p>
              </div>
            </form>

            {error && (
              <p className="z-alert" role="alert">
                {error}
              </p>
            )}

            {savedUids.length > 0 && (
              <div className="z-uid-chips">
                {savedUids.map((item) => (
                  <button
                    key={item.uid}
                    type="button"
                    className="z-uid-chip"
                    onClick={() => fetchByUid(item.uid)}
                    disabled={loading}
                  >
                    <strong>{item.nickname}</strong>
                    <span>{item.uid}</span>
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </section>

      {/* スクショ・カメラAIディスクスキャナー（未装備OK） */}
      <ZzzDiscScannerSection />

      {player && (
        <>
          {/* メイン3タブ */}
          <nav className="z-main-tabs" role="tablist" aria-label="機能切替">
            <button
              type="button"
              role="tab"
              aria-selected={mainTab === "agent"}
              className={`z-main-tab ${mainTab === "agent" ? "is-active" : ""}`}
              onClick={() => setMainTab("agent")}
            >
              <span className="z-tab-title">
                <svg className="z-tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 2l2.6 6.4L21 11l-6.4 2.6L12 20l-2.6-6.4L3 11l6.4-2.6L12 2z" />
                </svg>
                キャラ分析
              </span>
              <small>ディスクスコア・ダメ計算</small>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mainTab === "squad"}
              className={`z-main-tab ${mainTab === "squad" ? "is-active" : ""}`}
              onClick={() => setMainTab("squad")}
            >
              <span className="z-tab-title">
                <svg className="z-tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
                3人編成 ({squadMembers.length}/3)
              </span>
              <small>3人カットインカード</small>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mainTab === "ranking"}
              className={`z-main-tab ${mainTab === "ranking" ? "is-active" : ""}`}
              onClick={() => setMainTab("ranking")}
            >
              <span className="z-tab-title">
                <svg className="z-tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
                  <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
                  <path d="M4 22h16" />
                  <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
                  <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
                  <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
                </svg>
                ランキング
              </span>
              <small>全国TOP・手持ち順位</small>
            </button>
          </nav>

          {/* エージェント分析タブ */}
          {mainTab === "agent" && selectedAgent && (
            <>
              <section className="z-panel">
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 8,
                    marginBottom: 10,
                  }}
                >
                  <span className="z-kicker">AGENT SELECT</span>
                  <button
                    type="button"
                    className="z-btn z-btn--primary z-btn--mini"
                    onClick={() => setIsShareOpen(true)}
                  >
                    ✦ ビルドカード保存
                  </button>
                </div>

                <div className="z-char-tabs" role="tablist">
                  {player.agents.map((ag, idx) => {
                    const active = idx === selectedIndex;
                    return (
                      <button
                        key={`${ag.id}-${idx}`}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        className={`z-char-tab ${active ? "is-active" : ""}`}
                        style={
                          active
                            ? { borderColor: ZZZ_ELEMENT_COLORS[ag.element] }
                            : undefined
                        }
                        onClick={() => handleSelectAgent(idx)}
                      >
                        {ag.iconUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={ag.iconUrl}
                            alt={ag.name}
                            className="z-char-tab__img"
                          />
                        ) : (
                          <span
                            className="z-char-avatar-fallback"
                            style={{ background: ZZZ_ELEMENT_COLORS[ag.element] }}
                          >
                            {ag.name.slice(0, 1)}
                          </span>
                        )}
                        <div style={{ textAlign: "left" }}>
                          <strong style={{ display: "block", fontSize: 13 }}>
                            {ag.name}
                          </strong>
                          <span className="z-note" style={{ fontSize: 10.5 }}>
                            Lv.{ag.level} / M{ag.mindscape}・{ag.specialtyLabel}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* サブ4タブ */}
              <nav className="z-sub-tabs" role="tablist" aria-label="分析項目">
                <button
                  type="button"
                  role="tab"
                  aria-selected={subTab === "score"}
                  className={`z-sub-tab ${subTab === "score" ? "is-active" : ""}`}
                  onClick={() => setSubTab("score")}
                >
                  <span className="z-sub-tab__label">
                    <svg className="z-tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                    </svg>
                    スコア
                  </span>
                  <small>{totalScore.toFixed(1)}pt</small>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={subTab === "stats"}
                  className={`z-sub-tab ${subTab === "stats" ? "is-active" : ""}`}
                  onClick={() => setSubTab("stats")}
                >
                  <span className="z-sub-tab__label">
                    <svg className="z-tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                    </svg>
                    ステータス
                  </span>
                  <small>Lv.{selectedAgent.level}</small>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={subTab === "discs"}
                  className={`z-sub-tab ${subTab === "discs" ? "is-active" : ""}`}
                  onClick={() => setSubTab("discs")}
                >
                  <span className="z-sub-tab__label">
                    <svg className="z-tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <circle cx="12" cy="12" r="9" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                    ディスク(6)
                  </span>
                  <small>{discScores.length}枚</small>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={subTab === "damage"}
                  className={`z-sub-tab ${subTab === "damage" ? "is-active" : ""}`}
                  onClick={() => setSubTab("damage")}
                >
                  <span className="z-sub-tab__label">
                    <svg className="z-tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                    </svg>
                    ダメ計算
                  </span>
                  <small>
                    {damageResult ? damageResult.expected.toLocaleString() : "-"}
                  </small>
                </button>
              </nav>

              {subTab === "score" && (
                <section className="z-panel">
                  <div className="z-panel-head">
                    <div>
                      <span className="z-kicker">DRIVE DISC SCORE</span>
                      <h2 className="z-panel-title">
                        <span className="z-title-icon" aria-hidden="true">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" /></svg>
                        </span>
                        {selectedAgent.name} ディスクスコア
                      </h2>
                    </div>
                    <span className={`z-rank is-${totalRank.tone}`}>
                      {totalRank.rank}
                    </span>
                  </div>

                  <p className="z-score-val">
                    <strong>{totalScore.toFixed(1)}</strong>
                    <span>pt</span>
                  </p>

                  <div className="z-basis-select-wrap">
                    <label className="z-basis-select-label" htmlFor="z-main-basis-select">
                      スコア計算基準
                    </label>
                    <select
                      id="z-main-basis-select"
                      className="z-basis-select"
                      value={useCustomEffective ? "__custom__" : scoreBasis}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === "__custom__") {
                          setUseCustomEffective(true);
                          return;
                        }
                        const nextBasis = val as ZzzScoreBasis;
                        setScoreBasis(nextBasis);
                        setCustomEffectiveStats(getZzzStatsForBasis(nextBasis));
                        setUseCustomEffective(false);
                        if (selectedAgent) {
                          try {
                            const raw = window.localStorage.getItem("nsproduce_zzz_custom_stats_v1");
                            if (raw) {
                              const map = JSON.parse(raw) as Record<string, ZzzEffectiveStatKey[]>;
                              delete map[String(selectedAgent.id)];
                              window.localStorage.setItem("nsproduce_zzz_custom_stats_v1", JSON.stringify(map));
                            }
                          } catch {
                            // ignore
                          }
                        }
                      }}
                    >
                      {useCustomEffective && (
                        <option value="__custom__">
                          ✦ カスタム（下の有効ステで計算中）
                        </option>
                      )}
                      {ZZZ_SCORE_BASIS_OPTIONS.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <p className="z-note" style={{ marginBottom: 12 }}>
                    {useCustomEffective
                      ? `カスタム計算中：${customEffectiveStats
                          .map((k) => {
                            const label =
                              ZZZ_EFFECTIVE_STAT_META.find((m) => m.key === k)
                                ?.label ?? k;
                            return ZZZ_FLAT_STAT_KEYS.has(k) &&
                              getZzzFlatStatWeight(customEffectiveStats) === 0.5
                              ? `${label}×0.5`
                              : label;
                          })
                          .join(" + ") || "未選択"}`
                      : `式：${ZZZ_SCORE_BASIS_OPTIONS.find((o) => o.id === scoreBasis)?.formula}`}
                  </p>

                  {effectiveGuide && (() => {
                    const flatWeight = getZzzFlatStatWeight(customEffectiveStats);
                    return (
                    <div className="z-effective-guide">
                      <div className="z-effective-guide__head">
                        <div className="z-effective-guide__meta">
                          <span className="z-effective-role-badge">
                            ✦ {effectiveGuide.roleLabel}（選択 {customEffectiveStats.length}/3）
                          </span>
                          <small>
                            {effectiveGuide.mainStatHint}
                            {flatWeight === 0
                              ? " ／ 会心構成のため実数値は除外"
                              : flatWeight === 0.5
                                ? " ／ 片方会心のため実数値は半減評価（×0.5）"
                                : ""}
                          </small>
                        </div>
                        {useCustomEffective && (
                          <button
                            type="button"
                            className="z-btn z-btn--mini"
                            onClick={handleResetEffectiveStats}
                          >
                            標準に戻す
                          </button>
                        )}
                      </div>
                      <div
                        className="z-effective-toggles"
                        role="group"
                        aria-label="有効ステータスのカスタムON/OFF"
                      >
                        {ZZZ_EFFECTIVE_STAT_META.map((stat) => {
                          const isFlat = ZZZ_FLAT_STAT_KEYS.has(stat.key);
                          const isFlatDisabled = isFlat && flatWeight === 0;
                          const isChecked =
                            !isFlatDisabled &&
                            customEffectiveStats.includes(stat.key);
                          const isLimitReached =
                            !isChecked && customEffectiveStats.length >= 3;
                          const isRec =
                            !isFlatDisabled &&
                            effectiveGuide.effectiveStats.includes(stat.key);
                          return (
                            <button
                              key={stat.key}
                              type="button"
                              aria-pressed={isChecked}
                              disabled={isLimitReached || isFlatDisabled}
                              title={
                                isFlatDisabled
                                  ? "会心率・会心ダメの両方選択時は実数値を除外"
                                  : isFlat && flatWeight === 0.5
                                    ? "片方会心のため実数値は半減評価（×0.5）"
                                    : undefined
                              }
                              className={`z-effective-toggle ${isChecked ? "is-on" : ""}`}
                              onClick={() => handleToggleEffectiveStat(stat.key)}
                            >
                              <span>{isChecked ? "✓" : "+"}</span>
                              <strong>
                                {stat.label}
                                {isFlat && flatWeight === 0.5 ? " ×0.5" : ""}
                              </strong>
                              {isRec && <em>推奨</em>}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    );
                  })()}

                  <button
                    type="button"
                    className="z-btn z-btn--primary"
                    onClick={() => setIsShareOpen(true)}
                  >
                    ✦ ビルドカードを作成・保存
                  </button>
                </section>
              )}

              {subTab === "stats" && (
                <section className="z-panel">
                  <div className="z-panel-head">
                    <div>
                      <span className="z-kicker">AGENT &amp; W-ENGINE</span>
                      <h2 className="z-panel-title">
                        <span className="z-title-icon" aria-hidden="true">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 20V10" /><path d="M12 20V4" /><path d="M6 20v-6" /></svg>
                        </span>
                        ステータス＆音動機
                      </h2>
                    </div>
                    <span className="z-note">
                      {selectedAgent.elementLabel} ／ {selectedAgent.specialtyLabel}
                    </span>
                  </div>

                  <dl className="z-stat-grid">
                    <div>
                      <dt>HP</dt>
                      <dd>{selectedAgent.stats.hp.toLocaleString()}</dd>
                    </div>
                    <div>
                      <dt>攻撃力</dt>
                      <dd>{selectedAgent.stats.atk.toLocaleString()}</dd>
                    </div>
                    <div>
                      <dt>防御力</dt>
                      <dd>{selectedAgent.stats.def.toLocaleString()}</dd>
                    </div>
                    <div>
                      <dt>衝撃力</dt>
                      <dd>{selectedAgent.stats.impact}</dd>
                    </div>
                    <div>
                      <dt>会心率</dt>
                      <dd>{selectedAgent.stats.critRate.toFixed(1)}%</dd>
                    </div>
                    <div>
                      <dt>会心ダメージ</dt>
                      <dd>{selectedAgent.stats.critDmg.toFixed(1)}%</dd>
                    </div>
                    <div>
                      <dt>異常マスタリー</dt>
                      <dd>{selectedAgent.stats.anomalyProficiency}</dd>
                    </div>
                    <div>
                      <dt>異常掌握</dt>
                      <dd>{selectedAgent.stats.anomalyMastery}</dd>
                    </div>
                    <div>
                      <dt>貫通率</dt>
                      <dd>{selectedAgent.stats.penRatio.toFixed(1)}%</dd>
                    </div>
                    <div>
                      <dt>{selectedAgent.stats.elemDmgLabel}</dt>
                      <dd>{selectedAgent.stats.elemDmgBonus.toFixed(1)}%</dd>
                    </div>
                  </dl>

                  {selectedAgent.weapon && (
                    <div className="z-weapon-box">
                      {selectedAgent.weapon.iconUrl && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={selectedAgent.weapon.iconUrl}
                          alt={selectedAgent.weapon.name}
                          style={{
                            width: 54,
                            height: 54,
                            objectFit: "contain",
                            flexShrink: 0,
                          }}
                        />
                      )}
                      <div>
                        <span className="z-kicker">W-ENGINE</span>
                        <strong style={{ display: "block", fontSize: 15 }}>
                          {selectedAgent.weapon.name}
                        </strong>
                        <span className="z-note">
                          Lv.{selectedAgent.weapon.level} ／ 改造★
                          {selectedAgent.weapon.star}
                        </span>
                      </div>
                    </div>
                  )}
                </section>
              )}

              {subTab === "discs" && (
                <section className="z-panel">
                  <div className="z-panel-head">
                    <div>
                      <span className="z-kicker">DRIVE DISCS</span>
                      <h2 className="z-panel-title">
                        <span className="z-title-icon" aria-hidden="true">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="3" /></svg>
                        </span>
                        ドライバディスク（6枚）
                      </h2>
                    </div>
                    <span className="z-note">合計 {totalScore.toFixed(1)} pt</span>
                  </div>

                  <div className="z-disc-grid">
                    {discScores.map(({ disc, score }) => {
                      const rank = getZzzDiscRank(score);
                      return (
                        <div key={disc.slot} className="z-disc-card">
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              gap: 8,
                            }}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={disc.iconUrl || ZZZ_FALLBACK_DISC_SVG}
                              alt={disc.setName}
                              onError={(e) => {
                                e.currentTarget.onerror = null;
                                e.currentTarget.src = ZZZ_FALLBACK_DISC_SVG;
                              }}
                              style={{
                                width: 38,
                                height: 38,
                                objectFit: "contain",
                                flexShrink: 0,
                              }}
                            />
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <span className="z-kicker">
                                {disc.slotLabel} +{disc.level}
                              </span>
                              <strong style={{ fontSize: 12.5, display: "block" }}>
                                {disc.setName}
                              </strong>
                            </div>
                            <span className={`z-rank is-sm is-${rank.tone}`}>
                              {rank.rank}
                            </span>
                          </div>

                          <div className="z-disc-card__main">
                            <span>{disc.mainStat.label}</span>
                            <strong>{disc.mainStat.display}</strong>
                          </div>

                          <ul className="z-disc-card__subs">
                            {disc.substats.map((sub, i) => {
                              const upgrades = sub.rolls && sub.rolls > 1 ? sub.rolls - 1 : 0;
                              return (
                                <li key={`${sub.field}-${i}`}>
                                  <span className="z-sub-label">
                                    {sub.label}
                                    {upgrades > 0 && (
                                      <em className={`z-roll-badge${upgrades >= 3 ? " is-high" : ""}`}>
                                        +{upgrades}
                                      </em>
                                    )}
                                  </span>
                                  <strong>{sub.display}</strong>
                                </li>
                              );
                            })}
                          </ul>

                          <div className="z-disc-card__foot">
                            <span>スコア</span>
                            <strong>{score.toFixed(1)} pt</strong>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {subTab === "damage" && damageResult && (
                <section className="z-panel">
                  <div className="z-panel-head">
                    <div>
                      <span className="z-kicker">DAMAGE SIMULATOR</span>
                      <h2 className="z-panel-title">
                        <span className="z-title-icon" aria-hidden="true">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" /></svg>
                        </span>
                        簡易ダメージ計算機
                      </h2>
                    </div>
                  </div>

                  <div className="z-dmg-results">
                    <div className="z-dmg-box">
                      <span>非会心</span>
                      <strong>{damageResult.nonCrit.toLocaleString()}</strong>
                    </div>
                    <div className="z-dmg-box">
                      <span>会心</span>
                      <strong>{damageResult.crit.toLocaleString()}</strong>
                    </div>
                    <div className="z-dmg-box is-expected">
                      <span>期待値</span>
                      <strong>{damageResult.expected.toLocaleString()}</strong>
                    </div>
                  </div>
                  <p className="z-note" style={{ marginBottom: 14 }}>
                    {damageResult.note}
                  </p>

                  <div className="z-dmg-controls">
                    <label className="z-field">
                      <span>計算モード</span>
                      <select
                        value={damageMode}
                        onChange={(e) =>
                          setDamageMode(e.target.value as ZzzDamageMode)
                        }
                      >
                        <option value="normal">通常・終結スキル（会心あり）</option>
                        <option value="sheer">命破・透徹ダメージ（防御無視・会心あり）</option>
                        <option value="sharp">鋭御・鋭撃ダメージ（防御力参照・多重会心）</option>
                        <option value="anomaly">状態異常・強撃（会心なし）</option>
                      </select>
                    </label>
                    <label className="z-field">
                      <span>
                        {damageMode === "anomaly"
                          ? "異常倍率 %（例：強撃713%）"
                          : "スキル倍率（%）"}
                      </span>
                      <input
                        type="number"
                        step="10"
                        value={skillMultiplier}
                        onChange={(e) =>
                          setSkillMultiplier(Number(e.target.value) || 0)
                        }
                      />
                    </label>
                    <label className="z-field">
                      <span>ブレイク弱体倍率 %（100〜200）</span>
                      <input
                        type="number"
                        step="10"
                        value={stunMultiplier}
                        onChange={(e) =>
                          setStunMultiplier(Number(e.target.value) || 100)
                        }
                      />
                    </label>
                    <label className="z-field">
                      <span>
                        {damageMode === "sharp"
                          ? "追加固定防御力"
                          : "追加固定攻撃力（シーザー等）"}
                      </span>
                      <input
                        type="number"
                        step="100"
                        value={extraFlatAtk}
                        onChange={(e) =>
                          setExtraFlatAtk(Number(e.target.value) || 0)
                        }
                      />
                    </label>
                    <label className="z-field">
                      <span>
                        {damageMode === "sharp"
                          ? "追加防御力 % バフ"
                          : "追加攻撃力 % バフ"}
                      </span>
                      <input
                        type="number"
                        step="5"
                        value={extraAtkPct}
                        onChange={(e) =>
                          setExtraAtkPct(Number(e.target.value) || 0)
                        }
                      />
                    </label>
                    <label className="z-field">
                      <span>追加ダメバフ %</span>
                      <input
                        type="number"
                        step="5"
                        value={extraDmgBonus}
                        onChange={(e) =>
                          setExtraDmgBonus(Number(e.target.value) || 0)
                        }
                      />
                    </label>
                    <label className="z-field">
                      <span>防御ダウン %（ニコ等）</span>
                      <input
                        type="number"
                        step="5"
                        value={defShred}
                        onChange={(e) => setDefShred(Number(e.target.value) || 0)}
                      />
                    </label>
                    <label className="z-field">
                      <span>敵属性耐性（%）</span>
                      <input
                        type="number"
                        step="5"
                        value={enemyRes}
                        onChange={(e) => setEnemyRes(Number(e.target.value) || 0)}
                      />
                    </label>
                  </div>
                </section>
              )}
            </>
          )}

          {/* 3人編成タブ */}
          {mainTab === "squad" && (
            <section className="z-panel">
              <div className="z-panel-head">
                <div>
                  <span className="z-kicker">3-AGENT SQUAD</span>
                  <h2 className="z-panel-title">
                    3人編成（{squadMembers.length}/3）
                  </h2>
                </div>
                <button
                  type="button"
                  className="z-btn z-btn--primary z-btn--mini"
                  disabled={squadMembers.length === 0}
                  onClick={() => setIsSquadCardOpen(true)}
                >
                  ✦ 編成カード作成
                </button>
              </div>

              <div className="z-party-picker">
                {player.agents.map((ag, idx) => {
                  const isSel = squadIndices.includes(idx);
                  const disabled = squadIndices.length >= 3 && !isSel;
                  return (
                    <button
                      key={`sq-${ag.id}-${idx}`}
                      type="button"
                      className={`z-party-pill ${isSel ? "is-selected" : ""}`}
                      disabled={disabled}
                      onClick={() => handleToggleSquad(idx)}
                    >
                      <span>{ag.name}</span>
                      <small style={{ color: "#d4ff00" }}>
                        {ag.specialtyLabel}
                      </small>
                    </button>
                  );
                })}
              </div>

              {squadMembers.length > 0 && (
                <p className="z-note">
                  編成合計スコア：
                  <strong className="z-num"> {squadTotalScore.toFixed(1)} pt</strong>
                </p>
              )}
            </section>
          )}

          {/* ランキングタブ */}
          {mainTab === "ranking" && (
            <ZzzRankingSection
              player={player}
              selectedAgent={selectedAgent}
              scoreBasis={scoreBasis}
              totalScore={totalScore}
              squadMembers={squadMembers}
              onSelectAgentIndex={(idx) => {
                handleSelectAgent(idx);
                setMainTab("agent");
              }}
              onInspectUid={(uid) => {
                fetchByUid(uid);
                setMainTab("agent");
              }}
            />
          )}

          {selectedAgent && (
            <ZzzShareCardModal
              open={isShareOpen}
              onClose={() => setIsShareOpen(false)}
              player={player}
              agent={selectedAgent}
              scoreBasis={scoreBasis}
              totalScore={totalScore}
            />
          )}

          <ZzzPartyCardModal
            open={isSquadCardOpen}
            onClose={() => setIsSquadCardOpen(false)}
            player={player}
            members={squadMembers}
            memberScores={squadMemberScores}
          />
        </>
      )}
    </div>
  );
}
