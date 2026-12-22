export type ElementType =
  | "Pyro"
  | "Hydro"
  | "Electro"
  | "Cryo"
  | "Anemo"
  | "Geo"
  | "Dendro"
  | "Unknown";

export type ArtifactSlot =
  | "EQUIP_BRACER" // 生の花
  | "EQUIP_NECKLACE" // 死の羽
  | "EQUIP_SHOES" // 時の砂
  | "EQUIP_RING" // 空の杯
  | "EQUIP_DRESS"; // 理の冠

export type StatItem = {
  propId: string;
  label: string;
  value: number;
  isPercent: boolean;
  /** 聖遺物サブステータスの強化ごとの伸び幅内訳（例: [5.4, 7.0, 7.8, 7.8]） */
  rolls?: number[];
};

export type GenshinArtifact = {
  slot: ArtifactSlot;
  slotLabel: string;
  name: string;
  setName: string;
  iconUrl: string;
  level: number;
  rarity: number;
  mainStat: StatItem;
  substats: StatItem[];
};

export type GenshinWeapon = {
  name: string;
  iconUrl: string;
  level: number;
  refinement: number;
  rarity: number;
  baseAtk: number;
  subStat?: StatItem;
};

export type GenshinCharacterStats = {
  maxHp: number;
  baseHp: number;
  atk: number;
  baseAtk: number;
  def: number;
  baseDef: number;
  em: number;
  critRate: number; // % (例: 72.4)
  critDmg: number; // % (例: 185.2)
  er: number; // % (例: 135.0)
  elemDmgBonus: number; // % (該当元素 or 最大元素ダメバフ)
  elemDmgLabel: string;
};

export type GenshinCharacter = {
  avatarId: number;
  name: string;
  element: ElementType;
  level: number;
  constellation: number;
  friendship: number;
  iconUrl: string;
  talents: number[];
  talentIcons?: string[];
  constellationIcons?: string[];
  stats: GenshinCharacterStats;
  weapon: GenshinWeapon | null;
  artifacts: GenshinArtifact[];
  setBonuses: { name: string; count: number }[];
};

export type GenshinPlayerResponse = {
  uid: string;
  nickname: string;
  level: number;
  worldLevel: number;
  signature: string;
  ttl: number;
  isDemo?: boolean;
  characters: GenshinCharacter[];
};

export type ScoreBasis =
  | "atk"
  | "hp"
  | "def"
  | "em"
  | "er"
  | "crit"
  | "sup_hp"
  | "sup_em"
  | "sup_atk"
  | "sup_def";

export type ScalingStat = "atk" | "hp" | "def" | "em";

export type ReactionType =
  | "none"
  | "vaporize_15"
  | "vaporize_20"
  | "melt_15"
  | "melt_20"
  | "aggravate"
  | "spread"
  | "swirl"
  | "overloaded"
  | "electro_charged"
  | "superconduct"
  | "burning"
  | "shatter"
  | "bloom"
  | "hyperbloom"
  | "burgeon"
  | "lunar_charged"
  | "lunar_charged_react"
  | "lunar_bloom"
  | "lunar_crystallize"
  | "stellar_superconduct"
  | "stellar_swirl";
