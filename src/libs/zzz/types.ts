export type ZzzElementType =
  | "Physical"
  | "Fire"
  | "Ice"
  | "Electric"
  | "Ether"
  | "Frost"
  | "AuricInk" // 玄墨
  | "Wind" // 風
  | "Lumina" // 流明
  | "Unknown";

export type ZzzSpecialtyType =
  | "Attack" // 強攻
  | "Anomaly" // 異常
  | "Stun" // 撃破
  | "Support" // 支援
  | "Defense" // 防護
  | "Rupture" // 命破
  | "Sharp" // 鋭御
  | "Unknown";

export type ZzzStatItem = {
  propId: number;
  field: string;
  label: string;
  value: number;
  display: string;
  isPercent: boolean;
  rolls?: number;
};

export type ZzzDisc = {
  slot: number; // 1 ~ 6
  slotLabel: string;
  name: string;
  setName: string;
  rarity: number;
  level: number;
  iconUrl: string;
  mainStat: ZzzStatItem;
  substats: ZzzStatItem[];
};

export type ZzzWeapon = {
  id: number;
  name: string;
  rarity: number;
  level: number;
  star: number; // 改造ランク 1~5
  iconUrl: string;
  mainStatLabel: string;
  mainStatValue: string;
};

export type ZzzAgentStats = {
  hp: number;
  atk: number;
  def: number;
  impact: number; // 衝撃力
  critRate: number; // %
  critDmg: number; // %
  anomalyMastery: number; // 異常掌握
  anomalyProficiency: number; // 異常マスタリー
  penRatio: number; // 貫通率 %
  energyRegen: number; // エネルギー自動回復
  elemDmgBonus: number; // %
  elemDmgLabel: string;
};

export type ZzzAgent = {
  id: number;
  name: string;
  rarity: number; // 4: S級, 3: A級
  level: number;
  mindscape: number; // 心象映画 0~6
  element: ZzzElementType;
  elementLabel: string;
  specialty: ZzzSpecialtyType;
  specialtyLabel: string;
  iconUrl: string;
  portraitUrl: string;
  coreLevel: number; // コアスキル 0~6 (A~F)
  skillLevels: number[];
  stats: ZzzAgentStats;
  weapon: ZzzWeapon | null;
  discs: ZzzDisc[];
  setBonuses: { name: string; count: number }[];
};

export type ZzzPlayerResponse = {
  uid: string;
  nickname: string;
  level: number;
  signature: string;
  isDemo?: boolean;
  agents: ZzzAgent[];
};

export type ZzzScoreBasis =
  | "crit_atk"
  | "rupture"
  | "sharp"
  | "anomaly"
  | "stun"
  | "support";

export type ZzzDamageMode = "normal" | "sheer" | "sharp" | "anomaly";
