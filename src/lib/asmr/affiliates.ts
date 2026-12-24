export type AsmrAffiliateItem = {
  id: string;
  tag: string;
  title: string;
  desc: string;
  accent: string;
  imageUrl: string;
  amazonQuery: string;
};

export const ASMR_AFFILIATE_ITEMS: AsmrAffiliateItem[] = [
  {
    id: "sleep-earbuds",
    tag: "横向き寝でも快適",
    title: "睡眠用イヤホン（寝ホン）",
    desc: "耳から飛び出しにくい超小型・柔らかいシリコン設計。雨音や温泉を聴きながらそのまま眠れます。",
    accent: "#38bdf8",
    imageUrl: "/images/pr/earbuds.jpg",
    amazonQuery: "寝ホン 睡眠用 ワイヤレスイヤホン Anker Soundcore Sleep",
  },
  {
    id: "anc-headphone",
    tag: "重低音＆没入感",
    title: "ノイズキャンセリングヘッドホン",
    desc: "周囲の生活音を遮断し、深海の重低音や氷グラスの繊細な音の粒まで立体的に楽しめます。",
    accent: "#818cf8",
    imageUrl: "/images/pr/headset.jpg",
    amazonQuery: "ノイズキャンセリング ヘッドホン ワイヤレス 高音質",
  },
  {
    id: "hot-eyemask",
    tag: "入眠サポート",
    title: "充電式ホットアイマスク・3D遮光",
    desc: "目元をじんわり温めながら光を遮断。スリープタイマーと組み合わせると深いリラックスへ。",
    accent: "#fb7185",
    imageUrl: "/images/pr/eyemask.jpg",
    amazonQuery: "ホットアイマスク 充電式 睡眠 遮光",
  },
  {
    id: "aroma-diffuser",
    tag: "香り×音で癒し",
    title: "アロマディフューザー＆快眠オイル",
    desc: "焚き火や露天風呂サウンドにヒノキ・ラベンダーの香りを重ねて、自宅が一瞬で癒し空間に。",
    accent: "#4ade80",
    imageUrl: "/images/pr/aroma.jpg",
    amazonQuery: "アロマディフューザー 水なし ネブライザー 睡眠",
  },
  {
    id: "sleep-pillow",
    tag: "快眠・うたた寝",
    title: "人間工学 低反発・快眠まくら",
    desc: "首と肩を優しく支えるフィット感。電車やドライブ音を流しながらの昼寝・夜の快眠に。",
    accent: "#22d3ee",
    imageUrl: "/images/pr/pillow.jpg",
    amazonQuery: "低反発 枕 快眠 ストレートネック 人気",
  },
  {
    id: "ambient-lamp",
    tag: "寝室ムード作り",
    title: "調光ベッドサイド間接照明ライト",
    desc: "ゆらぎのある暖色ライトで部屋の明かりを落とせば、ASMRへの没入感がさらに高まります。",
    accent: "#fb923c",
    imageUrl: "/images/pr/lamp.jpg",
    amazonQuery: "間接照明 ベッドサイド 調光 ナイトライト おしゃれ",
  },
];
