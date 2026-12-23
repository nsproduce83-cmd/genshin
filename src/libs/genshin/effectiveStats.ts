import { inferCharacterPreset } from "./calculator";
import type { GenshinArtifact, GenshinCharacter, ScoreBasis } from "./types";

export function getEffectiveStatsForBasis(basis: ScoreBasis): EffectiveStatKey[] {
  switch (basis) {
    case "atk":
      return ["crit_rate", "crit_dmg", "atk_pct"];
    case "hp":
      return ["crit_rate", "crit_dmg", "hp_pct"];
    case "def":
      return ["crit_rate", "crit_dmg", "def_pct"];
    case "em":
      return ["crit_rate", "crit_dmg", "em"];
    case "er":
      return ["crit_rate", "crit_dmg", "er"];
    case "crit":
      return ["crit_rate", "crit_dmg"];
    case "sup_hp":
      return ["hp_pct", "hp_flat", "er"];
    case "sup_em":
      return ["em", "er"];
    case "sup_atk":
      return ["atk_pct", "atk_flat", "er"];
    case "sup_def":
      return ["def_pct", "def_flat", "er"];
    default:
      return ["crit_rate", "crit_dmg", "atk_pct"];
  }
}

export type EffectiveStatKey =
  | "crit_rate"
  | "crit_dmg"
  | "atk_pct"
  | "hp_pct"
  | "def_pct"
  | "em"
  | "er"
  | "atk_flat"
  | "hp_flat"
  | "def_flat";

export const GENSHIN_FLAT_STAT_KEYS: ReadonlySet<EffectiveStatKey> = new Set([
  "atk_flat",
  "hp_flat",
  "def_flat",
]);

/** 会心構成に応じた実数値の評価倍率（両方あり: 0除外 / 片方のみ: 0.5半減 / なし: 1.0通常） */
export function getGenshinFlatStatWeight(
  activeKeys: EffectiveStatKey[]
): 0 | 0.5 | 1 {
  const hasRate = activeKeys.includes("crit_rate");
  const hasDmg = activeKeys.includes("crit_dmg");
  if (hasRate && hasDmg) return 0;
  if (hasRate || hasDmg) return 0.5;
  return 1;
}

export const EFFECTIVE_STAT_META: {
  key: EffectiveStatKey;
  label: string;
  propId: string;
}[] = [
  { key: "crit_rate", label: "会心率", propId: "FIGHT_PROP_CRITICAL" },
  { key: "crit_dmg", label: "会心ダメ", propId: "FIGHT_PROP_CRITICAL_HURT" },
  { key: "atk_pct", label: "攻撃力%", propId: "FIGHT_PROP_ATTACK_PERCENT" },
  { key: "hp_pct", label: "HP%", propId: "FIGHT_PROP_HP_PERCENT" },
  { key: "def_pct", label: "防御力%", propId: "FIGHT_PROP_DEFENSE_PERCENT" },
  { key: "em", label: "元素熟知", propId: "FIGHT_PROP_ELEMENT_MASTERY" },
  { key: "er", label: "元チャ%", propId: "FIGHT_PROP_CHARGE_EFFICIENCY" },
  { key: "atk_flat", label: "攻撃実数", propId: "FIGHT_PROP_ATTACK" },
  { key: "hp_flat", label: "HP実数", propId: "FIGHT_PROP_HP" },
  { key: "def_flat", label: "防御実数", propId: "FIGHT_PROP_DEFENSE" },
];

export type CharacterEffectiveGuide = {
  roleLabel: string;
  mainStatHint: string;
  effectiveStats: EffectiveStatKey[];
};

const CHAR_GUIDE_MAP: Array<{
  match: string[];
  guide: CharacterEffectiveGuide;
}> = [
  {
    match: ["ヌヴィレット", "フリーナ", "夜蘭", "ムアラニ"],
    guide: {
      roleLabel: "HP参照 会心アタッカー",
      mainStatHint: "時計: HP% ／ 杯: 元素ダメ or HP% ／ 冠: 会心",
      effectiveStats: ["crit_rate", "crit_dmg", "hp_pct", "er"],
    },
  },
  {
    match: ["胡桃"],
    guide: {
      roleLabel: "HP・熟知 蒸発アタッカー",
      mainStatHint: "時計: HP% or 熟知 ／ 杯: 炎ダメ ／ 冠: 会心",
      effectiveStats: ["crit_rate", "crit_dmg", "hp_pct", "em"],
    },
  },
  {
    match: ["雷電将軍"],
    guide: {
      roleLabel: "元チャ参照 爆発アタッカー",
      mainStatHint: "時計: 元チャ or 攻撃% ／ 杯: 雷ダメ or 攻撃% ／ 冠: 会心",
      effectiveStats: ["crit_rate", "crit_dmg", "er", "atk_pct"],
    },
  },
  {
    match: ["アルレッキーノ", "マーヴィカ", "クロリンデ", "ナヴィア", "神里綾華", "魈", "放浪者", "チャスカ", "キィニチ", "ヴァレサ", "スカーク"],
    guide: {
      roleLabel: "攻撃参照 会心アタッカー",
      mainStatHint: "時計: 攻撃%（反応型は熟知） ／ 杯: 元素ダメ ／ 冠: 会心",
      effectiveStats: ["crit_rate", "crit_dmg", "atk_pct"],
    },
  },
  {
    match: ["ナヒーダ", "アルハイゼン", "セノ", "ネフェル", "フリンズ"],
    guide: {
      roleLabel: "熟知・会心 反応アタッカー",
      mainStatHint: "時計: 熟知 ／ 杯: 元素ダメ or 熟知 ／ 冠: 会心 or 熟知",
      effectiveStats: ["crit_rate", "crit_dmg", "em", "er"],
    },
  },
  {
    match: ["荒瀧一斗", "ノエル", "千織", "アルベド"],
    guide: {
      roleLabel: "防御参照 会心アタッカー",
      mainStatHint: "時計: 防御% ／ 杯: 岩ダメ ／ 冠: 会心",
      effectiveStats: ["crit_rate", "crit_dmg", "def_pct", "er"],
    },
  },
  {
    match: ["楓原万葉", "スクロース", "シトラリ", "久岐忍", "ラウマ"],
    guide: {
      roleLabel: "熟知特化サポート",
      mainStatHint: "時計: 熟知 ／ 杯: 熟知 ／ 冠: 熟知",
      effectiveStats: ["em", "er"],
    },
  },
  {
    match: ["シロネン", "ゴロー", "雲菫", "カチーナ"],
    guide: {
      roleLabel: "防御・元チャ サポート",
      mainStatHint: "時計: 防御% or 元チャ ／ 杯: 防御% ／ 冠: 防御% or 治療",
      effectiveStats: ["def_pct", "def_flat", "er"],
    },
  },
  {
    match: ["鍾離", "ベネット", "白朮", "珊瑚宮心海", "ニィロウ", "シュヴルーズ", "ディオナ", "レイラ", "綺良々", "トーマ", "バーバラ", "ヨォーヨ", "シグウィン"],
    guide: {
      roleLabel: "HP・元チャ サポート",
      mainStatHint: "時計: HP% or 元チャ ／ 杯: HP% ／ 冠: HP% or 治療",
      effectiveStats: ["hp_pct", "hp_flat", "er"],
    },
  },
  {
    match: ["申鶴", "閑雲", "イアンサ", "シャルロット", "九条裟羅", "エスコフィエ"],
    guide: {
      roleLabel: "攻撃・元チャ サポート",
      mainStatHint: "時計: 攻撃% or 元チャ ／ 杯: 攻撃% ／ 冠: 攻撃%",
      effectiveStats: ["atk_pct", "atk_flat", "er"],
    },
  },
];

export function getCharacterEffectiveGuide(
  char: GenshinCharacter
): CharacterEffectiveGuide {
  for (const entry of CHAR_GUIDE_MAP) {
    if (entry.match.some((m) => char.name.includes(m))) {
      return entry.guide;
    }
  }

  const preset = inferCharacterPreset(char);
  switch (preset.scoreBasis) {
    case "hp":
      return {
        roleLabel: "HP参照 会心型",
        mainStatHint: "時計: HP% ／ 杯: 元素ダメ ／ 冠: 会心",
        effectiveStats: ["crit_rate", "crit_dmg", "hp_pct"],
      };
    case "def":
      return {
        roleLabel: "防御参照 会心型",
        mainStatHint: "時計: 防御% ／ 杯: 元素ダメ ／ 冠: 会心",
        effectiveStats: ["crit_rate", "crit_dmg", "def_pct"],
      };
    case "em":
      return {
        roleLabel: "熟知参照 会心型",
        mainStatHint: "時計: 熟知 ／ 杯: 元素ダメ ／ 冠: 会心",
        effectiveStats: ["crit_rate", "crit_dmg", "em"],
      };
    case "er":
      return {
        roleLabel: "元チャ参照 会心型",
        mainStatHint: "時計: 元チャ ／ 杯: 元素ダメ ／ 冠: 会心",
        effectiveStats: ["crit_rate", "crit_dmg", "er", "atk_pct"],
      };
    case "sup_hp":
      return {
        roleLabel: "HPサポート（会心なし）",
        mainStatHint: "時計: HP% or 元チャ ／ 杯: HP% ／ 冠: HP% or 治療",
        effectiveStats: ["hp_pct", "er"],
      };
    case "sup_em":
      return {
        roleLabel: "熟知サポート（会心なし）",
        mainStatHint: "時計: 熟知 ／ 杯: 熟知 ／ 冠: 熟知",
        effectiveStats: ["em", "er"],
      };
    case "sup_atk":
      return {
        roleLabel: "攻撃サポート（会心なし）",
        mainStatHint: "時計: 攻撃% or 元チャ ／ 杯: 攻撃% ／ 冠: 攻撃%",
        effectiveStats: ["atk_pct", "er"],
      };
    case "sup_def":
      return {
        roleLabel: "防御サポート（会心なし）",
        mainStatHint: "時計: 防御% or 元チャ ／ 杯: 防御% ／ 冠: 防御%",
        effectiveStats: ["def_pct", "er"],
      };
    default:
      return {
        roleLabel: "攻撃参照 会心型",
        mainStatHint: "時計: 攻撃% ／ 杯: 元素ダメ ／ 冠: 会心",
        effectiveStats: ["crit_rate", "crit_dmg", "atk_pct"],
      };
  }
}

/**
 * ユーザーが選択した有効ステータス（チェックON/OFF）に基づくカスタム部位スコア算出。
 * 会心を含まない構成（純サポート）時は伸び回数ボーナス＆メインステ一致補正も適用。
 */
export function calcCustomArtifactScore(
  artifact: GenshinArtifact,
  activeKeys: EffectiveStatKey[]
): number {
  if (activeKeys.length === 0) return 0;
  const set = new Set(activeKeys);
  // 会心率・会心ダメの両方を選んだ場合のみ会心アタッカー式、それ以外（純サポや西風会心率のみ等）はサポート倍率＋伸び回数・メイン一致補正を維持
  const isFullCritDps = set.has("crit_rate") && set.has("crit_dmg");
  const isSupportWeighted = !isFullCritDps;
  const flatWeight = getGenshinFlatStatWeight(activeKeys);

  const getUpgrades = (sub: GenshinArtifact["substats"][number], avgRoll: number) => {
    if (sub.rolls && sub.rolls.length > 0) return Math.max(0, sub.rolls.length - 1);
    return Math.max(0, Math.round(sub.value / avgRoll) - 1);
  };

  let score = 0;

  for (const sub of artifact.substats) {
    switch (sub.propId) {
      case "FIGHT_PROP_CRITICAL":
        if (set.has("crit_rate")) score += sub.value * 2;
        break;
      case "FIGHT_PROP_CRITICAL_HURT":
        if (set.has("crit_dmg")) score += sub.value;
        break;
      case "FIGHT_PROP_ATTACK_PERCENT":
        if (set.has("atk_pct")) {
          score += isSupportWeighted
            ? sub.value * 1.45 + getUpgrades(sub, 4.95) * 2.0
            : sub.value;
        }
        break;
      case "FIGHT_PROP_HP_PERCENT":
        if (set.has("hp_pct")) {
          score += isSupportWeighted
            ? sub.value * 1.45 + getUpgrades(sub, 4.95) * 2.0
            : sub.value;
        }
        break;
      case "FIGHT_PROP_DEFENSE_PERCENT":
        if (set.has("def_pct")) {
          score += isSupportWeighted
            ? sub.value * 1.18 + getUpgrades(sub, 6.2) * 2.0
            : sub.value;
        }
        break;
      case "FIGHT_PROP_ELEMENT_MASTERY":
        if (set.has("em")) {
          score += isSupportWeighted
            ? sub.value * 0.36 + getUpgrades(sub, 19.8) * 2.0
            : sub.value / 4;
        }
        break;
      case "FIGHT_PROP_CHARGE_EFFICIENCY":
        if (set.has("er")) {
          score += isSupportWeighted
            ? sub.value * 1.25 + getUpgrades(sub, 5.5) * 2.0
            : sub.value;
        }
        break;
      case "FIGHT_PROP_ATTACK":
        if (set.has("atk_flat") && flatWeight > 0) {
          score += (sub.value / 12 + getUpgrades(sub, 16.5) * 1.0) * flatWeight;
        }
        break;
      case "FIGHT_PROP_HP":
        if (set.has("hp_flat") && flatWeight > 0) {
          score += (sub.value / 180 + getUpgrades(sub, 254) * 1.0) * flatWeight;
        }
        break;
      case "FIGHT_PROP_DEFENSE":
        if (set.has("def_flat") && flatWeight > 0) {
          score += (sub.value / 15 + getUpgrades(sub, 19.8) * 1.0) * flatWeight;
        }
        break;
    }
  }

  if (isSupportWeighted) {
    const isVariableSlot =
      artifact.slot === "EQUIP_SHOES" ||
      artifact.slot === "EQUIP_RING" ||
      artifact.slot === "EQUIP_DRESS";
    if (isVariableSlot) {
      const mp = artifact.mainStat?.propId ?? "";
      const matched =
        mp === "FIGHT_PROP_HEAL_ADD" ||
        (set.has("er") && mp === "FIGHT_PROP_CHARGE_EFFICIENCY") ||
        (set.has("hp_pct") && mp === "FIGHT_PROP_HP_PERCENT") ||
        (set.has("em") && mp === "FIGHT_PROP_ELEMENT_MASTERY") ||
        (set.has("atk_pct") && mp === "FIGHT_PROP_ATTACK_PERCENT") ||
        (set.has("def_pct") && mp === "FIGHT_PROP_DEFENSE_PERCENT");
      if (matched) score += 10;
    }
  }

  return Math.round(score * 10) / 10;
}
