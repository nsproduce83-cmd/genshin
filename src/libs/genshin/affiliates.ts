export type AffiliateItem = {
  id: string;
  tag: string;
  title: string;
  desc: string;
  amazonQuery: string;
  rakutenQuery: string;
};

/**
 * アフィリエイト設定
 * Vercelの環境変数、または以下の定数に自身のIDを設定するだけで
 * 全カードのリンクが自動でアフィリエイトURLに切り替わります。
 */
const AMAZON_ASSOCIATE_TAG = process.env.NEXT_PUBLIC_AMAZON_TAG ?? "";
const MOSHIMO_AMAZON_AID = process.env.NEXT_PUBLIC_MOSHIMO_AMAZON_AID ?? "";
const MOSHIMO_RAKUTEN_AID = process.env.NEXT_PUBLIC_MOSHIMO_RAKUTEN_AID ?? "";

export const GENSHIN_AFFILIATE_ITEMS: AffiliateItem[] = [
  {
    id: "mobile-controller",
    tag: "スマホ勢おすすめ",
    title: "スマホ用ゲームコントローラー",
    desc: "螺旋や探索をCS機感覚で操作。Type-C / Lightning対応の直挿しモデルが低遅延で快適です。",
    amazonQuery: "スマホ コントローラー GameSir Backbone 原神",
    rakutenQuery: "スマホ コントローラー GameSir Backbone",
  },
  {
    id: "phone-cooler",
    tag: "発熱・カクつき対策",
    title: "マグネット式スマホ冷却ファン",
    desc: "高画質・60fpsプレイやマルチ中の発熱によるフレーム低下を防ぐペルチェ素子クーラー。",
    amazonQuery: "スマホ 冷却ファン ペルチェ マグネット",
    rakutenQuery: "スマホ 冷却ファン ペルチェ マグネット",
  },
  {
    id: "gaming-tablet",
    tag: "大画面で快適",
    title: "iPad / 高リフレッシュレートタブレット",
    desc: "スマホより大画面で聖遺物厳選やテイワットの景色を楽しめる人気タブレット。",
    amazonQuery: "iPad Air M2 M3 タブレット",
    rakutenQuery: "iPad Air 本体",
  },
  {
    id: "pd-battery",
    tag: "外出先デイリー用",
    title: "PD急速充電 モバイルバッテリー",
    desc: "外出先での樹脂消費やデイリー消化でも安心の大容量・急速充電バッテリー。",
    amazonQuery: "Anker モバイルバッテリー 急速充電 PD 10000mAh",
    rakutenQuery: "Anker モバイルバッテリー PD 急速充電",
  },
];

export function buildAmazonAffiliateUrl(query: string): string {
  const base = `https://www.amazon.co.jp/s?k=${encodeURIComponent(query)}`;
  if (MOSHIMO_AMAZON_AID) {
    return `https://af.moshimo.com/af/c/click?a_id=${encodeURIComponent(
      MOSHIMO_AMAZON_AID
    )}&p_id=170&pc_id=185&pl_id=4062&url=${encodeURIComponent(base)}`;
  }
  if (AMAZON_ASSOCIATE_TAG) {
    return `${base}&tag=${encodeURIComponent(AMAZON_ASSOCIATE_TAG)}`;
  }
  return base;
}

export function buildRakutenAffiliateUrl(query: string): string {
  const base = `https://search.rakuten.co.jp/search/mall/${encodeURIComponent(
    query
  )}/`;
  if (MOSHIMO_RAKUTEN_AID) {
    return `https://af.moshimo.com/af/c/click?a_id=${encodeURIComponent(
      MOSHIMO_RAKUTEN_AID
    )}&p_id=54&pc_id=54&pl_id=616&url=${encodeURIComponent(base)}`;
  }
  return base;
}
