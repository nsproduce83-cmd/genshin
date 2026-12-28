import type {
  ContextType,
  EntitySnapshot,
  TrendCategoryId,
  TrendEntity,
} from "./types";

export interface TrendPrItem {
  id: string;
  tag: string;
  headline: string;
  blankBefore: string;
  highlight: string;
  blankAfter: string;
  desc: string;
  imageUrl: string;
  amazonQuery: string;
}

export interface ContextualPrLink {
  id: string;
  label: string;
  amazonQuery: string;
}

interface PrCatalogEntry extends ContextualPrLink {
  categories?: Exclude<TrendCategoryId, "all">[];
  contexts?: ContextType[];
  keywordRe?: RegExp;
}

export const CATEGORY_COVER_IMAGES: Record<
  Exclude<TrendCategoryId, "all">,
  string
> = {
  male_idol: "/images/trend/cat-male-idol.jpg",
  female_idol: "/images/trend/cat-female-idol.jpg",
  kpop: "/images/trend/cat-kpop.jpg",
  vtuber: "/images/trend/cat-vtuber.jpg",
  actor: "/images/trend/cat-actor.jpg",
  comedy_other: "/images/trend/cat-comedy-other.jpg",
};

// トップの3Dストリーム＆一覧カード用（専用写真つき4点）
export const TREND_PR_ITEMS: TrendPrItem[] = [
  {
    id: "pr-oshi-tote",
    tag: "推し活バッグ・グッズ",
    headline: "現場参戦の定番おしゃれバッグ！",
    blankBefore: "うちわもペンラも可愛く入る",
    highlight: "推し活トート・痛バッグ",
    blankAfter: "",
    desc: "推しカラーで選べるリボン付きトート＆クリア窓付き痛バッグ。ライブ・イベント遠征の鉄板アイテム。",
    imageUrl: "/images/trend/pr-tote.jpg",
    amazonQuery: "推し活 トートバッグ 痛バッグ うちわが入る ライブ",
  },
  {
    id: "pr-live-fashion",
    tag: "参戦コーデ・ファッション",
    headline: "ライブ映え＆スタイルアップ！",
    blankBefore: "立ち見でも疲れにくい定番",
    highlight: "参戦厚底スニーカー",
    blankAfter: "",
    desc: "アリーナ・スタンドでも視界＆盛れ度アップ。トレンドの韓国ストリート＆量産型コーデにも合わせやすい人気モデル。",
    imageUrl: "/images/trend/pr-sneakers.jpg",
    amazonQuery: "厚底スニーカー レディース 韓国 ファッション ライブ参戦",
  },
  {
    id: "pr-acrylic-pouch",
    tag: "推しグッズ収納・小物",
    headline: "アクスタもトレカも一緒に持ち歩き！",
    blankBefore: "カフェ推し活で映える",
    highlight: "アクスタ収納クリアポーチ",
    blankAfter: "",
    desc: "お気に入りのアクスタ・ぬい・トレカを傷つけず可愛くディスプレイして持ち歩ける推し活ポーチ＆ケース。",
    imageUrl: "/images/trend/pr-pouch.jpg",
    amazonQuery: "アクスタケース 推し活 ポーチ クリア トレカケース",
  },
  {
    id: "pr-binoculars",
    tag: "ドーム・アリーナ参戦グッズ",
    headline: "天井席でも推しの表情がくっきり！",
    blankBefore: "軽くてブレにくい現場必携",
    highlight: "軽量コンサート双眼鏡",
    blankAfter: "",
    desc: "長時間のライブでも腕が疲れにくいコンパクト＆高倍率モデル。推しカラーに合わせて選べるラインナップ。",
    imageUrl: "/images/trend/pr-binoculars.jpg",
    amazonQuery: "双眼鏡 コンサート ライブ 防振 軽量 推し活",
  },
];

// 詳細ページ上部テキストPR用：話題・関連ワード・カテゴリに応じた多彩なファッション＆グッズ候補
const CONTEXTUAL_PR_CATALOG: PrCatalogEntry[] = [
  {
    id: "ctx-binoculars",
    label: "防振・軽量コンサート双眼鏡",
    amazonQuery: "双眼鏡 コンサート ライブ 防振 軽量 推し活",
    categories: ["male_idol", "female_idol", "kpop"],
    contexts: ["live_event"],
    keywordRe: /ドーム|アリーナ|ツアー|ライブ|公演|席|武道館|神宮|フェス/,
  },
  {
    id: "ctx-tote",
    label: "うちわが入る推し活トート＆痛バッグ",
    amazonQuery: "推し活 トートバッグ 痛バッグ うちわが入る",
    categories: ["male_idol", "female_idol", "kpop", "vtuber"],
    contexts: ["live_event", "sns_buzz"],
    keywordRe: /ライブ|ツアー|イベント|グッズ|参戦|現場|ポップアップ/,
  },
  {
    id: "ctx-penlight-case",
    label: "推し色ペンライトケース＆ストラップ",
    amazonQuery: "ペンライト ケース 推し活 ストラップ ライブ",
    categories: ["male_idol", "female_idol", "kpop", "vtuber"],
    contexts: ["live_event"],
    keywordRe: /ペンライト|ライブ|ツアー|ドーム|アリーナ|武道館|コール/,
  },
  {
    id: "ctx-carry-case",
    label: "ライブ遠征向け軽量スーツケース",
    amazonQuery: "スーツケース 機内持ち込み 軽量 かわいい パステル 遠征",
    categories: ["male_idol", "female_idol", "kpop"],
    contexts: ["live_event"],
    keywordRe: /ツアー|遠征|ドーム|アジア|台北|全国|ワールド/,
  },
  {
    id: "ctx-sneakers",
    label: "ライブ映え参戦厚底スニーカー",
    amazonQuery: "厚底スニーカー レディース 韓国 ファッション ライブ参戦",
    categories: ["female_idol", "kpop", "male_idol"],
    contexts: ["live_event", "sns_buzz", "music"],
    keywordRe: /ダンス|衣装|コーデ|ライブ|フェス|アリーナ/,
  },
  {
    id: "ctx-korean-cosme",
    label: "アイドル風ツヤ肌・韓国トレンドコスメ",
    amazonQuery: "韓国コスメ グリッター ティント アイシャドウ アイドルメイク",
    categories: ["female_idol", "kpop", "actor"],
    contexts: ["sns_buzz", "news_collab", "tv_drama"],
    keywordRe: /ビジュ|衣装|コスメ|ヘア|リボン|メイク|かわいい|KAWAII|グラビア/,
  },
  {
    id: "ctx-balletcore",
    label: "リボン＆パール系バレエコアアクセ",
    amazonQuery: "リボン ヘアアクセサリー パール バレエコア 韓国 ファッション",
    categories: ["female_idol", "kpop"],
    contexts: ["sns_buzz", "music"],
    keywordRe: /リボン|衣装|ドレス|サンタ|KAWAII|ボブ|ヘア/,
  },
  {
    id: "ctx-streetwear",
    label: "韓国ストリート系オーバーサイズコーデ",
    amazonQuery: "韓国 ストリート ファッション パーカー ジャケット オーバーサイズ",
    categories: ["kpop", "male_idol", "comedy_other"],
    contexts: ["music", "sns_buzz"],
    keywordRe: /ダンス|MV|ジャケット|私服|Vlog|ロック/,
  },
  {
    id: "ctx-acrylic-pouch",
    label: "アクスタ・トレカ収納クリアポーチ",
    amazonQuery: "アクスタケース 推し活 ポーチ クリア トレカケース",
    categories: ["male_idol", "female_idol", "kpop", "vtuber"],
    contexts: ["sns_buzz", "news_collab", "live_event"],
    keywordRe: /グッズ|アクスタ|トレカ|オフショ|コラボ|受注|再販/,
  },
  {
    id: "ctx-display-shelf",
    label: "推しグッズ・アクスタ見せる収納ケース",
    amazonQuery: "アクリルスタンド 収納 コレクションケース LED 推し活",
    categories: ["vtuber", "male_idol", "female_idol", "kpop"],
    contexts: ["news_collab", "live_event"],
    keywordRe: /グッズ|円盤|アルバム|シングル|コラボ|新衣装/,
  },
  {
    id: "ctx-cd-frame",
    label: "お気に入りCD・ジャケット飾りフレーム",
    amazonQuery: "CD ジャケット ディスプレイ フレーム 壁掛け 推し活",
    categories: ["male_idol", "female_idol", "kpop", "comedy_other", "vtuber"],
    contexts: ["music"],
    keywordRe: /新曲|MV|アルバム|シングル|リリース|主題歌|ミリオン|チャート/,
  },
  {
    id: "ctx-room-neon",
    label: "推しカラーに光るLEDネオンルームライト",
    amazonQuery: "ネオンライト LED 間接照明 部屋 おしゃれ 推しカラー",
    categories: ["vtuber", "kpop", "comedy_other"],
    contexts: ["live_event", "music", "sns_buzz"],
    keywordRe: /配信|歌枠|カスタム|3D|MV|サイバー|カウントダウン/,
  },
  {
    id: "ctx-magazine-file",
    label: "推しの雑誌・切り抜き保存クリアファイル",
    amazonQuery: "雑誌 切り抜き ファイル A4ワイド 推し活 収納",
    categories: ["actor", "male_idol", "female_idol"],
    contexts: ["tv_drama", "news_collab"],
    keywordRe: /表紙|雑誌|写真集|ドラマ|映画|朝ドラ|大河|グラビア/,
  },
  {
    id: "ctx-drama-fashion",
    label: "ドラマ・映画系きれいめトレンドニット",
    amazonQuery: "トレンド ニット アウター 大人カジュアル ファッション 人気",
    categories: ["actor", "female_idol"],
    contexts: ["tv_drama", "news_collab"],
    keywordRe: /ドラマ|映画|CM|ニット|衣装|ドレス|舞台挨拶/,
  },
  {
    id: "ctx-comedy-book",
    label: "話題のエンタメ・お笑い・エッセイ本",
    amazonQuery: "お笑い 漫才 エッセイ 書籍 人気 ランキング",
    categories: ["comedy_other", "actor"],
    contexts: ["tv_drama", "news_collab", "sns_buzz"],
    keywordRe: /M-1|ラジオ|著書|考察|原作|歴史|特番/,
  },
];

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * エンティティのカテゴリ・文脈・関連ワードに基づいて、
 * 関連性の高いファッション＆推し活グッズPRリンクをランダムに選出
 */
export function pickContextualTrendPrLinks(
  entity: TrendEntity,
  snap: EntitySnapshot,
  count = 4
): ContextualPrLink[] {
  const combinedText = [
    snap.hotSummary,
    ...snap.relatedKeywords.map((k) => `${k.keyword} ${k.note}`),
  ].join(" ");

  // 1件目はエンティティ＆関連ワードに直結する動的PRリンク
  const topKw = snap.relatedKeywords[0]?.keyword;
  let dynamicLabel = `「${entity.name}」関連グッズ・アイテム`;
  let dynamicQuery = `${entity.name} グッズ`;

  if (snap.primaryContext === "music") {
    dynamicLabel = `「${entity.name}」CD・アルバム・関連グッズ`;
    dynamicQuery = `${entity.name} CD アルバム グッズ`;
  } else if (snap.primaryContext === "tv_drama") {
    dynamicLabel = `「${entity.name}」掲載雑誌・出演作関連`;
    dynamicQuery = `${entity.name} 雑誌 Blu-ray グッズ`;
  } else if (topKw && topKw.length <= 10) {
    dynamicLabel = `「${entity.name}」${topKw} 関連アイテム`;
    dynamicQuery = `${entity.name} ${topKw} グッズ`;
  }

  const dynamicItem: ContextualPrLink = {
    id: `dyn-${entity.id}`,
    label: dynamicLabel,
    amazonQuery: dynamicQuery,
  };

  // カタログを関連度スコアリング + ランダム揺らぎで選出
  const scored = CONTEXTUAL_PR_CATALOG.map((item) => {
    let score = 0;
    if (item.keywordRe && item.keywordRe.test(combinedText)) score += 5;
    if (item.contexts?.includes(snap.primaryContext)) score += 3;
    if (item.categories?.includes(entity.category)) score += 2;
    // 毎回バリエーションが出るようにランダムスコアを加算
    const jitter = Math.random() * 4.5;
    return { item, total: score + jitter };
  }).sort((a, b) => b.total - a.total);

  const pickedFromCatalog = shuffleArray(scored.slice(0, Math.max(count + 2, 6)))
    .slice(0, Math.max(1, count - 1))
    .map(({ item }) => ({
      id: item.id,
      label: item.label,
      amazonQuery: item.amazonQuery,
    }));

  return [dynamicItem, ...pickedFromCatalog];
}
