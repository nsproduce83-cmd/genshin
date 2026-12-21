export type AffiliateItem = {
  id: string;
  tag: string;
  title: string;
  desc: string;
  imageUrl: string;
  amazonQuery: string;
  rakutenQuery: string;
};

/**
 * アフィリエイト設定
 * - Amazonアソシエイト本家: NEXT_PUBLIC_AMAZON_TAG にストアID（例: xxxx-22）
 * - もしもアフィリエイト（Amazon提携済み）: NEXT_PUBLIC_MOSHIMO_AMAZON_AID に数字の a_id
 * - もしもアフィリエイト（楽天提携済み）: NEXT_PUBLIC_MOSHIMO_RAKUTEN_AID に数字の a_id
 */
const AMAZON_ASSOCIATE_TAG = (process.env.NEXT_PUBLIC_AMAZON_TAG ?? "").trim();
const MOSHIMO_AMAZON_AID = (
  process.env.NEXT_PUBLIC_MOSHIMO_AMAZON_AID ?? ""
).trim();
const MOSHIMO_RAKUTEN_AID = (
  process.env.NEXT_PUBLIC_MOSHIMO_RAKUTEN_AID ?? ""
).trim();

const DIGITS_ONLY = /^\d+$/;

export const GENSHIN_AFFILIATE_ITEMS: AffiliateItem[] = [
  {
    id: "mobile-controller",
    tag: "スマホ勢おすすめ",
    title: "スマホ用ゲームコントローラー",
    desc: "螺旋や探索をCS機感覚で操作。Type-C / Lightning対応の直挿しモデルが低遅延で快適です。",
    imageUrl: "/images/pr/controller.jpg",
    amazonQuery: "スマホ コントローラー GameSir Backbone",
    rakutenQuery: "スマホ コントローラー GameSir Backbone",
  },
  {
    id: "phone-cooler",
    tag: "発熱・カクつき対策",
    title: "マグネット式スマホ冷却ファン",
    desc: "高画質・60fpsプレイやマルチ中の発熱によるフレーム低下を防ぐペルチェ素子クーラー。",
    imageUrl: "/images/pr/cooler.jpg",
    amazonQuery: "スマホ 冷却ファン ペルチェ マグネット",
    rakutenQuery: "スマホ 冷却ファン ペルチェ マグネット",
  },
  {
    id: "gaming-tablet",
    tag: "大画面で快適",
    title: "iPad / 高リフレッシュレートタブレット",
    desc: "スマホより大画面で聖遺物厳選やテイワットの景色を楽しめる人気タブレット。",
    imageUrl: "/images/pr/tablet.jpg",
    amazonQuery: "iPad Air 本体",
    rakutenQuery: "iPad Air 本体",
  },
  {
    id: "pd-battery",
    tag: "外出先デイリー用",
    title: "PD急速充電 モバイルバッテリー",
    desc: "外出先での樹脂消費やデイリー消化でも安心の大容量・急速充電バッテリー。",
    imageUrl: "/images/pr/battery.jpg",
    amazonQuery: "Anker モバイルバッテリー PD 急速充電 10000mAh",
    rakutenQuery: "Anker モバイルバッテリー PD 急速充電",
  },
];

export function buildAmazonAffiliateUrl(query: string): string {
  const base = `https://www.amazon.co.jp/s?k=${encodeURIComponent(query)}`;

  // もしもAmazonの a_id が純粋な数字で設定されている場合のみもしも経由
  if (MOSHIMO_AMAZON_AID && DIGITS_ONLY.test(MOSHIMO_AMAZON_AID)) {
    return `https://af.moshimo.com/af/c/click?a_id=${MOSHIMO_AMAZON_AID}&p_id=170&pc_id=185&pl_id=4062&url=${encodeURIComponent(base)}`;
  }

  // Amazonアソシエイト本家のストアID（例: xxxx-22）
  const tag =
    AMAZON_ASSOCIATE_TAG ||
    (MOSHIMO_AMAZON_AID && !DIGITS_ONLY.test(MOSHIMO_AMAZON_AID)
      ? MOSHIMO_AMAZON_AID
      : "");
  if (tag) {
    return `${base}&tag=${encodeURIComponent(tag)}`;
  }

  return base;
}

export function buildRakutenAffiliateUrl(query: string): string {
  const base = `https://search.rakuten.co.jp/search/mall/${encodeURIComponent(
    query
  )}/`;

  // もしも楽天の a_id が純粋な数字で設定されている場合のみもしも経由
  if (MOSHIMO_RAKUTEN_AID && DIGITS_ONLY.test(MOSHIMO_RAKUTEN_AID)) {
    return `https://af.moshimo.com/af/c/click?a_id=${MOSHIMO_RAKUTEN_AID}&p_id=54&pc_id=54&pl_id=616&url=${encodeURIComponent(base)}`;
  }

  return base;
}
