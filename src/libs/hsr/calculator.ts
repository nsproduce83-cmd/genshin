import type {
  HsrCharacter,
  HsrDamageMode,
  HsrElementType,
  HsrPlayerResponse,
  HsrRelic,
  HsrScalingStat,
  HsrScoreBasis,
} from "./types";

export const HSR_ELEMENT_COLORS: Record<HsrElementType, string> = {
  Physical: "#b8bec8",
  Fire: "#e85d3f",
  Ice: "#43b5e8",
  Lightning: "#a663e8",
  Wind: "#34b88a",
  Quantum: "#6b6ef0",
  Imaginary: "#e5ba45",
  Unknown: "#8896ab",
};

export const HSR_SCORE_BASIS_OPTIONS: {
  id: HsrScoreBasis;
  label: string;
  formula: string;
  category: "dps" | "special";
}[] = [
  {
    id: "crit_atk",
    label: "会心＋攻撃%（汎用）",
    formula: "会心率×2 + 会心ダメ + 攻撃力% + 速度×2",
    category: "dps",
  },
  {
    id: "crit_hp",
    label: "会心＋HP%",
    formula: "会心率×2 + 会心ダメ + HP% + 速度×2",
    category: "dps",
  },
  {
    id: "crit_def",
    label: "会心＋防御%",
    formula: "会心率×2 + 会心ダメ + 防御力% + 速度×2",
    category: "dps",
  },
  {
    id: "break",
    label: "撃破特効（会心なし）",
    formula: "撃破特効%×1.0 + 速度×2.5 + 攻撃力%×0.5",
    category: "special",
  },
  {
    id: "dot",
    label: "持続ダメ（会心なし）",
    formula: "攻撃力%×1.5 + 速度×2.5 + 効果命中%×1.0",
    category: "special",
  },
  {
    id: "sup_spd",
    label: "サポート・耐久（会心なし）",
    formula: "速度×2.5 + HP%×1.0 + 防御力%×0.9 + 効果抵抗%×1.0 + 撃破特効×0.45 + 伸び回数ボーナス",
    category: "special",
  },
];

const BREAK_CHARS = new Set([
  "ホタル",
  "乱破",
  "ブートヒル",
  "霊砂",
  "ギャラガー",
  "帰忘の流離人",
  "ルアン・メェイ",
  "雪衣",
]);

const DOT_CHARS = new Set([
  "カフカ",
  "ブラックスワン",
  "椒丘",
  "サンポ",
  "桂乃芬",
  "ルカ",
]);

const HP_CRIT_CHARS = new Set(["刃", "モーディス", "キャストリス", "トリビー"]);

const DEF_CRIT_CHARS = new Set(["アベンチュリン"]);

/** キャラ名・運命・実ステータスから最適な遺物スコア基準＆参照ステを自動判定 */
export function inferHsrPreset(char: HsrCharacter): {
  scoreBasis: HsrScoreBasis;
  scalingStat: HsrScalingStat;
  damageMode: HsrDamageMode;
} {
  if (BREAK_CHARS.has(char.name) || char.stats.breakEffect >= 150) {
    return { scoreBasis: "break", scalingStat: "atk", damageMode: "super_break" };
  }
  if (DOT_CHARS.has(char.name)) {
    return { scoreBasis: "dot", scalingStat: "atk", damageMode: "dot" };
  }
  if (HP_CRIT_CHARS.has(char.name)) {
    return { scoreBasis: "crit_hp", scalingStat: "hp", damageMode: "normal" };
  }
  if (DEF_CRIT_CHARS.has(char.name)) {
    return { scoreBasis: "crit_def", scalingStat: "def", damageMode: "normal" };
  }

  const isCritBuild = char.stats.critRate >= 45 && char.stats.critDmg >= 100;
  if (
    !isCritBuild &&
    (char.path === "Shaman" || char.path === "Priest" || char.path === "Knight")
  ) {
    return {
      scoreBasis: "sup_spd",
      scalingStat: char.path === "Knight" ? "def" : "hp",
      damageMode: "normal",
    };
  }

  return { scoreBasis: "crit_atk", scalingStat: "atk", damageMode: "normal" };
}

/** 遺物1部位のスコア算出 */
export function calcHsrRelicScore(
  relic: HsrRelic,
  basis: HsrScoreBasis
): number {
  let score = 0;
  for (const sub of relic.substats) {
    const f = sub.field;
    const v = sub.value;
    if (basis === "crit_atk" || basis === "crit_hp" || basis === "crit_def") {
      if (f === "crit_rate") score += v * 2;
      else if (f === "crit_dmg") score += v;
      else if (f === "spd") score += v * 2;
      else if (f === "atk_pct" && basis === "crit_atk") score += v;
      else if (f === "hp_pct" && basis === "crit_hp") score += v;
      else if (f === "def_pct" && basis === "crit_def") score += v;
    } else if (basis === "break") {
      if (f === "break_dmg") score += v;
      else if (f === "spd") score += v * 2.5;
      else if (f === "atk_pct") score += v * 0.5;
    } else if (basis === "dot") {
      if (f === "atk_pct") score += v * 1.5;
      else if (f === "spd") score += v * 2.5;
      else if (f === "effect_hit") score += v;
    } else if (basis === "sup_spd") {
      const upgrades = Math.max(0, (sub.count ?? 1) - 1);
      if (f === "spd") score += v * 2.5 + upgrades * 1.8;
      else if (f === "hp_pct") score += v * 1.0 + upgrades * 1.5;
      else if (f === "def_pct") score += v * 0.9 + upgrades * 1.5;
      else if (f === "effect_res") score += v * 1.0 + upgrades * 1.5;
      else if (f === "break_dmg") score += v * 0.45 + upgrades * 0.8;
    }
  }
  return Math.round(score * 10) / 10;
}

export function getHsrPieceRank(score: number): {
  rank: string;
  tone: "ss" | "s" | "a" | "b";
} {
  if (score >= 42) return { rank: "SS", tone: "ss" };
  if (score >= 34) return { rank: "S", tone: "s" };
  if (score >= 24) return { rank: "A", tone: "a" };
  return { rank: "B", tone: "b" };
}

/** 遺物6部位トータルランク */
export function getHsrTotalRank(score: number): {
  rank: string;
  tone: "ss" | "s" | "a" | "b";
} {
  if (score >= 250) return { rank: "SS+", tone: "ss" };
  if (score >= 220) return { rank: "SS", tone: "ss" };
  if (score >= 190) return { rank: "S", tone: "s" };
  if (score >= 150) return { rank: "A", tone: "a" };
  return { rank: "B", tone: "b" };
}

/** 速度（SPD）から行動値（AV）と忘却の庭（裏庭）各ラウンド行動回数を算出 */
export const HSR_SPEED_BREAKPOINTS = [
  { spd: 120.0, label: "120.0", note: "オーナメント発動ライン（老いぬ仙舟・ウェンワーク等）" },
  { spd: 133.4, label: "133.4", note: "1ラウンド目（150AV）に2回行動" },
  { spd: 142.9, label: "142.9", note: "3ラウンドで合計5回行動" },
  { spd: 160.0, label: "160.0", note: "2ラウンド以内に4回行動（高速サポ標準）" },
  { spd: 171.5, label: "171.5", note: "3ラウンドで6回行動" },
  { spd: 200.0, label: "200.0", note: "1ラウンド目3回行動（超高速ライン）" },
];

export function calcSpeedAnalysis(spd: number) {
  const safeSpd = Math.max(1, spd);
  const actionValue = Math.round((10000 / safeSpd) * 10) / 10;
  // 忘却の庭: 0R=150AV, 1R=+100(250), 2R=+100(350), 3R=+100(450), 4R=+100(550)
  const actionsByCycle = [150, 250, 350, 450, 550].map((av, idx) => ({
    cycle: idx,
    totalAv: av,
    actions: Math.floor((av * safeSpd) / 10000),
  }));
  const nextBreakpoint =
    HSR_SPEED_BREAKPOINTS.find((bp) => bp.spd > safeSpd) ?? null;

  return {
    actionValue,
    actionsByCycle,
    nextBreakpoint,
  };
}

export type HsrDamageInput = {
  charLevel: number;
  mode: HsrDamageMode;
  scalingStat: HsrScalingStat;
  statTotal: number;
  statBase: number;
  skillMultiplier: number; // %
  critRate: number; // %
  critDmg: number; // %
  breakEffect: number; // %
  toughnessReduction: number; // 削靭値（超撃破用、例: 30）
  elemDmgBonus: number; // %
  extraDmgBonus: number; // %
  extraPercentBuff: number; // %
  vulnerability: number; // 被ダメージアップ %
  defShred: number; // 防御ダウン・無視 %
  resPen: number; // 耐性貫通 %
  enemyLevel: number;
  enemyRes: number; // %
  enemyBroken: boolean; // 弱点撃破中か（非撃破時は0.9倍）
};

export type HsrDamageResult = {
  nonCrit: number;
  crit: number;
  expected: number;
  note: string;
};

const HSR_LEVEL_MULT_80 = 3767.55;

export function calculateHsrDamage(input: HsrDamageInput): HsrDamageResult {
  // 防御補正（スタレ式）
  const defFactor = Math.max(0, 1 - input.defShred / 100);
  const defMult =
    (input.charLevel + 20) /
    ((input.enemyLevel + 20) * defFactor + input.charLevel + 20);

  // 耐性補正
  const resMult = Math.max(
    0.1,
    Math.min(2.0, 1 - (input.enemyRes - input.resPen) / 100)
  );

  // 被ダメージアップ補正
  const vulnMult = 1 + input.vulnerability / 100;

  // 靭性ダメージ軽減（撃破中は1.0、非撃破時は0.9）
  const brokenMult = input.enemyBroken ? 1.0 : 0.9;

  // 超撃破ダメージ（会心なし・撃破特効＆削靭値依存）
  if (input.mode === "super_break") {
    const levelMult =
      input.charLevel >= 80
        ? HSR_LEVEL_MULT_80
        : HSR_LEVEL_MULT_80 * Math.max(0.2, input.charLevel / 80);
    const superBreakRatio = Math.max(0.1, input.skillMultiplier / 100);
    const raw =
      levelMult *
      (input.toughnessReduction / 10) *
      superBreakRatio *
      (1 + input.breakEffect / 100) *
      (1 + input.extraDmgBonus / 100) *
      defMult *
      resMult *
      vulnMult;
    const rounded = Math.round(raw);
    return {
      nonCrit: rounded,
      crit: rounded,
      expected: rounded,
      note: `超撃破式：削靭値 ${input.toughnessReduction}・撃破特効 ${input.breakEffect.toFixed(1)}%・会心なし`,
    };
  }

  const effectiveStat =
    input.statTotal + input.statBase * (input.extraPercentBuff / 100);
  const dmgBonusMult = 1 + (input.elemDmgBonus + input.extraDmgBonus) / 100;
  const baseRaw =
    effectiveStat *
    (input.skillMultiplier / 100) *
    dmgBonusMult *
    defMult *
    resMult *
    vulnMult *
    brokenMult;

  // 持続ダメージ（会心なし）
  if (input.mode === "dot") {
    const rounded = Math.round(baseRaw);
    return {
      nonCrit: rounded,
      crit: rounded,
      expected: rounded,
      note: "持続ダメージ式：会心なし・与ダメバフ＆防御ダウン＆耐性貫通適用",
    };
  }

  // 通常・必殺・追加攻撃（会心あり）
  const clampedCrit = Math.min(100, Math.max(0, input.critRate)) / 100;
  const critRaw = baseRaw * (1 + input.critDmg / 100);
  const expectedRaw = baseRaw * (1 - clampedCrit) + critRaw * clampedCrit;

  return {
    nonCrit: Math.round(baseRaw),
    crit: Math.round(critRaw),
    expected: Math.round(expectedRaw),
    note: `通常攻撃/必殺式：${input.enemyBroken ? "弱点撃破中（×1.0）" : "非撃破時（×0.9）"}・会心期待値算出`,
  };
}

/** UIDなしですぐ試せる4キャラサンプルデータ */
export const HSR_DEMO_PLAYER: HsrPlayerResponse = {
  uid: "800000000",
  nickname: "星穹の開拓者（デモ）",
  level: 70,
  worldLevel: 6,
  signature: "NSproduce Lab デモビルド表示中",
  isDemo: true,
  characters: [
    {
      id: "1308",
      name: "黄泉",
      rarity: 5,
      level: 80,
      rank: 2,
      element: "Lightning",
      elementLabel: "雷",
      path: "Warlock",
      pathLabel: "虚無",
      iconUrl: "/api/hsr/image?path=icon/character/1308.png",
      portraitUrl: "/api/hsr/image?path=image/character_portrait/1308.png",
      skillLevels: [6, 10, 10, 10],
      stats: {
        hp: 3120,
        baseHp: 1125,
        atk: 4085,
        baseAtk: 1334,
        def: 942,
        baseDef: 436,
        spd: 105.0,
        baseSpd: 101,
        critRate: 78.4,
        critDmg: 228.6,
        breakEffect: 18.1,
        effectHit: 7.7,
        effectRes: 14.2,
        energyRegen: 100,
        elemDmgBonus: 38.8,
        elemDmgLabel: "雷属性与ダメージ",
      },
      lightCone: {
        id: "23024",
        name: "流れ逝く岸を歩いて",
        rarity: 5,
        rank: 1,
        level: 80,
        iconUrl: "/api/hsr/image?path=icon/light_cone/23024.png",
        baseHp: 1058,
        baseAtk: 635,
        baseDef: 396,
      },
      setBonuses: [
        { name: "死水に潜る先駆者", count: 4 },
        { name: "顕世の出雲と高天の神国", count: 2 },
      ],
      relics: [
        {
          id: "r1",
          slotIndex: 1,
          slotLabel: "頭部",
          name: "先駆者の密閉された虚空兜",
          setName: "死水に潜る先駆者",
          rarity: 5,
          level: 15,
          iconUrl: "/api/hsr/image?path=icon/relic/117_0.png",
          mainStat: { field: "hp", label: "HP", value: 705, display: "705", isPercent: false },
          substats: [
            { field: "crit_rate", label: "会心率", value: 9.0, display: "9.0%", isPercent: true },
            { field: "crit_dmg", label: "会心ダメージ", value: 18.1, display: "18.1%", isPercent: true },
            { field: "atk_pct", label: "攻撃力%", value: 8.2, display: "8.2%", isPercent: true },
            { field: "spd", label: "速度", value: 2.0, display: "2", isPercent: false },
          ],
        },
        {
          id: "r2",
          slotIndex: 2,
          slotLabel: "手部",
          name: "先駆者の虚数方位盤",
          setName: "死水に潜る先駆者",
          rarity: 5,
          level: 15,
          iconUrl: "/api/hsr/image?path=icon/relic/117_1.png",
          mainStat: { field: "atk", label: "攻撃力", value: 352, display: "352", isPercent: false },
          substats: [
            { field: "crit_rate", label: "会心率", value: 6.1, display: "6.1%", isPercent: true },
            { field: "crit_dmg", label: "会心ダメージ", value: 23.3, display: "23.3%", isPercent: true },
            { field: "atk_pct", label: "攻撃力%", value: 7.7, display: "7.7%", isPercent: true },
          ],
        },
        {
          id: "r3",
          slotIndex: 3,
          slotLabel: "胴体",
          name: "先駆者の鉛のコート",
          setName: "死水に潜る先駆者",
          rarity: 5,
          level: 15,
          iconUrl: "/api/hsr/image?path=icon/relic/117_2.png",
          mainStat: { field: "crit_dmg", label: "会心ダメージ", value: 64.8, display: "64.8%", isPercent: true },
          substats: [
            { field: "crit_rate", label: "会心率", value: 11.6, display: "11.6%", isPercent: true },
            { field: "atk_pct", label: "攻撃力%", value: 11.2, display: "11.2%", isPercent: true },
            { field: "spd", label: "速度", value: 2.0, display: "2", isPercent: false },
          ],
        },
        {
          id: "r4",
          slotIndex: 4,
          slotLabel: "脚部",
          name: "先駆者の星の錨",
          setName: "死水に潜る先駆者",
          rarity: 5,
          level: 15,
          iconUrl: "/api/hsr/image?path=icon/relic/117_3.png",
          mainStat: { field: "atk_pct", label: "攻撃力%", value: 43.2, display: "43.2%", isPercent: true },
          substats: [
            { field: "crit_rate", label: "会心率", value: 8.7, display: "8.7%", isPercent: true },
            { field: "crit_dmg", label: "会心ダメージ", value: 19.4, display: "19.4%", isPercent: true },
          ],
        },
        {
          id: "r5",
          slotIndex: 5,
          slotLabel: "オーブ",
          name: "出雲の果てなき災厄",
          setName: "顕世の出雲と高天の神国",
          rarity: 5,
          level: 15,
          iconUrl: "/api/hsr/image?path=icon/relic/314_0.png",
          mainStat: { field: "atk_pct", label: "攻撃力%", value: 43.2, display: "43.2%", isPercent: true },
          substats: [
            { field: "crit_rate", label: "会心率", value: 9.3, display: "9.3%", isPercent: true },
            { field: "crit_dmg", label: "会心ダメージ", value: 17.4, display: "17.4%", isPercent: true },
          ],
        },
        {
          id: "r6",
          slotIndex: 6,
          slotLabel: "連結縄",
          name: "出雲の始まりの刃",
          setName: "顕世の出雲と高天の神国",
          rarity: 5,
          level: 15,
          iconUrl: "/api/hsr/image?path=icon/relic/314_1.png",
          mainStat: { field: "atk_pct", label: "攻撃力%", value: 43.2, display: "43.2%", isPercent: true },
          substats: [
            { field: "crit_rate", label: "会心率", value: 6.4, display: "6.4%", isPercent: true },
            { field: "crit_dmg", label: "会心ダメージ", value: 22.0, display: "22.0%", isPercent: true },
          ],
        },
      ],
    },
    {
      id: "1310",
      name: "ホタル",
      rarity: 5,
      level: 80,
      rank: 2,
      element: "Fire",
      elementLabel: "炎",
      path: "Warrior",
      pathLabel: "壊滅",
      iconUrl: "/api/hsr/image?path=icon/character/1310.png",
      portraitUrl: "/api/hsr/image?path=image/character_portrait/1310.png",
      skillLevels: [6, 10, 10, 10],
      stats: {
        hp: 2940,
        baseHp: 815,
        atk: 2680,
        baseAtk: 1000,
        def: 1210,
        baseDef: 776,
        spd: 154.2,
        baseSpd: 104,
        critRate: 11.4,
        critDmg: 68.2,
        breakEffect: 248.6,
        effectHit: 4.3,
        effectRes: 36.0,
        energyRegen: 100,
        elemDmgBonus: 0,
        elemDmgLabel: "炎属性与ダメージ",
      },
      lightCone: {
        id: "23025",
        name: "夢が帰り着く場所",
        rarity: 5,
        rank: 1,
        level: 80,
        iconUrl: "/api/hsr/image?path=icon/light_cone/23025.png",
        baseHp: 1164,
        baseAtk: 476,
        baseDef: 529,
      },
      setBonuses: [
        { name: "蝗害を一掃せし鉄騎", count: 4 },
        { name: "劫火と蓮灯の鋳煉宮", count: 2 },
      ],
      relics: [
        {
          id: "f1",
          slotIndex: 1,
          slotLabel: "頭部",
          name: "鉄騎の同心兜",
          setName: "蝗害を一掃せし鉄騎",
          rarity: 5,
          level: 15,
          iconUrl: "/api/hsr/image?path=icon/relic/119_0.png",
          mainStat: { field: "hp", label: "HP", value: 705, display: "705", isPercent: false },
          substats: [
            { field: "break_dmg", label: "撃破特効", value: 23.9, display: "23.9%", isPercent: true },
            { field: "spd", label: "速度", value: 6.9, display: "6.9", isPercent: false },
            { field: "atk_pct", label: "攻撃力%", value: 8.2, display: "8.2%", isPercent: true },
          ],
        },
        {
          id: "f2",
          slotIndex: 2,
          slotLabel: "手部",
          name: "鉄騎の粉砕腕甲",
          setName: "蝗害を一掃せし鉄騎",
          rarity: 5,
          level: 15,
          iconUrl: "/api/hsr/image?path=icon/relic/119_1.png",
          mainStat: { field: "atk", label: "攻撃力", value: 352, display: "352", isPercent: false },
          substats: [
            { field: "break_dmg", label: "撃破特効", value: 18.1, display: "18.1%", isPercent: true },
            { field: "spd", label: "速度", value: 7.2, display: "7.2", isPercent: false },
            { field: "atk_pct", label: "攻撃力%", value: 11.6, display: "11.6%", isPercent: true },
          ],
        },
        {
          id: "f3",
          slotIndex: 3,
          slotLabel: "胴体",
          name: "鉄騎の銀白装甲",
          setName: "蝗害を一掃せし鉄騎",
          rarity: 5,
          level: 15,
          iconUrl: "/api/hsr/image?path=icon/relic/119_2.png",
          mainStat: { field: "atk_pct", label: "攻撃力%", value: 43.2, display: "43.2%", isPercent: true },
          substats: [
            { field: "break_dmg", label: "撃破特効", value: 22.6, display: "22.6%", isPercent: true },
            { field: "spd", label: "速度", value: 4.6, display: "4.6", isPercent: false },
          ],
        },
        {
          id: "f4",
          slotIndex: 4,
          slotLabel: "脚部",
          name: "鉄騎の天駆ける脛当て",
          setName: "蝗害を一掃せし鉄騎",
          rarity: 5,
          level: 15,
          iconUrl: "/api/hsr/image?path=icon/relic/119_3.png",
          mainStat: { field: "spd", label: "速度", value: 25, display: "25", isPercent: false },
          substats: [
            { field: "break_dmg", label: "撃破特効", value: 24.6, display: "24.6%", isPercent: true },
            { field: "atk_pct", label: "攻撃力%", value: 12.1, display: "12.1%", isPercent: true },
          ],
        },
        {
          id: "f5",
          slotIndex: 5,
          slotLabel: "オーブ",
          name: "鋳煉宮の蓮の心",
          setName: "劫火と蓮灯の鋳煉宮",
          rarity: 5,
          level: 15,
          iconUrl: "/api/hsr/image?path=icon/relic/316_0.png",
          mainStat: { field: "atk_pct", label: "攻撃力%", value: 43.2, display: "43.2%", isPercent: true },
          substats: [
            { field: "break_dmg", label: "撃破特効", value: 23.3, display: "23.3%", isPercent: true },
            { field: "spd", label: "速度", value: 4.3, display: "4.3", isPercent: false },
          ],
        },
        {
          id: "f6",
          slotIndex: 6,
          slotLabel: "連結縄",
          name: "鋳煉宮の炎の鎖",
          setName: "劫火と蓮灯の鋳煉宮",
          rarity: 5,
          level: 15,
          iconUrl: "/api/hsr/image?path=icon/relic/316_1.png",
          mainStat: { field: "break_dmg", label: "撃破特効", value: 64.8, display: "64.8%", isPercent: true },
          substats: [
            { field: "spd", label: "速度", value: 6.2, display: "6.2", isPercent: false },
            { field: "atk_pct", label: "攻撃力%", value: 16.4, display: "16.4%", isPercent: true },
          ],
        },
      ],
    },
    {
      id: "1309",
      name: "ロビン",
      rarity: 5,
      level: 80,
      rank: 1,
      element: "Physical",
      elementLabel: "物理",
      path: "Shaman",
      pathLabel: "調和",
      iconUrl: "/api/hsr/image?path=icon/character/1309.png",
      portraitUrl: "/api/hsr/image?path=image/character_portrait/1309.png",
      skillLevels: [6, 10, 10, 10],
      stats: {
        hp: 3680,
        baseHp: 1280,
        atk: 4420,
        baseAtk: 1270,
        def: 1090,
        baseDef: 485,
        spd: 123.5,
        baseSpd: 102,
        critRate: 12.0,
        critDmg: 62.0,
        breakEffect: 12.4,
        effectHit: 8.2,
        effectRes: 34.5,
        energyRegen: 124.4,
        elemDmgBonus: 0,
        elemDmgLabel: "物理属性与ダメージ",
      },
      lightCone: {
        id: "23026",
        name: "光あふれる夜へ",
        rarity: 5,
        rank: 1,
        level: 80,
        iconUrl: "/api/hsr/image?path=icon/light_cone/23026.png",
        baseHp: 952,
        baseAtk: 635,
        baseDef: 463,
      },
      setBonuses: [
        { name: "草の穂ガンマン", count: 2 },
        { name: "深い牢獄の囚人", count: 2 },
        { name: "生命のウェンワーク", count: 2 },
      ],
      relics: [
        {
          id: "ro1",
          slotIndex: 1,
          slotLabel: "頭部",
          name: "ガンマンの野穂の帽子",
          setName: "草の穂ガンマン",
          rarity: 5,
          level: 15,
          iconUrl: "/api/hsr/image?path=icon/relic/102_0.png",
          mainStat: { field: "hp", label: "HP", value: 705, display: "705", isPercent: false },
          substats: [
            { field: "spd", label: "速度", value: 6.4, display: "6.4", isPercent: false },
            { field: "hp_pct", label: "HP%", value: 12.5, display: "12.5%", isPercent: true },
            { field: "effect_res", label: "効果抵抗", value: 11.6, display: "11.6%", isPercent: true },
          ],
        },
        {
          id: "ro2",
          slotIndex: 2,
          slotLabel: "手部",
          name: "ガンマンの粗革グローブ",
          setName: "草の穂ガンマン",
          rarity: 5,
          level: 15,
          iconUrl: "/api/hsr/image?path=icon/relic/102_1.png",
          mainStat: { field: "atk", label: "攻撃力", value: 352, display: "352", isPercent: false },
          substats: [
            { field: "spd", label: "速度", value: 7.0, display: "7.0", isPercent: false },
            { field: "hp_pct", label: "HP%", value: 11.2, display: "11.2%", isPercent: true },
            { field: "def_pct", label: "防御力%", value: 10.8, display: "10.8%", isPercent: true },
          ],
        },
        {
          id: "ro3",
          slotIndex: 3,
          slotLabel: "胴体",
          name: "囚人の縛鎖の衣",
          setName: "深い牢獄の囚人",
          rarity: 5,
          level: 15,
          iconUrl: "/api/hsr/image?path=icon/relic/116_2.png",
          mainStat: { field: "atk_pct", label: "攻撃力%", value: 43.2, display: "43.2%", isPercent: true },
          substats: [
            { field: "spd", label: "速度", value: 4.3, display: "4.3", isPercent: false },
            { field: "effect_res", label: "効果抵抗", value: 14.5, display: "14.5%", isPercent: true },
            { field: "hp_pct", label: "HP%", value: 8.6, display: "8.6%", isPercent: true },
          ],
        },
        {
          id: "ro4",
          slotIndex: 4,
          slotLabel: "脚部",
          name: "囚人の足枷",
          setName: "深い牢獄の囚人",
          rarity: 5,
          level: 15,
          iconUrl: "/api/hsr/image?path=icon/relic/116_3.png",
          mainStat: { field: "atk_pct", label: "攻撃力%", value: 43.2, display: "43.2%", isPercent: true },
          substats: [
            { field: "spd", label: "速度", value: 3.8, display: "3.8", isPercent: false },
            { field: "hp_pct", label: "HP%", value: 15.1, display: "15.1%", isPercent: true },
          ],
        },
        {
          id: "ro5",
          slotIndex: 5,
          slotLabel: "オーブ",
          name: "ウェンワークの誕生の島",
          setName: "生命のウェンワーク",
          rarity: 5,
          level: 15,
          iconUrl: "/api/hsr/image?path=icon/relic/308_0.png",
          mainStat: { field: "atk_pct", label: "攻撃力%", value: 43.2, display: "43.2%", isPercent: true },
          substats: [
            { field: "hp_pct", label: "HP%", value: 11.6, display: "11.6%", isPercent: true },
            { field: "def_pct", label: "防御力%", value: 14.0, display: "14.0%", isPercent: true },
          ],
        },
        {
          id: "ro6",
          slotIndex: 6,
          slotLabel: "連結縄",
          name: "ウェンワークの環流する枝",
          setName: "生命のウェンワーク",
          rarity: 5,
          level: 15,
          iconUrl: "/api/hsr/image?path=icon/relic/308_1.png",
          mainStat: { field: "sp_rate", label: "EP回復効率", value: 19.4, display: "19.4%", isPercent: true },
          substats: [
            { field: "hp_pct", label: "HP%", value: 12.0, display: "12.0%", isPercent: true },
            { field: "effect_res", label: "効果抵抗", value: 15.5, display: "15.5%", isPercent: true },
          ],
        },
      ],
    },
    {
      id: "1304",
      name: "アベンチュリン",
      rarity: 5,
      level: 80,
      rank: 0,
      element: "Imaginary",
      elementLabel: "虚数",
      path: "Knight",
      pathLabel: "存護",
      iconUrl: "/api/hsr/image?path=icon/character/1304.png",
      portraitUrl: "/api/hsr/image?path=image/character_portrait/1304.png",
      skillLevels: [6, 10, 10, 10],
      stats: {
        hp: 2920,
        baseHp: 1203,
        atk: 1180,
        baseAtk: 446,
        def: 4380,
        baseDef: 1316,
        spd: 136.4,
        baseSpd: 106,
        critRate: 42.5,
        critDmg: 152.0,
        breakEffect: 11.6,
        effectHit: 4.3,
        effectRes: 42.0,
        energyRegen: 100,
        elemDmgBonus: 0,
        elemDmgLabel: "虚数属性与ダメージ",
      },
      lightCone: {
        id: "23023",
        name: "運命は常に不公平",
        rarity: 5,
        rank: 1,
        level: 80,
        iconUrl: "/api/hsr/image?path=icon/light_cone/23023.png",
        baseHp: 1058,
        baseAtk: 423,
        baseDef: 661,
      },
      setBonuses: [
        { name: "純庭教会の聖騎士", count: 4 },
        { name: "折れた竜骨", count: 2 },
      ],
      relics: [
        {
          id: "a1",
          slotIndex: 1,
          slotLabel: "頭部",
          name: "聖騎士の赦しの兜",
          setName: "純庭教会の聖騎士",
          rarity: 5,
          level: 15,
          iconUrl: "/api/hsr/image?path=icon/relic/103_0.png",
          mainStat: { field: "hp", label: "HP", value: 705, display: "705", isPercent: false },
          substats: [
            { field: "crit_dmg", label: "会心ダメージ", value: 18.1, display: "18.1%", isPercent: true },
            { field: "def_pct", label: "防御力%", value: 14.5, display: "14.5%", isPercent: true },
            { field: "spd", label: "速度", value: 4.3, display: "4.3", isPercent: false },
          ],
        },
        {
          id: "a2",
          slotIndex: 2,
          slotLabel: "手部",
          name: "聖騎士の沈黙の腕甲",
          setName: "純庭教会の聖騎士",
          rarity: 5,
          level: 15,
          iconUrl: "/api/hsr/image?path=icon/relic/103_1.png",
          mainStat: { field: "atk", label: "攻撃力", value: 352, display: "352", isPercent: false },
          substats: [
            { field: "crit_rate", label: "会心率", value: 8.7, display: "8.7%", isPercent: true },
            { field: "crit_dmg", label: "会心ダメージ", value: 12.9, display: "12.9%", isPercent: true },
            { field: "def_pct", label: "防御力%", value: 10.8, display: "10.8%", isPercent: true },
          ],
        },
        {
          id: "a3",
          slotIndex: 3,
          slotLabel: "胴体",
          name: "聖騎士の厳粛の胸当て",
          setName: "純庭教会の聖騎士",
          rarity: 5,
          level: 15,
          iconUrl: "/api/hsr/image?path=icon/relic/103_2.png",
          mainStat: { field: "crit_dmg", label: "会心ダメージ", value: 64.8, display: "64.8%", isPercent: true },
          substats: [
            { field: "def_pct", label: "防御力%", value: 16.2, display: "16.2%", isPercent: true },
            { field: "crit_rate", label: "会心率", value: 6.1, display: "6.1%", isPercent: true },
          ],
        },
        {
          id: "a4",
          slotIndex: 4,
          slotLabel: "脚部",
          name: "聖騎士の秩序の靴",
          setName: "純庭教会の聖騎士",
          rarity: 5,
          level: 15,
          iconUrl: "/api/hsr/image?path=icon/relic/103_3.png",
          mainStat: { field: "spd", label: "速度", value: 25, display: "25", isPercent: false },
          substats: [
            { field: "def_pct", label: "防御力%", value: 15.1, display: "15.1%", isPercent: true },
            { field: "crit_dmg", label: "会心ダメージ", value: 17.4, display: "17.4%", isPercent: true },
          ],
        },
        {
          id: "a5",
          slotIndex: 5,
          slotLabel: "オーブ",
          name: "イナスの蒼い波",
          setName: "折れた竜骨",
          rarity: 5,
          level: 15,
          iconUrl: "/api/hsr/image?path=icon/relic/310_0.png",
          mainStat: { field: "def_pct", label: "防御力%", value: 54.0, display: "54.0%", isPercent: true },
          substats: [
            { field: "crit_rate", label: "会心率", value: 8.4, display: "8.4%", isPercent: true },
            { field: "crit_dmg", label: "会心ダメージ", value: 16.8, display: "16.8%", isPercent: true },
          ],
        },
        {
          id: "a6",
          slotIndex: 6,
          slotLabel: "連結縄",
          name: "イナスの絡み合う鎖",
          setName: "折れた竜骨",
          rarity: 5,
          level: 15,
          iconUrl: "/api/hsr/image?path=icon/relic/310_1.png",
          mainStat: { field: "def_pct", label: "防御力%", value: 54.0, display: "54.0%", isPercent: true },
          substats: [
            { field: "crit_rate", label: "会心率", value: 9.0, display: "9.0%", isPercent: true },
            { field: "crit_dmg", label: "会心ダメージ", value: 12.3, display: "12.3%", isPercent: true },
          ],
        },
      ],
    },
  ],
};
