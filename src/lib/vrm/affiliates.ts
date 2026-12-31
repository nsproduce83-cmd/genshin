export type VrmPrIconKey =
  | "webcam"
  | "mic"
  | "mixer"
  | "light"
  | "deck"
  | "headset"
  | "chroma"
  | "book";

export type VrmAffiliateItem = {
  id: string;
  tag: string;
  title: string;
  desc: string;
  accent: string;
  icon: VrmPrIconKey;
  amazonQuery: string;
};

export const VRM_AFFILIATE_ITEMS: VrmAffiliateItem[] = [
  {
    id: "vrm-webcam",
    tag: "顔・腕トラッキング精度UP",
    title: "フルHD 60fps 配信用Webカメラ",
    desc: "滑らかな60fps映像でまばたき・口パク・腕連動の追従性が大幅アップ。",
    accent: "#818cf8",
    icon: "webcam",
    amazonQuery: "Webカメラ 60fps 配信 VTuber Logicool StreamCam Elgato",
  },
  {
    id: "vrm-usb-mic",
    tag: "クリアな配信ボイス",
    title: "USB コンデンサーマイク＆アームセット",
    desc: "PCに挿すだけで雑談・歌枠・ゲーム実況がワンランク上の高音質に。",
    accent: "#38bdf8",
    icon: "mic",
    amazonQuery: "USB コンデンサーマイク 配信 マイクアーム VTuber",
  },
  {
    id: "vrm-audio-if",
    tag: "VTuber配信の定番機材",
    title: "配信用オーディオミキサー（AG03等）",
    desc: "BGMミックス・リバーブ・ミュートを手元のフェーダーで直感操作。",
    accent: "#a855f7",
    icon: "mixer",
    amazonQuery: "YAMAHA AG03MK2 オーディオインターフェース 配信 ミキサー",
  },
  {
    id: "vrm-key-light",
    tag: "暗い部屋の誤認識対策に",
    title: "配信用LEDリングライト・キーライト",
    desc: "顔まわりを均一に照らすとWebカメラの表情・視線トラッキングが安定します。",
    accent: "#f59e0b",
    icon: "light",
    amazonQuery: "リングライト 卓上 配信 LED キーライト Webカメラ",
  },
  {
    id: "vrm-stream-deck",
    tag: "表情＆シーン切替を1タップ",
    title: "左手配信コントローラー（Stream Deck等）",
    desc: "表情ショートカットやOBSシーン切替を光るLCDボタンへ自在に割り当て。",
    accent: "#ec4899",
    icon: "deck",
    amazonQuery: "Elgato Stream Deck 左手デバイス 配信 コントローラー",
  },
  {
    id: "vrm-monitor-headphone",
    tag: "長時間配信でも快適",
    title: "軽量モニターヘッドホン・配信イヤホン",
    desc: "耳が痛くなりにくい軽量設計で自分の声とBGMをクリアにモニター。",
    accent: "#34d399",
    icon: "headset",
    amazonQuery: "モニターヘッドホン 配信 軽量 密閉型 SONY オーディオテクニカ",
  },
  {
    id: "vrm-green-screen",
    tag: "OBSクロマキー環境づくり",
    title: "折りたたみクロマキー背景・グリーンバック",
    desc: "椅子装着タイプや自立式で、使いたい時だけサッと広げて配信スタジオ化。",
    accent: "#22c55e",
    icon: "chroma",
    amazonQuery: "グリーンバック 折りたたみ クロマキー 背景 配信",
  },
  {
    id: "vrm-vroid-book",
    tag: "オリジナルアバター制作",
    title: "VRoid・VRMアバター制作＆OBS配信入門書",
    desc: "自分だけのVRMモデル制作や衣装改変、OBS配信のコツをわかりやすく解説。",
    accent: "#60a5fa",
    icon: "book",
    amazonQuery: "VRoid Studio VRM アバター 作り方 OBS 配信 本",
  },
];
