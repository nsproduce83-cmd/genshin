"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { TalentSkillOption } from "@/app/api/enka/talents/[avatarId]/route";
import {
  DEMO_PLAYER_DATA,
  SCORE_BASIS_OPTIONS,
  calcArtifactScore,
  calculateGenshinDamage,
  getElementalResonances,
  getPieceRank,
  getTotalRank,
  inferCharacterPreset,
  isLunarOrStellarReaction,
  isTransformativeReaction,
} from "@/libs/genshin/calculator";
import { computePartyBuffsForMain } from "@/libs/genshin/partyBuffs";
import {
  EFFECTIVE_STAT_META,
  GENSHIN_FLAT_STAT_KEYS,
  type EffectiveStatKey,
  calcCustomArtifactScore,
  getCharacterEffectiveGuide,
  getEffectiveStatsForBasis,
  getGenshinFlatStatWeight,
} from "@/libs/genshin/effectiveStats";
import {
  type SavedBuildEntry,
  type SavedPartyEntry,
  type SavedUidEntry,
  deleteSavedBuild,
  deleteSavedParty,
  deleteSavedUid,
  dismissPwaBanner,
  isPwaBannerDismissed,
  loadLastPlayerWithMeta,
  loadSavedBuilds,
  loadSavedParties,
  loadSavedUids,
  saveBuildEntry,
  saveLastPlayer,
  savePartyEntry,
  saveUidEntry,
  toggleMyUid,
} from "@/libs/genshin/storage";
import type {
  ElementType,
  GenshinCharacter,
  GenshinPlayerResponse,
  ReactionType,
  ScalingStat,
  ScoreBasis,
} from "@/libs/genshin/types";
import ArtifactScannerSection from "./ArtifactScannerSection";
import HelpTip from "./HelpTip";
import PartyShareCardModal from "./PartyShareCardModal";
import RankingSection from "./RankingSection";
import ScoreCompareSection from "./ScoreCompareSection";
import ScoreShareCardModal from "./ScoreShareCardModal";

type MainTab = "character" | "party" | "ranking";
type CharSubTab = "score" | "stats" | "artifacts" | "compare" | "damage";

type SectionKey = "vault" | "party";

const INITIAL_SECTIONS: Record<SectionKey, boolean> = {
  vault: false,
  party: true,
};

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const ELEMENT_COLORS: Record<ElementType, string> = {
  Pyro: "#e05a2b",
  Hydro: "#1d8fe1",
  Electro: "#8b46d9",
  Cryo: "#1b9db8",
  Anemo: "#16a085",
  Geo: "#c88a14",
  Dendro: "#3a9d3f",
  Unknown: "#64748b",
};

const REACTION_GROUPS: {
  group: string;
  items: { id: ReactionType; label: string }[];
}[] = [
  {
    group: "通常",
    items: [{ id: "none", label: "反応なし" }],
  },
  {
    group: "増幅反応（蒸発・溶解）",
    items: [
      { id: "vaporize_15", label: "蒸発（炎→水 1.5倍）" },
      { id: "vaporize_20", label: "蒸発（水→炎 2.0倍）" },
      { id: "melt_15", label: "溶解（氷→炎 1.5倍）" },
      { id: "melt_20", label: "溶解（炎→氷 2.0倍）" },
    ],
  },
  {
    group: "激化反応（加算）",
    items: [
      { id: "aggravate", label: "超激化（雷＋草）" },
      { id: "spread", label: "草激化（草＋雷）" },
    ],
  },
  {
    group: "劇変反応（Lv＆熟知依存・防御無視・会心なし）",
    items: [
      { id: "swirl", label: "拡散（風×炎/水/雷/氷）" },
      { id: "overloaded", label: "過負荷（炎×雷）" },
      { id: "electro_charged", label: "感電（雷×水）" },
      { id: "superconduct", label: "超電導（氷×雷）" },
      { id: "burning", label: "燃焼（炎×草・継続）" },
      { id: "shatter", label: "氷砕き（凍結×破砕）" },
      { id: "bloom", label: "開花（水×草）" },
      { id: "hyperbloom", label: "超開花（草原核×雷）" },
      { id: "burgeon", label: "烈開花（草原核×炎）" },
    ],
  },
  {
    group: "月反応・星反応（防御無視・会心対応）",
    items: [
      { id: "lunar_charged", label: "☽ 月感電・扱いダメージ（雷×水）" },
      { id: "lunar_charged_react", label: "☽ 月感電・反応ダメージ（Lv＆熟知）" },
      { id: "lunar_bloom", label: "☽ 月開花・扱いダメージ（草×水）" },
      { id: "lunar_crystallize", label: "☽ 月結晶・扱いダメージ（岩×水）" },
      { id: "stellar_superconduct", label: "✦ 星電導・扱いダメージ（氷×雷）" },
      { id: "stellar_swirl", label: "✦ 星拡散・扱いダメージ（氷×風）" },
    ],
  },
];

export default function GenshinCalculator() {
  const [uidInput, setUidInput] = useState("");
  const [player, setPlayer] = useState<GenshinPlayerResponse | null>(null);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 聖遺物スコア設定・シェアモーダル・編成（最大4人）
  const [scoreBasis, setScoreBasis] = useState<ScoreBasis>("atk");
  const [isShareCardOpen, setIsShareCardOpen] = useState(false);
  const [partyIndices, setPartyIndices] = useState<number[]>([]);
  const [isPartyCardOpen, setIsPartyCardOpen] = useState(false);
  const [partyNameInput, setPartyNameInput] = useState("");
  const [partyCardOverride, setPartyCardOverride] = useState<{
    title: string;
    members: GenshinCharacter[];
    player: GenshinPlayerResponse;
  } | null>(null);

  // ローカル保存データ（UID履歴・マイキャラ帳・お気に入り編成）
  const [savedUids, setSavedUids] = useState<SavedUidEntry[]>([]);
  const [savedBuilds, setSavedBuilds] = useState<SavedBuildEntry[]>([]);
  const [savedParties, setSavedParties] = useState<SavedPartyEntry[]>([]);
  const [vaultTab, setVaultTab] = useState<"builds" | "parties">("builds");
  const [buildSavedFlash, setBuildSavedFlash] = useState(false);
  const [partySavedFlash, setPartySavedFlash] = useState(false);

  // メインタブ（キャラ分析 / 4人編成 / ランキング・保存）＆キャラ分析サブタブ
  const [mainTab, setMainTab] = useState<MainTab>("character");
  const [charSubTab, setCharSubTab] = useState<CharSubTab>("score");
  const [isSearchOpen, setIsSearchOpen] = useState(true);
  const [openSections, setOpenSections] =
    useState<Record<SectionKey, boolean>>(INITIAL_SECTIONS);
  const [isDockExpanded, setIsDockExpanded] = useState(false);
  const [hideDockForFooter, setHideDockForFooter] = useState(false);

  useEffect(() => {
    const footerEl = document.querySelector(".lab-footer");
    if (!footerEl || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        const isVisible = Boolean(entry?.isIntersecting);
        setHideDockForFooter(isVisible);
        if (isVisible) {
          setIsDockExpanded(false);
        }
      },
      { threshold: 0.05 }
    );
    observer.observe(footerEl);
    return () => observer.disconnect();
  }, []);

  const toggleSection = (key: SectionKey) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // PWA インストール案内
  const [showPwaBanner, setShowPwaBanner] = useState(false);
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const uids = loadSavedUids();
    const builds = loadSavedBuilds();
    const parties = loadSavedParties();
    const lastMeta = loadLastPlayerWithMeta();
    const last = lastMeta?.player ?? null;

    setSavedUids(uids);
    setSavedBuilds(builds);
    setSavedParties(parties);

    const myUid = uids.find((u) => u.isMine) ?? uids[0];
    if (myUid) {
      setUidInput(myUid.uid);
    }

    if (last && last.characters.length > 0) {
      setPlayer(last);
      setIsSearchOpen(false);
      setSelectedIndex(0);
      setPartyIndices(last.characters.slice(0, 4).map((_, i) => i));
      const preset = inferCharacterPreset(last.characters[0]);
      setScoreBasis(preset.scoreBasis);
      setScalingStat(preset.scalingStat);

      // 1時間経過 or スキーマ更新時は保存済みUIDでバックグラウンド自動再取得
      if (
        lastMeta?.needsRefresh &&
        !last.isDemo &&
        /^\d{9,10}$/.test(last.uid)
      ) {
        fetch(`/api/enka/${last.uid}`)
          .then((r) => (r.ok ? r.json() : null))
          .then((fresh: GenshinPlayerResponse | null) => {
            if (fresh && Array.isArray(fresh.characters) && fresh.characters.length > 0) {
              setPlayer(fresh);
              saveLastPlayer(fresh);
            }
          })
          .catch(() => {
            // バックグラウンド更新失敗時は既存キャッシュをそのまま維持
          });
      }
    }

    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      ("standalone" in window.navigator &&
        Boolean((window.navigator as { standalone?: boolean }).standalone));
    if (!isStandalone && !isPwaBannerDismissed()) {
      setShowPwaBanner(true);
    }

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      if (!isPwaBannerDismissed()) {
        setShowPwaBanner(true);
      }
    };
    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
    };
  }, []);

  // 簡易ダメージ計算設定
  const [scalingStat, setScalingStat] = useState<ScalingStat>("atk");
  const [skillMultiplier, setSkillMultiplier] = useState(400);
  const [extraFlatBuff, setExtraFlatBuff] = useState(0);
  const [extraPercentBuff, setExtraPercentBuff] = useState(0);
  const [extraDmgBonus, setExtraDmgBonus] = useState(0);
  const [reaction, setReaction] = useState<ReactionType>("none");
  const [enemyLevel, setEnemyLevel] = useState(90);
  const [enemyRes, setEnemyRes] = useState(10);
  const [resShred, setResShred] = useState(0);
  const [defShred, setDefShred] = useState(0);
  const [partyExtraCritRate, setPartyExtraCritRate] = useState(0);
  const [partyExtraCritDmg, setPartyExtraCritDmg] = useState(0);
  const [partyExtraEm, setPartyExtraEm] = useState(0);
  const [appliedPartyLabel, setAppliedPartyLabel] = useState<string | null>(null);
  const [talentSkills, setTalentSkills] = useState<TalentSkillOption[]>([]);
  const [selectedSkillId, setSelectedSkillId] = useState<string>("");
  const [loadingSkills, setLoadingSkills] = useState(false);
  const talentSkillsCacheRef = useRef<
    Map<string, { options: TalentSkillOption[]; recommendedId: string | null }>
  >(new Map());

  const selectedChar = player?.characters[selectedIndex] ?? null;

  // 選択中キャラの天賦倍率（通常・スキル・爆発）を実天賦Lvに合わせて自動取得
  useEffect(() => {
    if (!selectedChar) {
      setTalentSkills([]);
      setSelectedSkillId("");
      return;
    }
    const levels = (
      selectedChar.talents && selectedChar.talents.length >= 3
        ? selectedChar.talents.slice(0, 3)
        : [10, 10, 10]
    ).join(",");
    const cacheKey = `${selectedChar.avatarId}:${levels}`;
    const cached = talentSkillsCacheRef.current.get(cacheKey);
    if (cached) {
      setTalentSkills(cached.options);
      const rec =
        cached.options.find((o) => o.id === cached.recommendedId) ??
        cached.options[0];
      if (rec) {
        setSelectedSkillId(rec.id);
        setSkillMultiplier(rec.multiplier);
        if (rec.scalingStat !== "atk") {
          setScalingStat(rec.scalingStat);
        }
      } else {
        setSelectedSkillId("");
      }
      return;
    }

    let cancelled = false;
    setLoadingSkills(true);
    fetch(
      `/api/enka/talents/${selectedChar.avatarId}?levels=${encodeURIComponent(levels)}`
    )
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (
          data: { options?: TalentSkillOption[]; recommendedId?: string | null } | null
        ) => {
          if (cancelled) return;
          const options = Array.isArray(data?.options) ? data.options : [];
          const recommendedId = data?.recommendedId ?? options[0]?.id ?? null;
          talentSkillsCacheRef.current.set(cacheKey, { options, recommendedId });
          setTalentSkills(options);
          const rec =
            options.find((o) => o.id === recommendedId) ?? options[0];
          if (rec) {
            setSelectedSkillId(rec.id);
            setSkillMultiplier(rec.multiplier);
            if (rec.scalingStat !== "atk") {
              setScalingStat(rec.scalingStat);
            }
          } else {
            setSelectedSkillId("");
          }
        }
      )
      .catch(() => {
        if (!cancelled) {
          setTalentSkills([]);
          setSelectedSkillId("");
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingSkills(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedChar]);

  const fetchByUid = async (targetUid: string) => {
    const cleaned = targetUid.trim();
    if (!/^\d{9,10}$/.test(cleaned)) {
      setError("UID は9〜10桁の半角数字で入力してください。");
      return;
    }

    setUidInput(cleaned);
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/enka/${cleaned}`);
      const data = (await res.json()) as GenshinPlayerResponse & {
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || "データの取得に失敗しました。");
        setIsSearchOpen(true);
        return;
      }
      setPlayer(data);
      setIsSearchOpen(false);
      setSelectedIndex(0);
      setPartyIndices(data.characters.slice(0, 4).map((_, i) => i));
      if (data.characters[0]) {
        const preset = inferCharacterPreset(data.characters[0]);
        setScoreBasis(preset.scoreBasis);
        setScalingStat(preset.scalingStat);
      }
      saveLastPlayer(data);
      setSavedUids(
        saveUidEntry({
          uid: data.uid,
          nickname: data.nickname,
          level: data.level,
        })
      );
    } catch {
      setError("通信エラーが発生しました。時間をおいて再度お試しください。");
      setIsSearchOpen(true);
    } finally {
      setLoading(false);
    }
  };

  const handleFetchUid = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetchByUid(uidInput);
  };

  const handleSaveCurrentBuild = () => {
    if (!player || !selectedChar) return;
    const next = saveBuildEntry(
      {
        uid: player.uid,
        nickname: player.nickname,
        scoreBasis,
        useCustomEffective,
        customEffectiveStats,
        totalScore,
        character: selectedChar,
      },
      savedBuilds
    );
    setSavedBuilds(next);
    setBuildSavedFlash(true);
    setTimeout(() => setBuildSavedFlash(false), 2000);
  };

  const handleLoadSavedBuild = (entry: SavedBuildEntry) => {
    setError(null);
    setIsSearchOpen(false);
    setScoreBasis(entry.scoreBasis);
    if (
      entry.useCustomEffective &&
      Array.isArray(entry.customEffectiveStats) &&
      entry.customEffectiveStats.length > 0
    ) {
      setCustomEffectiveStats(entry.customEffectiveStats as EffectiveStatKey[]);
      setUseCustomEffective(true);
    } else {
      const guide = getCharacterEffectiveGuide(entry.character);
      setCustomEffectiveStats(guide.effectiveStats);
      setUseCustomEffective(false);
    }

    if (player && player.characters.length > 0) {
      const existingIdx = player.characters.findIndex(
        (c) =>
          c.avatarId === entry.character.avatarId &&
          c.name === entry.character.name &&
          c.element === entry.character.element
      );
      if (existingIdx !== -1) {
        const updatedChars = player.characters.map((c, i) =>
          i === existingIdx ? entry.character : c
        );
        setPlayer({ ...player, characters: updatedChars });
        setSelectedIndex(existingIdx);
      } else {
        const updatedChars = [...player.characters, entry.character];
        setPlayer({ ...player, characters: updatedChars });
        setSelectedIndex(updatedChars.length - 1);
      }
      return;
    }

    const restoredPlayer: GenshinPlayerResponse = {
      uid: entry.uid,
      nickname: `${entry.nickname}（保存ビルド）`,
      level: 60,
      worldLevel: 8,
      signature: "",
      ttl: 60,
      characters: [entry.character],
    };
    setPlayer(restoredPlayer);
    setSelectedIndex(0);
    setPartyIndices([0]);
  };

  const handleSaveCurrentParty = () => {
    if (!player || partyMembers.length === 0) return;
    const defaultName =
      partyNameInput.trim() ||
      partyMembers.map((m) => m.name).slice(0, 2).join("・") + "編成";
    const next = savePartyEntry({
      name: defaultName,
      uid: player.uid,
      nickname: player.nickname,
      scoreBasis,
      members: partyMembers,
    });
    setSavedParties(next);
    setPartyNameInput("");
    setPartySavedFlash(true);
    setTimeout(() => setPartySavedFlash(false), 2000);
  };

  const handleOpenSavedPartyCard = (entry: SavedPartyEntry) => {
    const snapshotPlayer: GenshinPlayerResponse = {
      uid: entry.uid,
      nickname: entry.nickname,
      level: player?.level ?? 60,
      worldLevel: player?.worldLevel ?? 8,
      signature: "",
      ttl: 60,
      characters: entry.members,
    };
    setScoreBasis(entry.scoreBasis);
    setPartyCardOverride({
      title: entry.name,
      members: entry.members,
      player: snapshotPlayer,
    });
    setIsPartyCardOpen(true);
  };

  const handleInstallPwa = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    setShowPwaBanner(false);
  };

  const handleLoadDemo = () => {
    setError(null);
    setPlayer(DEMO_PLAYER_DATA);
    setIsSearchOpen(false);
    setSelectedIndex(0);
    setPartyIndices(DEMO_PLAYER_DATA.characters.slice(0, 4).map((_, i) => i));
    const preset = inferCharacterPreset(DEMO_PLAYER_DATA.characters[0]);
    setScoreBasis(preset.scoreBasis);
    setScalingStat(preset.scalingStat);
    setSkillMultiplier(721.4);
    setReaction("none");
  };

  const handleTogglePartyMember = (index: number) => {
    setPartyIndices((prev) => {
      if (prev.includes(index)) {
        return prev.filter((i) => i !== index);
      }
      if (prev.length >= 4) {
        return prev;
      }
      return [...prev, index];
    });
  };

  const [useCustomEffective, setUseCustomEffective] = useState(false);
  const [customEffectiveStats, setCustomEffectiveStats] = useState<
    EffectiveStatKey[]
  >(["crit_rate", "crit_dmg", "atk_pct"]);

  // キャラ切替時に保存済みの計算基準・有効ステ設定を自動復元（未保存ならプリセット）
  const applyCharBuildSettings = (
    targetChar: GenshinCharacter,
    buildsList: SavedBuildEntry[]
  ) => {
    const preset = inferCharacterPreset(targetChar);
    const guide = getCharacterEffectiveGuide(targetChar);
    const saved = buildsList.find(
      (b) =>
        b.character.avatarId === targetChar.avatarId &&
        b.character.name === targetChar.name &&
        b.character.element === targetChar.element
    );
    if (saved) {
      setScoreBasis(saved.scoreBasis);
      setScalingStat(preset.scalingStat);
      if (
        saved.useCustomEffective &&
        Array.isArray(saved.customEffectiveStats) &&
        saved.customEffectiveStats.length > 0
      ) {
        setCustomEffectiveStats(
          (saved.customEffectiveStats as EffectiveStatKey[]).slice(0, 3)
        );
        setUseCustomEffective(true);
      } else {
        setCustomEffectiveStats(guide.effectiveStats);
        setUseCustomEffective(false);
      }
    } else {
      setScoreBasis(preset.scoreBasis);
      setScalingStat(preset.scalingStat);
      setCustomEffectiveStats(guide.effectiveStats);
      setUseCustomEffective(false);
    }
  };

  const handleSelectCharacter = (index: number) => {
    setSelectedIndex(index);
    const nextChar = player?.characters[index];
    if (nextChar) {
      applyCharBuildSettings(nextChar, savedBuilds);
    }
  };

  const effectiveGuide = useMemo(
    () => (selectedChar ? getCharacterEffectiveGuide(selectedChar) : null),
    [selectedChar]
  );

  // 初回ロード時やUID再取得時に選択中キャラの保存設定を復元
  const lastRestoredCharKeyRef = useRef<string>("");
  useEffect(() => {
    if (!selectedChar) return;
    const key = `${player?.uid ?? ""}:${selectedChar.avatarId}:${selectedChar.name}:${selectedChar.element}`;
    if (lastRestoredCharKeyRef.current === key) return;
    lastRestoredCharKeyRef.current = key;
    applyCharBuildSettings(selectedChar, savedBuilds);
  }, [selectedChar, player?.uid, savedBuilds]);

  const handleToggleEffectiveStat = (key: EffectiveStatKey) => {
    setCustomEffectiveStats((prev) => {
      let next: EffectiveStatKey[];
      if (prev.includes(key)) {
        next = prev.filter((k) => k !== key);
      } else {
        if (
          GENSHIN_FLAT_STAT_KEYS.has(key) &&
          getGenshinFlatStatWeight(prev) === 0
        ) {
          return prev;
        }
        const candidate = [...prev, key];
        next =
          getGenshinFlatStatWeight(candidate) === 0
            ? candidate.filter((k) => !GENSHIN_FLAT_STAT_KEYS.has(k))
            : candidate;
        if (next.length > 3) return prev;
      }
      setUseCustomEffective(true);
      if (selectedChar && typeof window !== "undefined") {
        try {
          const raw = window.localStorage.getItem("nsproduce_genshin_custom_stats_v1");
          const map = raw ? (JSON.parse(raw) as Record<string, EffectiveStatKey[]>) : {};
          map[`${selectedChar.avatarId}:${selectedChar.element}`] = next;
          window.localStorage.setItem("nsproduce_genshin_custom_stats_v1", JSON.stringify(map));
        } catch {
          // ignore
        }
      }
      return next;
    });
  };

  // 聖遺物スコア集計
  const artifactScores = useMemo(() => {
    if (!selectedChar) return [];
    return selectedChar.artifacts.map((art) => ({
      artifact: art,
      score: useCustomEffective
        ? calcCustomArtifactScore(art, customEffectiveStats)
        : calcArtifactScore(art, scoreBasis),
    }));
  }, [selectedChar, scoreBasis, useCustomEffective, customEffectiveStats]);

  const totalScore = useMemo(() => {
    const sum = artifactScores.reduce((acc, item) => acc + item.score, 0);
    return Math.round(sum * 10) / 10;
  }, [artifactScores]);

  const totalRank = getTotalRank(totalScore);

  // 4人編成の選択候補（現在の展示棚キャラ ＋ マイキャラ帳に保存済みの別キャラ）
  const partyCandidateChars = useMemo(() => {
    const list: Array<{
      key: string;
      char: GenshinCharacter;
      isSavedExtra: boolean;
      savedEntry?: SavedBuildEntry;
    }> = [];
    const seenIds = new Set<number>();
    if (player) {
      player.characters.forEach((char, idx) => {
        seenIds.add(char.avatarId);
        list.push({
          key: `cur-${char.avatarId}-${idx}`,
          char,
          isSavedExtra: false,
        });
      });
    }
    // 保存済み別キャラは追加順を安定させるため保存日時昇順で末尾に追加（既存選択インデックスがズレないようにする）
    const extraSaved = [...savedBuilds].reverse();
    for (const entry of extraSaved) {
      if (seenIds.has(entry.character.avatarId)) continue;
      seenIds.add(entry.character.avatarId);
      list.push({
        key: `saved-${entry.id}`,
        char: entry.character,
        isSavedExtra: true,
        savedEntry: entry,
      });
    }
    return list;
  }, [player, savedBuilds]);

  // 編成メンバー＆元素共鳴・編成スコア
  const partyMembers = useMemo(() => {
    return partyIndices
      .map((idx) => partyCandidateChars[idx]?.char)
      .filter((c): c is NonNullable<typeof c> => Boolean(c));
  }, [partyCandidateChars, partyIndices]);

  const partyResonances = useMemo(
    () => getElementalResonances(partyMembers),
    [partyMembers]
  );

  const partyMemberScores = useMemo(() => {
    let customMap: Record<string, EffectiveStatKey[]> = {};
    if (typeof window !== "undefined") {
      try {
        const raw = window.localStorage.getItem("nsproduce_genshin_custom_stats_v1");
        if (raw) customMap = JSON.parse(raw) as Record<string, EffectiveStatKey[]>;
      } catch {
        // ignore
      }
    }
    return partyMembers.map((char) => {
      // 現在選択中のキャラは未保存のカスタム変更も含めてライブ反映
      if (
        selectedChar &&
        char.avatarId === selectedChar.avatarId &&
        char.name === selectedChar.name &&
        char.element === selectedChar.element
      ) {
        return totalScore;
      }
      const localCustom = customMap[`${char.avatarId}:${char.element}`];
      if (Array.isArray(localCustom) && localCustom.length > 0) {
        return (
          Math.round(
            char.artifacts.reduce(
              (aSum, art) => aSum + calcCustomArtifactScore(art, localCustom),
              0
            ) * 10
          ) / 10
        );
      }
      const saved = savedBuilds.find(
        (b) =>
          b.character.avatarId === char.avatarId &&
          b.character.name === char.name &&
          b.character.element === char.element
      );
      if (
        saved?.useCustomEffective &&
        Array.isArray(saved.customEffectiveStats) &&
        saved.customEffectiveStats.length > 0
      ) {
        return (
          Math.round(
            char.artifacts.reduce(
              (aSum, art) =>
                aSum +
                calcCustomArtifactScore(
                  art,
                  saved.customEffectiveStats as EffectiveStatKey[]
                ),
              0
            ) * 10
          ) / 10
        );
      }
      const basis = saved?.scoreBasis ?? inferCharacterPreset(char).scoreBasis;
      return (
        Math.round(
          char.artifacts.reduce(
            (aSum, art) => aSum + calcArtifactScore(art, basis),
            0
          ) * 10
        ) / 10
      );
    });
  }, [partyMembers, selectedChar, totalScore, savedBuilds, useCustomEffective, customEffectiveStats]);

  const partyTotalScore = useMemo(() => {
    const sum = partyMemberScores.reduce((acc, s) => acc + s, 0);
    return Math.round(sum * 10) / 10;
  }, [partyMemberScores]);

  // 1番目キャラに対する編成バフ・デバフ理論値＆現在ステータスとの比較
  const partyMainComparison = useMemo(() => {
    if (partyMembers.length === 0) return null;
    const main = partyMembers[0];
    const preset = inferCharacterPreset(main);
    const buffs = computePartyBuffsForMain(partyMembers, preset.scalingStat);

    const getStatPair = (stat: ScalingStat) => {
      if (stat === "hp") return { total: main.stats.maxHp, base: main.stats.baseHp };
      if (stat === "def") return { total: main.stats.def, base: main.stats.baseDef };
      if (stat === "em") return { total: main.stats.em, base: 0 };
      return { total: main.stats.atk, base: main.stats.baseAtk };
    };
    const { total: statTotal, base: statBase } = getStatPair(preset.scalingStat);

    const soloDmg = calculateGenshinDamage({
      charLevel: main.level,
      scalingStat: preset.scalingStat,
      statTotal,
      statBase,
      extraFlatBuff: 0,
      extraPercentBuff: 0,
      skillMultiplier,
      critRate: main.stats.critRate,
      critDmg: main.stats.critDmg,
      em: main.stats.em,
      elemDmgBonus: main.stats.elemDmgBonus,
      extraDmgBonus: 0,
      reaction,
      enemyLevel,
      enemyRes,
      resShred: 0,
      defShred: 0,
    });

    const buffedDmg = calculateGenshinDamage({
      charLevel: main.level,
      scalingStat: preset.scalingStat,
      statTotal,
      statBase,
      extraFlatBuff: buffs.extraFlatBuff,
      extraPercentBuff: buffs.extraPercentBuff,
      skillMultiplier,
      critRate: main.stats.critRate + buffs.critRate,
      critDmg: main.stats.critDmg + buffs.critDmg,
      em: main.stats.em + buffs.emFlat,
      elemDmgBonus: main.stats.elemDmgBonus,
      extraDmgBonus: buffs.dmgBonus,
      reaction,
      enemyLevel,
      enemyRes,
      resShred: buffs.resShred,
      defShred: buffs.defShred,
    });

    const boostedAtk = Math.round(
      main.stats.atk + buffs.atkFlat + main.stats.baseAtk * (buffs.atkPct / 100)
    );
    const boostedHp = Math.round(
      main.stats.maxHp + main.stats.baseHp * (buffs.hpPct / 100)
    );
    const boostedDef = Math.round(
      main.stats.def + buffs.defFlat + main.stats.baseDef * (buffs.defPct / 100)
    );
    const boostedEm = Math.round(main.stats.em + buffs.emFlat);
    const boostedCritRate = Math.min(100, main.stats.critRate + buffs.critRate);
    const boostedCritDmg = main.stats.critDmg + buffs.critDmg;
    const boostedDmgBonus = main.stats.elemDmgBonus + buffs.dmgBonus;

    const gainRatio =
      soloDmg.expected > 0 ? buffedDmg.expected / soloDmg.expected : 1;

    return {
      main,
      scalingStat: preset.scalingStat,
      buffs,
      soloDmg,
      buffedDmg,
      gainRatio,
      boostedAtk,
      boostedHp,
      boostedDef,
      boostedEm,
      boostedCritRate,
      boostedCritDmg,
      boostedDmgBonus,
    };
  }, [partyMembers, skillMultiplier, reaction, enemyLevel, enemyRes]);

  const handleApplyPartyBuffsToDamage = () => {
    if (!partyMainComparison || partyIndices.length === 0) return;
    const { main, scalingStat: mainScaling, buffs } = partyMainComparison;
    const mainIdx = partyIndices[0];
    const candidate = partyCandidateChars[mainIdx];
    if (candidate?.isSavedExtra && candidate.savedEntry) {
      // 保存済みキャラが1番目の場合はそのスナップショットを一時的に読み込んで反映
      handleLoadSavedBuild(candidate.savedEntry);
    } else if (player && mainIdx < player.characters.length) {
      setSelectedIndex(mainIdx);
    }
    const preset = inferCharacterPreset(main);
    setScoreBasis(preset.scoreBasis);
    setScalingStat(mainScaling);
    setExtraFlatBuff(buffs.extraFlatBuff);
    setExtraPercentBuff(buffs.extraPercentBuff);
    setExtraDmgBonus(buffs.dmgBonus);
    setResShred(buffs.resShred);
    setDefShred(buffs.defShred);
    setPartyExtraCritRate(buffs.critRate);
    setPartyExtraCritDmg(buffs.critDmg);
    setPartyExtraEm(buffs.emFlat);
    setAppliedPartyLabel(partyMembers.map((m) => m.name).join(" / "));
    setMainTab("character");
    setCharSubTab("damage");
  };

  const handleResetPartyBuffs = () => {
    setExtraFlatBuff(0);
    setExtraPercentBuff(0);
    setExtraDmgBonus(0);
    setResShred(0);
    setDefShred(0);
    setPartyExtraCritRate(0);
    setPartyExtraCritDmg(0);
    setPartyExtraEm(0);
    setAppliedPartyLabel(null);
  };

  // ダメージ計算結果
  const isSpecialReaction = isLunarOrStellarReaction(reaction);
  const isTransformative = isTransformativeReaction(reaction);
  const isDefIgnored = isSpecialReaction || isTransformative;
  const isLvOnlyReaction =
    isTransformative || reaction === "lunar_charged_react";

  const damageResult = useMemo(() => {
    if (!selectedChar) return null;
    const statTotal =
      scalingStat === "hp"
        ? selectedChar.stats.maxHp
        : scalingStat === "def"
          ? selectedChar.stats.def
          : scalingStat === "em"
            ? selectedChar.stats.em
            : selectedChar.stats.atk;
    const statBase =
      scalingStat === "hp"
        ? selectedChar.stats.baseHp
        : scalingStat === "def"
          ? selectedChar.stats.baseDef
          : scalingStat === "em"
            ? 0
            : selectedChar.stats.baseAtk;

    return calculateGenshinDamage({
      charLevel: selectedChar.level,
      scalingStat,
      statTotal,
      statBase,
      extraFlatBuff,
      extraPercentBuff,
      skillMultiplier,
      critRate: selectedChar.stats.critRate + partyExtraCritRate,
      critDmg: selectedChar.stats.critDmg + partyExtraCritDmg,
      em: selectedChar.stats.em + partyExtraEm,
      elemDmgBonus: selectedChar.stats.elemDmgBonus,
      extraDmgBonus,
      reaction,
      enemyLevel,
      enemyRes,
      resShred,
      defShred,
    });
  }, [
    selectedChar,
    scalingStat,
    extraFlatBuff,
    extraPercentBuff,
    skillMultiplier,
    partyExtraCritRate,
    partyExtraCritDmg,
    partyExtraEm,
    extraDmgBonus,
    reaction,
    enemyLevel,
    enemyRes,
    resShred,
    defShred,
  ]);

  const soloBaselineDamage = useMemo(() => {
    if (!selectedChar || !appliedPartyLabel) return null;
    const statTotal =
      scalingStat === "hp"
        ? selectedChar.stats.maxHp
        : scalingStat === "def"
          ? selectedChar.stats.def
          : scalingStat === "em"
            ? selectedChar.stats.em
            : selectedChar.stats.atk;
    const statBase =
      scalingStat === "hp"
        ? selectedChar.stats.baseHp
        : scalingStat === "def"
          ? selectedChar.stats.baseDef
          : scalingStat === "em"
            ? 0
            : selectedChar.stats.baseAtk;
    return calculateGenshinDamage({
      charLevel: selectedChar.level,
      scalingStat,
      statTotal,
      statBase,
      extraFlatBuff: 0,
      extraPercentBuff: 0,
      skillMultiplier,
      critRate: selectedChar.stats.critRate,
      critDmg: selectedChar.stats.critDmg,
      em: selectedChar.stats.em,
      elemDmgBonus: selectedChar.stats.elemDmgBonus,
      extraDmgBonus: 0,
      reaction,
      enemyLevel,
      enemyRes,
      resShred: 0,
      defShred: 0,
    });
  }, [
    selectedChar,
    appliedPartyLabel,
    scalingStat,
    skillMultiplier,
    reaction,
    enemyLevel,
    enemyRes,
  ]);

  const accentColor = selectedChar
    ? ELEMENT_COLORS[selectedChar.element]
    : "#38a3e8";

  return (
    <div className="g-app">
      {/* 使い方 3ステップガイド */}
      <ol className="g-steps-bar" aria-label="使い方ステップ">
        <li className={`g-step-item ${!player ? "is-current" : "is-done"}`}>
          <span className="g-step-num">{player ? "✓" : "1"}</span>
          <span>UID取得</span>
        </li>
        <li className="g-step-sep" aria-hidden="true">›</li>
        <li className={`g-step-item ${player ? "is-current" : ""}`}>
          <span className="g-step-num">2</span>
          <span>キャラ / 編成を選択</span>
        </li>
        <li className="g-step-sep" aria-hidden="true">›</li>
        <li className={`g-step-item ${player ? "is-current" : ""}`}>
          <span className="g-step-num">3</span>
          <span>スコア＆カード確認</span>
        </li>
      </ol>

      {/* STEP 1: UID 検索フォーム（取得済み時は自動でコンパクトに折りたたむ） */}
      <section
        className={`g-search-card ${player && !isSearchOpen ? "is-collapsed" : ""}`}
      >
        {player && !isSearchOpen ? (
          <div className="g-search-collapsed-bar">
            <div className="g-search-collapsed-info">
              <span className="g-search-done-badge">✓ 取得済み</span>
              <strong className="g-search-collapsed-name">
                {player.nickname}
              </strong>
              <span className="g-search-collapsed-uid">
                {player.isDemo ? "デモデータ" : `UID: ${player.uid}`}
              </span>
            </div>
            <div className="g-search-collapsed-actions">
              {!player.isDemo && (
                <button
                  type="button"
                  className="g-btn g-btn--mini"
                  onClick={() => fetchByUid(player.uid)}
                  disabled={loading}
                >
                  {loading ? "更新中..." : "↻ 最新を取得"}
                </button>
              )}
              <button
                type="button"
                className="g-btn g-btn--mini"
                onClick={() => setIsSearchOpen(true)}
                aria-expanded={false}
              >
                UID変更・検索 ▾
              </button>
            </div>
          </div>
        ) : (
          <>
            {player && (
              <div className="g-search-open-head">
                <span className="g-search-open-head__label">
                  別のUIDを検索・切り替え
                </span>
                <button
                  type="button"
                  className="g-btn g-btn--mini"
                  onClick={() => setIsSearchOpen(false)}
                  aria-expanded={true}
                >
                  閉じる ▴
                </button>
              </div>
            )}

            <form onSubmit={handleFetchUid} className="g-search-form">
              <div className="g-search-input-wrap">
                <label htmlFor="uid-input" className="g-sr-only">
                  原神 UID
                </label>
                <input
                  id="uid-input"
                  type="text"
                  inputMode="numeric"
                  value={uidInput}
                  onChange={(e) => setUidInput(e.target.value)}
                  placeholder="原神の UID（9〜10桁の数字）を入力 例：800000000"
                  className="g-search-input"
                  maxLength={10}
                />
                <button
                  type="submit"
                  className="g-btn g-btn--primary"
                  disabled={loading}
                >
                  {loading ? "取得中..." : "ビルドを取得"}
                </button>
              </div>
              <div className="g-search-actions">
                <button
                  type="button"
                  className="g-btn g-btn--ghost"
                  onClick={handleLoadDemo}
                >
                  サンプルで試す（4キャラ編成）
                </button>
                <div className="g-search-tip-inline">
                  <span>公開設定について</span>
                  <HelpTip label="キャラ取得の注意点" align="left">
                    <strong>取得できないときは？</strong>
                    <p>
                      原神ゲーム内の「プロフィール編集」で
                      <strong>キャラクター詳細を公開</strong>
                      を ON にしてから、約1〜2分後に再取得してください。
                    </p>
                  </HelpTip>
                </div>
              </div>
            </form>

            {error && (
              <p className="g-alert" role="alert">
                {error}
              </p>
            )}

            {/* 保存済みマイUID＆履歴 */}
            {savedUids.length > 0 && (
              <div className="g-saved-uids">
                <span className="g-saved-uids__label">
                  保存済み UID（タップで最新取得）
                </span>
                <div className="g-saved-uids__list">
                  {savedUids.map((item) => (
                    <div
                      key={item.uid}
                      className={`g-uid-chip ${item.isMine ? "is-mine" : ""}`}
                    >
                      <button
                        type="button"
                        className="g-uid-chip__star"
                        onClick={() => setSavedUids(toggleMyUid(item.uid))}
                        title={item.isMine ? "マイUIDを解除" : "マイUIDに設定"}
                        aria-label="マイUID切替"
                      >
                        {item.isMine ? "★" : "☆"}
                      </button>
                      <button
                        type="button"
                        className="g-uid-chip__main"
                        onClick={() => fetchByUid(item.uid)}
                        disabled={loading}
                      >
                        <strong>{item.nickname}</strong>
                        <span>{item.uid}</span>
                      </button>
                      <button
                        type="button"
                        className="g-uid-chip__del"
                        onClick={() => setSavedUids(deleteSavedUid(item.uid))}
                        aria-label={`${item.uid}を履歴から削除`}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </section>

      {/* スクショ・カメラで単体聖遺物スコア判定（UID不要・未装備OK） */}
      <ArtifactScannerSection />

      {/* マイキャラ帳＆お気に入り編成（未読み込み時はここに表示、読み込み後は「ランキング・保存」タブへ集約） */}
      {!player && (savedBuilds.length > 0 || savedParties.length > 0) && (
        <section className="g-panel g-acc-panel">
          <button
            type="button"
            className="g-acc-trigger"
            aria-expanded={openSections.vault}
            onClick={() => toggleSection("vault")}
          >
            <div className="g-acc-trigger__left">
              <span className="g-acc-icon is-gold" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
                </svg>
              </span>
              <div className="g-acc-trigger__titles">
                <span className="g-kicker">MY STORAGE (LOCAL)</span>
                <h2 className="g-panel-title">保存済みビルド＆お気に入り編成</h2>
              </div>
            </div>
            <div className="g-acc-trigger__right">
              <span className="g-acc-summary">
                ビルド {savedBuilds.length}件 ／ 編成 {savedParties.length}件
              </span>
              <span
                className={`g-acc-chevron ${openSections.vault ? "is-open" : ""}`}
                aria-hidden="true"
              >
                ▾
              </span>
            </div>
          </button>

          {openSections.vault && (
            <div className="g-acc-body">
              <div className="g-vault-head">
                <div className="g-card-segmented">
                  <button
                    type="button"
                    className={vaultTab === "builds" ? "is-active" : ""}
                    onClick={() => setVaultTab("builds")}
                  >
                    マイキャラ帳（{savedBuilds.length}）
                  </button>
                  <button
                    type="button"
                    className={vaultTab === "parties" ? "is-active" : ""}
                    onClick={() => setVaultTab("parties")}
                  >
                    お気に入り編成（{savedParties.length}）
                  </button>
                </div>
              </div>

              {vaultTab === "builds" ? (
                savedBuilds.length > 0 ? (
                  <div className="g-vault-grid">
                    {savedBuilds.map((item) => {
                      const r = getTotalRank(item.totalScore);
                      return (
                        <div key={item.id} className="g-vault-card">
                          <button
                            type="button"
                            className="g-vault-card__body"
                            onClick={() => handleLoadSavedBuild(item)}
                          >
                            {item.character.iconUrl && (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={item.character.iconUrl}
                                alt={item.character.name}
                                className="g-vault-card__img"
                              />
                            )}
                            <div className="g-vault-card__info">
                              <strong>{item.character.name}</strong>
                              <span>
                                Lv.{item.character.level} /{" "}
                                {item.character.constellation}凸 •{" "}
                                {item.totalScore.toFixed(1)}pt ({r.rank})
                              </span>
                              <small>
                                {new Date(item.savedAt).toLocaleDateString(
                                  "ja-JP"
                                )}{" "}
                                保存
                              </small>
                            </div>
                          </button>
                          <button
                            type="button"
                            className="g-vault-card__del"
                            onClick={() =>
                              setSavedBuilds(deleteSavedBuild(item.id))
                            }
                            aria-label="保存ビルドを削除"
                          >
                            ×
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="g-resonance-empty">
                    保存されたキャラビルドはまだありません。スコアカードの「★ このビルドを保存」から追加できます。
                  </p>
                )
              ) : savedParties.length > 0 ? (
                <div className="g-vault-grid">
                  {savedParties.map((entry) => {
                    const resList = getElementalResonances(entry.members);
                    return (
                      <div key={entry.id} className="g-vault-card">
                        <button
                          type="button"
                          className="g-vault-card__body"
                          onClick={() => handleOpenSavedPartyCard(entry)}
                        >
                          <div className="g-vault-party-icons">
                            {entry.members.slice(0, 4).map((m, i) =>
                              m.iconUrl ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  key={`${m.avatarId}-${i}`}
                                  src={m.iconUrl}
                                  alt={m.name}
                                />
                              ) : null
                            )}
                          </div>
                          <div className="g-vault-card__info">
                            <strong>{entry.name}</strong>
                            <span>
                              {entry.members.map((m) => m.name).join(" / ")}
                            </span>
                            <small>
                              {resList.length > 0
                                ? resList.map((r) => r.name).join("・")
                                : "共鳴なし"}{" "}
                              • タップでカード表示
                            </small>
                          </div>
                        </button>
                        <button
                          type="button"
                          className="g-vault-card__del"
                          onClick={() =>
                            setSavedParties(deleteSavedParty(entry.id))
                          }
                          aria-label="保存編成を削除"
                        >
                          ×
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="g-resonance-empty">
                  保存された編成はまだありません。下の4人編成パネルから保存できます。
                </p>
              )}
            </div>
          )}
        </section>
      )}

      {/* STEP 2 & 3: メインタブ切替（キャラ分析 / 4人編成 / ランキング・保存） */}
      {player && (
        <>
          <nav className="g-main-tabs" role="tablist" aria-label="機能切替タブ">
            <button
              type="button"
              role="tab"
              aria-selected={mainTab === "character"}
              className={`g-main-tab ${mainTab === "character" ? "is-active" : ""}`}
              onClick={() => setMainTab("character")}
            >
              <span className="g-main-tab__title">
                <svg className="g-tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 2l2.6 6.4L21 11l-6.4 2.6L12 20l-2.6-6.4L3 11l6.4-2.6L12 2z" />
                </svg>
                キャラ分析
              </span>
              <small>ステータス・スコア・計算</small>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mainTab === "party"}
              className={`g-main-tab ${mainTab === "party" ? "is-active" : ""}`}
              onClick={() => setMainTab("party")}
            >
              <span className="g-main-tab__title">
                <svg className="g-tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
                4人編成 ({partyMembers.length}/4)
              </span>
              <small>元素共鳴・編成カード</small>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mainTab === "ranking"}
              className={`g-main-tab ${mainTab === "ranking" ? "is-active" : ""}`}
              onClick={() => setMainTab("ranking")}
            >
              <span className="g-main-tab__title">
                <svg className="g-tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
                  <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
                  <path d="M4 22h16" />
                  <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
                  <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
                  <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
                </svg>
                ランキング・保存
              </span>
              <small>順位比較・マイキャラ帳</small>
            </button>
          </nav>

          {/* プレイヤー情報＆キャラセレクター（キャラ分析タブで表示） */}
          {mainTab === "character" && (
            <section className="g-player-bar">
              <div className="g-player-bar__top">
                <div className="g-player-meta">
                  <strong>{player.nickname}</strong>
                  <span className="g-pill">UID: {player.uid}</span>
                  <span className="g-pill">冒険ランク {player.level}</span>
                  <span className="g-pill">世界ランク {player.worldLevel}</span>
                  {player.isDemo && (
                    <span className="g-pill is-demo">デモ表示中</span>
                  )}
                </div>
                {selectedChar && (
                  <div className="g-player-bar__btns">
                    <button
                      type="button"
                      className="g-btn g-btn--card-launch"
                      onClick={() => setIsShareCardOpen(true)}
                    >
                      ✦ シェア用ビルドカードを見る
                    </button>
                  </div>
                )}
              </div>

              <div className="g-char-tabs" role="tablist" aria-label="キャラクター選択">
                {player.characters.map((char, idx) => {
                  const isActive = idx === selectedIndex;
                  return (
                    <button
                      key={`${char.avatarId}-${idx}`}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      className={`g-char-tab ${isActive ? "is-active" : ""}`}
                      style={
                        isActive
                          ? { borderColor: ELEMENT_COLORS[char.element] }
                          : undefined
                      }
                      onClick={() => handleSelectCharacter(idx)}
                    >
                      {char.iconUrl && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={char.iconUrl}
                          alt={char.name}
                          className="g-char-tab__img"
                        />
                      )}
                      <div className="g-char-tab__info">
                        <span className="g-char-tab__name">{char.name}</span>
                        <span className="g-char-tab__sub">
                          Lv.{char.level} / {char.constellation}凸
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* 編成ビルダー＆元素共鳴チェック（4人編成タブで表示） */}
          {mainTab === "party" && (
          <section className="g-panel g-acc-panel g-party-builder">
            <button
              type="button"
              className="g-acc-trigger"
              aria-expanded={openSections.party}
              onClick={() => toggleSection("party")}
            >
              <div className="g-acc-trigger__left">
                <span className="g-acc-icon is-teal" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                    <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                  </svg>
                </span>
                <div className="g-acc-trigger__titles">
                  <span className="g-kicker">PARTY BUILDER &amp; RESONANCE</span>
                  <h2 className="g-panel-title">
                    4人編成＆元素共鳴チェック（{partyMembers.length}/4人）
                  </h2>
                </div>
              </div>
              <div className="g-acc-trigger__right">
                <span className="g-acc-summary">
                  {partyResonances.length > 0
                    ? partyResonances.map((r) => r.name).join("・")
                    : `合計 ${partyTotalScore.toFixed(1)}pt`}
                </span>
                <span
                  className={`g-acc-chevron ${openSections.party ? "is-open" : ""}`}
                  aria-hidden="true"
                >
                  ▾
                </span>
              </div>
            </button>

            {openSections.party && (
              <div className="g-acc-body">
                {player.characters.length < 4 && (
                  <div className="g-party-notice is-warn" role="note">
                    <strong>
                      展示棚の公開キャラが {player.characters.length}体 のみです
                    </strong>
                    <p>
                      4人編成を組むには、原神ゲーム内のプロフィール「キャラクター展示棚」に4体以上（最大12体）を登録し、「キャラクター詳細を公開」をONにしてから数分後に再取得してください。
                    </p>
                  </div>
                )}

                <p className="g-party-showcase-note">
                  ※編成候補には、原神ゲーム内のプロフィール「キャラクター展示棚（最大12体）」に登録＆公開中のキャラのみ表示されます。お目当てのキャラが見当たらない場合は展示棚へ追加後に再取得してください。
                </p>

                <div className="g-party-builder__head-actions">
                  <input
                    type="text"
                    className="g-party-save-input"
                    value={partyNameInput}
                    onChange={(e) => setPartyNameInput(e.target.value)}
                    placeholder="編成名（例：雷電パ）"
                    maxLength={24}
                  />
                  <button
                    type="button"
                    className="g-btn g-btn--mini"
                    onClick={handleSaveCurrentParty}
                    disabled={partyMembers.length === 0}
                  >
                    {partySavedFlash ? "保存しました ✓" : "★ 編成を保存"}
                  </button>
                  <button
                    type="button"
                    className="g-btn g-btn--mini"
                    onClick={() =>
                      setPartyIndices(
                        player.characters.slice(0, 4).map((_, i) => i)
                      )
                    }
                  >
                    先頭4人
                  </button>
                  <button
                    type="button"
                    className="g-btn g-btn--mini"
                    onClick={() => setPartyIndices([])}
                    disabled={partyMembers.length === 0}
                  >
                    クリア
                  </button>
                  <button
                    type="button"
                    className="g-btn g-btn--card-launch"
                    onClick={() => {
                      setPartyCardOverride(null);
                      setIsPartyCardOpen(true);
                    }}
                    disabled={partyMembers.length === 0}
                  >
                    ✦ 編成カードを見る（{partyMembers.length}人）
                  </button>
                </div>

                {/* メンバー選択トグル（展示棚＋マイキャラ帳保存キャラ） */}
                <div className="g-party-picker">
                  {partyCandidateChars.map(({ key, char, isSavedExtra }, idx) => {
                    const slotPos = partyIndices.indexOf(idx);
                    const isSelected = slotPos !== -1;
                    const isFull = partyIndices.length >= 4 && !isSelected;
                    return (
                      <button
                        key={key}
                        type="button"
                        className={`g-party-pick-pill ${
                          isSelected ? "is-selected" : ""
                        } ${isSavedExtra ? "is-saved-extra" : ""}`}
                        style={
                          isSelected
                            ? ({
                                "--pick-color": ELEMENT_COLORS[char.element],
                              } as React.CSSProperties)
                            : undefined
                        }
                        disabled={isFull}
                        onClick={() => handleTogglePartyMember(idx)}
                      >
                        {isSelected && (
                          <span className="g-party-pick-pill__num">
                            {slotPos + 1}
                          </span>
                        )}
                        {char.iconUrl && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={char.iconUrl}
                            alt=""
                            className="g-party-pick-pill__img"
                          />
                        )}
                        <span>{char.name}</span>
                        {isSavedExtra && (
                          <em className="g-party-pick-pill__saved">★保存</em>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* 発動中の元素共鳴＆編成合計スコア */}
                <div className="g-party-status-row">
                  <div className="g-resonance-box">
                    <span className="g-resonance-box__label">発動中の元素共鳴</span>
                    {partyResonances.length > 0 ? (
                      <div className="g-resonance-list">
                        {partyResonances.map((res) => (
                          <div
                            key={res.id}
                            className="g-resonance-badge"
                            style={
                              { "--res-color": res.color } as React.CSSProperties
                            }
                            title={res.detail}
                          >
                            <strong>✦ {res.name}</strong>
                            <span>{res.shortEffect}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="g-resonance-empty">
                        同じ元素を2人以上選ぶか、4人全員を異なる元素にすると元素共鳴が発動します。
                      </p>
                    )}
                  </div>

                  {partyMembers.length > 0 && (
                    <div className="g-party-score-summary">
                      <span>編成合計スコア</span>
                      <strong>{partyTotalScore.toFixed(1)} pt</strong>
                      <small>
                        平均 {(partyTotalScore / partyMembers.length).toFixed(1)} pt
                      </small>
                    </div>
                  )}
                </div>

                {/* 1番目キャラへの編成バフ・デバフ理論値 ＆ 現在ステータス比較 */}
                {partyMainComparison && (
                  <div className="g-party-buff-card">
                    <div className="g-party-buff-card__head">
                      <div>
                        <span className="g-kicker">SLOT 1 THEORYCRAFT COMPARISON</span>
                        <h3 className="g-party-buff-card__title">
                          1番目「{partyMainComparison.main.name}」現在 vs 編成バフ理論値
                        </h3>
                      </div>
                      <button
                        type="button"
                        className="g-btn g-btn--primary g-btn--mini"
                        onClick={handleApplyPartyBuffsToDamage}
                      >
                        ✦ 1番目キャラのダメージ計算へ渡す →
                      </button>
                    </div>

                    {/* ステータス比較グリッド */}
                    <div className="g-party-compare-grid">
                      {partyMainComparison.scalingStat === "hp" ? (
                        <div className="g-party-compare-item">
                          <span>HP上限</span>
                          <div className="g-party-compare-vals">
                            <small>{partyMainComparison.main.stats.maxHp.toLocaleString()}</small>
                            <em>→</em>
                            <strong>{partyMainComparison.boostedHp.toLocaleString()}</strong>
                            {partyMainComparison.boostedHp > partyMainComparison.main.stats.maxHp && (
                              <b className="is-up">
                                +{(partyMainComparison.boostedHp - partyMainComparison.main.stats.maxHp).toLocaleString()}
                              </b>
                            )}
                          </div>
                        </div>
                      ) : partyMainComparison.scalingStat === "def" ? (
                        <div className="g-party-compare-item">
                          <span>防御力</span>
                          <div className="g-party-compare-vals">
                            <small>{partyMainComparison.main.stats.def.toLocaleString()}</small>
                            <em>→</em>
                            <strong>{partyMainComparison.boostedDef.toLocaleString()}</strong>
                            {partyMainComparison.boostedDef > partyMainComparison.main.stats.def && (
                              <b className="is-up">
                                +{(partyMainComparison.boostedDef - partyMainComparison.main.stats.def).toLocaleString()}
                              </b>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="g-party-compare-item">
                          <span>攻撃力</span>
                          <div className="g-party-compare-vals">
                            <small>{partyMainComparison.main.stats.atk.toLocaleString()}</small>
                            <em>→</em>
                            <strong>{partyMainComparison.boostedAtk.toLocaleString()}</strong>
                            {partyMainComparison.boostedAtk > partyMainComparison.main.stats.atk && (
                              <b className="is-up">
                                +{(partyMainComparison.boostedAtk - partyMainComparison.main.stats.atk).toLocaleString()}
                              </b>
                            )}
                          </div>
                        </div>
                      )}

                      <div className="g-party-compare-item">
                        <span>ダメージバフ</span>
                        <div className="g-party-compare-vals">
                          <small>{partyMainComparison.main.stats.elemDmgBonus.toFixed(1)}%</small>
                          <em>→</em>
                          <strong>{partyMainComparison.boostedDmgBonus.toFixed(1)}%</strong>
                          {partyMainComparison.buffs.dmgBonus > 0 && (
                            <b className="is-up">+{partyMainComparison.buffs.dmgBonus.toFixed(1)}%</b>
                          )}
                        </div>
                      </div>

                      <div className="g-party-compare-item">
                        <span>会心率 / 会心ダメ</span>
                        <div className="g-party-compare-vals">
                          <small>
                            {partyMainComparison.main.stats.critRate.toFixed(1)}% / {partyMainComparison.main.stats.critDmg.toFixed(1)}%
                          </small>
                          <em>→</em>
                          <strong>
                            {partyMainComparison.boostedCritRate.toFixed(1)}% / {partyMainComparison.boostedCritDmg.toFixed(1)}%
                          </strong>
                        </div>
                      </div>

                      <div className="g-party-compare-item">
                        <span>元素熟知 / デバフ</span>
                        <div className="g-party-compare-vals">
                          <small>熟知 {Math.round(partyMainComparison.main.stats.em)}</small>
                          <em>→</em>
                          <strong>{partyMainComparison.boostedEm}</strong>
                          {partyMainComparison.buffs.resShred > 0 && (
                            <b className="is-debuff">耐性-{partyMainComparison.buffs.resShred}%</b>
                          )}
                          {partyMainComparison.buffs.defShred > 0 && (
                            <b className="is-debuff">防御-{partyMainComparison.buffs.defShred}%</b>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* 期待値ダメージ比較バー（単体 vs 編成バフ理論値） */}
                    <div className="g-party-dmg-compare">
                      <div className="g-party-dmg-box">
                        <span>現在（単体・倍率{skillMultiplier}%）</span>
                        <strong>{partyMainComparison.soloDmg.expected.toLocaleString()}</strong>
                        <small>会心時 {partyMainComparison.soloDmg.crit.toLocaleString()}</small>
                      </div>
                      <div className="g-party-dmg-arrow" aria-hidden="true">
                        <span>→</span>
                        <b className={partyMainComparison.gainRatio > 1.001 ? "is-boost" : ""}>
                          ×{partyMainComparison.gainRatio.toFixed(2)}倍
                        </b>
                      </div>
                      <div className="g-party-dmg-box is-buffed">
                        <span>編成バフ込み理論値</span>
                        <strong>{partyMainComparison.buffedDmg.expected.toLocaleString()}</strong>
                        <small>会心時 {partyMainComparison.buffedDmg.crit.toLocaleString()}</small>
                      </div>
                    </div>

                    {/* メンバー別の装備・聖遺物・スキル反映内訳 */}
                    <div className="g-party-member-breakdown">
                      {partyMainComparison.buffs.memberBreakdowns.map((mb) => (
                        <div key={`mb-${mb.slot}-${mb.name}`} className="g-party-mb-row">
                          <div className="g-party-mb-row__head">
                            <span className="g-party-mb-slot">#{mb.slot}</span>
                            <strong>{mb.name}</strong>
                            <small>
                              {mb.weaponName} ／ {mb.set4pc}
                            </small>
                          </div>
                          <div className="g-party-mb-row__effects">
                            {mb.effects.length > 0 ? (
                              mb.effects.map((ef, eIdx) => (
                                <span key={eIdx} className="g-party-mb-pill">
                                  {ef}
                                </span>
                              ))
                            ) : (
                              <span className="g-party-mb-none">
                                編成バフ対象なし（装備・共鳴のみ）
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* 発動バフ・デバフ内訳 */}
                    {partyMainComparison.buffs.sources.length > 0 && (
                      <div className="g-party-buff-sources">
                        {partyMainComparison.buffs.sources.map((src, idx) => (
                          <span
                            key={`${src.source}-${idx}`}
                            className={`g-buff-chip is-${src.category}`}
                          >
                            <strong>{src.source}</strong>
                            <em>{src.effect}</em>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </section>
          )}

          {/* 選択キャラの詳細・スコア・ダメージ計算（キャラ分析タブで表示・サブタブ切替） */}
          {mainTab === "character" && selectedChar && (
            <div
              className="g-workspace"
              style={{ "--elem-color": accentColor } as React.CSSProperties}
            >
              {/* キャラ分析サブタブバー */}
              <nav
                className="g-sub-tabs"
                role="tablist"
                aria-label="キャラクター分析項目切替"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={charSubTab === "score"}
                  className={`g-sub-tab ${charSubTab === "score" ? "is-active" : ""}`}
                  onClick={() => setCharSubTab("score")}
                >
                  <span className="g-sub-tab__label">
                    <svg className="g-tab-icon is-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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
                  className={`g-sub-tab ${charSubTab === "stats" ? "is-active" : ""}`}
                  onClick={() => setCharSubTab("stats")}
                >
                  <span className="g-sub-tab__label">
                    <svg className="g-tab-icon is-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                      <path d="M12 8v8" />
                      <path d="M8 12h8" />
                    </svg>
                    ステータス
                  </span>
                  <small>Lv.{selectedChar.level}</small>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={charSubTab === "artifacts"}
                  className={`g-sub-tab ${charSubTab === "artifacts" ? "is-active" : ""}`}
                  onClick={() => setCharSubTab("artifacts")}
                >
                  <span className="g-sub-tab__label">
                    <svg className="g-tab-icon is-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3 3-7z" />
                    </svg>
                    聖遺物
                  </span>
                  <small>{artifactScores.length}部位</small>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={charSubTab === "compare"}
                  className={`g-sub-tab ${charSubTab === "compare" ? "is-active" : ""}`}
                  onClick={() => setCharSubTab("compare")}
                >
                  <span className="g-sub-tab__label">
                    <svg className="g-tab-icon is-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <line x1="18" y1="20" x2="18" y2="10" />
                      <line x1="12" y1="20" x2="12" y2="4" />
                      <line x1="6" y1="20" x2="6" y2="14" />
                    </svg>
                    理論値比較
                  </span>
                  <small>VS上位</small>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={charSubTab === "damage"}
                  className={`g-sub-tab ${charSubTab === "damage" ? "is-active" : ""}`}
                  onClick={() => setCharSubTab("damage")}
                >
                  <span className="g-sub-tab__label">
                    <svg className="g-tab-icon is-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                    </svg>
                    ダメ計算
                  </span>
                  <small>
                    {damageResult
                      ? damageResult.expected.toLocaleString()
                      : "シミュ"}
                  </small>
                </button>
              </nav>

              {/* サブタブ1：聖遺物トータルスコア＆計算基準 */}
              {charSubTab === "score" && (
                <section className="g-panel g-score-hero">
                  <div className="g-sub-panel-head">
                    <div className="g-acc-trigger__left">
                      <span className="g-acc-icon is-amber" aria-hidden="true">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                        </svg>
                      </span>
                      <div className="g-acc-trigger__titles">
                        <span className="g-kicker">ARTIFACT SCORE</span>
                        <h3 className="g-panel-title">
                          {selectedChar.name} 聖遺物トータルスコア＆計算基準
                        </h3>
                      </div>
                    </div>
                    <span className={`g-rank-badge is-${totalRank.tone}`}>
                      {totalRank.rank}
                    </span>
                  </div>

                  <p className="g-score-hero__value">
                    <strong>{totalScore.toFixed(1)}</strong>
                    <span>pt</span>
                  </p>
                  {SCORE_BASIS_OPTIONS.find((o) => o.id === scoreBasis)
                    ?.category === "support" && (
                    <p className="g-support-mode-badge">
                      ✦ サポート特化スコア適用中（会心を除外し、必要ステータスのみで算出）
                    </p>
                  )}
                  <div className="g-basis-select-wrap">
                    <label className="g-basis-select-label" htmlFor="g-main-basis-select">
                      スコア計算基準
                    </label>
                    <select
                      id="g-main-basis-select"
                      className="g-basis-select"
                      value={useCustomEffective ? "__custom__" : scoreBasis}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === "__custom__") {
                          setUseCustomEffective(true);
                          return;
                        }
                        const nextBasis = val as ScoreBasis;
                        setScoreBasis(nextBasis);
                        setCustomEffectiveStats(
                          getEffectiveStatsForBasis(nextBasis)
                        );
                        setUseCustomEffective(false);
                      }}
                    >
                      {useCustomEffective && (
                        <option value="__custom__">
                          ✦ カスタム（下の有効ステで計算中）
                        </option>
                      )}
                      <optgroup label="アタッカー向け（会心あり）">
                        {SCORE_BASIS_OPTIONS.filter(
                          (opt) => opt.category === "dps"
                        ).map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="サポート向け（会心なし・必要ステのみ）">
                        {SCORE_BASIS_OPTIONS.filter(
                          (opt) => opt.category === "support"
                        ).map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </optgroup>
                    </select>
                  </div>
                  <p className="g-formula-note">
                    {useCustomEffective
                      ? `カスタム計算中：${customEffectiveStats
                          .map((k) => {
                            const label =
                              EFFECTIVE_STAT_META.find((m) => m.key === k)
                                ?.label ?? k;
                            return GENSHIN_FLAT_STAT_KEYS.has(k) &&
                              getGenshinFlatStatWeight(customEffectiveStats) ===
                                0.5
                              ? `${label}×0.5`
                              : label;
                          })
                          .join(" + ") || "未選択"}`
                      : `計算式：${
                          SCORE_BASIS_OPTIONS.find((o) => o.id === scoreBasis)
                            ?.formula
                        }`}
                  </p>

                  {/* キャラ別 有効ステータスガイド ＆ カスタムON/OFF */}
                  {effectiveGuide && (() => {
                    const flatWeight = getGenshinFlatStatWeight(
                      customEffectiveStats
                    );
                    return (
                    <div className="g-effective-guide">
                      <div className="g-effective-guide__head">
                        <div className="g-effective-guide__meta">
                          <span className="g-effective-role-badge">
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
                            className="g-btn g-btn--mini"
                            onClick={() => {
                              setCustomEffectiveStats(
                                effectiveGuide.effectiveStats
                              );
                              setUseCustomEffective(false);
                            }}
                          >
                            標準に戻す
                          </button>
                        )}
                      </div>
                      <div
                        className="g-effective-toggles"
                        role="group"
                        aria-label="有効ステータスのカスタムON/OFF"
                      >
                        {EFFECTIVE_STAT_META.map((stat) => {
                          const isFlat = GENSHIN_FLAT_STAT_KEYS.has(stat.key);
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
                              className={`g-effective-toggle ${
                                isChecked ? "is-on" : ""
                              }`}
                              onClick={() =>
                                handleToggleEffectiveStat(stat.key)
                              }
                            >
                              <span>{isChecked ? "✓" : "+"}</span>
                              <strong>
                                {stat.label}
                                {isFlat && flatWeight === 0.5 ? " ×0.5" : ""}
                              </strong>
                              {isRec && <em title="推奨有効ステ">推奨</em>}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    );
                  })()}
                  <div className="g-score-hero__actions">
                    <button
                      type="button"
                      className="g-btn g-btn--card-launch"
                      onClick={() => setIsShareCardOpen(true)}
                    >
                      ✦ スコアカードを作成・保存
                    </button>
                    <button
                      type="button"
                      className="g-btn g-btn--mini"
                      onClick={handleSaveCurrentBuild}
                    >
                      {buildSavedFlash
                        ? `マイキャラ帳に保存しました（計${savedBuilds.length}人） ✓`
                        : `★ 保存（計${savedBuilds.length}人・4人編成でも利用可）`}
                    </button>
                  </div>
                </section>
              )}

              {/* サブタブ2：キャラステータス＆装備武器 */}
              {charSubTab === "stats" && (
                <section className="g-panel">
                  <div className="g-sub-panel-head">
                    <div className="g-acc-trigger__left">
                      <span className="g-acc-icon is-elem" aria-hidden="true">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                          <path d="M12 8v8" />
                          <path d="M8 12h8" />
                        </svg>
                      </span>
                      <div className="g-acc-trigger__titles">
                        <span className="g-kicker">CHARACTER &amp; WEAPON</span>
                        <h2 className="g-panel-title">
                          {selectedChar.name} ステータス＆装備武器
                        </h2>
                      </div>
                    </div>
                    <span className="g-acc-summary">
                      会心 {selectedChar.stats.critRate.toFixed(1)}% /{" "}
                      {selectedChar.stats.critDmg.toFixed(1)}%
                    </span>
                  </div>

                  <div className="g-char-hero">
                    {selectedChar.iconUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={selectedChar.iconUrl}
                        alt={selectedChar.name}
                        className="g-char-hero__img"
                      />
                    )}
                    <div>
                      <h3 className="g-char-hero__name">{selectedChar.name}</h3>
                      <p className="g-char-hero__meta">
                        Lv.{selectedChar.level} ／ 命ノ星座{" "}
                        {selectedChar.constellation}凸 ／ 天賦{" "}
                        {selectedChar.talents.join(" / ")}
                      </p>
                      {selectedChar.setBonuses.length > 0 && (
                        <div className="g-set-tags">
                          {selectedChar.setBonuses.map((s) => (
                            <span key={s.name} className="g-set-tag">
                              {s.name} ({s.count})
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <dl className="g-stat-grid">
                    <div>
                      <dt>HP上限</dt>
                      <dd>{selectedChar.stats.maxHp.toLocaleString()}</dd>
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
                      <dt>元素熟知</dt>
                      <dd>{selectedChar.stats.em.toLocaleString()}</dd>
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
                      <dt>元素チャージ効率</dt>
                      <dd>{selectedChar.stats.er.toFixed(1)}%</dd>
                    </div>
                    <div>
                      <dt>{selectedChar.stats.elemDmgLabel}</dt>
                      <dd>{selectedChar.stats.elemDmgBonus.toFixed(1)}%</dd>
                    </div>
                  </dl>

                  {selectedChar.weapon && (
                    <div className="g-weapon-inline">
                      {selectedChar.weapon.iconUrl && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={selectedChar.weapon.iconUrl}
                          alt={selectedChar.weapon.name}
                          className="g-weapon-card__img"
                        />
                      )}
                      <div className="g-weapon-card__body">
                        <span className="g-kicker">WEAPON</span>
                        <h3 className="g-weapon-card__name">
                          {selectedChar.weapon.name}
                        </h3>
                        <p className="g-weapon-card__meta">
                          Lv.{selectedChar.weapon.level} ／ 精錬ランク{" "}
                          {selectedChar.weapon.refinement} ／ 基礎攻撃力{" "}
                          {selectedChar.weapon.baseAtk}
                          {selectedChar.weapon.subStat &&
                            ` ／ ${selectedChar.weapon.subStat.label} ${selectedChar.weapon.subStat.value}${selectedChar.weapon.subStat.isPercent ? "%" : ""}`}
                        </p>
                      </div>
                    </div>
                  )}
                </section>
              )}

              {/* サブタブ3：聖遺物5部位カード */}
              {charSubTab === "artifacts" && (
                <section className="g-panel">
                  <div className="g-sub-panel-head">
                    <div className="g-acc-trigger__left">
                      <span className="g-acc-icon is-purple" aria-hidden="true">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3 3-7z" />
                        </svg>
                      </span>
                      <div className="g-acc-trigger__titles">
                        <span className="g-kicker">ARTIFACTS (5 PIECES)</span>
                        <h3 className="g-panel-title">聖遺物内訳（5部位）</h3>
                      </div>
                    </div>
                    <span className="g-acc-summary">
                      {artifactScores.length}部位装備中 ／ 合計{" "}
                      {totalScore.toFixed(1)}pt
                    </span>
                  </div>

                  <div className="g-artifact-grid">
                    {artifactScores.map(({ artifact, score }) => {
                      const rank = getPieceRank(score);
                      return (
                        <div key={artifact.slot} className="g-artifact-card">
                          <div className="g-artifact-card__head">
                            {artifact.iconUrl && (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={artifact.iconUrl}
                                alt={artifact.name}
                                className="g-artifact-card__img"
                              />
                            )}
                            <div className="g-artifact-card__title-wrap">
                              <span className="g-artifact-card__slot">
                                {artifact.slotLabel} +{artifact.level}
                              </span>
                              <strong className="g-artifact-card__set">
                                {artifact.setName}
                              </strong>
                            </div>
                            <span
                              className={`g-rank-badge is-sm is-${rank.tone}`}
                            >
                              {rank.rank}
                            </span>
                          </div>

                          <div className="g-artifact-card__main">
                            <span>{artifact.mainStat.label}</span>
                            <strong>
                              {artifact.mainStat.value}
                              {artifact.mainStat.isPercent ? "%" : ""}
                            </strong>
                          </div>

                          <ul className="g-artifact-card__subs">
                            {artifact.substats.map((sub, i) => (
                              <li key={`${sub.propId}-${i}`}>
                                <span>{sub.label}</span>
                                <div className="g-artifact-card__sub-val">
                                  <strong>
                                    +{sub.value}
                                    {sub.isPercent ? "%" : ""}
                                  </strong>
                                  {sub.rolls && sub.rolls.length > 0 && (
                                    <small className="g-artifact-card__rolls">
                                      {sub.rolls.join("+")}
                                    </small>
                                  )}
                                </div>
                              </li>
                            ))}
                          </ul>

                          <div className="g-artifact-card__score">
                            <span>スコア</span>
                            <strong>{score.toFixed(1)}</strong>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* サブタブ4：理論値＆全国上位ランカー比較 */}
              {charSubTab === "compare" && (
                <ScoreCompareSection
                  character={selectedChar}
                  scoreBasis={scoreBasis}
                  totalScore={totalScore}
                  artifactScores={artifactScores}
                  onInspectUid={(uid) => fetchByUid(uid)}
                  embedded
                />
              )}

              {/* サブタブ5：簡易ダメージ計算機 */}
              {charSubTab === "damage" && (
                <section className="g-panel g-dmg-panel">
                  <div className="g-sub-panel-head">
                    <div className="g-acc-trigger__left">
                      <span className="g-acc-icon is-flame" aria-hidden="true">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                        </svg>
                      </span>
                      <div className="g-acc-trigger__titles">
                        <span className="g-kicker">DAMAGE SIMULATOR</span>
                        <h3 className="g-panel-title">簡易ダメージ計算機</h3>
                      </div>
                    </div>
                    {damageResult && (
                      <span className="g-acc-summary is-strong">
                        期待値 {damageResult.expected.toLocaleString()}
                      </span>
                    )}
                  </div>

                  {appliedPartyLabel && (
                    <div className="g-party-applied-banner">
                      <div>
                        <strong>✦ 編成バフ理論値を適用中</strong>
                        <span>
                          {appliedPartyLabel}
                          {partyExtraCritRate > 0 ? ` ／ 会心率+${partyExtraCritRate}%` : ""}
                          {partyExtraCritDmg > 0 ? ` ／ 会心ダメ+${partyExtraCritDmg}%` : ""}
                          {partyExtraEm > 0 ? ` ／ 熟知+${partyExtraEm}` : ""}
                        </span>
                      </div>
                      <button
                        type="button"
                        className="g-btn g-btn--mini"
                        onClick={handleResetPartyBuffs}
                      >
                        バフをリセット
                      </button>
                    </div>
                  )}

                  {damageResult && (
                    <>
                      <div className="g-dmg-results">
                        <div className="g-dmg-box">
                          <span>非会心ダメージ</span>
                          <strong>{damageResult.nonCrit.toLocaleString()}</strong>
                        </div>
                        <div className="g-dmg-box is-crit">
                          <span>会心ダメージ</span>
                          <strong>{damageResult.crit.toLocaleString()}</strong>
                        </div>
                        <div className="g-dmg-box is-expected">
                          <span>
                            期待値ダメージ（会心率{" "}
                            {Math.min(100, selectedChar.stats.critRate + partyExtraCritRate).toFixed(1)}%）
                          </span>
                          <strong>{damageResult.expected.toLocaleString()}</strong>
                          {soloBaselineDamage && soloBaselineDamage.expected > 0 && (
                            <small className="g-dmg-vs-solo">
                              単体 {soloBaselineDamage.expected.toLocaleString()} 比 ×
                              {(damageResult.expected / soloBaselineDamage.expected).toFixed(2)}倍
                            </small>
                          )}
                        </div>
                      </div>
                      {damageResult.modeNote && (
                        <p className="g-formula-note" style={{ marginTop: 10 }}>
                          {damageResult.modeNote}
                        </p>
                      )}
                    </>
                  )}

                  {/* 実天賦Lvから自動取得したスキル倍率セレクター */}
                  <div className="g-skill-picker-bar">
                    <div className="g-skill-picker-bar__head">
                      <label htmlFor="g-skill-select" className="g-basis-select-label">
                        ✦ {selectedChar.name}の攻撃・スキル倍率を選択（天賦Lv{" "}
                        {selectedChar.talents?.slice(0, 3).join(" / ") || "10 / 10 / 10"}{" "}
                        を自動反映）
                      </label>
                      <a
                        href={`https://gi.yatta.moe/jp/archive/avatar/${selectedChar.avatarId}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="g-skill-ref-link"
                      >
                        倍率詳細（Project Amber）↗
                      </a>
                    </div>
                    {loadingSkills ? (
                      <p className="g-formula-note">天賦倍率データを取得中...</p>
                    ) : talentSkills.length > 0 ? (
                      <select
                        id="g-skill-select"
                        className="g-basis-select g-skill-select"
                        value={selectedSkillId}
                        disabled={isLvOnlyReaction}
                        onChange={(e) => {
                          const id = e.target.value;
                          setSelectedSkillId(id);
                          const found = talentSkills.find((s) => s.id === id);
                          if (found) {
                            setSkillMultiplier(found.multiplier);
                            setScalingStat(found.scalingStat);
                          }
                        }}
                      >
                        {(["burst", "skill", "normal"] as const).map((grp) => {
                          const items = talentSkills.filter((s) => s.group === grp);
                          if (items.length === 0) return null;
                          const first = items[0];
                          return (
                            <optgroup
                              key={grp}
                              label={`${first.groupLabel}：${first.talentName}（Lv.${first.talentLevel}）`}
                            >
                              {items.map((item) => (
                                <option key={item.id} value={item.id}>
                                  {item.label}：{item.display}
                                  {item.scalingStat === "hp"
                                    ? " [HP参照]"
                                    : item.scalingStat === "def"
                                      ? " [防御参照]"
                                      : item.scalingStat === "em"
                                        ? " [熟知参照]"
                                        : ""}
                                </option>
                              ))}
                            </optgroup>
                          );
                        })}
                      </select>
                    ) : (
                      <p className="g-formula-note">
                        下の「スキル倍率（%）」欄に直接数値を入力して計算できます。
                      </p>
                    )}
                  </div>

                  <div className="g-dmg-controls">
                    <label className="g-field">
                      <span>参照ステータス</span>
                      <select
                        value={scalingStat}
                        onChange={(e) =>
                          setScalingStat(e.target.value as ScalingStat)
                        }
                        disabled={isLvOnlyReaction}
                      >
                        <option value="atk">
                          攻撃力（現在 {selectedChar.stats.atk.toLocaleString()}）
                        </option>
                        <option value="hp">
                          HP上限（現在 {selectedChar.stats.maxHp.toLocaleString()}）
                        </option>
                        <option value="def">
                          防御力（現在 {selectedChar.stats.def.toLocaleString()}）
                        </option>
                        <option value="em">
                          元素熟知（現在 {selectedChar.stats.em.toLocaleString()}）
                        </option>
                      </select>
                    </label>

                    <label className="g-field">
                      <span>スキル倍率（%）</span>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        value={skillMultiplier}
                        disabled={isLvOnlyReaction}
                        onChange={(e) =>
                          setSkillMultiplier(Number(e.target.value) || 0)
                        }
                      />
                    </label>

                    <label className="g-field">
                      <span>元素反応</span>
                      <select
                        value={reaction}
                        onChange={(e) =>
                          setReaction(e.target.value as ReactionType)
                        }
                      >
                        {REACTION_GROUPS.map((grp) => (
                          <optgroup key={grp.group} label={grp.group}>
                            {grp.items.map((opt) => (
                              <option key={opt.id} value={opt.id}>
                                {opt.label}
                              </option>
                            ))}
                          </optgroup>
                        ))}
                      </select>
                    </label>

                    <label className="g-field">
                      <span>追加固定値バフ（例：ベネット +1000）</span>
                      <input
                        type="number"
                        step="10"
                        value={extraFlatBuff}
                        disabled={isLvOnlyReaction}
                        onChange={(e) =>
                          setExtraFlatBuff(Number(e.target.value) || 0)
                        }
                      />
                    </label>

                    <label className="g-field">
                      <span>追加 % バフ（例：旧貴族 +20%）</span>
                      <input
                        type="number"
                        step="1"
                        value={extraPercentBuff}
                        disabled={isLvOnlyReaction}
                        onChange={(e) =>
                          setExtraPercentBuff(Number(e.target.value) || 0)
                        }
                      />
                    </label>

                    <label className="g-field">
                      <span>
                        {isTransformative
                          ? "反応ダメージバフ %（翠緑・雷怒・楽園等）"
                          : isSpecialReaction
                            ? "月／星反応バフ %（聖遺物・天賦等）"
                            : "追加ダメバフ %（例：万葉・フリーナ）"}
                      </span>
                      <input
                        type="number"
                        step="1"
                        value={extraDmgBonus}
                        onChange={(e) =>
                          setExtraDmgBonus(Number(e.target.value) || 0)
                        }
                      />
                    </label>

                    <label className="g-field">
                      <span>敵レベル</span>
                      <input
                        type="number"
                        min="1"
                        max="110"
                        value={enemyLevel}
                        disabled={isDefIgnored}
                        onChange={(e) =>
                          setEnemyLevel(Number(e.target.value) || 90)
                        }
                      />
                    </label>

                    <label className="g-field">
                      <span>敵の元素耐性（%）</span>
                      <input
                        type="number"
                        step="5"
                        value={enemyRes}
                        onChange={(e) =>
                          setEnemyRes(Number(e.target.value) || 0)
                        }
                      />
                    </label>

                    <label className="g-field">
                      <span>耐性ダウン %（例：翠緑 40%）</span>
                      <input
                        type="number"
                        step="5"
                        min="0"
                        value={resShred}
                        onChange={(e) =>
                          setResShred(Number(e.target.value) || 0)
                        }
                      />
                    </label>

                    <label className="g-field">
                      <span>
                        {isDefIgnored
                          ? "防御ダウン %（この反応は防御無視）"
                          : "防御ダウン / 無視 %（例：雷電2凸 60%）"}
                      </span>
                      <input
                        type="number"
                        step="5"
                        min="0"
                        max="100"
                        value={defShred}
                        disabled={isDefIgnored}
                        onChange={(e) =>
                          setDefShred(Number(e.target.value) || 0)
                        }
                      />
                    </label>
                  </div>
                </section>
              )}
            </div>
          )}

          {/* ランキング・保存タブ */}
          {mainTab === "ranking" && (
            <div className="g-col-stack">
              <RankingSection
                player={player}
                selectedChar={selectedChar}
                scoreBasis={scoreBasis}
                totalScore={totalScore}
                partyMembers={partyMembers}
                partyName={partyNameInput}
                savedBuilds={savedBuilds}
                onSelectCharacterIndex={(idx) => {
                  handleSelectCharacter(idx);
                  setMainTab("character");
                }}
                onLoadSavedBuild={(entry) => {
                  handleLoadSavedBuild(entry);
                  setMainTab("character");
                }}
                onInspectUid={(uid) => {
                  fetchByUid(uid);
                  setMainTab("character");
                }}
                defaultOpen
              />

              {(savedBuilds.length > 0 || savedParties.length > 0) && (
                <section className="g-panel g-vault-panel">
                  <div className="g-vault-head">
                    <div>
                      <span className="g-kicker">MY STORAGE (LOCAL)</span>
                      <h2 className="g-panel-title">保存済みビルド＆お気に入り編成</h2>
                    </div>
                    <div className="g-card-segmented">
                      <button
                        type="button"
                        className={vaultTab === "builds" ? "is-active" : ""}
                        onClick={() => setVaultTab("builds")}
                      >
                        マイキャラ帳（{savedBuilds.length}）
                      </button>
                      <button
                        type="button"
                        className={vaultTab === "parties" ? "is-active" : ""}
                        onClick={() => setVaultTab("parties")}
                      >
                        お気に入り編成（{savedParties.length}）
                      </button>
                    </div>
                  </div>

                  {vaultTab === "builds" ? (
                    savedBuilds.length > 0 ? (
                      <div className="g-vault-grid">
                        {savedBuilds.map((item) => {
                          const r = getTotalRank(item.totalScore);
                          return (
                            <div key={item.id} className="g-vault-card">
                              <button
                                type="button"
                                className="g-vault-card__body"
                                onClick={() => {
                                  handleLoadSavedBuild(item);
                                  setMainTab("character");
                                }}
                              >
                                {item.character.iconUrl && (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img
                                    src={item.character.iconUrl}
                                    alt={item.character.name}
                                    className="g-vault-card__img"
                                  />
                                )}
                                <div className="g-vault-card__info">
                                  <strong>{item.character.name}</strong>
                                  <span>
                                    Lv.{item.character.level} /{" "}
                                    {item.character.constellation}凸 •{" "}
                                    {item.totalScore.toFixed(1)}pt ({r.rank})
                                  </span>
                                  <small>
                                    {new Date(item.savedAt).toLocaleDateString("ja-JP")} 保存
                                  </small>
                                </div>
                              </button>
                              <button
                                type="button"
                                className="g-vault-card__del"
                                onClick={() => setSavedBuilds(deleteSavedBuild(item.id))}
                                aria-label="保存ビルドを削除"
                              >
                                ×
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="g-resonance-empty">
                        保存されたキャラビルドはまだありません。
                      </p>
                    )
                  ) : savedParties.length > 0 ? (
                    <div className="g-vault-grid">
                      {savedParties.map((entry) => {
                        const resList = getElementalResonances(entry.members);
                        return (
                          <div key={entry.id} className="g-vault-card">
                            <button
                              type="button"
                              className="g-vault-card__body"
                              onClick={() => handleOpenSavedPartyCard(entry)}
                            >
                              <div className="g-vault-party-icons">
                                {entry.members.slice(0, 4).map((m, i) =>
                                  m.iconUrl ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                      key={`${m.avatarId}-${i}`}
                                      src={m.iconUrl}
                                      alt={m.name}
                                    />
                                  ) : null
                                )}
                              </div>
                              <div className="g-vault-card__info">
                                <strong>{entry.name}</strong>
                                <span>
                                  {entry.members.map((m) => m.name).join(" / ")}
                                </span>
                                <small>
                                  {resList.length > 0
                                    ? resList.map((r) => r.name).join("・")
                                    : "共鳴なし"}{" "}
                                  • タップでカード表示
                                </small>
                              </div>
                            </button>
                            <button
                              type="button"
                              className="g-vault-card__del"
                              onClick={() => setSavedParties(deleteSavedParty(entry.id))}
                              aria-label="保存編成を削除"
                            >
                              ×
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="g-resonance-empty">
                      保存された編成はまだありません。
                    </p>
                  )}
                </section>
              )}
            </div>
          )}

          {selectedChar && (
            <ScoreShareCardModal
              open={isShareCardOpen}
              onClose={() => setIsShareCardOpen(false)}
              player={player}
              character={selectedChar}
              accentColor={accentColor}
              scoreBasis={scoreBasis}
              totalScore={totalScore}
              artifactScores={artifactScores}
            />
          )}

          {(partyCardOverride || partyMembers.length > 0) && (
            <PartyShareCardModal
              open={isPartyCardOpen}
              onClose={() => {
                setIsPartyCardOpen(false);
                setPartyCardOverride(null);
              }}
              player={partyCardOverride?.player ?? player}
              members={partyCardOverride?.members ?? partyMembers}
              scoreBasis={scoreBasis}
              memberScores={partyCardOverride ? undefined : partyMemberScores}
              initialTitle={
                partyCardOverride?.title ??
                (partyNameInput.trim() || undefined)
              }
            />
          )}
        </>
      )}

      {/* 未読み込み時のみ全国ランキングを下にコンパクト表示 */}
      {!player && (
        <RankingSection
          player={player}
          selectedChar={selectedChar}
          scoreBasis={scoreBasis}
          totalScore={totalScore}
          partyMembers={partyMembers}
          partyName={partyNameInput}
          onSelectCharacterIndex={handleSelectCharacter}
          onInspectUid={(uid) => fetchByUid(uid)}
        />
      )}

      {/* スマホアプリ化（PWA）ガイドバナー */}
      {showPwaBanner && (
        <aside className="g-pwa-banner" aria-label="スマホアプリとして使う案内">
          <div className="g-pwa-banner__text">
            <strong>📱 ホーム画面に追加してスマホアプリとして使えます</strong>
            <span>
              {deferredPrompt
                ? "ワンタップでホーム画面にアイコンを追加し、全画面で起動できます。"
                : "iPhoneはSafariの共有ボタン →「ホーム画面に追加」、Androidはメニュー →「アプリをインストール」で全画面起動できます。"}
            </span>
          </div>
          <div className="g-pwa-banner__actions">
            {deferredPrompt && (
              <button
                type="button"
                className="g-btn g-btn--primary"
                onClick={handleInstallPwa}
              >
                アプリを追加
              </button>
            )}
            <button
              type="button"
              className="g-btn g-btn--mini"
              onClick={() => {
                dismissPwaBanner();
                setShowPwaBanner(false);
              }}
            >
              閉じる
            </button>
          </div>
        </aside>
      )}
      {/* 選択中キャラ常時表示・下部固定ドック（フッター到達時は隠す） */}
      {selectedChar && (
        <aside
          className={`g-char-dock ${isDockExpanded ? "is-expanded" : ""} ${
            hideDockForFooter ? "is-hidden" : ""
          }`}
          style={{ "--elem-color": accentColor } as React.CSSProperties}
          aria-label="選択中キャラクターのクイックステータス"
          aria-hidden={hideDockForFooter}
        >
          {isDockExpanded && (
            <div className="g-char-dock__drawer">
              <div className="g-char-dock__drawer-head">
                <div>
                  <strong>{selectedChar.name}</strong>
                  <span>
                    Lv.{selectedChar.level} / {selectedChar.constellation}凸 / 天賦{" "}
                    {selectedChar.talents.join("/")}
                  </span>
                </div>
                {selectedChar.weapon && (
                  <span className="g-char-dock__weapon-pill">
                    {selectedChar.weapon.name} (精錬{selectedChar.weapon.refinement})
                  </span>
                )}
              </div>
              <dl className="g-char-dock__stats">
                <div>
                  <dt>HP</dt>
                  <dd>{selectedChar.stats.maxHp.toLocaleString()}</dd>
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
                  <dt>元素熟知</dt>
                  <dd>{selectedChar.stats.em.toLocaleString()}</dd>
                </div>
                <div>
                  <dt>会心率</dt>
                  <dd>{selectedChar.stats.critRate.toFixed(1)}%</dd>
                </div>
                <div>
                  <dt>会心ダメ</dt>
                  <dd>{selectedChar.stats.critDmg.toFixed(1)}%</dd>
                </div>
                <div>
                  <dt>元チャ</dt>
                  <dd>{selectedChar.stats.er.toFixed(1)}%</dd>
                </div>
                <div>
                  <dt>元素ダメ</dt>
                  <dd>{selectedChar.stats.elemDmgBonus.toFixed(1)}%</dd>
                </div>
              </dl>
            </div>
          )}

          <div className="g-char-dock__bar">
            <button
              type="button"
              className="g-char-dock__summary"
              onClick={() => setIsDockExpanded((prev) => !prev)}
              aria-expanded={isDockExpanded}
            >
              {selectedChar.iconUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={selectedChar.iconUrl}
                  alt={selectedChar.name}
                  className="g-char-dock__avatar"
                />
              )}
              <div className="g-char-dock__meta">
                <div className="g-char-dock__name-row">
                  <strong>{selectedChar.name}</strong>
                  <span className={`g-rank-badge is-sm is-${totalRank.tone}`}>
                    {totalRank.rank}
                  </span>
                </div>
                <span className="g-char-dock__sub">
                  {totalScore.toFixed(1)}pt • 率{selectedChar.stats.critRate.toFixed(0)}% / ダメ{selectedChar.stats.critDmg.toFixed(0)}%
                </span>
              </div>
            </button>

            <div className="g-char-dock__actions">
              <button
                type="button"
                className="g-char-dock__btn is-card"
                onClick={() => setIsShareCardOpen(true)}
              >
                ✦ カード
              </button>
              <button
                type="button"
                className="g-char-dock__btn"
                onClick={() => setIsDockExpanded((prev) => !prev)}
                aria-expanded={isDockExpanded}
              >
                {isDockExpanded ? "▼ 閉じる" : "▲ 詳細"}
              </button>
            </div>
          </div>
        </aside>
      )}
    </div>
  );
}
