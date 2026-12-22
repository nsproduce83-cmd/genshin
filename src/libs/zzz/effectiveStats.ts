import { inferZzzPreset } from "./calculator";
import type { ZzzAgent, ZzzDisc, ZzzScoreBasis } from "./types";

export function getZzzStatsForBasis(basis: ZzzScoreBasis): ZzzEffectiveStatKey[] {
  switch (basis) {
    case "rupture":
      return ["crit_rate", "crit_dmg", "hp_pct", "atk_pct"];
    case "sharp":
      return ["crit_rate", "crit_dmg", "def_pct"];
    case "anomaly":
      return ["anomaly_prof", "atk_pct", "pen"];
    case "stun":
      return ["crit_rate", "crit_dmg", "atk_pct"];
    case "support":
      return ["atk_pct", "hp_pct", "def_pct", "anomaly_prof"];
    default:
      return ["crit_rate", "crit_dmg", "atk_pct"];
  }
}

export type ZzzEffectiveStatKey =
  | "crit_rate"
  | "crit_dmg"
  | "atk_pct"
  | "hp_pct"
  | "def_pct"
  | "anomaly_prof"
  | "pen"
  | "atk"
  | "hp"
  | "def";

export const ZZZ_EFFECTIVE_STAT_META: {
  key: ZzzEffectiveStatKey;
  label: string;
}[] = [
  { key: "crit_rate", label: "会心率" },
  { key: "crit_dmg", label: "会心ダメ" },
  { key: "atk_pct", label: "攻撃力%" },
  { key: "hp_pct", label: "HP%" },
  { key: "def_pct", label: "防御力%" },
  { key: "anomaly_prof", label: "異常マスタリー" },
  { key: "pen", label: "貫通値" },
  { key: "atk", label: "攻撃実数" },
  { key: "hp", label: "HP実数" },
  { key: "def", label: "防御実数" },
];

export type ZzzEffectiveGuide = {
  roleLabel: string;
  mainStatHint: string;
  effectiveStats: ZzzEffectiveStatKey[];
};

export function getZzzEffectiveGuide(agent: ZzzAgent): ZzzEffectiveGuide {
  const preset = inferZzzPreset(agent);
  switch (preset.scoreBasis) {
    case "rupture":
      return {
        roleLabel: "命破（HP・会心・透徹）",
        mainStatHint: "[4]: 会心 ／ [5]: 属性ダメ or HP% ／ [6]: HP%",
        effectiveStats: ["crit_rate", "crit_dmg", "hp_pct", "atk_pct"],
      };
    case "sharp":
      return {
        roleLabel: "鋭御（防御%・多重会心）",
        mainStatHint: "[4]: 会心 ／ [5]: 属性ダメ or 防御% ／ [6]: 防御%",
        effectiveStats: ["crit_rate", "crit_dmg", "def_pct", "def"],
      };
    case "anomaly":
      return {
        roleLabel: "異常アタッカー（会心なし）",
        mainStatHint: "[4]: 異常マスタリー ／ [5]: 属性ダメ or 貫通率 ／ [6]: 異常掌握 or 攻撃%",
        effectiveStats: ["anomaly_prof", "atk_pct", "pen", "atk"],
      };
    case "stun":
      return {
        roleLabel: "撃破バランス型",
        mainStatHint: "[4]: 会心 or 攻撃% ／ [5]: 属性ダメ or 攻撃% ／ [6]: 衝撃力",
        effectiveStats: ["crit_rate", "crit_dmg", "atk_pct"],
      };
    case "support":
      return {
        roleLabel: "支援・防護サポート（会心なし）",
        mainStatHint: "[4]: 攻撃% or HP%/防御% ／ [5]: 攻撃% or HP%/防御% ／ [6]: エネ自動回復",
        effectiveStats: ["atk_pct", "hp_pct", "def_pct", "anomaly_prof"],
      };
    default:
      return {
        roleLabel: "強攻・会心アタッカー",
        mainStatHint: "[4]: 会心 ／ [5]: 属性ダメ or 貫通率 ／ [6]: 攻撃%",
        effectiveStats: ["crit_rate", "crit_dmg", "atk_pct", "atk"],
      };
  }
}

export function calcZzzCustomDiscScore(
  disc: ZzzDisc,
  activeKeys: ZzzEffectiveStatKey[]
): number {
  if (activeKeys.length === 0) return 0;
  const set = new Set(activeKeys);
  const isFullCrit = set.has("crit_rate") && set.has("crit_dmg");
  const isNoCrit = !isFullCrit;
  let score = 0;

  for (const sub of disc.substats) {
    const f = sub.field;
    const v = sub.value;
    const upgrades = Math.max(0, (sub.rolls ?? 1) - 1);

    if (f === "crit_rate" && set.has("crit_rate")) {
      score += v * 2;
    } else if (f === "crit_dmg" && set.has("crit_dmg")) {
      score += v;
    } else if (f === "atk_pct" && set.has("atk_pct")) {
      score += isNoCrit ? v * 1.5 + upgrades * 1.6 : v * 1.2;
    } else if (f === "hp_pct" && set.has("hp_pct")) {
      score += isNoCrit ? v * 1.05 + upgrades * 1.4 : v * 1.2;
    } else if (f === "def_pct" && set.has("def_pct")) {
      score += isNoCrit ? v * 1.0 + upgrades * 1.4 : v * 0.9;
    } else if (f === "anomaly_prof" && set.has("anomaly_prof")) {
      score += isNoCrit ? v * 0.52 + upgrades * 1.4 : v * 0.52;
    } else if (f === "pen" && set.has("pen")) {
      score += isNoCrit ? v / 3 + upgrades * 1.2 : v / 3;
    } else if (f === "atk" && set.has("atk")) {
      score += isNoCrit ? v / 12 + upgrades * 1.0 : v / 15;
    } else if (f === "hp" && set.has("hp")) {
      score += isNoCrit ? v / 150 + upgrades * 1.0 : v / 200;
    } else if (f === "def" && set.has("def")) {
      score += isNoCrit ? v / 15 + upgrades * 1.0 : v / 18;
    }
  }

  return Math.round(score * 10) / 10;
}
