import type {
  ZzzAgent,
  ZzzDamageMode,
  ZzzDisc,
  ZzzElementType,
  ZzzPlayerResponse,
  ZzzScoreBasis,
} from "./types";

export const ZZZ_ELEMENT_COLORS: Record<ZzzElementType, string> = {
  Physical: "#eab308",
  Fire: "#ff5a36",
  Ice: "#38bdf8",
  Frost: "#67e8f9",
  Electric: "#3b82f6",
  Ether: "#ec4899",
  AuricInk: "#d9a441",
  Wind: "#34d399",
  Lumina: "#fde68a",
  Unknown: "#94a3b8",
};

export const ZZZ_SCORE_BASIS_OPTIONS: {
  id: ZzzScoreBasis;
  label: string;
  formula: string;
}[] = [
  {
    id: "crit_atk",
    label: "会心＋攻撃%（強攻・汎用）",
    formula: "会心率×2 + 会心ダメ + 攻撃力%×1.2",
  },
  {
    id: "rupture",
    label: "命破（会心＋HP%・透徹）",
    formula: "会心率×2 + 会心ダメ + HP%×1.2 + 攻撃力%×0.6",
  },
  {
    id: "sharp",
    label: "鋭御（防御%＋多重会心）",
    formula: "会心率×2 + 会心ダメ + 防御力%×0.9（攻撃力非参照）",
  },
  {
    id: "anomaly",
    label: "異常マスタリー（会心なし）",
    formula: "異常マスタリー×0.52 + 攻撃力%×1.2 + 貫通値÷3",
  },
  {
    id: "stun",
    label: "撃破バランス",
    formula: "会心率×1.6 + 会心ダメ×0.8 + 攻撃力%×1.2",
  },
  {
    id: "support",
    label: "支援・防護（会心なし）",
    formula: "攻撃力%×1.5 + 異常マスタリー×0.4 + HP%×1.0 + 防御力%×1.0 + 伸び回数ボーナス",
  },
];

const CRIT_ANOMALY_AGENTS = new Set(["星見雅", "雅"]);
const RUPTURE_AGENTS = new Set(["儀玄", "イーシェン", "潘引壺"]);

/** エージェント名・特性・ステータスから最適なディスクスコア基準を自動判定 */
export function inferZzzPreset(agent: ZzzAgent): {
  scoreBasis: ZzzScoreBasis;
  damageMode: ZzzDamageMode;
} {
  if (agent.specialty === "Sharp") {
    return { scoreBasis: "sharp", damageMode: "sharp" };
  }
  if (agent.specialty === "Rupture" || RUPTURE_AGENTS.has(agent.name)) {
    return { scoreBasis: "rupture", damageMode: "sheer" };
  }
  if (CRIT_ANOMALY_AGENTS.has(agent.name)) {
    return { scoreBasis: "crit_atk", damageMode: "normal" };
  }
  if (agent.specialty === "Anomaly" || agent.stats.anomalyProficiency >= 320) {
    return { scoreBasis: "anomaly", damageMode: "anomaly" };
  }
  if (agent.specialty === "Stun") {
    return { scoreBasis: "stun", damageMode: "normal" };
  }
  if (agent.specialty === "Support" || agent.specialty === "Defense") {
    const isCrit = agent.stats.critRate >= 45 && agent.stats.critDmg >= 100;
    return {
      scoreBasis: isCrit ? "crit_atk" : "support",
      damageMode: "normal",
    };
  }
  return { scoreBasis: "crit_atk", damageMode: "normal" };
}

/** ドライバディスク1枚のスコア算出 */
export function calcZzzDiscScore(disc: ZzzDisc, basis: ZzzScoreBasis): number {
  let score = 0;
  for (const sub of disc.substats) {
    const f = sub.field;
    const v = sub.value;
    if (basis === "crit_atk") {
      if (f === "crit_rate") score += v * 2;
      else if (f === "crit_dmg") score += v;
      else if (f === "atk_pct") score += v * 1.2;
    } else if (basis === "rupture") {
      if (f === "crit_rate") score += v * 2;
      else if (f === "crit_dmg") score += v;
      else if (f === "hp_pct") score += v * 1.2;
      else if (f === "atk_pct") score += v * 0.6;
    } else if (basis === "sharp") {
      if (f === "crit_rate") score += v * 2;
      else if (f === "crit_dmg") score += v;
      else if (f === "def_pct") score += v * 0.9;
    } else if (basis === "anomaly") {
      if (f === "anomaly_prof") score += v * 0.52;
      else if (f === "atk_pct") score += v * 1.2;
      else if (f === "pen") score += v / 3;
    } else if (basis === "stun") {
      if (f === "crit_rate") score += v * 1.6;
      else if (f === "crit_dmg") score += v * 0.8;
      else if (f === "atk_pct") score += v * 1.2;
    } else if (basis === "support") {
      const upgrades = Math.max(0, (sub.rolls ?? 1) - 1);
      if (f === "atk_pct") score += v * 1.5 + upgrades * 1.6;
      else if (f === "anomaly_prof") score += v * 0.4 + upgrades * 1.4;
      else if (f === "hp_pct") score += v * 1.0 + upgrades * 1.4;
      else if (f === "def_pct") score += v * 1.0 + upgrades * 1.4;
    }
  }
  return Math.round(score * 10) / 10;
}

export function getZzzDiscRank(score: number): {
  rank: string;
  tone: "ss" | "s" | "a" | "b";
} {
  if (score >= 34) return { rank: "SS", tone: "ss" };
  if (score >= 26) return { rank: "S", tone: "s" };
  if (score >= 18) return { rank: "A", tone: "a" };
  return { rank: "B", tone: "b" };
}

/** 6枚トータルランク */
export function getZzzTotalRank(score: number): {
  rank: string;
  tone: "ss" | "s" | "a" | "b";
} {
  if (score >= 210) return { rank: "SS+", tone: "ss" };
  if (score >= 180) return { rank: "SS", tone: "ss" };
  if (score >= 150) return { rank: "S", tone: "s" };
  if (score >= 115) return { rank: "A", tone: "a" };
  return { rank: "B", tone: "b" };
}

export type ZzzDamageInput = {
  agentLevel: number;
  mode: ZzzDamageMode;
  atk: number;
  def?: number;
  extraFlatAtk: number;
  extraAtkPct: number;
  skillMultiplier: number; // % (通常/終結 or 異常基礎倍率 例: 強撃713%)
  critRate: number;
  critDmg: number;
  anomalyProficiency: number;
  elemDmgBonus: number;
  extraDmgBonus: number;
  penRatio: number; // %
  defShred: number; // %
  stunMultiplier: number; // ブレイク弱体倍率 % (非ブレイク100 / ブレイク150〜200)
  enemyRes: number; // %
};

export type ZzzDamageResult = {
  nonCrit: number;
  crit: number;
  expected: number;
  note: string;
};

export function calculateZzzDamage(input: ZzzDamageInput): ZzzDamageResult {
  const effectiveAtk =
    input.atk * (1 + input.extraAtkPct / 100) + input.extraFlatAtk;
  const dmgBonusMult = 1 + (input.elemDmgBonus + input.extraDmgBonus) / 100;
  const stunMult = Math.max(1, input.stunMultiplier / 100);
  const resMult = Math.max(0.1, 1 - input.enemyRes / 100);

  // ZZZ防御補正（Lv60エージェント基準・貫通率＆防御ダウン考慮）
  const levelFactor = 794; // Lv60標準係数
  const enemyDef = 953 * Math.max(0, 1 - input.defShred / 100) * Math.max(0, 1 - input.penRatio / 100);
  const defMult = levelFactor / (levelFactor + enemyDef);

  // 鋭御・鋭撃ダメージ（100%防御力参照・会心率100%超過時は多重会心対応）
  if (input.mode === "sharp") {
    const effectiveDef =
      (input.def ?? 1000) * (1 + input.extraAtkPct / 100) + input.extraFlatAtk;
    const nonCritRaw =
      effectiveDef *
      (input.skillMultiplier / 100) *
      dmgBonusMult *
      defMult *
      resMult *
      stunMult;
    const critRaw = nonCritRaw * (1 + input.critDmg / 100);
    // 多重会心：会心率100%超過分もそのまま期待値に乗る
    const rawCritRatio = Math.max(0, input.critRate) / 100;
    const expectedRaw = nonCritRaw * (1 + rawCritRatio * (input.critDmg / 100));
    return {
      nonCrit: Math.round(nonCritRaw),
      crit: Math.round(critRaw),
      expected: Math.round(expectedRaw),
      note: `鋭御（鋭撃）式：防御力 ${Math.round(effectiveDef).toLocaleString()} 参照・多重会心対応（会心率 ${input.critRate.toFixed(1)}%）`,
    };
  }

  // 命破・透徹ダメージ（敵防御力無視・会心あり）
  if (input.mode === "sheer") {
    const nonCritRaw =
      effectiveAtk *
      (input.skillMultiplier / 100) *
      dmgBonusMult *
      resMult *
      stunMult;
    const critRaw = nonCritRaw * (1 + input.critDmg / 100);
    const clampedCrit = Math.min(100, Math.max(0, input.critRate)) / 100;
    const expectedRaw = nonCritRaw * (1 - clampedCrit) + critRaw * clampedCrit;
    return {
      nonCrit: Math.round(nonCritRaw),
      crit: Math.round(critRaw),
      expected: Math.round(expectedRaw),
      note: `命破・透徹ダメージ式：敵防御力完全無視・ブレイク弱体 ${input.stunMultiplier}%・会心期待値`,
    };
  }

  if (input.mode === "anomaly") {
    // 状態異常ダメージ（強撃・感電・熱傷・砕氷・侵蝕）：会心なし・異常マスタリー依存
    const apMult = input.anomalyProficiency / 100;
    const lvMult = 1 + (input.agentLevel - 1) / 59;
    const raw =
      effectiveAtk *
      (input.skillMultiplier / 100) *
      apMult *
      lvMult *
      dmgBonusMult *
      defMult *
      resMult *
      stunMult;
    const rounded = Math.round(raw);
    return {
      nonCrit: rounded,
      crit: rounded,
      expected: rounded,
      note: `状態異常式：異常マスタリー ${input.anomalyProficiency}（×${apMult.toFixed(2)}）・ブレイク ${input.stunMultiplier}%`,
    };
  }

  const nonCritRaw =
    effectiveAtk *
    (input.skillMultiplier / 100) *
    dmgBonusMult *
    defMult *
    resMult *
    stunMult;
  const critRaw = nonCritRaw * (1 + input.critDmg / 100);
  const clampedCrit = Math.min(100, Math.max(0, input.critRate)) / 100;
  const expectedRaw = nonCritRaw * (1 - clampedCrit) + critRaw * clampedCrit;

  return {
    nonCrit: Math.round(nonCritRaw),
    crit: Math.round(critRaw),
    expected: Math.round(expectedRaw),
    note: `通常/終結スキル式：ブレイク弱体 ${input.stunMultiplier}%・貫通率 ${input.penRatio.toFixed(1)}%・会心期待値`,
  };
}

/** 3人編成デモデータ（星見雅・ジェーン・シーザー） */
export const ZZZ_DEMO_PLAYER: ZzzPlayerResponse = {
  uid: "1300000000",
  nickname: "パエトーン（デモ）",
  level: 58,
  signature: "NSproduce Lab ZZZ デモビルド表示中",
  isDemo: true,
  agents: [
    {
      id: 1091,
      name: "星見雅",
      rarity: 4,
      level: 60,
      mindscape: 2,
      element: "Frost",
      elementLabel: "霜烈",
      specialty: "Anomaly",
      specialtyLabel: "異常",
      iconUrl: "",
      portraitUrl: "",
      coreLevel: 6,
      skillLevels: [12, 12, 12, 12, 12],
      stats: {
        hp: 10840,
        atk: 3180,
        def: 842,
        impact: 86,
        critRate: 82.6,
        critDmg: 174.8,
        anomalyMastery: 116,
        anomalyProficiency: 288,
        penRatio: 8.0,
        energyRegen: 1.2,
        elemDmgBonus: 30.0,
        elemDmgLabel: "氷属性ダメージ",
      },
      weapon: {
        id: 14109,
        name: "霰落つ星殿",
        rarity: 4,
        level: 60,
        star: 1,
        iconUrl: "",
        mainStatLabel: "基礎攻撃力",
        mainStatValue: "743",
      },
      setBonuses: [
        { name: "折枝の刀歌", count: 4 },
        { name: "ウッドペッカー・エレクトロ", count: 2 },
      ],
      discs: [
        {
          slot: 1,
          slotLabel: "DISC [1]",
          name: "折枝の刀歌 [1]",
          setName: "折枝の刀歌",
          rarity: 4,
          level: 15,
          iconUrl: "",
          mainStat: { propId: 11103, field: "hp", label: "HP", value: 2200, display: "2,200", isPercent: false },
          substats: [
            { propId: 20103, field: "crit_rate", label: "会心率", value: 7.2, display: "7.2%", isPercent: true },
            { propId: 21103, field: "crit_dmg", label: "会心ダメージ", value: 14.4, display: "14.4%", isPercent: true },
            { propId: 12102, field: "atk_pct", label: "攻撃力%", value: 6.0, display: "6.0%", isPercent: true },
          ],
        },
        {
          slot: 2,
          slotLabel: "DISC [2]",
          name: "折枝の刀歌 [2]",
          setName: "折枝の刀歌",
          rarity: 4,
          level: 15,
          iconUrl: "",
          mainStat: { propId: 12103, field: "atk", label: "攻撃力", value: 316, display: "316", isPercent: false },
          substats: [
            { propId: 20103, field: "crit_rate", label: "会心率", value: 9.6, display: "9.6%", isPercent: true },
            { propId: 21103, field: "crit_dmg", label: "会心ダメージ", value: 9.6, display: "9.6%", isPercent: true },
            { propId: 12102, field: "atk_pct", label: "攻撃力%", value: 6.0, display: "6.0%", isPercent: true },
          ],
        },
        {
          slot: 3,
          slotLabel: "DISC [3]",
          name: "折枝の刀歌 [3]",
          setName: "折枝の刀歌",
          rarity: 4,
          level: 15,
          iconUrl: "",
          mainStat: { propId: 13103, field: "def", label: "防御力", value: 184, display: "184", isPercent: false },
          substats: [
            { propId: 20103, field: "crit_rate", label: "会心率", value: 4.8, display: "4.8%", isPercent: true },
            { propId: 21103, field: "crit_dmg", label: "会心ダメージ", value: 19.2, display: "19.2%", isPercent: true },
            { propId: 12102, field: "atk_pct", label: "攻撃力%", value: 3.0, display: "3.0%", isPercent: true },
          ],
        },
        {
          slot: 4,
          slotLabel: "DISC [4]",
          name: "折枝の刀歌 [4]",
          setName: "折枝の刀歌",
          rarity: 4,
          level: 15,
          iconUrl: "",
          mainStat: { propId: 21103, field: "crit_dmg", label: "会心ダメージ", value: 48.0, display: "48.0%", isPercent: true },
          substats: [
            { propId: 20103, field: "crit_rate", label: "会心率", value: 9.6, display: "9.6%", isPercent: true },
            { propId: 12102, field: "atk_pct", label: "攻撃力%", value: 9.0, display: "9.0%", isPercent: true },
          ],
        },
        {
          slot: 5,
          slotLabel: "DISC [5]",
          name: "ウッドペッカー [5]",
          setName: "ウッドペッカー・エレクトロ",
          rarity: 4,
          level: 15,
          iconUrl: "",
          mainStat: { propId: 31603, field: "ice_dmg", label: "氷属性ダメージ", value: 30.0, display: "30.0%", isPercent: true },
          substats: [
            { propId: 20103, field: "crit_rate", label: "会心率", value: 7.2, display: "7.2%", isPercent: true },
            { propId: 21103, field: "crit_dmg", label: "会心ダメージ", value: 14.4, display: "14.4%", isPercent: true },
          ],
        },
        {
          slot: 6,
          slotLabel: "DISC [6]",
          name: "ウッドペッカー [6]",
          setName: "ウッドペッカー・エレクトロ",
          rarity: 4,
          level: 15,
          iconUrl: "",
          mainStat: { propId: 12102, field: "atk_pct", label: "攻撃力%", value: 30.0, display: "30.0%", isPercent: true },
          substats: [
            { propId: 20103, field: "crit_rate", label: "会心率", value: 7.2, display: "7.2%", isPercent: true },
            { propId: 21103, field: "crit_dmg", label: "会心ダメージ", value: 14.4, display: "14.4%", isPercent: true },
          ],
        },
      ],
    },
    {
      id: 1261,
      name: "ジェーン",
      rarity: 4,
      level: 60,
      mindscape: 0,
      element: "Physical",
      elementLabel: "物理",
      specialty: "Anomaly",
      specialtyLabel: "異常",
      iconUrl: "",
      portraitUrl: "",
      coreLevel: 6,
      skillLevels: [11, 11, 11, 11, 11],
      stats: {
        hp: 10210,
        atk: 2640,
        def: 790,
        impact: 86,
        critRate: 19.4,
        critDmg: 69.2,
        anomalyMastery: 192,
        anomalyProficiency: 438,
        penRatio: 0,
        energyRegen: 1.2,
        elemDmgBonus: 30.0,
        elemDmgLabel: "物理属性ダメージ",
      },
      weapon: {
        id: 14126,
        name: "磨き抜かれた切っ先",
        rarity: 4,
        level: 60,
        star: 1,
        iconUrl: "",
        mainStatLabel: "基礎攻撃力",
        mainStatValue: "713",
      },
      setBonuses: [
        { name: "獣牙のヘヴィメタル", count: 4 },
        { name: "フリーダム・ブルース", count: 2 },
      ],
      discs: [
        {
          slot: 1,
          slotLabel: "DISC [1]",
          name: "獣牙のヘヴィメタル [1]",
          setName: "獣牙のヘヴィメタル",
          rarity: 4,
          level: 15,
          iconUrl: "",
          mainStat: { propId: 11103, field: "hp", label: "HP", value: 2200, display: "2,200", isPercent: false },
          substats: [
            { propId: 31203, field: "anomaly_prof", label: "異常マスタリー", value: 36, display: "36", isPercent: false },
            { propId: 12102, field: "atk_pct", label: "攻撃力%", value: 9.0, display: "9.0%", isPercent: true },
          ],
        },
        {
          slot: 2,
          slotLabel: "DISC [2]",
          name: "獣牙のヘヴィメタル [2]",
          setName: "獣牙のヘヴィメタル",
          rarity: 4,
          level: 15,
          iconUrl: "",
          mainStat: { propId: 12103, field: "atk", label: "攻撃力", value: 316, display: "316", isPercent: false },
          substats: [
            { propId: 31203, field: "anomaly_prof", label: "異常マスタリー", value: 27, display: "27", isPercent: false },
            { propId: 12102, field: "atk_pct", label: "攻撃力%", value: 12.0, display: "12.0%", isPercent: true },
          ],
        },
        {
          slot: 3,
          slotLabel: "DISC [3]",
          name: "獣牙のヘヴィメタル [3]",
          setName: "獣牙のヘヴィメタル",
          rarity: 4,
          level: 15,
          iconUrl: "",
          mainStat: { propId: 13103, field: "def", label: "防御力", value: 184, display: "184", isPercent: false },
          substats: [
            { propId: 31203, field: "anomaly_prof", label: "異常マスタリー", value: 36, display: "36", isPercent: false },
            { propId: 12102, field: "atk_pct", label: "攻撃力%", value: 6.0, display: "6.0%", isPercent: true },
          ],
        },
        {
          slot: 4,
          slotLabel: "DISC [4]",
          name: "獣牙のヘヴィメタル [4]",
          setName: "獣牙のヘヴィメタル",
          rarity: 4,
          level: 15,
          iconUrl: "",
          mainStat: { propId: 31203, field: "anomaly_prof", label: "異常マスタリー", value: 92, display: "92", isPercent: false },
          substats: [
            { propId: 12102, field: "atk_pct", label: "攻撃力%", value: 15.0, display: "15.0%", isPercent: true },
            { propId: 23203, field: "pen", label: "貫通値", value: 18, display: "18", isPercent: false },
          ],
        },
        {
          slot: 5,
          slotLabel: "DISC [5]",
          name: "フリーダム・ブルース [5]",
          setName: "フリーダム・ブルース",
          rarity: 4,
          level: 15,
          iconUrl: "",
          mainStat: { propId: 31503, field: "phys_dmg", label: "物理属性ダメージ", value: 30.0, display: "30.0%", isPercent: true },
          substats: [
            { propId: 31203, field: "anomaly_prof", label: "異常マスタリー", value: 36, display: "36", isPercent: false },
            { propId: 12102, field: "atk_pct", label: "攻撃力%", value: 9.0, display: "9.0%", isPercent: true },
          ],
        },
        {
          slot: 6,
          slotLabel: "DISC [6]",
          name: "フリーダム・ブルース [6]",
          setName: "フリーダム・ブルース",
          rarity: 4,
          level: 15,
          iconUrl: "",
          mainStat: { propId: 31402, field: "anomaly_mastery", label: "異常掌握", value: 30.0, display: "30.0%", isPercent: true },
          substats: [
            { propId: 31203, field: "anomaly_prof", label: "異常マスタリー", value: 27, display: "27", isPercent: false },
            { propId: 12102, field: "atk_pct", label: "攻撃力%", value: 9.0, display: "9.0%", isPercent: true },
          ],
        },
      ],
    },
    {
      id: 1071,
      name: "シーザー",
      rarity: 4,
      level: 60,
      mindscape: 0,
      element: "Physical",
      elementLabel: "物理",
      specialty: "Defense",
      specialtyLabel: "防護",
      iconUrl: "",
      portraitUrl: "",
      coreLevel: 6,
      skillLevels: [10, 12, 10, 10, 12],
      stats: {
        hp: 12600,
        atk: 2150,
        def: 1120,
        impact: 178,
        critRate: 24.2,
        critDmg: 74.0,
        anomalyMastery: 94,
        anomalyProficiency: 126,
        penRatio: 0,
        energyRegen: 1.56,
        elemDmgBonus: 0,
        elemDmgLabel: "物理属性ダメージ",
      },
      weapon: {
        id: 14107,
        name: "奔放な牙",
        rarity: 4,
        level: 60,
        star: 1,
        iconUrl: "",
        mainStatLabel: "基礎攻撃力",
        mainStatValue: "713",
      },
      setBonuses: [
        { name: "プロト・パンク", count: 4 },
        { name: "ショックスター・ディスコ", count: 2 },
      ],
      discs: [
        {
          slot: 1,
          slotLabel: "DISC [1]",
          name: "プロト・パンク [1]",
          setName: "プロト・パンク",
          rarity: 4,
          level: 15,
          iconUrl: "",
          mainStat: { propId: 11103, field: "hp", label: "HP", value: 2200, display: "2,200", isPercent: false },
          substats: [
            { propId: 12102, field: "atk_pct", label: "攻撃力%", value: 9.0, display: "9.0%", isPercent: true },
            { propId: 11102, field: "hp_pct", label: "HP%", value: 9.0, display: "9.0%", isPercent: true },
            { propId: 13102, field: "def_pct", label: "防御力%", value: 9.6, display: "9.6%", isPercent: true },
          ],
        },
        {
          slot: 2,
          slotLabel: "DISC [2]",
          name: "プロト・パンク [2]",
          setName: "プロト・パンク",
          rarity: 4,
          level: 15,
          iconUrl: "",
          mainStat: { propId: 12103, field: "atk", label: "攻撃力", value: 316, display: "316", isPercent: false },
          substats: [
            { propId: 12102, field: "atk_pct", label: "攻撃力%", value: 12.0, display: "12.0%", isPercent: true },
            { propId: 11102, field: "hp_pct", label: "HP%", value: 6.0, display: "6.0%", isPercent: true },
          ],
        },
        {
          slot: 3,
          slotLabel: "DISC [3]",
          name: "プロト・パンク [3]",
          setName: "プロト・パンク",
          rarity: 4,
          level: 15,
          iconUrl: "",
          mainStat: { propId: 13103, field: "def", label: "防御力", value: 184, display: "184", isPercent: false },
          substats: [
            { propId: 12102, field: "atk_pct", label: "攻撃力%", value: 9.0, display: "9.0%", isPercent: true },
            { propId: 13102, field: "def_pct", label: "防御力%", value: 14.4, display: "14.4%", isPercent: true },
          ],
        },
        {
          slot: 4,
          slotLabel: "DISC [4]",
          name: "プロト・パンク [4]",
          setName: "プロト・パンク",
          rarity: 4,
          level: 15,
          iconUrl: "",
          mainStat: { propId: 12102, field: "atk_pct", label: "攻撃力%", value: 30.0, display: "30.0%", isPercent: true },
          substats: [
            { propId: 11102, field: "hp_pct", label: "HP%", value: 12.0, display: "12.0%", isPercent: true },
            { propId: 13102, field: "def_pct", label: "防御力%", value: 9.6, display: "9.6%", isPercent: true },
          ],
        },
        {
          slot: 5,
          slotLabel: "DISC [5]",
          name: "ショックスター [5]",
          setName: "ショックスター・ディスコ",
          rarity: 4,
          level: 15,
          iconUrl: "",
          mainStat: { propId: 12102, field: "atk_pct", label: "攻撃力%", value: 30.0, display: "30.0%", isPercent: true },
          substats: [
            { propId: 11102, field: "hp_pct", label: "HP%", value: 9.0, display: "9.0%", isPercent: true },
            { propId: 13102, field: "def_pct", label: "防御力%", value: 9.6, display: "9.6%", isPercent: true },
          ],
        },
        {
          slot: 6,
          slotLabel: "DISC [6]",
          name: "ショックスター [6]",
          setName: "ショックスター・ディスコ",
          rarity: 4,
          level: 15,
          iconUrl: "",
          mainStat: { propId: 12202, field: "impact_pct", label: "衝撃力", value: 18.0, display: "18.0%", isPercent: true },
          substats: [
            { propId: 12102, field: "atk_pct", label: "攻撃力%", value: 12.0, display: "12.0%", isPercent: true },
            { propId: 11102, field: "hp_pct", label: "HP%", value: 6.0, display: "6.0%", isPercent: true },
          ],
        },
      ],
    },
  ],
};
