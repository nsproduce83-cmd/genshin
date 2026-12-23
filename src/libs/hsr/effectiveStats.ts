import { inferHsrPreset } from "./calculator";
import type { HsrCharacter, HsrRelic, HsrScoreBasis } from "./types";

export type HsrEffectiveStatKey =
  | "crit_rate"
  | "crit_dmg"
  | "spd"
  | "atk_pct"
  | "hp_pct"
  | "def_pct"
  | "break_dmg"
  | "effect_hit"
  | "effect_res"
  | "atk"
  | "hp"
  | "def";

export const HSR_FLAT_STAT_KEYS: ReadonlySet<HsrEffectiveStatKey> = new Set([
  "atk",
  "hp",
  "def",
]);

/** 会心構成に応じた実数値の評価倍率（両方あり: 0除外 / 片方のみ: 0.5半減 / なし: 1.0通常） */
export function getHsrFlatStatWeight(
  activeKeys: HsrEffectiveStatKey[]
): 0 | 0.5 | 1 {
  const hasRate = activeKeys.includes("crit_rate");
  const hasDmg = activeKeys.includes("crit_dmg");
  if (hasRate && hasDmg) return 0;
  if (hasRate || hasDmg) return 0.5;
  return 1;
}

export const HSR_EFFECTIVE_STAT_META: {
  key: HsrEffectiveStatKey;
  label: string;
}[] = [
  { key: "crit_rate", label: "会心率" },
  { key: "crit_dmg", label: "会心ダメ" },
  { key: "spd", label: "速度" },
  { key: "atk_pct", label: "攻撃力%" },
  { key: "hp_pct", label: "HP%" },
  { key: "def_pct", label: "防御力%" },
  { key: "break_dmg", label: "撃破特効" },
  { key: "effect_hit", label: "効果命中" },
  { key: "effect_res", label: "効果抵抗" },
  { key: "atk", label: "攻撃実数" },
  { key: "hp", label: "HP実数" },
  { key: "def", label: "防御実数" },
];

export function getHsrStatsForBasis(basis: HsrScoreBasis): HsrEffectiveStatKey[] {
  switch (basis) {
    case "crit_hp":
      return ["crit_rate", "crit_dmg", "hp_pct", "spd"];
    case "crit_def":
      return ["crit_rate", "crit_dmg", "def_pct", "spd"];
    case "break":
      return ["break_dmg", "spd", "atk_pct"];
    case "dot":
      return ["atk_pct", "spd", "effect_hit"];
    case "sup_spd":
      return ["spd", "hp_pct", "def_pct", "effect_res"];
    default:
      return ["crit_rate", "crit_dmg", "atk_pct", "spd"];
  }
}

export type HsrEffectiveGuide = {
  roleLabel: string;
  mainStatHint: string;
  effectiveStats: HsrEffectiveStatKey[];
};

export function getHsrEffectiveGuide(char: HsrCharacter): HsrEffectiveGuide {
  const preset = inferHsrPreset(char);
  switch (preset.scoreBasis) {
    case "crit_hp":
      return {
        roleLabel: "HP参照 会心アタッカー",
        mainStatHint: "胴: 会心 ／ 脚: 速度 or HP% ／ 玉: 属性ダメ or HP% ／ 縄: HP%",
        effectiveStats: ["crit_rate", "crit_dmg", "hp_pct", "spd"],
      };
    case "crit_def":
      return {
        roleLabel: "防御参照 会心型",
        mainStatHint: "胴: 会心ダメ or 防御% ／ 脚: 速度 or 防御% ／ 玉: 防御% ／ 縄: 防御%",
        effectiveStats: ["crit_rate", "crit_dmg", "def_pct", "spd"],
      };
    case "break":
      return {
        roleLabel: "撃破特効アタッカー（会心なし）",
        mainStatHint: "胴: 攻撃% or HP% ／ 脚: 速度 ／ 玉: 攻撃% or HP% ／ 縄: 撃破特効",
        effectiveStats: ["break_dmg", "spd", "atk_pct"],
      };
    case "dot":
      return {
        roleLabel: "持続ダメ型（会心なし）",
        mainStatHint: "胴: 効果命中 or 攻撃% ／ 脚: 速度 ／ 玉: 属性ダメ ／ 縄: 攻撃% or EP",
        effectiveStats: ["atk_pct", "spd", "effect_hit"],
      };
    case "sup_spd":
      return {
        roleLabel: "サポート・耐久（速度重視）",
        mainStatHint: "胴: 治癒 or HP%/防御% ／ 脚: 速度 ／ 玉: HP%/防御% ／ 縄: EP回復",
        effectiveStats: ["spd", "hp_pct", "def_pct", "effect_res"],
      };
    default:
      return {
        roleLabel: "攻撃参照 会心アタッカー",
        mainStatHint: "胴: 会心 ／ 脚: 速度 or 攻撃% ／ 玉: 属性ダメ ／ 縄: 攻撃%",
        effectiveStats: ["crit_rate", "crit_dmg", "atk_pct", "spd"],
      };
  }
}

export function calcHsrCustomRelicScore(
  relic: HsrRelic,
  activeKeys: HsrEffectiveStatKey[]
): number {
  if (activeKeys.length === 0) return 0;
  const set = new Set(activeKeys);
  const isFullCrit = set.has("crit_rate") && set.has("crit_dmg");
  const isNoCrit = !isFullCrit;
  const flatWeight = getHsrFlatStatWeight(activeKeys);
  let score = 0;

  for (const sub of relic.substats) {
    const f = sub.field;
    const v = sub.value;
    const upgrades = Math.max(0, (sub.count ?? 1) - 1);

    if (f === "crit_rate" && set.has("crit_rate")) {
      score += v * 2;
    } else if (f === "crit_dmg" && set.has("crit_dmg")) {
      score += v;
    } else if (f === "spd" && set.has("spd")) {
      score += isNoCrit ? v * 2.5 + upgrades * 1.8 : v * 2;
    } else if (f === "atk_pct" && set.has("atk_pct")) {
      score += isNoCrit ? v * 1.4 + upgrades * 1.5 : v;
    } else if (f === "hp_pct" && set.has("hp_pct")) {
      score += isNoCrit ? v * 1.05 + upgrades * 1.5 : v;
    } else if (f === "def_pct" && set.has("def_pct")) {
      score += isNoCrit ? v * 0.95 + upgrades * 1.5 : v;
    } else if (f === "break_dmg" && set.has("break_dmg")) {
      score += isNoCrit ? v * 1.05 + upgrades * 1.4 : v;
    } else if (f === "effect_hit" && set.has("effect_hit")) {
      score += isNoCrit ? v * 1.05 + upgrades * 1.4 : v;
    } else if (f === "effect_res" && set.has("effect_res")) {
      score += isNoCrit ? v * 1.05 + upgrades * 1.4 : v;
    } else if (f === "atk" && set.has("atk") && flatWeight > 0) {
      score += (v / 15 + upgrades * 1.0) * flatWeight;
    } else if (f === "hp" && set.has("hp") && flatWeight > 0) {
      score += (v / 30 + upgrades * 1.0) * flatWeight;
    } else if (f === "def" && set.has("def") && flatWeight > 0) {
      score += (v / 15 + upgrades * 1.0) * flatWeight;
    }
  }

  return Math.round(score * 10) / 10;
}
