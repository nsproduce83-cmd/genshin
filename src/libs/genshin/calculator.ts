import type {
  ElementType,
  GenshinArtifact,
  GenshinCharacter,
  GenshinPlayerResponse,
  ReactionType,
  ScalingStat,
  ScoreBasis,
} from "./types";

export const SCORE_BASIS_OPTIONS: {
  id: ScoreBasis;
  label: string;
  formula: string;
  category: "dps" | "support";
}[] = [
  {
    id: "atk",
    label: "攻撃力%（汎用）",
    formula: "会心率×2 + 会心ダメ + 攻撃力%",
    category: "dps",
  },
  {
    id: "hp",
    label: "HP% 参照",
    formula: "会心率×2 + 会心ダメ + HP%",
    category: "dps",
  },
  {
    id: "def",
    label: "防御力% 参照",
    formula: "会心率×2 + 会心ダメ + 防御力%",
    category: "dps",
  },
  {
    id: "em",
    label: "元素熟知 参照",
    formula: "会心率×2 + 会心ダメ + 元素熟知÷4",
    category: "dps",
  },
  {
    id: "er",
    label: "元チャ 参照",
    formula: "会心率×2 + 会心ダメ + 元チャ%",
    category: "dps",
  },
  {
    id: "crit",
    label: "会心のみ",
    formula: "会心率×2 + 会心ダメ",
    category: "dps",
  },
  {
    id: "sup_hp",
    label: "HPサポ（会心なし）",
    formula: "HP%×1.45 + 元チャ%×1.25 + HP実数÷120 + 必要ステ伸び回数ボーナス + メイン一致補正",
    category: "support",
  },
  {
    id: "sup_em",
    label: "熟知サポ（会心なし）",
    formula: "元素熟知×0.36 + 元チャ%×1.25 + 必要ステ伸び回数ボーナス + メイン一致補正",
    category: "support",
  },
  {
    id: "sup_atk",
    label: "攻撃サポ（会心なし）",
    formula: "攻撃力%×1.45 + 元チャ%×1.25 + 攻撃実数÷12 + 必要ステ伸び回数ボーナス + メイン一致補正",
    category: "support",
  },
  {
    id: "sup_def",
    label: "防御サポ（会心なし）",
    formula: "防御力%×1.18 + 元チャ%×1.25 + 防御実数÷15 + 必要ステ伸び回数ボーナス + メイン一致補正",
    category: "support",
  },
];

// 会心不要の純サポート・ヒーラー・シールド系（会心型ビルドでなければ自動で会心なし基準を適用）
const SUP_HP_CHARS = new Set([
  "珊瑚宮心海",
  "白朮",
  "ニィロウ",
  "バーバラ",
  "ディオナ",
  "ヨォーヨ",
  "レイラ",
  "綺良々",
  "トーマ",
  "ミカ",
  "シュヴルーズ",
  "キャンディス",
  "シグウィン",
  "鍾離",
  "ベネット",
]);

const SUP_EM_CHARS = new Set([
  "楓原万葉",
  "スクロース",
  "久岐忍",
  "シトラリ",
]);

const SUP_ATK_CHARS = new Set([
  "申鶴",
  "閑雲",
  "シャルロット",
  "イアンサ",
  "ジン",
]);

const SUP_DEF_CHARS = new Set(["雲菫", "ゴロー", "シロネン"]);

const HP_SCALING_CHARS = new Set([
  "胡桃",
  "夜蘭",
  "フリーナ",
  "ヌヴィレット",
  "ムアラニ",
  "ディシア",
  "コロンビーナ",
]);

const DEF_SCALING_CHARS = new Set([
  "荒瀧一斗",
  "アルベド",
  "千織",
  "ノエル",
  "カチーナ",
]);

const EM_SCALING_CHARS = new Set([
  "ナヒーダ",
  "ティナリ",
  "アルハイゼン",
  "セノ",
  "ラウマ",
  "ネフェル",
]);

const EM_SCALING_SKILL_CHARS = new Set(["ラウマ", "ネフェル"]);

const ER_SCALING_CHARS = new Set([
  "雷電将軍",
  "モナ",
  "香菱",
  "行秋",
  "九条裟羅",
  "ファルザン",
]);

/** キャラクター名と実ステータス・時計メインステから最適なスコア基準＆参照ステを自動判定 */
export function inferCharacterPreset(character: GenshinCharacter): {
  scoreBasis: ScoreBasis;
  scalingStat: ScalingStat;
  isSupportAuto?: boolean;
} {
  const { name, stats, artifacts } = character;
  const isCritBuild = stats.critRate >= 45 && stats.critDmg >= 100;
  const isLowCritSupport = stats.critRate < 35 && stats.critDmg < 85;

  // 1. サポート系キャラ（会心型で組んでいなければ会心なし・必要ステのみで算出）
  if (SUP_HP_CHARS.has(name)) {
    if (!isCritBuild) {
      return {
        scoreBasis: "sup_hp",
        scalingStat: name === "ベネット" ? "atk" : "hp",
        isSupportAuto: true,
      };
    }
    return {
      scoreBasis: name === "ベネット" ? "er" : "hp",
      scalingStat: name === "ベネット" ? "atk" : "hp",
    };
  }
  if (SUP_EM_CHARS.has(name)) {
    if (!isCritBuild) {
      return { scoreBasis: "sup_em", scalingStat: "em", isSupportAuto: true };
    }
    return { scoreBasis: "em", scalingStat: "atk" };
  }
  if (SUP_ATK_CHARS.has(name)) {
    if (!isCritBuild) {
      return { scoreBasis: "sup_atk", scalingStat: "atk", isSupportAuto: true };
    }
    return { scoreBasis: "atk", scalingStat: "atk" };
  }
  if (SUP_DEF_CHARS.has(name)) {
    if (!isCritBuild) {
      return { scoreBasis: "sup_def", scalingStat: "def", isSupportAuto: true };
    }
    return { scoreBasis: "def", scalingStat: "def" };
  }

  // 2. アタッカー・サブアタッカー辞書
  if (HP_SCALING_CHARS.has(name)) {
    return { scoreBasis: "hp", scalingStat: "hp" };
  }
  if (DEF_SCALING_CHARS.has(name)) {
    return { scoreBasis: "def", scalingStat: "def" };
  }
  if (EM_SCALING_CHARS.has(name)) {
    return {
      scoreBasis: "em",
      scalingStat: EM_SCALING_SKILL_CHARS.has(name) ? "em" : "atk",
    };
  }
  if (ER_SCALING_CHARS.has(name)) {
    return { scoreBasis: "er", scalingStat: "atk" };
  }

  // 3. 辞書未登録の最新キャラは時計（時の砂）のメインステ＆実ステータスから自動推論
  const sandsMain = artifacts.find((a) => a.slot === "EQUIP_SHOES")?.mainStat
    .propId;

  if (
    sandsMain === "FIGHT_PROP_HP_PERCENT" ||
    (stats.maxHp >= 28000 && stats.atk < 1650)
  ) {
    return isLowCritSupport
      ? { scoreBasis: "sup_hp", scalingStat: "hp", isSupportAuto: true }
      : { scoreBasis: "hp", scalingStat: "hp" };
  }
  if (sandsMain === "FIGHT_PROP_DEFENSE_PERCENT" || stats.def >= 1800) {
    return isLowCritSupport
      ? { scoreBasis: "sup_def", scalingStat: "def", isSupportAuto: true }
      : { scoreBasis: "def", scalingStat: "def" };
  }
  if (sandsMain === "FIGHT_PROP_ELEMENT_MASTERY" || stats.em >= 450) {
    return isLowCritSupport
      ? { scoreBasis: "sup_em", scalingStat: "em", isSupportAuto: true }
      : { scoreBasis: "em", scalingStat: "atk" };
  }
  if (sandsMain === "FIGHT_PROP_CHARGE_EFFICIENCY" && stats.er >= 210) {
    return isLowCritSupport
      ? { scoreBasis: "sup_atk", scalingStat: "atk", isSupportAuto: true }
      : { scoreBasis: "er", scalingStat: "atk" };
  }

  return { scoreBasis: "atk", scalingStat: "atk" };
}

export function calcArtifactScore(
  artifact: GenshinArtifact,
  basis: ScoreBasis
): number {
  let score = 0;

  // サポート向け（会心除外・必要ステータス＋伸び回数ボーナス＋メインステ一致補正で適正評価）
  if (
    basis === "sup_hp" ||
    basis === "sup_em" ||
    basis === "sup_atk" ||
    basis === "sup_def"
  ) {
    const getUpgradeCount = (sub: GenshinArtifact["substats"][number], avgRoll: number) => {
      if (sub.rolls && sub.rolls.length > 0) {
        return Math.max(0, sub.rolls.length - 1);
      }
      return Math.max(0, Math.round(sub.value / avgRoll) - 1);
    };

    for (const sub of artifact.substats) {
      switch (sub.propId) {
        case "FIGHT_PROP_HP_PERCENT":
          if (basis === "sup_hp") {
            score += sub.value * 1.45 + getUpgradeCount(sub, 4.95) * 2.0;
          }
          break;
        case "FIGHT_PROP_HP":
          if (basis === "sup_hp") {
            score += sub.value / 120 + getUpgradeCount(sub, 254) * 1.0;
          }
          break;
        case "FIGHT_PROP_ELEMENT_MASTERY":
          if (basis === "sup_em") {
            score += sub.value * 0.36 + getUpgradeCount(sub, 19.8) * 2.0;
          }
          break;
        case "FIGHT_PROP_ATTACK_PERCENT":
          if (basis === "sup_atk") {
            score += sub.value * 1.45 + getUpgradeCount(sub, 4.95) * 2.0;
          }
          break;
        case "FIGHT_PROP_ATTACK":
          if (basis === "sup_atk") {
            score += sub.value / 12 + getUpgradeCount(sub, 16.5) * 1.0;
          }
          break;
        case "FIGHT_PROP_DEFENSE_PERCENT":
          if (basis === "sup_def") {
            score += sub.value * 1.18 + getUpgradeCount(sub, 6.2) * 2.0;
          }
          break;
        case "FIGHT_PROP_DEFENSE":
          if (basis === "sup_def") {
            score += sub.value / 15 + getUpgradeCount(sub, 19.8) * 1.0;
          }
          break;
        case "FIGHT_PROP_CHARGE_EFFICIENCY":
          score += sub.value * 1.25 + getUpgradeCount(sub, 5.5) * 2.0;
          break;
      }
    }

    // 時計・杯・冠はメインステが必要ステ（または元チャ・治療効果）と一致すると同サブステが出現不可になるため補正を加算
    const isVariableMainSlot =
      artifact.slot === "EQUIP_SHOES" ||
      artifact.slot === "EQUIP_RING" ||
      artifact.slot === "EQUIP_DRESS";
    if (isVariableMainSlot) {
      const mp = artifact.mainStat?.propId ?? "";
      const isMatchedMain =
        mp === "FIGHT_PROP_CHARGE_EFFICIENCY" ||
        mp === "FIGHT_PROP_HEAL_ADD" ||
        (basis === "sup_hp" && mp === "FIGHT_PROP_HP_PERCENT") ||
        (basis === "sup_em" && mp === "FIGHT_PROP_ELEMENT_MASTERY") ||
        (basis === "sup_atk" && mp === "FIGHT_PROP_ATTACK_PERCENT") ||
        (basis === "sup_def" && mp === "FIGHT_PROP_DEFENSE_PERCENT");
      if (isMatchedMain) {
        score += 10;
      }
    }

    return Math.round(score * 10) / 10;
  }

  // アタッカー向け（会心率×2 + 会心ダメ + 参照ステ）
  for (const sub of artifact.substats) {
    switch (sub.propId) {
      case "FIGHT_PROP_CRITICAL":
        score += sub.value * 2;
        break;
      case "FIGHT_PROP_CRITICAL_HURT":
        score += sub.value;
        break;
      case "FIGHT_PROP_ATTACK_PERCENT":
        if (basis === "atk") score += sub.value;
        break;
      case "FIGHT_PROP_HP_PERCENT":
        if (basis === "hp") score += sub.value;
        break;
      case "FIGHT_PROP_DEFENSE_PERCENT":
        if (basis === "def") score += sub.value;
        break;
      case "FIGHT_PROP_ELEMENT_MASTERY":
        if (basis === "em") score += sub.value / 4;
        break;
      case "FIGHT_PROP_CHARGE_EFFICIENCY":
        if (basis === "er") score += sub.value;
        break;
    }
  }
  return Math.round(score * 10) / 10;
}

export function getPieceRank(score: number): {
  rank: string;
  tone: "ss" | "s" | "a" | "b";
} {
  if (score >= 45) return { rank: "SS", tone: "ss" };
  if (score >= 40) return { rank: "S", tone: "s" };
  if (score >= 30) return { rank: "A", tone: "a" };
  return { rank: "B", tone: "b" };
}

export function getTotalRank(score: number): {
  rank: string;
  tone: "ss" | "s" | "a" | "b";
} {
  if (score >= 220) return { rank: "SS+", tone: "ss" };
  if (score >= 200) return { rank: "SS", tone: "ss" };
  if (score >= 180) return { rank: "S", tone: "s" };
  if (score >= 150) return { rank: "A", tone: "a" };
  return { rank: "B", tone: "b" };
}

/**
 * 聖遺物スコアの理論値（★5・初期4オプ・全伸び最大値ベース）
 * - 花/羽/時計/杯: 会心率最大(3.9%×6=23.4%→×2=46.8) + 会心ダメ(7.8%) + 参照オプ(5.8%) ≒ 60.4pt
 * - 冠（メイン会心想定）: 片方の会心最大(46.8%) + 参照オプ(5.8%) = 52.6pt
 * - 会心のみ基準: 花/羽/時計/杯 54.6pt、冠 46.8pt
 */
export function getTheoreticalMaxScore(basis: ScoreBasis): {
  normalPieceMax: number;
  circletMax: number;
  totalMax: number;
} {
  if (
    basis === "sup_hp" ||
    basis === "sup_em" ||
    basis === "sup_atk" ||
    basis === "sup_def"
  ) {
    // サポート（会心なし）: サブ2項目最大伸び換算（花/羽 54.6pt、時計/杯/冠 46.8pt 想定）
    return {
      normalPieceMax: 54.6,
      circletMax: 46.8,
      totalMax: 249.6,
    };
  }
  if (basis === "crit") {
    return {
      normalPieceMax: 54.6,
      circletMax: 46.8,
      totalMax: 265.2,
    };
  }
  if (basis === "er") {
    return {
      normalPieceMax: 61.1,
      circletMax: 53.3,
      totalMax: 297.7,
    };
  }
  return {
    normalPieceMax: 60.4,
    circletMax: 52.6,
    totalMax: 294.2,
  };
}

export type DamageCalcInput = {
  charLevel: number;
  scalingStat: ScalingStat;
  statTotal: number;
  statBase: number;
  extraFlatBuff: number;
  extraPercentBuff: number;
  skillMultiplier: number; // % (例: 721.4)
  critRate: number; // %
  critDmg: number; // %
  em: number;
  elemDmgBonus: number; // %
  extraDmgBonus: number; // %
  reaction: ReactionType;
  enemyLevel: number;
  enemyRes: number; // % (例: 10)
  resShred: number; // % (例: 40 for 翠緑)
  defShred: number; // % (例: 0)
};

export type DamageCalcResult = {
  effectiveStat: number;
  nonCrit: number;
  crit: number;
  expected: number;
  reactionMultiplier: number;
  defMultiplier: number;
  resMultiplier: number;
  modeNote?: string;
};

const LEVEL_MULTIPLIER_90 = 1446.85;

const TRANSFORMATIVE_FACTORS: Partial<Record<ReactionType, number>> = {
  swirl: 0.6,
  overloaded: 2.75,
  electro_charged: 2.0,
  superconduct: 1.5,
  burning: 0.25,
  shatter: 3.0,
  bloom: 2.0,
  hyperbloom: 3.0,
  burgeon: 3.0,
};

export function isTransformativeReaction(reaction: ReactionType): boolean {
  return reaction in TRANSFORMATIVE_FACTORS;
}

export function isLunarOrStellarReaction(reaction: ReactionType): boolean {
  return (
    reaction === "lunar_charged" ||
    reaction === "lunar_charged_react" ||
    reaction === "lunar_bloom" ||
    reaction === "lunar_crystallize" ||
    reaction === "stellar_superconduct" ||
    reaction === "stellar_swirl"
  );
}

export function calculateGenshinDamage(
  input: DamageCalcInput
): DamageCalcResult {
  const effectiveStat =
    input.statTotal +
    input.extraFlatBuff +
    input.statBase * (input.extraPercentBuff / 100);

  // 敵耐性補正（全反応共通）
  const netRes = (input.enemyRes - input.resShred) / 100;
  let resMultiplier = 1;
  if (netRes < 0) {
    resMultiplier = 1 - netRes / 2;
  } else if (netRes < 0.75) {
    resMultiplier = 1 - netRes;
  } else {
    resMultiplier = 1 / (4 * netRes + 1);
  }

  const clampedCritRate = Math.min(100, Math.max(0, input.critRate)) / 100;
  const levelScale =
    input.charLevel >= 90
      ? LEVEL_MULTIPLIER_90
      : LEVEL_MULTIPLIER_90 * Math.max(0.2, input.charLevel / 90);

  // 劇変反応（拡散・過負荷・感電・超電導・燃焼・氷砕き・開花・超開花・烈開花）
  // Lv＆元素熟知依存・防御無視・会心なし・通常ダメバフ非適用（extraDmgBonusを反応バフ%として適用）
  const transformativeFactor = TRANSFORMATIVE_FACTORS[input.reaction];
  if (transformativeFactor !== undefined) {
    const emBonus = (16 * input.em) / (input.em + 2000);
    const reactionBonusMult = 1 + emBonus + input.extraDmgBonus / 100;
    const raw =
      levelScale * transformativeFactor * reactionBonusMult * resMultiplier;
    const rounded = Math.round(raw);

    return {
      effectiveStat: Math.round(input.em),
      nonCrit: rounded,
      crit: rounded,
      expected: rounded,
      reactionMultiplier: Math.round(reactionBonusMult * 100) / 100,
      defMultiplier: 1,
      resMultiplier: Math.round(resMultiplier * 1000) / 1000,
      modeNote: `劇変反応（反応係数×${transformativeFactor}）：Lv＆熟知依存・防御無視・会心なし・熟知補正 +${(emBonus * 100).toFixed(1)}%`,
    };
  }

  // 月反応・星反応（防御無視・通常ダメバフ非適用・会心適用・熟知補正 6×EM/(EM+2000)）
  if (isLunarOrStellarReaction(input.reaction)) {
    const emBonus = (6 * input.em) / (input.em + 2000);
    const reactionBonusMult = 1 + emBonus + input.extraDmgBonus / 100;

    let baseDamage = 0;
    let reactFactor = 1.0;

    if (input.reaction === "lunar_charged_react") {
      reactFactor = 1.8;
      baseDamage = levelScale * reactFactor;
    } else {
      switch (input.reaction) {
        case "lunar_charged":
          reactFactor = 3.0;
          break;
        case "lunar_bloom":
          reactFactor = 1.0;
          break;
        case "lunar_crystallize":
          reactFactor = 1.6;
          break;
        case "stellar_superconduct":
        case "stellar_swirl":
          reactFactor = 1.5;
          break;
      }
      baseDamage = effectiveStat * (input.skillMultiplier / 100) * reactFactor;
    }

    const nonCritRaw = baseDamage * reactionBonusMult * resMultiplier;
    const critRaw = nonCritRaw * (1 + input.critDmg / 100);
    const expectedRaw =
      nonCritRaw * (1 - clampedCritRate) + critRaw * clampedCritRate;

    const isLunar = input.reaction.startsWith("lunar_");
    const modeNote =
      input.reaction === "lunar_charged_react"
        ? `月反応（反応ダメージ・単体寄与目安）：防御無視・会心適用・熟知補正 +${(emBonus * 100).toFixed(1)}%（通常ダメバフ非適用）`
        : `${isLunar ? "月反応" : "星反応"}（扱いダメージ・反応係数×${reactFactor}）：防御無視・会心適用・熟知補正 +${(emBonus * 100).toFixed(1)}%（通常ダメバフ非適用）`;

    return {
      effectiveStat: Math.round(effectiveStat),
      nonCrit: Math.round(nonCritRaw),
      crit: Math.round(critRaw),
      expected: Math.round(expectedRaw),
      reactionMultiplier: Math.round(reactionBonusMult * 100) / 100,
      defMultiplier: 1,
      resMultiplier: Math.round(resMultiplier * 1000) / 1000,
      modeNote,
    };
  }

  let baseDamage = effectiveStat * (input.skillMultiplier / 100);

  // 激化（加算反応）
  if (input.reaction === "aggravate" || input.reaction === "spread") {
    const reactFactor = input.reaction === "aggravate" ? 1.15 : 1.25;
    const emBonus = (5 * input.em) / (input.em + 1200);
    const levelScale =
      input.charLevel >= 90
        ? LEVEL_MULTIPLIER_90
        : LEVEL_MULTIPLIER_90 * Math.max(0.2, input.charLevel / 90);
    baseDamage += levelScale * reactFactor * (1 + emBonus);
  }

  // ダメージバフ
  const dmgBonusMult = 1 + (input.elemDmgBonus + input.extraDmgBonus) / 100;

  // 増幅反応（蒸発・溶解）
  let reactionMultiplier = 1;
  if (
    input.reaction === "vaporize_15" ||
    input.reaction === "vaporize_20" ||
    input.reaction === "melt_15" ||
    input.reaction === "melt_20"
  ) {
    const baseReact =
      input.reaction === "vaporize_20" || input.reaction === "melt_20"
        ? 2.0
        : 1.5;
    const emBonus = (2.78 * input.em) / (input.em + 1400);
    reactionMultiplier = baseReact * (1 + emBonus);
  }

  // 敵防御補正
  const defFactor = Math.max(0, 1 - input.defShred / 100);
  const defMultiplier =
    (input.charLevel + 100) /
    (input.charLevel + 100 + (input.enemyLevel + 100) * defFactor);

  const nonCritRaw =
    baseDamage * dmgBonusMult * reactionMultiplier * defMultiplier * resMultiplier;
  const critRaw = nonCritRaw * (1 + input.critDmg / 100);
  const expectedRaw =
    nonCritRaw * (1 - clampedCritRate) + critRaw * clampedCritRate;

  return {
    effectiveStat: Math.round(effectiveStat),
    nonCrit: Math.round(nonCritRaw),
    crit: Math.round(critRaw),
    expected: Math.round(expectedRaw),
    reactionMultiplier: Math.round(reactionMultiplier * 100) / 100,
    defMultiplier: Math.round(defMultiplier * 1000) / 1000,
    resMultiplier: Math.round(resMultiplier * 1000) / 1000,
  };
}

export type ElementalResonance = {
  id: string;
  name: string;
  element: ElementType | "All";
  shortEffect: string;
  detail: string;
  color: string;
};

export const HEXEREI_NAMES = [
  "ウェンティ",
  "クレー",
  "アルベド",
  "モナ",
  "ドゥリン",
  "ファルカ",
  "ニコ",
  "ローエン",
  "レザー",
  "フィッシュル",
  "スクロース",
  "プルーネ",
];

export const MOONSIGN_NAMES = [
  "コロンビーナ",
  "フリンズ",
  "ネフェル",
  "ラウマ",
  "イネファ",
  "兹白",
  "アイノ",
  "ヤフォダ",
  "イルーガ",
  "リンネア",
];

export const STELLAR_NAMES = [
  "アナスターシャ",
  "ミティヤ",
  "ダニカ",
  "サンドローネ",
  "オデット",
  "ヴェスナ",
  "ヴォジャニーツァ",
];

export function isHexereiChar(name: string): boolean {
  return HEXEREI_NAMES.some((k) => name.includes(k));
}

export function isMoonsignChar(name: string): boolean {
  return MOONSIGN_NAMES.some((k) => name.includes(k));
}

export function isStellarChar(name: string): boolean {
  return STELLAR_NAMES.some((k) => name.includes(k));
}

/** 選択された編成メンバー（最大4人）から発動する元素共鳴・特殊共鳴（魔導/月兆/星）を判定 */
export function getElementalResonances(
  members: GenshinCharacter[]
): ElementalResonance[] {
  if (members.length === 0) return [];

  const counts: Record<ElementType, number> = {
    Pyro: 0,
    Hydro: 0,
    Electro: 0,
    Cryo: 0,
    Anemo: 0,
    Geo: 0,
    Dendro: 0,
    Unknown: 0,
  };

  for (const m of members) {
    counts[m.element] = (counts[m.element] ?? 0) + 1;
  }

  const resonances: ElementalResonance[] = [];

  if (members.length >= 2) {
    if (counts.Pyro >= 2) {
      resonances.push({
        id: "pyro",
        name: "熱誠の炎",
        element: "Pyro",
        shortEffect: "攻撃力 +25%",
        detail: "氷元素付着の継続時間-40%。チーム全員の攻撃力+25%。",
        color: "#e05a2b",
      });
    }
    if (counts.Hydro >= 2) {
      resonances.push({
        id: "hydro",
        name: "治療の水",
        element: "Hydro",
        shortEffect: "HP上限 +25%",
        detail: "炎元素付着の継続時間-40%。チーム全員のHP上限+25%。",
        color: "#1d8fe1",
      });
    }
    if (counts.Electro >= 2) {
      resonances.push({
        id: "electro",
        name: "強権の雷",
        element: "Electro",
        shortEffect: "雷粒子生成",
        detail: "水元素付着の継続時間-40%。雷関連反応時に雷元素粒子を1個生成（CT5秒）。",
        color: "#8b46d9",
      });
    }
    if (counts.Cryo >= 2) {
      resonances.push({
        id: "cryo",
        name: "粉砕の氷",
        element: "Cryo",
        shortEffect: "会心率 +15%",
        detail: "雷元素付着の継続時間-40%。氷付着・凍結状態の敵への会心率+15%。",
        color: "#1b9db8",
      });
    }
    if (counts.Anemo >= 2) {
      resonances.push({
        id: "anemo",
        name: "迅速の風",
        element: "Anemo",
        shortEffect: "移動速度+10% / CT-5%",
        detail: "スタミナ消費-15%、移動速度+10%、スキルクールタイム-5%。",
        color: "#16a085",
      });
    }
    if (counts.Geo >= 2) {
      resonances.push({
        id: "geo",
        name: "不動の岩",
        element: "Geo",
        shortEffect: "与ダメ+15% / 岩耐性-20%",
        detail: "シールド強化+15%。シールド状態時の与ダメージ+15%、敵の岩元素耐性-20%。",
        color: "#c88a14",
      });
    }
    if (counts.Dendro >= 2) {
      resonances.push({
        id: "dendro",
        name: "蔓生の草",
        element: "Dendro",
        shortEffect: "元素熟知 +50〜100",
        detail: "元素熟知+50。燃焼/原激化/開花で+30、超激化/草激化/超開花/烈開花でさらに+20。",
        color: "#3a9d3f",
      });
    }

    // 4人編成かつ全員が異なる元素の場合「交錯の護り」
    if (members.length === 4 && resonances.length === 0) {
      const distinct = new Set(members.map((m) => m.element));
      if (distinct.size === 4 && !distinct.has("Unknown")) {
        resonances.push({
          id: "protective",
          name: "交錯の護り",
          element: "All",
          shortEffect: "全元素・物理耐性 +15%",
          detail: "チーム全員の全元素耐性+15%、物理耐性+15%。",
          color: "#c59b48",
        });
      }
    }
  }

  // 特殊共鳴：魔導秘儀（魔導共鳴：魔導キャラ2人以上）
  const hexereiCount = members.filter((m) => isHexereiChar(m.name)).length;
  if (hexereiCount >= 2) {
    resonances.push({
      id: "hexerei",
      name: "魔導秘儀（魔導共鳴）",
      element: "All",
      shortEffect: `魔導キャラ${hexereiCount}人・追加天賦強化`,
      detail:
        "魔導キャラ2人以上編成で発動。魔導キャラの追加天賦（魔女からの贈り物）やスキル・星座効果が強化されます。",
      color: "#a855f7",
    });
  }

  // 特殊共鳴：月兆（初照：1人 / 満照・月共鳴：2人以上）
  const moonsignCount = members.filter((m) => isMoonsignChar(m.name)).length;
  if (moonsignCount >= 2) {
    resonances.push({
      id: "moonsign_full",
      name: "月兆・満照（月共鳴）",
      element: "All",
      shortEffect: "月反応ダメ最大 +36% / 月兆強化",
      detail:
        "月兆キャラ2人以上編成で満照発動。月兆キャラの固有強化に加え、非月兆キャラのステータスに応じてチーム全体の月反応ダメージ最大+36%。",
      color: "#38bdf8",
    });
  } else if (moonsignCount === 1) {
    resonances.push({
      id: "moonsign_init",
      name: "月兆・初照",
      element: "All",
      shortEffect: "月反応解放（あと1人で満照）",
      detail:
        "月兆キャラ1人編成で初照発動。もう1人月兆キャラを編成すると満照（月共鳴）へ強化されます。",
      color: "#7dd3fc",
    });
  }

  // 特殊共鳴：星共鳴（星電導・星拡散・星の楔）
  const stellarCount = members.filter((m) => isStellarChar(m.name)).length;
  if (stellarCount >= 1) {
    const hasCryo = counts.Cryo >= 1;
    const hasElectro = counts.Electro >= 1;
    const hasAnemo = counts.Anemo >= 1;
    if (hasCryo && hasElectro) {
      resonances.push({
        id: "stellar_sc",
        name: "星共鳴・星電導",
        element: "All",
        shortEffect: "極星フィールド（氷雷ダメUP）",
        detail:
          "星反応キャラ＋氷・雷編成で星電導（極星フィールド）が発動。物理耐性ダウンに加え星電導・氷/雷ダメージが強化されます。",
        color: "#06b6d4",
      });
    }
    if (hasCryo && hasAnemo) {
      resonances.push({
        id: "stellar_swirl",
        name: "星共鳴・星拡散",
        element: "All",
        shortEffect: "星の嵐（星拡散会心発生）",
        detail:
          "星反応キャラ＋氷・風編成で星拡散（星の嵐）が発動。会心が発生する星拡散ダメージとLv.2強化が解放されます。",
        color: "#22d3ee",
      });
    }
    if (stellarCount >= 2 && !(hasCryo && hasElectro) && !(hasCryo && hasAnemo)) {
      resonances.push({
        id: "stellar",
        name: "星共鳴（星の楔）",
        element: "All",
        shortEffect: `星キャラ${stellarCount}人・星反応強化`,
        detail: "星の楔キャラ2人以上の編成による星反応シナジーが発動します。",
        color: "#0891b2",
      });
    }
  }

  return resonances;
}

/** UID入力前でも即座に操作感を試せるサンプルデータ */
export const DEMO_PLAYER_DATA: GenshinPlayerResponse = {
  uid: "800000000",
  nickname: "旅人（デモデータ）",
  level: 60,
  worldLevel: 9,
  signature: "NSproduce Lab 原神ビルド＆ダメージ計算デモ",
  ttl: 60,
  isDemo: true,
  characters: [
    {
      avatarId: 10000052,
      name: "雷電将軍",
      element: "Electro",
      level: 90,
      constellation: 2,
      friendship: 10,
      iconUrl: "https://enka.network/ui/UI_AvatarIcon_Shougun.png",
      talents: [6, 9, 10],
      talentIcons: [
        "/api/enka/image?url=https%3A%2F%2Fenka.network%2Fui%2FSkill_A_03.png",
        "/api/enka/image?url=https%3A%2F%2Fenka.network%2Fui%2FSkill_S_Shougun_01.png",
        "/api/enka/image?url=https%3A%2F%2Fenka.network%2Fui%2FSkill_E_Shougun_01.png",
      ],
      constellationIcons: [
        "/api/enka/image?url=https%3A%2F%2Fenka.network%2Fui%2FUI_Talent_C_Shougun_01.png",
        "/api/enka/image?url=https%3A%2F%2Fenka.network%2Fui%2FUI_Talent_C_Shougun_03.png",
        "/api/enka/image?url=https%3A%2F%2Fenka.network%2Fui%2FUI_Talent_U_Shougun_02.png",
        "/api/enka/image?url=https%3A%2F%2Fenka.network%2Fui%2FUI_Talent_C_Shougun_02.png",
        "/api/enka/image?url=https%3A%2F%2Fenka.network%2Fui%2FUI_Talent_U_Shougun_01.png",
        "/api/enka/image?url=https%3A%2F%2Fenka.network%2Fui%2FUI_Talent_C_Shougun_04.png",
      ],
      stats: {
        maxHp: 19240,
        baseHp: 12907,
        atk: 2185,
        baseAtk: 945,
        def: 834,
        baseDef: 789,
        em: 42,
        critRate: 71.8,
        critDmg: 158.4,
        er: 274.2,
        elemDmgBonus: 116.3,
        elemDmgLabel: "雷元素ダメージ",
      },
      weapon: {
        name: "草薙の稲光",
        iconUrl: "https://enka.network/ui/UI_EquipIcon_Pole_Narukami.png",
        level: 90,
        refinement: 1,
        rarity: 5,
        baseAtk: 608,
        subStat: {
          propId: "FIGHT_PROP_CHARGE_EFFICIENCY",
          label: "元素チャージ効率",
          value: 55.1,
          isPercent: true,
        },
      },
      setBonuses: [{ name: "絶縁の旗印", count: 4 }],
      artifacts: [
        {
          slot: "EQUIP_BRACER",
          slotLabel: "生の花",
          name: "明威の鍔",
          setName: "絶縁の旗印",
          iconUrl: "https://enka.network/ui/UI_RelicIcon_15020_4.png",
          level: 20,
          rarity: 5,
          mainStat: { propId: "FIGHT_PROP_HP", label: "HP", value: 4780, isPercent: false },
          substats: [
            { propId: "FIGHT_PROP_CRITICAL", label: "会心率", value: 10.5, isPercent: true },
            { propId: "FIGHT_PROP_CRITICAL_HURT", label: "会心ダメージ", value: 21.8, isPercent: true },
            { propId: "FIGHT_PROP_CHARGE_EFFICIENCY", label: "元素チャージ効率", value: 11.0, isPercent: true },
            { propId: "FIGHT_PROP_ATTACK_PERCENT", label: "攻撃力%", value: 5.3, isPercent: true },
          ],
        },
        {
          slot: "EQUIP_NECKLACE",
          slotLabel: "死の羽",
          name: "切落の羽",
          setName: "絶縁の旗印",
          iconUrl: "https://enka.network/ui/UI_RelicIcon_15020_2.png",
          level: 20,
          rarity: 5,
          mainStat: { propId: "FIGHT_PROP_ATTACK", label: "攻撃力", value: 311, isPercent: false },
          substats: [
            { propId: "FIGHT_PROP_CRITICAL", label: "会心率", value: 7.4, isPercent: true },
            { propId: "FIGHT_PROP_CRITICAL_HURT", label: "会心ダメージ", value: 26.4, isPercent: true },
            { propId: "FIGHT_PROP_ATTACK_PERCENT", label: "攻撃力%", value: 9.9, isPercent: true },
            { propId: "FIGHT_PROP_ELEMENT_MASTERY", label: "元素熟知", value: 21, isPercent: false },
          ],
        },
        {
          slot: "EQUIP_SHOES",
          slotLabel: "時の砂",
          name: "雷雲の籠",
          setName: "絶縁の旗印",
          iconUrl: "https://enka.network/ui/UI_RelicIcon_15020_5.png",
          level: 20,
          rarity: 5,
          mainStat: { propId: "FIGHT_PROP_CHARGE_EFFICIENCY", label: "元素チャージ効率", value: 51.8, isPercent: true },
          substats: [
            { propId: "FIGHT_PROP_CRITICAL", label: "会心率", value: 9.7, isPercent: true },
            { propId: "FIGHT_PROP_CRITICAL_HURT", label: "会心ダメージ", value: 14.8, isPercent: true },
            { propId: "FIGHT_PROP_ATTACK_PERCENT", label: "攻撃力%", value: 11.1, isPercent: true },
            { propId: "FIGHT_PROP_HP", label: "HP", value: 299, isPercent: false },
          ],
        },
        {
          slot: "EQUIP_RING",
          slotLabel: "空の杯",
          name: "緋花の壺",
          setName: "絶縁の旗印",
          iconUrl: "https://enka.network/ui/UI_RelicIcon_15020_1.png",
          level: 20,
          rarity: 5,
          mainStat: { propId: "FIGHT_PROP_ELEC_ADD_HURT", label: "雷元素ダメージ", value: 46.6, isPercent: true },
          substats: [
            { propId: "FIGHT_PROP_CRITICAL", label: "会心率", value: 8.1, isPercent: true },
            { propId: "FIGHT_PROP_CRITICAL_HURT", label: "会心ダメージ", value: 19.4, isPercent: true },
            { propId: "FIGHT_PROP_CHARGE_EFFICIENCY", label: "元素チャージ効率", value: 5.8, isPercent: true },
            { propId: "FIGHT_PROP_DEFENSE", label: "防御力", value: 23, isPercent: false },
          ],
        },
        {
          slot: "EQUIP_DRESS",
          slotLabel: "理の冠",
          name: "華飾の兜",
          setName: "絶縁の旗印",
          iconUrl: "https://enka.network/ui/UI_RelicIcon_15020_3.png",
          level: 20,
          rarity: 5,
          mainStat: { propId: "FIGHT_PROP_CRITICAL", label: "会心率", value: 31.1, isPercent: true },
          substats: [
            { propId: "FIGHT_PROP_CRITICAL_HURT", label: "会心ダメージ", value: 26.0, isPercent: true },
            { propId: "FIGHT_PROP_ATTACK_PERCENT", label: "攻撃力%", value: 10.5, isPercent: true },
            { propId: "FIGHT_PROP_CHARGE_EFFICIENCY", label: "元素チャージ効率", value: 10.4, isPercent: true },
            { propId: "FIGHT_PROP_ELEMENT_MASTERY", label: "元素熟知", value: 21, isPercent: false },
          ],
        },
      ],
    },
    {
      avatarId: 10000046,
      name: "胡桃",
      element: "Pyro",
      level: 90,
      constellation: 1,
      friendship: 10,
      iconUrl: "https://enka.network/ui/UI_AvatarIcon_Hutao.png",
      talents: [10, 10, 9],
      talentIcons: [
        "/api/enka/image?url=https%3A%2F%2Fenka.network%2Fui%2FSkill_A_03.png",
        "/api/enka/image?url=https%3A%2F%2Fenka.network%2Fui%2FSkill_S_Hutao_01.png",
        "/api/enka/image?url=https%3A%2F%2Fenka.network%2Fui%2FSkill_E_Hutao_01.png",
      ],
      constellationIcons: [
        "/api/enka/image?url=https%3A%2F%2Fenka.network%2Fui%2FUI_Talent_C_Hutao_03.png",
        "/api/enka/image?url=https%3A%2F%2Fenka.network%2Fui%2FUI_Talent_C_Hutao_01.png",
        "/api/enka/image?url=https%3A%2F%2Fenka.network%2Fui%2FUI_Talent_U_Hutao_01.png",
        "/api/enka/image?url=https%3A%2F%2Fenka.network%2Fui%2FUI_Talent_C_Hutao_02.png",
        "/api/enka/image?url=https%3A%2F%2Fenka.network%2Fui%2FUI_Talent_U_Hutao_02.png",
        "/api/enka/image?url=https%3A%2F%2Fenka.network%2Fui%2FUI_Talent_C_Hutao_04.png",
      ],
      stats: {
        maxHp: 33420,
        baseHp: 15552,
        atk: 1384,
        baseAtk: 715,
        def: 912,
        baseDef: 876,
        em: 245,
        critRate: 76.2,
        critDmg: 238.6,
        er: 112.4,
        elemDmgBonus: 61.6,
        elemDmgLabel: "炎元素ダメージ",
      },
      weapon: {
        name: "護摩の杖",
        iconUrl: "https://enka.network/ui/UI_EquipIcon_Pole_Homa.png",
        level: 90,
        refinement: 1,
        rarity: 5,
        baseAtk: 608,
        subStat: {
          propId: "FIGHT_PROP_CRITICAL_HURT",
          label: "会心ダメージ",
          value: 66.2,
          isPercent: true,
        },
      },
      setBonuses: [{ name: "燃え盛る炎の魔女", count: 4 }],
      artifacts: [
        {
          slot: "EQUIP_BRACER",
          slotLabel: "生の花",
          name: "魔女の炎の花",
          setName: "燃え盛る炎の魔女",
          iconUrl: "https://enka.network/ui/UI_RelicIcon_15006_4.png",
          level: 20,
          rarity: 5,
          mainStat: { propId: "FIGHT_PROP_HP", label: "HP", value: 4780, isPercent: false },
          substats: [
            { propId: "FIGHT_PROP_CRITICAL", label: "会心率", value: 11.3, isPercent: true },
            { propId: "FIGHT_PROP_CRITICAL_HURT", label: "会心ダメージ", value: 21.0, isPercent: true },
            { propId: "FIGHT_PROP_HP_PERCENT", label: "HP%", value: 9.3, isPercent: true },
            { propId: "FIGHT_PROP_ELEMENT_MASTERY", label: "元素熟知", value: 19, isPercent: false },
          ],
        },
        {
          slot: "EQUIP_NECKLACE",
          slotLabel: "死の羽",
          name: "魔女常燃の羽根",
          setName: "燃え盛る炎の魔女",
          iconUrl: "https://enka.network/ui/UI_RelicIcon_15006_2.png",
          level: 20,
          rarity: 5,
          mainStat: { propId: "FIGHT_PROP_ATTACK", label: "攻撃力", value: 311, isPercent: false },
          substats: [
            { propId: "FIGHT_PROP_CRITICAL", label: "会心率", value: 10.1, isPercent: true },
            { propId: "FIGHT_PROP_CRITICAL_HURT", label: "会心ダメージ", value: 20.2, isPercent: true },
            { propId: "FIGHT_PROP_HP_PERCENT", label: "HP%", value: 10.5, isPercent: true },
            { propId: "FIGHT_PROP_ELEMENT_MASTERY", label: "元素熟知", value: 39, isPercent: false },
          ],
        },
        {
          slot: "EQUIP_SHOES",
          slotLabel: "時の砂",
          name: "魔女の破滅の時",
          setName: "燃え盛る炎の魔女",
          iconUrl: "https://enka.network/ui/UI_RelicIcon_15006_5.png",
          level: 20,
          rarity: 5,
          mainStat: { propId: "FIGHT_PROP_ELEMENT_MASTERY", label: "元素熟知", value: 187, isPercent: false },
          substats: [
            { propId: "FIGHT_PROP_CRITICAL", label: "会心率", value: 10.9, isPercent: true },
            { propId: "FIGHT_PROP_CRITICAL_HURT", label: "会心ダメージ", value: 14.0, isPercent: true },
            { propId: "FIGHT_PROP_HP_PERCENT", label: "HP%", value: 14.6, isPercent: true },
            { propId: "FIGHT_PROP_CHARGE_EFFICIENCY", label: "元素チャージ効率", value: 5.8, isPercent: true },
          ],
        },
        {
          slot: "EQUIP_RING",
          slotLabel: "空の杯",
          name: "魔女の心の炎",
          setName: "燃え盛る炎の魔女",
          iconUrl: "https://enka.network/ui/UI_RelicIcon_15006_1.png",
          level: 20,
          rarity: 5,
          mainStat: { propId: "FIGHT_PROP_FIRE_ADD_HURT", label: "炎元素ダメージ", value: 46.6, isPercent: true },
          substats: [
            { propId: "FIGHT_PROP_CRITICAL", label: "会心率", value: 7.8, isPercent: true },
            { propId: "FIGHT_PROP_CRITICAL_HURT", label: "会心ダメージ", value: 19.4, isPercent: true },
            { propId: "FIGHT_PROP_HP_PERCENT", label: "HP%", value: 5.8, isPercent: true },
            { propId: "FIGHT_PROP_DEFENSE", label: "防御力", value: 19, isPercent: false },
          ],
        },
        {
          slot: "EQUIP_DRESS",
          slotLabel: "理の冠",
          name: "焦げた魔女の帽子",
          setName: "燃え盛る炎の魔女",
          iconUrl: "https://enka.network/ui/UI_RelicIcon_15006_3.png",
          level: 20,
          rarity: 5,
          mainStat: { propId: "FIGHT_PROP_CRITICAL", label: "会心率", value: 31.1, isPercent: true },
          substats: [
            { propId: "FIGHT_PROP_CRITICAL_HURT", label: "会心ダメージ", value: 21.8, isPercent: true },
            { propId: "FIGHT_PROP_HP_PERCENT", label: "HP%", value: 11.1, isPercent: true },
            { propId: "FIGHT_PROP_CHARGE_EFFICIENCY", label: "元素チャージ効率", value: 6.5, isPercent: true },
            { propId: "FIGHT_PROP_ATTACK", label: "攻撃力", value: 18, isPercent: false },
          ],
        },
      ],
    },
    {
      avatarId: 10000060,
      name: "夜蘭",
      element: "Hydro",
      level: 90,
      constellation: 1,
      friendship: 10,
      iconUrl: "https://enka.network/ui/UI_AvatarIcon_Yelan.png",
      talents: [8, 9, 10],
      talentIcons: [
        "/api/enka/image?url=https%3A%2F%2Fenka.network%2Fui%2FSkill_A_02.png",
        "/api/enka/image?url=https%3A%2F%2Fenka.network%2Fui%2FSkill_S_Yelan_01.png",
        "/api/enka/image?url=https%3A%2F%2Fenka.network%2Fui%2FSkill_E_Yelan_01.png",
      ],
      constellationIcons: [
        "/api/enka/image?url=https%3A%2F%2Fenka.network%2Fui%2FUI_Talent_C_Yelan_01.png",
        "/api/enka/image?url=https%3A%2F%2Fenka.network%2Fui%2FUI_Talent_C_Yelan_02.png",
        "/api/enka/image?url=https%3A%2F%2Fenka.network%2Fui%2FUI_Talent_U_Yelan_01.png",
        "/api/enka/image?url=https%3A%2F%2Fenka.network%2Fui%2FUI_Talent_C_Yelan_03.png",
        "/api/enka/image?url=https%3A%2F%2Fenka.network%2Fui%2FUI_Talent_U_Yelan_02.png",
        "/api/enka/image?url=https%3A%2F%2Fenka.network%2Fui%2FUI_Talent_C_Yelan_04.png",
      ],
      stats: {
        maxHp: 34860,
        baseHp: 14450,
        atk: 1120,
        baseAtk: 786,
        def: 612,
        baseDef: 548,
        em: 58,
        critRate: 78.5,
        critDmg: 224.2,
        er: 178.6,
        elemDmgBonus: 46.6,
        elemDmgLabel: "水元素ダメージ",
      },
      weapon: {
        name: "若水",
        iconUrl: "https://enka.network/ui/UI_EquipIcon_Bow_Kirin.png",
        level: 90,
        refinement: 1,
        rarity: 5,
        baseAtk: 542,
        subStat: {
          propId: "FIGHT_PROP_CRITICAL_HURT",
          label: "会心ダメージ",
          value: 88.2,
          isPercent: true,
        },
      },
      setBonuses: [{ name: "絶縁の旗印", count: 4 }],
      artifacts: [
        {
          slot: "EQUIP_BRACER",
          slotLabel: "生の花",
          name: "明威の鍔",
          setName: "絶縁の旗印",
          iconUrl: "https://enka.network/ui/UI_RelicIcon_15020_4.png",
          level: 20,
          rarity: 5,
          mainStat: { propId: "FIGHT_PROP_HP", label: "HP", value: 4780, isPercent: false },
          substats: [
            { propId: "FIGHT_PROP_CRITICAL", label: "会心率", value: 10.9, isPercent: true },
            { propId: "FIGHT_PROP_CRITICAL_HURT", label: "会心ダメージ", value: 21.0, isPercent: true },
            { propId: "FIGHT_PROP_HP_PERCENT", label: "HP%", value: 9.9, isPercent: true },
            { propId: "FIGHT_PROP_CHARGE_EFFICIENCY", label: "元素チャージ効率", value: 5.8, isPercent: true },
          ],
        },
        {
          slot: "EQUIP_NECKLACE",
          slotLabel: "死の羽",
          name: "切落の羽",
          setName: "絶縁の旗印",
          iconUrl: "https://enka.network/ui/UI_RelicIcon_15020_2.png",
          level: 20,
          rarity: 5,
          mainStat: { propId: "FIGHT_PROP_ATTACK", label: "攻撃力", value: 311, isPercent: false },
          substats: [
            { propId: "FIGHT_PROP_CRITICAL", label: "会心率", value: 9.3, isPercent: true },
            { propId: "FIGHT_PROP_CRITICAL_HURT", label: "会心ダメージ", value: 22.5, isPercent: true },
            { propId: "FIGHT_PROP_HP_PERCENT", label: "HP%", value: 8.7, isPercent: true },
            { propId: "FIGHT_PROP_CHARGE_EFFICIENCY", label: "元素チャージ効率", value: 6.5, isPercent: true },
          ],
        },
        {
          slot: "EQUIP_SHOES",
          slotLabel: "時の砂",
          name: "雷雲の籠",
          setName: "絶縁の旗印",
          iconUrl: "https://enka.network/ui/UI_RelicIcon_15020_5.png",
          level: 20,
          rarity: 5,
          mainStat: { propId: "FIGHT_PROP_HP_PERCENT", label: "HP%", value: 46.6, isPercent: true },
          substats: [
            { propId: "FIGHT_PROP_CRITICAL", label: "会心率", value: 7.4, isPercent: true },
            { propId: "FIGHT_PROP_CRITICAL_HURT", label: "会心ダメージ", value: 21.8, isPercent: true },
            { propId: "FIGHT_PROP_CHARGE_EFFICIENCY", label: "元素チャージ効率", value: 16.2, isPercent: true },
            { propId: "FIGHT_PROP_ELEMENT_MASTERY", label: "元素熟知", value: 19, isPercent: false },
          ],
        },
        {
          slot: "EQUIP_RING",
          slotLabel: "空の杯",
          name: "緋花の壺",
          setName: "絶縁の旗印",
          iconUrl: "https://enka.network/ui/UI_RelicIcon_15020_1.png",
          level: 20,
          rarity: 5,
          mainStat: { propId: "FIGHT_PROP_WATER_ADD_HURT", label: "水元素ダメージ", value: 46.6, isPercent: true },
          substats: [
            { propId: "FIGHT_PROP_CRITICAL", label: "会心率", value: 6.6, isPercent: true },
            { propId: "FIGHT_PROP_CRITICAL_HURT", label: "会心ダメージ", value: 19.4, isPercent: true },
            { propId: "FIGHT_PROP_HP_PERCENT", label: "HP%", value: 11.1, isPercent: true },
            { propId: "FIGHT_PROP_CHARGE_EFFICIENCY", label: "元素チャージ効率", value: 11.7, isPercent: true },
          ],
        },
        {
          slot: "EQUIP_DRESS",
          slotLabel: "理の冠",
          name: "華飾の兜",
          setName: "絶縁の旗印",
          iconUrl: "https://enka.network/ui/UI_RelicIcon_15020_3.png",
          level: 20,
          rarity: 5,
          mainStat: { propId: "FIGHT_PROP_CRITICAL", label: "会心率", value: 31.1, isPercent: true },
          substats: [
            { propId: "FIGHT_PROP_CRITICAL_HURT", label: "会心ダメージ", value: 21.3, isPercent: true },
            { propId: "FIGHT_PROP_HP_PERCENT", label: "HP%", value: 10.5, isPercent: true },
            { propId: "FIGHT_PROP_CHARGE_EFFICIENCY", label: "元素チャージ効率", value: 18.1, isPercent: true },
            { propId: "FIGHT_PROP_ELEMENT_MASTERY", label: "元素熟知", value: 39, isPercent: false },
          ],
        },
      ],
    },
    {
      avatarId: 10000032,
      name: "ベネット",
      element: "Pyro",
      level: 90,
      constellation: 5,
      friendship: 10,
      iconUrl: "https://enka.network/ui/UI_AvatarIcon_Bennett.png",
      talents: [6, 9, 13],
      talentIcons: [
        "/api/enka/image?url=https%3A%2F%2Fenka.network%2Fui%2FSkill_A_01.png",
        "/api/enka/image?url=https%3A%2F%2Fenka.network%2Fui%2FSkill_S_Bennett_01.png",
        "/api/enka/image?url=https%3A%2F%2Fenka.network%2Fui%2FSkill_E_Bennett_01.png",
      ],
      constellationIcons: [
        "/api/enka/image?url=https%3A%2F%2Fenka.network%2Fui%2FUI_Talent_C_Bennett_01.png",
        "/api/enka/image?url=https%3A%2F%2Fenka.network%2Fui%2FUI_Talent_C_Bennett_02.png",
        "/api/enka/image?url=https%3A%2F%2Fenka.network%2Fui%2FUI_Talent_U_Bennett_01.png",
        "/api/enka/image?url=https%3A%2F%2Fenka.network%2Fui%2FUI_Talent_C_Bennett_03.png",
        "/api/enka/image?url=https%3A%2F%2Fenka.network%2Fui%2FUI_Talent_U_Bennett_02.png",
        "/api/enka/image?url=https%3A%2F%2Fenka.network%2Fui%2FUI_Talent_C_Bennett_04.png",
      ],
      stats: {
        maxHp: 26420,
        baseHp: 12397,
        atk: 1295,
        baseAtk: 799,
        def: 842,
        baseDef: 771,
        em: 63,
        critRate: 54.2,
        critDmg: 118.4,
        er: 248.5,
        elemDmgBonus: 46.6,
        elemDmgLabel: "炎元素ダメージ",
      },
      weapon: {
        name: "天空の刃",
        iconUrl: "https://enka.network/ui/UI_EquipIcon_Sword_Dvalin.png",
        level: 90,
        refinement: 1,
        rarity: 5,
        baseAtk: 608,
        subStat: {
          propId: "FIGHT_PROP_CHARGE_EFFICIENCY",
          label: "元素チャージ効率",
          value: 55.1,
          isPercent: true,
        },
      },
      setBonuses: [{ name: "旧貴族のしつけ", count: 4 }],
      artifacts: [
        {
          slot: "EQUIP_BRACER",
          slotLabel: "生の花",
          name: "旧貴族の花",
          setName: "旧貴族のしつけ",
          iconUrl: "https://enka.network/ui/UI_RelicIcon_15007_4.png",
          level: 20,
          rarity: 5,
          mainStat: { propId: "FIGHT_PROP_HP", label: "HP", value: 4780, isPercent: false },
          substats: [
            { propId: "FIGHT_PROP_CRITICAL", label: "会心率", value: 7.4, isPercent: true },
            { propId: "FIGHT_PROP_CRITICAL_HURT", label: "会心ダメージ", value: 14.0, isPercent: true },
            { propId: "FIGHT_PROP_CHARGE_EFFICIENCY", label: "元素チャージ効率", value: 16.8, isPercent: true },
            { propId: "FIGHT_PROP_HP_PERCENT", label: "HP%", value: 9.9, isPercent: true },
          ],
        },
        {
          slot: "EQUIP_NECKLACE",
          slotLabel: "死の羽",
          name: "旧貴族の羽根",
          setName: "旧貴族のしつけ",
          iconUrl: "https://enka.network/ui/UI_RelicIcon_15007_2.png",
          level: 20,
          rarity: 5,
          mainStat: { propId: "FIGHT_PROP_ATTACK", label: "攻撃力", value: 311, isPercent: false },
          substats: [
            { propId: "FIGHT_PROP_CRITICAL", label: "会心率", value: 6.2, isPercent: true },
            { propId: "FIGHT_PROP_CRITICAL_HURT", label: "会心ダメージ", value: 19.4, isPercent: true },
            { propId: "FIGHT_PROP_CHARGE_EFFICIENCY", label: "元素チャージ効率", value: 11.7, isPercent: true },
            { propId: "FIGHT_PROP_HP_PERCENT", label: "HP%", value: 10.5, isPercent: true },
          ],
        },
        {
          slot: "EQUIP_SHOES",
          slotLabel: "時の砂",
          name: "旧貴族の懐中時計",
          setName: "旧貴族のしつけ",
          iconUrl: "https://enka.network/ui/UI_RelicIcon_15007_5.png",
          level: 20,
          rarity: 5,
          mainStat: { propId: "FIGHT_PROP_CHARGE_EFFICIENCY", label: "元素チャージ効率", value: 51.8, isPercent: true },
          substats: [
            { propId: "FIGHT_PROP_CRITICAL", label: "会心率", value: 7.0, isPercent: true },
            { propId: "FIGHT_PROP_CRITICAL_HURT", label: "会心ダメージ", value: 13.2, isPercent: true },
            { propId: "FIGHT_PROP_HP_PERCENT", label: "HP%", value: 14.6, isPercent: true },
            { propId: "FIGHT_PROP_ATTACK_PERCENT", label: "攻撃力%", value: 5.3, isPercent: true },
          ],
        },
        {
          slot: "EQUIP_RING",
          slotLabel: "空の杯",
          name: "旧貴族の銀瓶",
          setName: "旧貴族のしつけ",
          iconUrl: "https://enka.network/ui/UI_RelicIcon_15007_1.png",
          level: 20,
          rarity: 5,
          mainStat: { propId: "FIGHT_PROP_FIRE_ADD_HURT", label: "炎元素ダメージ", value: 46.6, isPercent: true },
          substats: [
            { propId: "FIGHT_PROP_CRITICAL", label: "会心率", value: 6.6, isPercent: true },
            { propId: "FIGHT_PROP_CRITICAL_HURT", label: "会心ダメージ", value: 14.8, isPercent: true },
            { propId: "FIGHT_PROP_CHARGE_EFFICIENCY", label: "元素チャージ効率", value: 12.3, isPercent: true },
            { propId: "FIGHT_PROP_HP_PERCENT", label: "HP%", value: 8.7, isPercent: true },
          ],
        },
        {
          slot: "EQUIP_DRESS",
          slotLabel: "理の冠",
          name: "旧貴族の仮面",
          setName: "旧貴族のしつけ",
          iconUrl: "https://enka.network/ui/UI_RelicIcon_15007_3.png",
          level: 20,
          rarity: 5,
          mainStat: { propId: "FIGHT_PROP_CRITICAL", label: "会心率", value: 31.1, isPercent: true },
          substats: [
            { propId: "FIGHT_PROP_CRITICAL_HURT", label: "会心ダメージ", value: 15.0, isPercent: true },
            { propId: "FIGHT_PROP_CHARGE_EFFICIENCY", label: "元素チャージ効率", value: 15.5, isPercent: true },
            { propId: "FIGHT_PROP_HP_PERCENT", label: "HP%", value: 9.3, isPercent: true },
            { propId: "FIGHT_PROP_ELEMENT_MASTERY", label: "元素熟知", value: 42, isPercent: false },
          ],
        },
      ],
    },
  ],
};
