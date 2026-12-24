export type AsmrTrackCategory = "nature" | "water" | "cozy" | "focus" | "city" | "noise";
export type AsmrRingGroup = "nature" | "life";

export type AsmrTrack = {
  id: string;
  name: string;
  shortName: string;
  ringGroup: AsmrRingGroup;
  category: AsmrTrackCategory;
  categoryLabel: string;
  description: string;
  accent: string;
  src: string;
};

export const ASMR_RING_GROUPS: { id: AsmrRingGroup; label: string }[] = [
  { id: "nature", label: "自然・空間" },
  { id: "life", label: "街・生活ASMR" },
];

export type SavedFxSettings = {
  low: number;
  mid: number;
  high: number;
  reverb: number;
  chorus: number;
};

export type SavedPreset = {
  id: string;
  name: string;
  volumes: Record<string, number>;
  fx?: SavedFxSettings;
  createdAt: string;
};

export type CuratedPreset = {
  id: string;
  name: string;
  tag: string;
  description: string;
  volumes: Record<string, number>;
};

const SOUND_BASE_URL = process.env.NEXT_PUBLIC_SOUND_BASE_URL || "/sounds";

export const ASMR_TRACKS: AsmrTrack[] = [
  // 自然・空間（時計回り8色レインボー）
  {
    id: "fire",
    name: "焚き火",
    shortName: "焚き火",
    ringGroup: "nature",
    category: "cozy",
    categoryLabel: "ぬくもり",
    description: "重厚な炎の揺らめきとパチパチ爆ぜる薪の音。深い安心感を演出。",
    accent: "#fb7185",
    src: `${SOUND_BASE_URL}/fire.m4a`,
  },
  {
    id: "onsen",
    name: "温泉に入ってる時",
    shortName: "温泉",
    ringGroup: "nature",
    category: "water",
    categoryLabel: "水音・癒し",
    description: "お湯が溢れ流れる掛け流しに、遠くから響くししおどしと木桶の音。",
    accent: "#fb923c",
    src: `${SOUND_BASE_URL}/onsen.m4a`,
  },
  {
    id: "storm",
    name: "暴風と雷",
    shortName: "暴風と雷",
    ringGroup: "nature",
    category: "nature",
    categoryLabel: "自然・迫力",
    description: "吹き抜ける強風と遠く近くで轟く雷鳴。室内で嵐を聴く安心感。",
    accent: "#facc15",
    src: `${SOUND_BASE_URL}/storm.m4a`,
  },
  {
    id: "stream",
    name: "川のせせらぎ",
    shortName: "川のせせらぎ",
    ringGroup: "nature",
    category: "water",
    categoryLabel: "水音",
    description: "清流の流れと小石の間を跳ねるチョロチョロとした涼やかな水音。",
    accent: "#4ade80",
    src: `${SOUND_BASE_URL}/stream.m4a`,
  },
  {
    id: "waves",
    name: "静かな波の音",
    shortName: "波の音",
    ringGroup: "nature",
    category: "nature",
    categoryLabel: "自然",
    description: "ザザーッと寄せてはシュワワと引く潮騒のうねり。深呼吸や瞑想に。",
    accent: "#22d3ee",
    src: `${SOUND_BASE_URL}/waves.m4a`,
  },
  {
    id: "rain",
    name: "夜の雨音",
    shortName: "雨音",
    ringGroup: "nature",
    category: "nature",
    categoryLabel: "自然",
    description: "降り続く雨脚と窓際で弾ける雨粒。睡眠導入やリラックスの定番。",
    accent: "#38bdf8",
    src: `${SOUND_BASE_URL}/rain.m4a`,
  },
  {
    id: "deepsea",
    name: "深海に潜った時",
    shortName: "深海",
    ringGroup: "nature",
    category: "water",
    categoryLabel: "没入",
    description: "水圧に包まれたこもった静寂の中、ブクブク沈む水中の気泡音。",
    accent: "#818cf8",
    src: `${SOUND_BASE_URL}/deepsea.m4a`,
  },
  {
    id: "brown",
    name: "ディープ・ブラウンノイズ",
    shortName: "ブラウンノイズ",
    ringGroup: "nature",
    category: "noise",
    categoryLabel: "遮音",
    description: "耳に刺さらない重低音寄りのノイズ。周囲の生活音を丸く包み込む。",
    accent: "#e879f9",
    src: `${SOUND_BASE_URL}/brown.m4a`,
  },
  // 街・生活ASMR（時計回り8色レインボー）
  {
    id: "living",
    name: "静かな居間の生活音",
    shortName: "居間の生活音",
    ringGroup: "life",
    category: "cozy",
    categoryLabel: "生活音",
    description: "食器やマグカップ、新聞をめくる音など静かな居間の気配。",
    accent: "#fb7185",
    src: `${SOUND_BASE_URL}/living.m4a`,
  },
  {
    id: "drive",
    name: "ドライブ中の車内",
    shortName: "ドライブ",
    ringGroup: "life",
    category: "city",
    categoryLabel: "乗り物",
    description: "静かなロードノイズと低いエンジン音、たまに鳴る優しいウインカー。",
    accent: "#fb923c",
    src: `${SOUND_BASE_URL}/drive.m4a`,
  },
  {
    id: "city",
    name: "交差点・街の雑踏",
    shortName: "交差点",
    ringGroup: "life",
    category: "city",
    categoryLabel: "街・環境",
    description: "行き交う車の走行音と人々の足音。話し声やサイレンを抑えた街の気配。",
    accent: "#facc15",
    src: `${SOUND_BASE_URL}/city.m4a`,
  },
  {
    id: "typing",
    name: "キーボード打鍵音",
    shortName: "打鍵音",
    ringGroup: "life",
    category: "focus",
    categoryLabel: "集中",
    description: "コトコト心地よいリズムのタイピング音。深夜の作業や勉強の相棒に。",
    accent: "#4ade80",
    src: `${SOUND_BASE_URL}/typing.m4a`,
  },
  {
    id: "ice",
    name: "氷が溶けるグラスの音",
    shortName: "氷グラス",
    ringGroup: "life",
    category: "cozy",
    categoryLabel: "ASMR",
    description: "グラスの中で氷が静かに溶けてカラン・ピキッと鳴る涼やかな音。",
    accent: "#22d3ee",
    src: `${SOUND_BASE_URL}/ice.m4a`,
  },
  {
    id: "train",
    name: "電車の車内・重低音",
    shortName: "電車",
    ringGroup: "life",
    category: "city",
    categoryLabel: "乗り物",
    description: "走行中の心地よい車内の響きと、ときどきお腹の底に届く重低音。",
    accent: "#38bdf8",
    src: `${SOUND_BASE_URL}/train.m4a`,
  },
  {
    id: "shampoo",
    name: "シャンプーの泡立て",
    shortName: "シャンプー",
    ringGroup: "life",
    category: "cozy",
    categoryLabel: "ASMR",
    description: "両手でガシガシ・クシュクシュ泡立てる立体的な洗髪音。シャワーと相性抜群。",
    accent: "#818cf8",
    src: `${SOUND_BASE_URL}/shampoo.m4a`,
  },
  {
    id: "shower",
    name: "美容室のシャワー",
    shortName: "美容室シャワー",
    ringGroup: "life",
    category: "water",
    categoryLabel: "ASMR",
    description: "耳元をやさしく包み込む「ジャー」という均一なシャワー音。",
    accent: "#e879f9",
    src: `${SOUND_BASE_URL}/shower.m4a`,
  },
];

export const DEFAULT_VOLUMES: Record<string, number> = {
  rain: 0.6,
  fire: 0.35,
  stream: 0,
  onsen: 0,
  deepsea: 0,
  waves: 0,
  storm: 0,
  brown: 0,
  city: 0,
  train: 0,
  drive: 0,
  typing: 0,
  ice: 0,
  shower: 0,
  shampoo: 0,
  living: 0,
};

export const CURATED_PRESETS: CuratedPreset[] = [
  {
    id: "rotenburo-night",
    name: "雨夜の露天風呂",
    tag: "極上の癒し",
    description: "お湯が溢れる温泉に静かな雨音とししおどしが響く、心ほどけるひととき。",
    volumes: {
      rain: 0.4,
      fire: 0,
      stream: 0,
      onsen: 0.7,
      deepsea: 0,
      waves: 0,
      storm: 0,
      city: 0,
      typing: 0,
      brown: 0,
    },
  },
  {
    id: "stormy-cabin",
    name: "嵐の夜の暖炉部屋",
    tag: "安心・迫力",
    description: "外は激しい暴風と雷鳴、室内はパチパチ燃える焚き火に守られる贅沢感。",
    volumes: {
      rain: 0.5,
      fire: 0.65,
      stream: 0,
      onsen: 0,
      deepsea: 0,
      waves: 0,
      storm: 0.55,
      city: 0,
      typing: 0,
      brown: 0,
    },
  },
  {
    id: "deep-ocean-sleep",
    name: "深海ダイブ・無重力睡眠",
    tag: "深い没入",
    description: "ブクブク沈む深海の静寂とブラウンノイズで外界から切り離される。",
    volumes: {
      rain: 0,
      fire: 0,
      stream: 0,
      onsen: 0,
      deepsea: 0.75,
      waves: 0,
      storm: 0,
      city: 0,
      typing: 0,
      brown: 0.25,
    },
  },
  {
    id: "rainy-city-work",
    name: "雨の深夜ドライブ",
    tag: "没入・作業",
    description: "車内のロードノイズに窓を打つ雨音を重ねた、落ち着く夜のドライブ空間。",
    volumes: {
      rain: 0.55,
      fire: 0,
      stream: 0,
      onsen: 0,
      deepsea: 0,
      waves: 0,
      storm: 0,
      city: 0,
      train: 0,
      drive: 0.65,
      typing: 0,
      brown: 0,
    },
  },
];

export const MOOD_CHIPS = [
  "露天風呂でのんびりしたい",
  "雨の日に深夜ドライブしてる気分",
  "電車に揺られながらうたた寝したい",
  "深海に潜るように深く眠りたい",
] as const;
