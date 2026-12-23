"use client";

import { useEffect, useMemo, useState } from "react";
import {
  HSR_DEMO_PLAYER,
  HSR_ELEMENT_COLORS,
  HSR_SCORE_BASIS_OPTIONS,
  HSR_SPEED_BREAKPOINTS,
  calcHsrRelicScore,
  calcSpeedAnalysis,
  calculateHsrDamage,
  getHsrPieceRank,
  getHsrTotalRank,
  inferHsrPreset,
} from "@/libs/hsr/calculator";
import type {
  HsrDamageMode,
  HsrPlayerResponse,
  HsrScalingStat,
  HsrScoreBasis,
} from "@/libs/hsr/types";
import {
  HSR_EFFECTIVE_STAT_META,
  HSR_FLAT_STAT_KEYS,
  type HsrEffectiveStatKey,
  calcHsrCustomRelicScore,
  getHsrEffectiveGuide,
  getHsrFlatStatWeight,
  getHsrStatsForBasis,
} from "@/libs/hsr/effectiveStats";
import HsrPartyCardModal from "./HsrPartyCardModal";
import HsrRankingSection from "./HsrRankingSection";
import HsrRelicScannerSection from "./HsrRelicScannerSection";
import HsrShareCardModal from "./HsrShareCardModal";

type MainTab = "character" | "party" | "ranking";
type CharSubTab = "score" | "stats" | "relics" | "speed" | "damage";

const STORAGE_UIDS_KEY = "nsproduce_hsr_uids_v1";
const STORAGE_LAST_KEY = "nsproduce_hsr_last_player_v1";

type SavedUid = { uid: string; nickname: string };

export default function HsrCalculator() {
  const [uidInput, setUidInput] = useState("");
  const [player, setPlayer] = useState<HsrPlayerResponse | null>(null);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSearchOpen, setIsSearchOpen] = useState(true);
  const [savedUids, setSavedUids] = useState<SavedUid[]>([]);

  const [mainTab, setMainTab] = useState<MainTab>("character");
  const [charSubTab, setCharSubTab] = useState<CharSubTab>("score");
  const [scoreBasis, setScoreBasis] = useState<HsrScoreBasis>("crit_atk");
  const [partyIndices, setPartyIndices] = useState<number[]>([]);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [isPartyCardOpen, setIsPartyCardOpen] = useState(false);

  // ダメージ計算機ステート
  const [damageMode, setDamageMode] = useState<HsrDamageMode>("normal");
  const [scalingStat, setScalingStat] = useState<HsrScalingStat>("atk");
  const [skillMultiplier, setSkillMultiplier] = useState(300);
  const [toughnessReduction, setToughnessReduction] = useState(30);
  const [extraPercentBuff, setExtraPercentBuff] = useState(0);
  const [extraDmgBonus, setExtraDmgBonus] = useState(0);
  const [vulnerability, setVulnerability] = useState(0);
  const [defShred, setDefShred] = useState(0);
  const [resPen, setResPen] = useState(0);
  const [enemyLevel, setEnemyLevel] = useState(95);
  const [enemyRes, setEnemyRes] = useState(0);
  const [enemyBroken, setEnemyBroken] = useState(false);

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
          | { schemaVersion?: number; fetchedAt?: number; data?: HsrPlayerResponse }
          | HsrPlayerResponse;
        let last: HsrPlayerResponse | undefined;
        let needsRefresh = true;
        if ("characters" in parsed && Array.isArray(parsed.characters)) {
          last = parsed;
          needsRefresh = true;
        } else if ("data" in parsed && parsed.data) {
          last = parsed.data;
          needsRefresh =
            parsed.schemaVersion !== 2 ||
            !parsed.fetchedAt ||
            Date.now() - parsed.fetchedAt > 60 * 60 * 1000;
        }

        if (last && Array.isArray(last.characters) && last.characters.length > 0) {
          setPlayer(last);
          setIsSearchOpen(false);
          setSelectedIndex(0);
          setPartyIndices(last.characters.slice(0, 4).map((_, i) => i));
          const preset = inferHsrPreset(last.characters[0]);
          setScoreBasis(preset.scoreBasis);
          setScalingStat(preset.scalingStat);
          setDamageMode(preset.damageMode);

          if (needsRefresh && !last.isDemo && /^\d{9,10}$/.test(last.uid)) {
            fetch(`/api/hsr/${last.uid}`)
              .then((r) => (r.ok ? r.json() : null))
              .then((fresh: HsrPlayerResponse | null) => {
                if (fresh && Array.isArray(fresh.characters) && fresh.characters.length > 0) {
                  setPlayer(fresh);
                  try {
                    window.localStorage.setItem(
                      STORAGE_LAST_KEY,
                      JSON.stringify({ schemaVersion: 2, fetchedAt: Date.now(), data: fresh })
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

  const selectedChar = player?.characters[selectedIndex] ?? null;

  const applyPresetForChar = (idx: number, sourcePlayer: HsrPlayerResponse) => {
    const ch = sourcePlayer.characters[idx];
    if (!ch) return;
    const preset = inferHsrPreset(ch);
    setScoreBasis(preset.scoreBasis);
    setScalingStat(preset.scalingStat);
    setDamageMode(preset.damageMode);
    if (preset.damageMode === "super_break") {
      setSkillMultiplier(100);
      setEnemyBroken(true);
    }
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
      const res = await fetch(`/api/hsr/${cleaned}`);
      const data = (await res.json()) as HsrPlayerResponse & { error?: string };
      if (!res.ok) {
        setError(data.error || "データの取得に失敗しました。");
        setIsSearchOpen(true);
        return;
      }
      setPlayer(data);
      setIsSearchOpen(false);
      setSelectedIndex(0);
      setPartyIndices(data.characters.slice(0, 4).map((_, i) => i));
      applyPresetForChar(0, data);

      try {
        window.localStorage.setItem(
          STORAGE_LAST_KEY,
          JSON.stringify({ schemaVersion: 2, fetchedAt: Date.now(), data })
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
    setPlayer(HSR_DEMO_PLAYER);
    setIsSearchOpen(false);
    setSelectedIndex(0);
    setPartyIndices([0, 1, 2, 3]);
    applyPresetForChar(0, HSR_DEMO_PLAYER);
  };

  const handleSelectChar = (idx: number) => {
    setSelectedIndex(idx);
    if (player) applyPresetForChar(idx, player);
  };

  const handleToggleParty = (idx: number) => {
    setPartyIndices((prev) => {
      if (prev.includes(idx)) return prev.filter((i) => i !== idx);
      if (prev.length >= 4) return prev;
      return [...prev, idx];
    });
  };

  const [useCustomEffective, setUseCustomEffective] = useState(false);
  const [customEffectiveStats, setCustomEffectiveStats] = useState<
    HsrEffectiveStatKey[]
  >(["crit_rate", "crit_dmg", "atk_pct", "spd"]);

  const effectiveGuide = useMemo(
    () => (selectedChar ? getHsrEffectiveGuide(selectedChar) : null),
    [selectedChar]
  );

  useEffect(() => {
    if (!selectedChar || !effectiveGuide) return;
    try {
      const raw = window.localStorage.getItem("nsproduce_hsr_custom_stats_v1");
      const map = raw ? (JSON.parse(raw) as Record<string, HsrEffectiveStatKey[]>) : {};
      const saved = map[selectedChar.id];
      if (Array.isArray(saved) && saved.length > 0) {
        setCustomEffectiveStats(saved);
        setUseCustomEffective(true);
        return;
      }
    } catch {
      // ignore
    }
    setCustomEffectiveStats(effectiveGuide.effectiveStats);
    setUseCustomEffective(false);
  }, [selectedChar, effectiveGuide]);

  const handleToggleEffectiveStat = (key: HsrEffectiveStatKey) => {
    if (!selectedChar) return;
    setCustomEffectiveStats((prev) => {
      let next: HsrEffectiveStatKey[];
      if (prev.includes(key)) {
        next = prev.filter((k) => k !== key);
      } else {
        if (HSR_FLAT_STAT_KEYS.has(key) && getHsrFlatStatWeight(prev) === 0) {
          return prev;
        }
        const candidate = [...prev, key];
        next =
          getHsrFlatStatWeight(candidate) === 0
            ? candidate.filter((k) => !HSR_FLAT_STAT_KEYS.has(k))
            : candidate;
        if (next.length > 4) return prev;
      }
      setUseCustomEffective(true);
      try {
        const raw = window.localStorage.getItem("nsproduce_hsr_custom_stats_v1");
        const map = raw ? (JSON.parse(raw) as Record<string, HsrEffectiveStatKey[]>) : {};
        map[selectedChar.id] = next;
        window.localStorage.setItem("nsproduce_hsr_custom_stats_v1", JSON.stringify(map));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleResetEffectiveStats = () => {
    if (!selectedChar || !effectiveGuide) return;
    setCustomEffectiveStats(effectiveGuide.effectiveStats);
    setUseCustomEffective(false);
    try {
      const raw = window.localStorage.getItem("nsproduce_hsr_custom_stats_v1");
      if (raw) {
        const map = JSON.parse(raw) as Record<string, HsrEffectiveStatKey[]>;
        delete map[selectedChar.id];
        window.localStorage.setItem("nsproduce_hsr_custom_stats_v1", JSON.stringify(map));
      }
    } catch {
      // ignore
    }
  };

  const relicScores = useMemo(() => {
    if (!selectedChar) return [];
    return selectedChar.relics.map((relic) => ({
      relic,
      score: useCustomEffective
        ? calcHsrCustomRelicScore(relic, customEffectiveStats)
        : calcHsrRelicScore(relic, scoreBasis),
    }));
  }, [selectedChar, scoreBasis, useCustomEffective, customEffectiveStats]);

  const totalScore = useMemo(() => {
    const sum = relicScores.reduce((acc, r) => acc + r.score, 0);
    return Math.round(sum * 10) / 10;
  }, [relicScores]);

  const totalRank = getHsrTotalRank(totalScore);

  const speedInfo = useMemo(() => {
    if (!selectedChar) return null;
    return calcSpeedAnalysis(selectedChar.stats.spd);
  }, [selectedChar]);

  const damageResult = useMemo(() => {
    if (!selectedChar) return null;
    const statTotal =
      scalingStat === "hp"
        ? selectedChar.stats.hp
        : scalingStat === "def"
          ? selectedChar.stats.def
          : selectedChar.stats.atk;
    const statBase =
      scalingStat === "hp"
        ? selectedChar.stats.baseHp
        : scalingStat === "def"
          ? selectedChar.stats.baseDef
          : selectedChar.stats.baseAtk;

    return calculateHsrDamage({
      charLevel: selectedChar.level,
      mode: damageMode,
      scalingStat,
      statTotal,
      statBase,
      skillMultiplier,
      critRate: selectedChar.stats.critRate,
      critDmg: selectedChar.stats.critDmg,
      breakEffect: selectedChar.stats.breakEffect,
      toughnessReduction,
      elemDmgBonus: selectedChar.stats.elemDmgBonus,
      extraDmgBonus,
      extraPercentBuff,
      vulnerability,
      defShred,
      resPen,
      enemyLevel,
      enemyRes,
      enemyBroken,
    });
  }, [
    selectedChar,
    damageMode,
    scalingStat,
    skillMultiplier,
    toughnessReduction,
    extraDmgBonus,
    extraPercentBuff,
    vulnerability,
    defShred,
    resPen,
    enemyLevel,
    enemyRes,
    enemyBroken,
  ]);

  const partyMembers = useMemo(() => {
    if (!player) return [];
    return partyIndices
      .map((i) => player.characters[i])
      .filter((c): c is NonNullable<typeof c> => Boolean(c));
  }, [player, partyIndices]);

  const partyMemberScores = useMemo(() => {
    let customMap: Record<string, HsrEffectiveStatKey[]> = {};
    if (typeof window !== "undefined") {
      try {
        const raw = window.localStorage.getItem("nsproduce_hsr_custom_stats_v1");
        if (raw) customMap = JSON.parse(raw) as Record<string, HsrEffectiveStatKey[]>;
      } catch {
        // ignore
      }
    }
    return partyMembers.map((m) => {
      if (selectedChar && m.id === selectedChar.id) {
        return totalScore;
      }
      const savedKeys = customMap[m.id];
      if (Array.isArray(savedKeys) && savedKeys.length > 0) {
        return (
          Math.round(
            m.relics.reduce(
              (a, r) => a + calcHsrCustomRelicScore(r, savedKeys),
              0
            ) * 10
          ) / 10
        );
      }
      const preset = inferHsrPreset(m);
      return (
        Math.round(
          m.relics.reduce(
            (a, r) => a + calcHsrRelicScore(r, preset.scoreBasis),
            0
          ) * 10
        ) / 10
      );
    });
  }, [partyMembers, selectedChar, totalScore, useCustomEffective, customEffectiveStats]);

  const partyTotalScore = useMemo(() => {
    return (
      Math.round(partyMemberScores.reduce((sum, s) => sum + s, 0) * 10) / 10
    );
  }, [partyMemberScores]);

  return (
    <div className="h-app">
      {/* UID検索フォーム（取得済み時は自動折りたたみ） */}
      <section className={`h-panel ${player && !isSearchOpen ? "is-collapsed" : ""}`}>
        {player && !isSearchOpen ? (
          <div className="h-collapsed-bar">
            <div className="h-collapsed-info">
              <span className="h-done-badge">✓ 取得済み</span>
              <strong>{player.nickname}</strong>
              <span className="h-note">
                {player.isDemo ? "デモデータ" : `UID: ${player.uid}`} ／ 開拓Lv.{player.level}
              </span>
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {!player.isDemo && (
                <button
                  type="button"
                  className="h-btn h-btn--mini"
                  onClick={() => fetchByUid(player.uid)}
                  disabled={loading}
                >
                  {loading ? "更新中..." : "↻ 最新を取得"}
                </button>
              )}
              <button
                type="button"
                className="h-btn h-btn--mini"
                onClick={() => setIsSearchOpen(true)}
              >
                UID変更・検索 ▾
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
                <span className="h-note">別のUIDを検索・切り替え</span>
                <button
                  type="button"
                  className="h-btn h-btn--mini"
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
              className="h-search-form"
            >
              <div className="h-search-row">
                <input
                  type="text"
                  inputMode="numeric"
                  className="h-input"
                  value={uidInput}
                  onChange={(e) => setUidInput(e.target.value)}
                  placeholder="UID（9〜10桁）を入力"
                  maxLength={10}
                />
                <button
                  type="submit"
                  className="h-btn h-btn--primary"
                  disabled={loading}
                >
                  {loading ? "取得中..." : "取得"}
                </button>
              </div>
              <div className="h-search-sub">
                <button
                  type="button"
                  className="h-btn h-btn--mini"
                  onClick={handleLoadDemo}
                >
                  サンプルで試す
                </button>
                <p className="h-note">
                  ※漫遊プロフィールの公開キャラを取得
                </p>
              </div>
            </form>

            {error && (
              <p className="h-alert" role="alert">
                {error}
              </p>
            )}

            {savedUids.length > 0 && (
              <div className="h-uid-chips">
                {savedUids.map((item) => (
                  <button
                    key={item.uid}
                    type="button"
                    className="h-uid-chip"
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

      {/* スクショ・カメラAI遺物スキャナー（未装備OK） */}
      <HsrRelicScannerSection />

      {player && (
        <>
          {/* メイン3タブ（ラインアイコン統一） */}
          <nav className="h-main-tabs" role="tablist" aria-label="機能切替">
            <button
              type="button"
              role="tab"
              aria-selected={mainTab === "character"}
              className={`h-main-tab ${mainTab === "character" ? "is-active" : ""}`}
              onClick={() => setMainTab("character")}
            >
              <span className="h-tab-title">
                <svg className="h-tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 2l2.6 6.4L21 11l-6.4 2.6L12 20l-2.6-6.4L3 11l6.4-2.6L12 2z" />
                </svg>
                キャラ分析
              </span>
              <small>遺物スコア・速度・ダメ計算</small>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mainTab === "party"}
              className={`h-main-tab ${mainTab === "party" ? "is-active" : ""}`}
              onClick={() => setMainTab("party")}
            >
              <span className="h-tab-title">
                <svg className="h-tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
                4人編成 ({partyMembers.length}/4)
              </span>
              <small>行動順・編成カットイン</small>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mainTab === "ranking"}
              className={`h-main-tab ${mainTab === "ranking" ? "is-active" : ""}`}
              onClick={() => setMainTab("ranking")}
            >
              <span className="h-tab-title">
                <svg className="h-tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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

          {/* キャラ分析タブ */}
          {mainTab === "character" && selectedChar && (
            <>
              <section className="h-panel">
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 10,
                    flexWrap: "wrap",
                    marginBottom: 10,
                  }}
                >
                  <span className="h-kicker">CHARACTER SELECT</span>
                  <button
                    type="button"
                    className="h-btn h-btn--primary h-btn--mini"
                    onClick={() => setIsShareOpen(true)}
                  >
                    ✦ ビルドカード保存
                  </button>
                </div>

                <div className="h-char-tabs" role="tablist">
                  {player.characters.map((ch, idx) => {
                    const active = idx === selectedIndex;
                    return (
                      <button
                        key={`${ch.id}-${idx}`}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        className={`h-char-tab ${active ? "is-active" : ""}`}
                        style={
                          active
                            ? { borderColor: HSR_ELEMENT_COLORS[ch.element] }
                            : undefined
                        }
                        onClick={() => handleSelectChar(idx)}
                      >
                        {ch.iconUrl && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={ch.iconUrl}
                            alt={ch.name}
                            className="h-char-tab__img"
                          />
                        )}
                        <div className="h-char-tab__info">
                          <span className="h-char-tab__name">{ch.name}</span>
                          <span className="h-char-tab__sub">
                            Lv.{ch.level} / {ch.rank}凸・SPD {ch.stats.spd.toFixed(0)}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* キャラ分析5サブタブ */}
              <nav className="h-sub-tabs" role="tablist" aria-label="分析項目">
                <button
                  type="button"
                  role="tab"
                  aria-selected={charSubTab === "score"}
                  className={`h-sub-tab ${charSubTab === "score" ? "is-active" : ""}`}
                  onClick={() => setCharSubTab("score")}
                >
                  <span className="h-sub-tab__label">
                    <svg className="h-tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                    </svg>
                    スコア
                  </span>
                  <small>{totalScore.toFixed(1)}pt</small>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={charSubTab === "stats"}
                  className={`h-sub-tab ${charSubTab === "stats" ? "is-active" : ""}`}
                  onClick={() => setCharSubTab("stats")}
                >
                  <span className="h-sub-tab__label">
                    <svg className="h-tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                    </svg>
                    ステータス
                  </span>
                  <small>Lv.{selectedChar.level}</small>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={charSubTab === "relics"}
                  className={`h-sub-tab ${charSubTab === "relics" ? "is-active" : ""}`}
                  onClick={() => setCharSubTab("relics")}
                >
                  <span className="h-sub-tab__label">
                    <svg className="h-tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3 3-7z" />
                    </svg>
                    遺物(6)
                  </span>
                  <small>{relicScores.length}部位</small>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={charSubTab === "speed"}
                  className={`h-sub-tab ${charSubTab === "speed" ? "is-active" : ""}`}
                  onClick={() => setCharSubTab("speed")}
                >
                  <span className="h-sub-tab__label">
                    <svg className="h-tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <circle cx="12" cy="12" r="10" />
                      <polyline points="12 6 12 12 16 14" />
                    </svg>
                    速度・行動
                  </span>
                  <small>SPD {selectedChar.stats.spd.toFixed(1)}</small>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={charSubTab === "damage"}
                  className={`h-sub-tab ${charSubTab === "damage" ? "is-active" : ""}`}
                  onClick={() => setCharSubTab("damage")}
                >
                  <span className="h-sub-tab__label">
                    <svg className="h-tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                    </svg>
                    ダメ計算
                  </span>
                  <small>
                    {damageResult ? damageResult.expected.toLocaleString() : "-"}
                  </small>
                </button>
              </nav>

              {/* サブタブ1：遺物スコア */}
              {charSubTab === "score" && (
                <section className="h-panel">
                  <div className="h-panel-head">
                    <div>
                      <span className="h-kicker">RELIC SCORE</span>
                      <h2 className="h-panel-title">
                        <span className="h-title-icon" aria-hidden="true">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" /></svg>
                        </span>
                        {selectedChar.name} 遺物スコア
                      </h2>
                    </div>
                    <span className={`h-rank is-${totalRank.tone}`}>
                      {totalRank.rank}
                    </span>
                  </div>

                  <p className="h-score-val">
                    <strong>{totalScore.toFixed(1)}</strong>
                    <span>pt</span>
                  </p>

                  <div className="h-basis-select-wrap">
                    <label className="h-basis-select-label" htmlFor="h-main-basis-select">
                      スコア計算基準
                    </label>
                    <select
                      id="h-main-basis-select"
                      className="h-basis-select"
                      value={useCustomEffective ? "__custom__" : scoreBasis}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === "__custom__") {
                          setUseCustomEffective(true);
                          return;
                        }
                        const nextBasis = val as HsrScoreBasis;
                        setScoreBasis(nextBasis);
                        setCustomEffectiveStats(getHsrStatsForBasis(nextBasis));
                        setUseCustomEffective(false);
                        if (selectedChar) {
                          try {
                            const raw = window.localStorage.getItem("nsproduce_hsr_custom_stats_v1");
                            if (raw) {
                              const map = JSON.parse(raw) as Record<string, HsrEffectiveStatKey[]>;
                              delete map[selectedChar.id];
                              window.localStorage.setItem("nsproduce_hsr_custom_stats_v1", JSON.stringify(map));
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
                      <optgroup label="アタッカー向け（会心あり）">
                        {HSR_SCORE_BASIS_OPTIONS.filter(
                          (opt) => opt.category === "dps"
                        ).map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="特殊・サポート向け（会心なし）">
                        {HSR_SCORE_BASIS_OPTIONS.filter(
                          (opt) => opt.category === "special"
                        ).map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </optgroup>
                    </select>
                  </div>
                  <p className="h-note" style={{ marginBottom: 12 }}>
                    {useCustomEffective
                      ? `カスタム計算中：${customEffectiveStats
                          .map((k) => {
                            const label =
                              HSR_EFFECTIVE_STAT_META.find((m) => m.key === k)
                                ?.label ?? k;
                            return HSR_FLAT_STAT_KEYS.has(k) &&
                              getHsrFlatStatWeight(customEffectiveStats) === 0.5
                              ? `${label}×0.5`
                              : label;
                          })
                          .join(" + ") || "未選択"}`
                      : `式：${HSR_SCORE_BASIS_OPTIONS.find((o) => o.id === scoreBasis)?.formula}`}
                  </p>

                  {effectiveGuide && (() => {
                    const flatWeight = getHsrFlatStatWeight(customEffectiveStats);
                    return (
                    <div className="h-effective-guide">
                      <div className="h-effective-guide__head">
                        <div className="h-effective-guide__meta">
                          <span className="h-effective-role-badge">
                            ✦ {effectiveGuide.roleLabel}（選択 {customEffectiveStats.length}/4）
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
                            className="h-btn h-btn--mini"
                            onClick={handleResetEffectiveStats}
                          >
                            標準に戻す
                          </button>
                        )}
                      </div>
                      <div
                        className="h-effective-toggles"
                        role="group"
                        aria-label="有効ステータスのカスタムON/OFF"
                      >
                        {HSR_EFFECTIVE_STAT_META.map((stat) => {
                          const isFlat = HSR_FLAT_STAT_KEYS.has(stat.key);
                          const isFlatDisabled = isFlat && flatWeight === 0;
                          const isChecked =
                            !isFlatDisabled &&
                            customEffectiveStats.includes(stat.key);
                          const isLimitReached =
                            !isChecked && customEffectiveStats.length >= 4;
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
                              className={`h-effective-toggle ${isChecked ? "is-on" : ""}`}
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
                    className="h-btn h-btn--primary"
                    onClick={() => setIsShareOpen(true)}
                  >
                    ✦ ビルドカードを作成・保存
                  </button>
                </section>
              )}

              {/* サブタブ2：ステータス＆光円錐 */}
              {charSubTab === "stats" && (
                <section className="h-panel">
                  <div className="h-panel-head">
                    <div>
                      <span className="h-kicker">STATUS &amp; LIGHT CONE</span>
                      <h2 className="h-panel-title">
                        <span className="h-title-icon" aria-hidden="true">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 20V10" /><path d="M12 20V4" /><path d="M6 20v-6" /></svg>
                        </span>
                        ステータス＆光円錐
                      </h2>
                    </div>
                    <span className="h-note">
                      {selectedChar.elementLabel} ／ {selectedChar.pathLabel}
                    </span>
                  </div>

                  <div className="h-char-hero">
                    {selectedChar.iconUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={selectedChar.iconUrl}
                        alt={selectedChar.name}
                        className="h-char-hero__img"
                      />
                    )}
                    <div>
                      <h3 style={{ margin: "0 0 4px", fontSize: 18 }}>
                        {selectedChar.name}
                      </h3>
                      <p className="h-note">
                        Lv.{selectedChar.level} ／ 星魂 {selectedChar.rank}凸 ／ 軌跡{" "}
                        {selectedChar.skillLevels.join(" / ")}
                      </p>
                      {selectedChar.setBonuses.length > 0 && (
                        <p className="h-note" style={{ color: "#e4c378", marginTop: 4 }}>
                          {selectedChar.setBonuses
                            .map((s) => `${s.name}(${s.count})`)
                            .join(" ／ ")}
                        </p>
                      )}
                    </div>
                  </div>

                  <dl className="h-stat-grid">
                    <div>
                      <dt>HP</dt>
                      <dd>{selectedChar.stats.hp.toLocaleString()}</dd>
                    </div>
                    <div>
                      <dt>攻撃力</dt>
                      <dd>{selectedChar.stats.atk.toLocaleString()}</dd>
                    </div>
                    <div>
                      <dt>防御力</dt>
                      <dd>{selectedChar.stats.def.toLocaleString()}</dd>
                    </div>
                    <div>
                      <dt>速度（SPD）</dt>
                      <dd>{selectedChar.stats.spd.toFixed(1)}</dd>
                    </div>
                    <div>
                      <dt>会心率</dt>
                      <dd>{selectedChar.stats.critRate.toFixed(1)}%</dd>
                    </div>
                    <div>
                      <dt>会心ダメージ</dt>
                      <dd>{selectedChar.stats.critDmg.toFixed(1)}%</dd>
                    </div>
                    <div>
                      <dt>撃破特効</dt>
                      <dd>{selectedChar.stats.breakEffect.toFixed(1)}%</dd>
                    </div>
                    <div>
                      <dt>効果命中 / 抵抗</dt>
                      <dd>
                        {selectedChar.stats.effectHit.toFixed(1)}% /{" "}
                        {selectedChar.stats.effectRes.toFixed(1)}%
                      </dd>
                    </div>
                    <div>
                      <dt>EP回復効率</dt>
                      <dd>{selectedChar.stats.energyRegen.toFixed(1)}%</dd>
                    </div>
                    <div>
                      <dt>{selectedChar.stats.elemDmgLabel}</dt>
                      <dd>{selectedChar.stats.elemDmgBonus.toFixed(1)}%</dd>
                    </div>
                  </dl>

                  {selectedChar.lightCone && (
                    <div className="h-lc-box">
                      {selectedChar.lightCone.iconUrl && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={selectedChar.lightCone.iconUrl}
                          alt={selectedChar.lightCone.name}
                        />
                      )}
                      <div>
                        <span className="h-kicker">LIGHT CONE</span>
                        <strong style={{ display: "block", fontSize: 15 }}>
                          {selectedChar.lightCone.name}
                        </strong>
                        <span className="h-note">
                          Lv.{selectedChar.lightCone.level} ／ 重畳ランク{" "}
                          {selectedChar.lightCone.rank}（基礎HP{" "}
                          {selectedChar.lightCone.baseHp} / 攻撃{" "}
                          {selectedChar.lightCone.baseAtk} / 防御{" "}
                          {selectedChar.lightCone.baseDef}）
                        </span>
                      </div>
                    </div>
                  )}
                </section>
              )}

              {/* サブタブ3：遺物6部位 */}
              {charSubTab === "relics" && (
                <section className="h-panel">
                  <div className="h-panel-head">
                    <div>
                      <span className="h-kicker">RELICS</span>
                      <h2 className="h-panel-title">
                        <span className="h-title-icon" aria-hidden="true">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2" /><polyline points="2 17 12 22 22 17" /><polyline points="2 12 12 17 22 12" /></svg>
                        </span>
                        遺物（6部位）
                      </h2>
                    </div>
                    <span className="h-note">合計 {totalScore.toFixed(1)} pt</span>
                  </div>

                  <div className="h-relic-grid">
                    {relicScores.map(({ relic, score }) => {
                      const rank = getHsrPieceRank(score);
                      return (
                        <div key={relic.id} className="h-relic-card">
                          <div className="h-relic-card__head">
                            {relic.iconUrl && (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={relic.iconUrl} alt={relic.name} />
                            )}
                            <div style={{ minWidth: 0, flex: 1 }}>
                              <span className="h-kicker">
                                {relic.slotLabel} +{relic.level}
                              </span>
                              <strong style={{ fontSize: 12.5, display: "block" }}>
                                {relic.setName || relic.name}
                              </strong>
                            </div>
                            <span className={`h-rank is-sm is-${rank.tone}`}>
                              {rank.rank}
                            </span>
                          </div>

                          <div className="h-relic-card__main">
                            <span>{relic.mainStat.label}</span>
                            <strong>{relic.mainStat.display}</strong>
                          </div>

                          <ul className="h-relic-card__subs">
                            {relic.substats.map((sub, i) => {
                              const upgrades = sub.count && sub.count > 1 ? sub.count - 1 : 0;
                              return (
                                <li key={`${sub.field}-${i}`}>
                                  <span className="h-sub-label">
                                    {sub.label}
                                    {upgrades > 0 && (
                                      <em className={`h-roll-badge${upgrades >= 3 ? " is-high" : ""}`}>
                                        +{upgrades}
                                      </em>
                                    )}
                                  </span>
                                  <strong>{sub.display}</strong>
                                </li>
                              );
                            })}
                          </ul>

                          <div className="h-relic-card__foot">
                            <span>部位スコア</span>
                            <strong>{score.toFixed(1)} pt</strong>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* サブタブ4：速度＆行動値チェッカー */}
              {charSubTab === "speed" && speedInfo && (
                <section className="h-panel">
                  <div className="h-panel-head">
                    <div>
                      <span className="h-kicker">SPEED &amp; AV</span>
                      <h2 className="h-panel-title">
                        <span className="h-title-icon" aria-hidden="true">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><polyline points="12 7 12 12 15.5 14" /></svg>
                        </span>
                        速度・行動回数
                      </h2>
                    </div>
                  </div>

                  <div className="h-spd-hero">
                    <div className="h-spd-box">
                      <span>現在速度（SPD）</span>
                      <strong>{selectedChar.stats.spd.toFixed(1)}</strong>
                    </div>
                    <div className="h-spd-box">
                      <span>1行動あたり行動値（AV）</span>
                      <strong>{speedInfo.actionValue}</strong>
                    </div>
                    <div className="h-spd-box">
                      <span>次の速度目標まで</span>
                      <strong>
                        {speedInfo.nextBreakpoint
                          ? `+${(
                              speedInfo.nextBreakpoint.spd -
                              selectedChar.stats.spd
                            ).toFixed(1)}`
                          : "最大帯達成"}
                      </strong>
                    </div>
                  </div>

                  <p className="h-note" style={{ marginBottom: 12 }}>
                    忘却の庭（裏庭）累積行動回数：
                    {speedInfo.actionsByCycle
                      .map((c) => `${c.cycle}R目=${c.actions}回`)
                      .join(" ／ ")}
                  </p>

                  <div className="h-bp-list">
                    {HSR_SPEED_BREAKPOINTS.map((bp) => {
                      const reached = selectedChar.stats.spd >= bp.spd;
                      return (
                        <div
                          key={bp.label}
                          className={`h-bp-row ${reached ? "is-reached" : ""}`}
                        >
                          <span>
                            <strong>SPD {bp.label}</strong> — {bp.note}
                          </span>
                          <span style={{ color: reached ? "#6ee7b7" : "#9aa7c4" }}>
                            {reached ? "達成 ✓" : `あと +${(bp.spd - selectedChar.stats.spd).toFixed(1)}`}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* サブタブ5：簡易ダメージ計算機 */}
              {charSubTab === "damage" && damageResult && (
                <section className="h-panel">
                  <div className="h-panel-head">
                    <div>
                      <span className="h-kicker">DAMAGE SIMULATOR</span>
                      <h2 className="h-panel-title">
                        <span className="h-title-icon" aria-hidden="true">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" /></svg>
                        </span>
                        簡易ダメージ計算機
                      </h2>
                    </div>
                  </div>

                  <div className="h-dmg-results">
                    <div className="h-dmg-box">
                      <span>非会心ダメージ</span>
                      <strong>{damageResult.nonCrit.toLocaleString()}</strong>
                    </div>
                    <div className="h-dmg-box">
                      <span>会心ダメージ</span>
                      <strong>{damageResult.crit.toLocaleString()}</strong>
                    </div>
                    <div className="h-dmg-box is-expected">
                      <span>期待値ダメージ</span>
                      <strong>{damageResult.expected.toLocaleString()}</strong>
                    </div>
                  </div>
                  <p className="h-note" style={{ marginBottom: 14 }}>
                    {damageResult.note}
                  </p>

                  <div className="h-dmg-controls">
                    <label className="h-field">
                      <span>計算モード</span>
                      <select
                        value={damageMode}
                        onChange={(e) =>
                          setDamageMode(e.target.value as HsrDamageMode)
                        }
                      >
                        <option value="normal">通常・必殺・追加攻撃（会心あり）</option>
                        <option value="super_break">超撃破ダメージ（会心なし）</option>
                        <option value="dot">持続ダメージ（会心なし）</option>
                      </select>
                    </label>

                    <label className="h-field">
                      <span>参照ステータス</span>
                      <select
                        value={scalingStat}
                        disabled={damageMode === "super_break"}
                        onChange={(e) =>
                          setScalingStat(e.target.value as HsrScalingStat)
                        }
                      >
                        <option value="atk">
                          攻撃力（{selectedChar.stats.atk.toLocaleString()}）
                        </option>
                        <option value="hp">
                          HP（{selectedChar.stats.hp.toLocaleString()}）
                        </option>
                        <option value="def">
                          防御力（{selectedChar.stats.def.toLocaleString()}）
                        </option>
                      </select>
                    </label>

                    <label className="h-field">
                      <span>
                        {damageMode === "super_break"
                          ? "超撃破倍率 %（例：100〜160%）"
                          : "スキル倍率（%）"}
                      </span>
                      <input
                        type="number"
                        step="5"
                        value={skillMultiplier}
                        onChange={(e) =>
                          setSkillMultiplier(Number(e.target.value) || 0)
                        }
                      />
                    </label>

                    {damageMode === "super_break" && (
                      <label className="h-field">
                        <span>削靭値（例：通常10 / スキル20〜30）</span>
                        <input
                          type="number"
                          step="5"
                          value={toughnessReduction}
                          onChange={(e) =>
                            setToughnessReduction(Number(e.target.value) || 0)
                          }
                        />
                      </label>
                    )}

                    <label className="h-field">
                      <span>追加 % バフ（攻撃/HP/防御%）</span>
                      <input
                        type="number"
                        step="5"
                        value={extraPercentBuff}
                        disabled={damageMode === "super_break"}
                        onChange={(e) =>
                          setExtraPercentBuff(Number(e.target.value) || 0)
                        }
                      />
                    </label>

                    <label className="h-field">
                      <span>
                        {damageMode === "super_break"
                          ? "撃破ダメバフ %"
                          : "追加与ダメバフ %（ロビン・サンデー等）"}
                      </span>
                      <input
                        type="number"
                        step="5"
                        value={extraDmgBonus}
                        onChange={(e) =>
                          setExtraDmgBonus(Number(e.target.value) || 0)
                        }
                      />
                    </label>

                    <label className="h-field">
                      <span>被ダメージアップ %（椒丘・トパーズ等）</span>
                      <input
                        type="number"
                        step="5"
                        value={vulnerability}
                        onChange={(e) =>
                          setVulnerability(Number(e.target.value) || 0)
                        }
                      />
                    </label>

                    <label className="h-field">
                      <span>防御ダウン・無視 %（ペラ・銀狼等）</span>
                      <input
                        type="number"
                        step="5"
                        min="0"
                        max="100"
                        value={defShred}
                        onChange={(e) =>
                          setDefShred(Number(e.target.value) || 0)
                        }
                      />
                    </label>

                    <label className="h-field">
                      <span>耐性貫通 %（ルアン・メェイ等）</span>
                      <input
                        type="number"
                        step="5"
                        value={resPen}
                        onChange={(e) =>
                          setResPen(Number(e.target.value) || 0)
                        }
                      />
                    </label>

                    <label className="h-field">
                      <span>敵レベル / 敵耐性(%)</span>
                      <div style={{ display: "flex", gap: 6 }}>
                        <input
                          type="number"
                          style={{ width: "50%" }}
                          value={enemyLevel}
                          onChange={(e) =>
                            setEnemyLevel(Number(e.target.value) || 95)
                          }
                        />
                        <input
                          type="number"
                          style={{ width: "50%" }}
                          value={enemyRes}
                          onChange={(e) =>
                            setEnemyRes(Number(e.target.value) || 0)
                          }
                        />
                      </div>
                    </label>

                    <label className="h-field">
                      <span>弱点撃破状態</span>
                      <select
                        value={enemyBroken ? "yes" : "no"}
                        onChange={(e) => setEnemyBroken(e.target.value === "yes")}
                      >
                        <option value="no">非撃破（×0.9）</option>
                        <option value="yes">弱点撃破中（×1.0）</option>
                      </select>
                    </label>
                  </div>
                </section>
              )}
            </>
          )}

          {/* 4人編成＆速度タブ */}
          {mainTab === "party" && (
            <section className="h-panel">
              <div className="h-panel-head">
                <div>
                  <span className="h-kicker">4-PARTY</span>
                  <h2 className="h-panel-title">
                    4人編成（{partyMembers.length}/4）
                  </h2>
                </div>
                <button
                  type="button"
                  className="h-btn h-btn--primary h-btn--mini"
                  disabled={partyMembers.length === 0}
                  onClick={() => setIsPartyCardOpen(true)}
                >
                  ✦ 編成カード作成
                </button>
              </div>

              <div className="h-party-picker">
                {player.characters.map((ch, idx) => {
                  const isSel = partyIndices.includes(idx);
                  const disabled = partyIndices.length >= 4 && !isSel;
                  return (
                    <button
                      key={`pick-${ch.id}-${idx}`}
                      type="button"
                      className={`h-party-pill ${isSel ? "is-selected" : ""}`}
                      disabled={disabled}
                      onClick={() => handleToggleParty(idx)}
                    >
                      {ch.iconUrl && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={ch.iconUrl} alt="" />
                      )}
                      <span>{ch.name}</span>
                      <small style={{ color: "#e4c378" }}>
                        SPD {ch.stats.spd.toFixed(0)}
                      </small>
                    </button>
                  );
                })}
              </div>

              {partyMembers.length > 0 && (
                <>
                  <p className="h-note" style={{ marginBottom: 10 }}>
                    編成合計スコア（役割別自動計算）：
                    <strong style={{ color: "#e4c378", fontSize: 15 }}>
                      {" "}
                      {partyTotalScore.toFixed(1)} pt
                    </strong>
                  </p>

                  <div className="h-bp-list">
                    {[...partyMembers]
                      .sort((a, b) => b.stats.spd - a.stats.spd)
                      .map((m, rankIdx) => (
                        <div key={`order-${m.id}`} className="h-bp-row is-reached">
                          <span>
                            <strong>#{rankIdx + 1} {m.name}</strong>（{m.pathLabel}・
                            {m.elementLabel}）
                          </span>
                          <span>
                            SPD <strong>{m.stats.spd.toFixed(1)}</strong> ／ AV{" "}
                            {calcSpeedAnalysis(m.stats.spd).actionValue}
                          </span>
                        </div>
                      ))}
                  </div>
                </>
              )}
            </section>
          )}

          {/* ランキングタブ */}
          {mainTab === "ranking" && (
            <HsrRankingSection
              player={player}
              selectedChar={selectedChar}
              scoreBasis={scoreBasis}
              totalScore={totalScore}
              partyMembers={partyMembers}
              onSelectCharacterIndex={(idx) => {
                handleSelectChar(idx);
                setMainTab("character");
              }}
              onInspectUid={(uid) => {
                fetchByUid(uid);
                setMainTab("character");
              }}
            />
          )}

          {selectedChar && (
            <HsrShareCardModal
              open={isShareOpen}
              onClose={() => setIsShareOpen(false)}
              player={player}
              character={selectedChar}
              scoreBasis={scoreBasis}
              totalScore={totalScore}
            />
          )}

          <HsrPartyCardModal
            open={isPartyCardOpen}
            onClose={() => setIsPartyCardOpen(false)}
            player={player}
            members={partyMembers}
            memberScores={partyMemberScores}
          />
        </>
      )}
    </div>
  );
}
