import type { GamePreset, GamePresetId } from "./types";

export const GAME_PRESETS: Record<GamePresetId, GamePreset> = {
  genshin: {
    id: "genshin",
    name: "原神",
    shortName: "原神",
    searchPrefix: "原神",
    accentColor: "#0284c7",
    description: "武器・聖遺物・凸評価・編成・ローテーションを横断比較",
    comparisonColumns: [
      "おすすめ武器",
      "聖遺物・目標ステ",
      "凸評価・無凸適性",
      "おすすめ編成",
      "向いている人",
    ],
    promptFocus:
      "キャラ性能の結論、星5/星4おすすめ武器、聖遺物セットとメイン/目標ステータス、無凸の強さとおすすめ凸数、代表的なパーティ編成とスキル回し（ローテーション）",
    sampleQueries: [
      "マーヴィカ ビルド 解説",
      "シロネン 育成 おすすめ",
      "アルレッキーノ 編成 聖遺物",
      "フリーナ 武器 聖遺物",
    ],
    labLink: {
      href: "/genshin",
      label: "原神 ビルド＆スコア計算機を開く",
    },
  },
  hsr: {
    id: "hsr",
    name: "崩壊：スターレイル",
    shortName: "スタレ",
    searchPrefix: "崩壊スターレイル",
    accentColor: "#7c3aed",
    description: "光円錐・遺物/オーナメント・速度調整・編成を横断比較",
    comparisonColumns: [
      "おすすめ光円錐",
      "遺物・オーナメント",
      "目標ステ・速度調整",
      "おすすめ編成",
      "向いている人",
    ],
    promptFocus:
      "キャラ性能と役割、モチーフ/代用光円錐、トンネル遺物と次元界オーナメント、速度ラインや目標ステータス、おすすめパーティ編成と立ち回り",
    sampleQueries: [
      "マダムヘルタ ビルド 解説",
      "サンデー 育成 速度",
      "アグライア 編成 光円錐",
      "黄泉 編成 遺物",
    ],
    labLink: {
      href: "/hsr",
      label: "スタレ 遺物スコア＆速度計算機を開く",
    },
  },
  zzz: {
    id: "zzz",
    name: "ゼンレスゾーンゼロ",
    shortName: "ZZZ",
    searchPrefix: "ゼンゼロ",
    accentColor: "#d97706",
    description: "音動機・ドライバディスク・3人編成・コンボを横断比較",
    comparisonColumns: [
      "おすすめ音動機",
      "ドライバディスク",
      "目標ステータス",
      "おすすめ3人編成",
      "向いている人",
    ],
    promptFocus:
      "エージェントの役割と強み、モチーフ/代用音動機、ドライバディスク4+2セットと4/5/6番メインステ、3人編成とボンプ、コンボや立ち回り",
    sampleQueries: [
      "星見雅 ビルド 解説",
      "アストラ 育成 ディスク",
      "イヴリン 編成 音動機",
      "危局強襲戦 攻略",
    ],
    labLink: {
      href: "/zzz",
      label: "ZZZ ディスクスコア計算機を開く",
    },
  },
  mh: {
    id: "mh",
    name: "モンスターハンター",
    shortName: "モンハン",
    searchPrefix: "モンハン",
    accentColor: "#059669",
    description: "武器・必須スキル・装備構成・立ち回り対策を横断比較",
    comparisonColumns: [
      "おすすめ武器・属性",
      "必須・推奨スキル",
      "防具・装備構成",
      "立ち回り・対策",
      "向いている人",
    ],
    promptFocus:
      "武器種ごとの最新おすすめ装備・アーティア/生産武器比較、必須スキルと火力/生存スキルの優先度、モンスターの弱点部位や危険技への対処法・コンボ",
    sampleQueries: [
      "モンハンワイルズ 太刀 最強装備",
      "モンハンワイルズ アルシュベルド 攻略",
      "モンハンワイルズ 弓 装備 スキル",
      "モンハンワイルズ チャージアックス 立ち回り",
    ],
  },
  general: {
    id: "general",
    name: "その他ゲーム",
    shortName: "その他ゲーム",
    searchPrefix: "",
    accentColor: "#2563eb",
    description: "ゲーム名＋攻略キーワードで幅広いタイトルの攻略動画を横断解説",
    comparisonColumns: [
      "結論・おすすめ方針",
      "装備・ビルド・編成",
      "攻略の重要ポイント",
      "注意点・落とし穴",
      "向いている人",
    ],
    promptFocus:
      "動画の結論、おすすめ構成や装備・キャラ・デッキ、実践的な攻略手順とコツ、初心者がつまずきやすい注意点",
    sampleQueries: [
      "エルデンリング メスメル 攻略",
      "ポケポケ 環境デッキ おすすめ",
      "スト6 初心者 おすすめキャラ",
      "ドラクエ3 リメイク 転職 おすすめ",
    ],
  },
};

export const GAME_PRESET_LIST: GamePreset[] = [
  GAME_PRESETS.genshin,
  GAME_PRESETS.hsr,
  GAME_PRESETS.zzz,
  GAME_PRESETS.mh,
  GAME_PRESETS.general,
];
