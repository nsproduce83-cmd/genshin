export type HsrElementType =
  | "Physical"
  | "Fire"
  | "Ice"
  | "Lightning"
  | "Wind"
  | "Quantum"
  | "Imaginary"
  | "Unknown";

export type HsrPathType =
  | "Warrior" // 壊滅
  | "Rogue" // 巡狩
  | "Mage" // 知恵
  | "Shaman" // 調和
  | "Warlock" // 虚無
  | "Knight" // 存護
  | "Priest" // 豊穣
  | "Memory" // 記憶
  | "Unknown";

export type HsrStatItem = {
  field: string;
  label: string;
  value: number;
  display: string;
  isPercent: boolean;
  count?: number;
};

export type HsrRelic = {
  id: string;
  slotIndex: number; // 1:頭 2:手 3:胴 4:脚 5:オーブ 6:縄
  slotLabel: string;
  name: string;
  setName: string;
  rarity: number;
  level: number;
  iconUrl: string;
  mainStat: HsrStatItem;
  substats: HsrStatItem[];
};

export type HsrLightCone = {
  id: string;
  name: string;
  rarity: number;
  rank: number; // 重畳 1~5
  level: number;
  iconUrl: string;
  baseHp: number;
  baseAtk: number;
  baseDef: number;
};

export type HsrCharacterStats = {
  hp: number;
  baseHp: number;
  atk: number;
  baseAtk: number;
  def: number;
  baseDef: number;
  spd: number;
  baseSpd: number;
  critRate: number; // %
  critDmg: number; // %
  breakEffect: number; // %
  effectHit: number; // %
  effectRes: number; // %
  energyRegen: number; // % (例: 100.0 or 119.4)
  elemDmgBonus: number; // %
  elemDmgLabel: string;
};

export type HsrCharacter = {
  id: string;
  name: string;
  rarity: number;
  level: number;
  rank: number; // 星魂 0~6
  element: HsrElementType;
  elementLabel: string;
  path: HsrPathType;
  pathLabel: string;
  iconUrl: string;
  portraitUrl: string;
  skillLevels: number[]; // 通常/戦闘スキル/必殺技/天賦
  stats: HsrCharacterStats;
  lightCone: HsrLightCone | null;
  relics: HsrRelic[];
  setBonuses: { name: string; count: number }[];
};

export type HsrPlayerResponse = {
  uid: string;
  nickname: string;
  level: number;
  worldLevel: number;
  signature: string;
  isDemo?: boolean;
  characters: HsrCharacter[];
};

export type HsrScoreBasis =
  | "crit_atk"
  | "crit_hp"
  | "crit_def"
  | "break"
  | "dot"
  | "sup_spd";

export type HsrDamageMode = "normal" | "super_break" | "dot";

export type HsrScalingStat = "atk" | "hp" | "def";
