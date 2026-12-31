import type {
  CategoryMeta,
  ContextMeta,
  ContextType,
  TimeSlotMeta,
  TrendEntity,
} from "./types";

export const TREND_CATEGORIES: CategoryMeta[] = [
  { id: "all", label: "総合", shortLabel: "総合", accent: "#38bdf8" },
  { id: "male_idol", label: "男性アイドル", shortLabel: "男性アイドル", accent: "#60a5fa" },
  { id: "female_idol", label: "女性アイドル", shortLabel: "女性アイドル", accent: "#f472b6" },
  { id: "kpop", label: "K-POP", shortLabel: "K-POP", accent: "#c084fc" },
  { id: "vtuber", label: "VTuber", shortLabel: "VTuber", accent: "#2dd4bf" },
  { id: "actor", label: "俳優・タレント", shortLabel: "俳優・タレント", accent: "#fb923c" },
  { id: "comedy_other", label: "お笑い・その他", shortLabel: "お笑い・音楽他", accent: "#facc15" },
];

export const CONTEXT_META: Record<ContextType, ContextMeta> = {
  music: {
    id: "music",
    label: "音楽・MV",
    color: "#f472b6",
    bg: "rgba(244, 114, 182, 0.16)",
    border: "rgba(244, 114, 182, 0.45)",
  },
  tv_drama: {
    id: "tv_drama",
    label: "テレビ・ドラマ",
    color: "#38bdf8",
    bg: "rgba(56, 189, 248, 0.16)",
    border: "rgba(56, 189, 248, 0.45)",
  },
  sns_buzz: {
    id: "sns_buzz",
    label: "SNSバズ・ミーム",
    color: "#fbbf24",
    bg: "rgba(251, 191, 36, 0.16)",
    border: "rgba(251, 191, 36, 0.45)",
  },
  live_event: {
    id: "live_event",
    label: "ライブ・配信",
    color: "#a78bfa",
    bg: "rgba(167, 139, 250, 0.16)",
    border: "rgba(167, 139, 250, 0.45)",
  },
  news_collab: {
    id: "news_collab",
    label: "コラボ・話題",
    color: "#34d399",
    bg: "rgba(52, 211, 153, 0.16)",
    border: "rgba(52, 211, 153, 0.45)",
  },
};

export const TIME_SLOTS: TimeSlotMeta[] = [
  {
    id: "quarter_ago",
    label: "3ヶ月前",
    dateLabel: "",
    subtitle: "3ヶ月前のスナップショット",
  },
  {
    id: "month_ago",
    label: "1ヶ月前",
    dateLabel: "",
    subtitle: "1ヶ月前のスナップショット",
  },
  {
    id: "week_ago",
    label: "1週間前",
    dateLabel: "",
    subtitle: "1週間前のスナップショット",
  },
  {
    id: "yesterday",
    label: "昨日",
    dateLabel: "",
    subtitle: "昨日のスナップショット",
  },
  {
    id: "now",
    label: "現在 (LIVE)",
    dateLabel: "",
    subtitle: "最新スナップショット",
  },
];

function formatJstParts(date: Date): {
  year: string;
  month: string;
  day: string;
  hour: string;
  minute: string;
} {
  const parts = new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);

  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? "";

  return {
    year: get("year"),
    month: get("month"),
    day: get("day"),
    hour: get("hour"),
    minute: get("minute"),
  };
}

function formatJstDate(date: Date): string {
  const p = formatJstParts(date);
  return `${p.year}/${p.month}/${p.day}`;
}

function formatJstDateTime(date: Date): string {
  const p = formatJstParts(date);
  return `${p.year}/${p.month}/${p.day} ${p.hour}:${p.minute}`;
}

function subtractJstMonths(base: Date, months: number): string {
  const p = formatJstParts(base);
  const year = Number(p.year);
  const month = Number(p.month);
  const day = Number(p.day);
  const totalMonths = year * 12 + (month - 1) - months;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonthIndex = ((totalMonths % 12) + 12) % 12;
  const lastDay = new Date(
    Date.UTC(targetYear, targetMonthIndex + 1, 0)
  ).getUTCDate();
  const clampedDay = Math.min(day, lastDay);
  return `${targetYear}/${String(targetMonthIndex + 1).padStart(2, "0")}/${String(
    clampedDay
  ).padStart(2, "0")}`;
}

export function buildTimeSlots(
  baseInput?: string | Date | null
): TimeSlotMeta[] {
  if (!baseInput) return TIME_SLOTS;
  const base = baseInput instanceof Date ? baseInput : new Date(baseInput);
  if (Number.isNaN(base.getTime())) return TIME_SLOTS;

  const dayMs = 24 * 60 * 60 * 1000;
  const yesterday = new Date(base.getTime() - dayMs);
  const weekAgo = new Date(base.getTime() - 7 * dayMs);

  const dateMap: Record<TimeSlotMeta["id"], string> = {
    quarter_ago: subtractJstMonths(base, 3),
    month_ago: subtractJstMonths(base, 1),
    week_ago: formatJstDate(weekAgo),
    yesterday: formatJstDate(yesterday),
    now: formatJstDateTime(base),
  };

  return TIME_SLOTS.map((slot) => ({
    ...slot,
    dateLabel: dateMap[slot.id],
  }));
}

export const TREND_ENTITIES: TrendEntity[] = [
  {
    id: "snow-man",
    name: "Snow Man",
    kana: "すのーまん",
    monogram: "SM",
    aliases: ["スノ", "すの", "スノーマン", "目黒蓮", "ラウール", "佐久間大介"],
    category: "male_idol",
    tagline: "年末特番・5大ドームツアー完走でSNSとYouTubeが同時沸騰",
    gradient: ["#3b82f6", "#6366f1"],
    snapshots: {
      now: {
        score: 96,
        delta: 24,
        primaryContext: "live_event",
        hotSummary: "大晦日生配信のセトリ匂わせ＆ドーム公演ダイジェスト公開で急上昇1位",
        platformMetrics: { xSns: 98, youtube: 94, search: 89, news: 82 },
        relatedKeywords: [
          { keyword: "大晦日生配信", weight: 98, contextType: "live_event", note: "カウントダウン企画のタイムテーブル解禁で実況待機勢が急増" },
          { keyword: "ドームダイジェスト", weight: 90, contextType: "music", note: "YouTube急上昇音楽チャートで公開3時間100万再生突破" },
          { keyword: "衣装チェンジ", weight: 81, contextType: "sns_buzz", note: "メンバーカラーの冬仕様ジャケットがSNSで話題" },
          { keyword: "それスノSP", weight: 76, contextType: "tv_drama", note: "年末3時間スペシャルのダンス対決予告が拡散" },
          { keyword: "全員ビジュ最強", weight: 69, contextType: "sns_buzz", note: "特番オフショット投稿が10万いいね超え" },
          { keyword: "新曲ティザー", weight: 62, contextType: "music", note: "ラスト10秒の未発表イントロ考察が加熱" },
        ],
      },
      yesterday: {
        score: 84,
        delta: 11,
        primaryContext: "tv_drama",
        hotSummary: "大型音楽特番のメドレー演出＆コラボステージがXトレンド独占",
        platformMetrics: { xSns: 92, youtube: 79, search: 80, news: 74 },
        relatedKeywords: [
          { keyword: "音楽特番メドレー", weight: 93, contextType: "tv_drama", note: "生歌＆アクロバット演出に称賛集中" },
          { keyword: "コラボステージ", weight: 82, contextType: "news_collab", note: "他グループとのシャッフル企画が話題" },
          { keyword: "リハ動画", weight: 71, contextType: "sns_buzz", note: "舞台裏ショート動画が急伸" },
          { keyword: "大晦日予告", weight: 65, contextType: "live_event", note: "生配信の詳細告知がスタート" },
        ],
      },
      week_ago: {
        score: 79,
        delta: 8,
        primaryContext: "music",
        hotSummary: "クリスマス限定ダンスプラクティス動画の公開で再生数が急伸",
        platformMetrics: { xSns: 84, youtube: 88, search: 71, news: 64 },
        relatedKeywords: [
          { keyword: "サンタコスダンプラ", weight: 92, contextType: "music", note: "恒例のクリスマス企画動画が急上昇入り" },
          { keyword: "プレゼント交換", weight: 78, contextType: "sns_buzz", note: "YouTube企画のやり取りが切り抜き拡散" },
          { keyword: "ツアーグッズ再販", weight: 66, contextType: "live_event", note: "オンライン再販開始で検索増" },
        ],
      },
      month_ago: {
        score: 88,
        delta: 19,
        primaryContext: "live_event",
        hotSummary: "東京ドーム公演初日レポ＆ダブルアンコール演出が話題沸騰",
        platformMetrics: { xSns: 95, youtube: 76, search: 86, news: 81 },
        relatedKeywords: [
          { keyword: "東京ドーム初日", weight: 96, contextType: "live_event", note: "参戦レポとセトリ速報がタイムラインを席巻" },
          { keyword: "トロッコ神席", weight: 80, contextType: "sns_buzz", note: "ファンサ報告が大量投稿" },
          { keyword: "新アルバムミリオン", weight: 77, contextType: "news_collab", note: "累計売上達成のニュース記事が拡散" },
        ],
      },
      quarter_ago: {
        score: 72,
        delta: 5,
        primaryContext: "tv_drama",
        hotSummary: "秋ドラマ主演発表と主題歌タイアップ解禁で検索トレンド上昇",
        platformMetrics: { xSns: 78, youtube: 65, search: 81, news: 84 },
        relatedKeywords: [
          { keyword: "秋ドラマ主演", weight: 88, contextType: "tv_drama", note: "キャスト解禁と同時にトレンド入り" },
          { keyword: "主題歌解禁", weight: 79, contextType: "music", note: "予告映像でサビ初公開" },
          { keyword: "番宣バラエティ", weight: 62, contextType: "tv_drama", note: "特番ゲスト出演のまとめが人気" },
        ],
      },
    },
    timeline: [
      { dateLabel: "09/28", score: 72, pinnedKeyword: "秋ドラマ主演＆主題歌解禁", pinnedContext: "tv_drama", summary: "キャスト解禁で検索とニュースが急上昇" },
      { dateLabel: "10/19", score: 68 },
      { dateLabel: "11/09", score: 81, pinnedKeyword: "新アルバム発売", pinnedContext: "music", summary: "フラゲ日からSNSとMV再生が同時増加" },
      { dateLabel: "11/28", score: 88, pinnedKeyword: "東京ドーム公演開幕", pinnedContext: "live_event", summary: "ライブレポとセトリ考察でX熱量がピーク付近へ" },
      { dateLabel: "12/14", score: 75 },
      { dateLabel: "12/21", score: 79, pinnedKeyword: "クリスマスダンプラ公開", pinnedContext: "music", summary: "YouTube急上昇入り" },
      { dateLabel: "12/27", score: 84 },
      { dateLabel: "12/28", score: 96, pinnedKeyword: "大晦日生配信＆ドーム映像", pinnedContext: "live_event", summary: "年末最大の盛り上がりへ突入" },
    ],
  },
  {
    id: "hoshimachi-suisei",
    name: "星街すいせい",
    kana: "ほしまちすいせい",
    monogram: "HS",
    aliases: ["すいちゃん", "ホロライブ", "すいせい", "ビビデバ", "hololive"],
    category: "vtuber",
    tagline: "武道館ライブ追加情報と新曲MVのショートダンス拡散で二軸ヒット",
    gradient: ["#0ea5e9", "#6366f1"],
    snapshots: {
      now: {
        score: 93,
        delta: 31,
        primaryContext: "music",
        hotSummary: "新曲MVのアニメ作画＆年末歌枠リレー出演発表でYouTube熱量が爆発",
        platformMetrics: { xSns: 91, youtube: 99, search: 84, news: 72 },
        relatedKeywords: [
          { keyword: "新曲MVプレミア", weight: 97, contextType: "music", note: "同接12万人超えのプレミア公開＆高密度アニメMVが絶賛" },
          { keyword: "武道館チケット", weight: 89, contextType: "live_event", note: "見切れ席・配信チケットの詳細発表で検索急増" },
          { keyword: "歌枠リレー", weight: 82, contextType: "live_event", note: "ホロライブ年末カウントダウン企画のトリ予想が過熱" },
          { keyword: "ダンスチャレンジ", weight: 78, contextType: "sns_buzz", note: "サビ振付がTikTok・YouTube Shortsでミーム化" },
          { keyword: "THE FIRST TAKE考察", weight: 64, contextType: "music", note: "過去出演回の再視聴も連動して増加" },
        ],
      },
      yesterday: {
        score: 76,
        delta: 14,
        primaryContext: "live_event",
        hotSummary: "告知配信でのシルエット公開＆ゲスト匂わせでファンダム考察が加熱",
        platformMetrics: { xSns: 82, youtube: 86, search: 68, news: 58 },
        relatedKeywords: [
          { keyword: "重大告知配信", weight: 90, contextType: "live_event", note: "サムネのシルエットから新衣装＆新曲を予想する声" },
          { keyword: "年末カウントダウン", weight: 75, contextType: "live_event", note: "出演タイムテーブルへの期待" },
          { keyword: "切り抜き急増", weight: 69, contextType: "sns_buzz", note: "雑談トークの迷言が切り抜きで拡散" },
        ],
      },
      week_ago: {
        score: 71,
        delta: 4,
        primaryContext: "news_collab",
        hotSummary: "大手飲料ブランドとのコラボCM＆限定パッケージ展開でライト層にも波及",
        platformMetrics: { xSns: 76, youtube: 74, search: 78, news: 77 },
        relatedKeywords: [
          { keyword: "コラボCM放送", weight: 87, contextType: "news_collab", note: "地上波CMで楽曲が流れ一般層からの検索増" },
          { keyword: "コンビニ巡回", weight: 74, contextType: "sns_buzz", note: "限定クリアファイル獲得報告が相次ぐ" },
          { keyword: "新衣装モデル", weight: 66, contextType: "live_event", note: "冬コーデの3Dモデル公開" },
        ],
      },
      month_ago: {
        score: 85,
        delta: 22,
        primaryContext: "live_event",
        hotSummary: "アリーナツアーファイナル公演のアンコールMCが感動を呼び大拡散",
        platformMetrics: { xSns: 90, youtube: 89, search: 79, news: 71 },
        relatedKeywords: [
          { keyword: "アリーナツアー千秋楽", weight: 95, contextType: "live_event", note: "ラストMCの文字起こしと感想が拡散" },
          { keyword: "サプライズ新曲", weight: 88, contextType: "music", note: "アンコール初披露のロックナンバーが話題" },
          { keyword: "ペンライトの海", weight: 72, contextType: "sns_buzz", note: "公式ライブ写真がバズ" },
        ],
      },
      quarter_ago: {
        score: 69,
        delta: -3,
        primaryContext: "music",
        hotSummary: "音楽フェス出演レポとバンド編成アレンジが高評価",
        platformMetrics: { xSns: 72, youtube: 77, search: 65, news: 60 },
        relatedKeywords: [
          { keyword: "秋フェス出演", weight: 84, contextType: "live_event", note: "生バンド演奏での歌唱力がロックファンにも刺さる" },
          { keyword: "カバー動画投稿", weight: 75, contextType: "music", note: "名曲カバーが急上昇ランクイン" },
        ],
      },
    },
    timeline: [
      { dateLabel: "09/28", score: 69, pinnedKeyword: "秋フェス生バンド出演", pinnedContext: "live_event", summary: "音楽ファン層からの言及が増加" },
      { dateLabel: "10/19", score: 74 },
      { dateLabel: "11/09", score: 78 },
      { dateLabel: "11/28", score: 85, pinnedKeyword: "アリーナツアー千秋楽", pinnedContext: "live_event", summary: "アンコール新曲初披露で急騰" },
      { dateLabel: "12/14", score: 70 },
      { dateLabel: "12/21", score: 71, pinnedKeyword: "地上波コラボCM", pinnedContext: "news_collab", summary: "一般検索スコアが上昇" },
      { dateLabel: "12/27", score: 76 },
      { dateLabel: "12/28", score: 93, pinnedKeyword: "新曲MVプレミア公開", pinnedContext: "music", summary: "同接12万人超えで年末ピーク" },
    ],
  },
  {
    id: "mrs-green-apple",
    name: "Mrs. GREEN APPLE",
    kana: "みせすぐりーんあっぷる",
    monogram: "MG",
    aliases: ["ミセス", "みせす", "大森元貴", "ライラック", "ケセラセラ"],
    category: "comedy_other",
    tagline: "レコード大賞＆紅白リハーサル報道で全世代の検索とニュースが急伸",
    gradient: ["#10b981", "#059669"],
    snapshots: {
      now: {
        score: 91,
        delta: 18,
        primaryContext: "tv_drama",
        hotSummary: "紅白リハ囲み取材＆レコ大連覇予想でニュース・検索ともにトップクラス",
        platformMetrics: { xSns: 88, youtube: 92, search: 96, news: 95 },
        relatedKeywords: [
          { keyword: "紅白リハーサル", weight: 95, contextType: "tv_drama", note: "音合わせ映像と特別アレンジへの期待がニュース化" },
          { keyword: "レコード大賞", weight: 92, contextType: "news_collab", note: "連覇なるかの予想記事がトレンド上位" },
          { keyword: "大森元貴アレンジ", weight: 84, contextType: "music", note: "フェイク・転調アレンジの凄さが話題" },
          { keyword: "ストリーミング累計", weight: 77, contextType: "music", note: "年間チャート席巻の総括記事が拡散" },
          { keyword: "衣装テーマ", weight: 68, contextType: "sns_buzz", note: "華やかな衣装デザインに注目" },
        ],
      },
      yesterday: {
        score: 86,
        delta: 9,
        primaryContext: "music",
        hotSummary: "大型音楽特番でのフルサイズ生歌唱が絶賛されYouTube急上昇",
        platformMetrics: { xSns: 85, youtube: 91, search: 86, news: 82 },
        relatedKeywords: [
          { keyword: "フルサイズ生歌唱", weight: 93, contextType: "music", note: "高音ロングトーンにSNSで驚きの声" },
          { keyword: "年間チャート1位", weight: 81, contextType: "news_collab", note: "各サブスク年間ランキング総なめ" },
          { keyword: "カラオケ定番", weight: 70, contextType: "sns_buzz", note: "忘年会シーズンの歌唱報告が増加" },
        ],
      },
      week_ago: {
        score: 82,
        delta: 6,
        primaryContext: "music",
        hotSummary: "ライブ映画の応援上映レポと主題歌MVがロングヒット継続",
        platformMetrics: { xSns: 79, youtube: 86, search: 83, news: 78 },
        relatedKeywords: [
          { keyword: "ライブ映画興収", weight: 88, contextType: "live_event", note: "動員記録更新でニュース化" },
          { keyword: "応援上映レポ", weight: 74, contextType: "sns_buzz", note: "劇場の一体感がSNSで拡散" },
        ],
      },
      month_ago: {
        score: 89,
        delta: 16,
        primaryContext: "news_collab",
        hotSummary: "紅白出場＆大型タイアップ連続解禁で話題が途切れず",
        platformMetrics: { xSns: 86, youtube: 85, search: 92, news: 93 },
        relatedKeywords: [
          { keyword: "紅白曲目予想", weight: 91, contextType: "tv_drama", note: "複数ヒット曲から何を歌うか議論白熱" },
          { keyword: "冬CMタイアップ", weight: 85, contextType: "news_collab", note: "書き下ろし新曲がCMで初オンエア" },
        ],
      },
      quarter_ago: {
        score: 80,
        delta: 4,
        primaryContext: "live_event",
        hotSummary: "定期公演シリーズのチケット当落＆グッズ発表で盛り上がり",
        platformMetrics: { xSns: 81, youtube: 82, search: 79, news: 73 },
        relatedKeywords: [
          { keyword: "定期公演当落", weight: 86, contextType: "live_event", note: "倍率の高さがXでトレンド入り" },
          { keyword: "秋アニメOP", weight: 79, contextType: "music", note: "アニメファン層からの評価も急上昇" },
        ],
      },
    },
    timeline: [
      { dateLabel: "09/28", score: 80, pinnedKeyword: "定期公演当落＆アニメOP", pinnedContext: "live_event", summary: "安定した高水準を維持" },
      { dateLabel: "10/19", score: 78 },
      { dateLabel: "11/09", score: 84 },
      { dateLabel: "11/28", score: 89, pinnedKeyword: "紅白出場＆冬CM新曲", pinnedContext: "news_collab", summary: "ニュース・検索スコアが急上昇" },
      { dateLabel: "12/14", score: 81 },
      { dateLabel: "12/21", score: 82 },
      { dateLabel: "12/27", score: 86 },
      { dateLabel: "12/28", score: 91, pinnedKeyword: "紅白リハ＆レコ大直前", pinnedContext: "tv_drama", summary: "全媒体で高スコアを記録" },
    ],
  },
  {
    id: "le-sserafim",
    name: "LE SSERAFIM",
    kana: "るせらふぃむ",
    monogram: "LS",
    aliases: ["ルセラ", "るせら", "サクラ", "宮脇咲良", "チェウォン", "カズハ"],
    category: "kpop",
    tagline: "日本シングル特別パフォーマンスとSNSショート動画でグローバル拡散",
    gradient: ["#a855f7", "#ec4899"],
    snapshots: {
      now: {
        score: 88,
        delta: 21,
        primaryContext: "sns_buzz",
        hotSummary: "年末歌謡祭のイントロダンスブレイク切り抜きが日韓SNSで大バズ",
        platformMetrics: { xSns: 93, youtube: 90, search: 82, news: 75 },
        relatedKeywords: [
          { keyword: "ダンスブレイク", weight: 95, contextType: "sns_buzz", note: "15秒の超高難度フォーメーション切り抜きが拡散" },
          { keyword: "紅白ステージ演出", weight: 87, contextType: "tv_drama", note: "特別衣装とカメラワークに注目が集まる" },
          { keyword: "チェウォン新ヘア", weight: 83, contextType: "sns_buzz", note: "ボブアレンジのビジュアルがトレンド入り" },
          { keyword: "日本シングル", weight: 76, contextType: "music", note: "日本語Ver.のMV再生数が再加速" },
          { keyword: "コラボチャレンジ", weight: 70, contextType: "news_collab", note: "他K-POPグループとのTikTok共演が人気" },
        ],
      },
      yesterday: {
        score: 79,
        delta: 12,
        primaryContext: "music",
        hotSummary: "韓国年末歌謡祭のチッケム公開でYouTube再生が急増",
        platformMetrics: { xSns: 84, youtube: 88, search: 74, news: 66 },
        relatedKeywords: [
          { keyword: "歌謡祭チッケム", weight: 91, contextType: "music", note: "メンバー別カメラ映像が急上昇入り" },
          { keyword: "レッドカーペット", weight: 78, contextType: "sns_buzz", note: "モノトーン衣装の集合写真が拡散" },
        ],
      },
      week_ago: {
        score: 74,
        delta: 5,
        primaryContext: "music",
        hotSummary: "日本発売イベント＆ポップアップストアの盛況レポが拡散",
        platformMetrics: { xSns: 79, youtube: 76, search: 72, news: 68 },
        relatedKeywords: [
          { keyword: "渋谷ポップアップ", weight: 85, contextType: "live_event", note: "フォトスポットと限定グッズのレポ多数" },
          { keyword: "日本語MC", weight: 73, contextType: "sns_buzz", note: "トークの掛け合いが可愛いと話題" },
        ],
      },
      month_ago: {
        score: 83,
        delta: 14,
        primaryContext: "music",
        hotSummary: "ミニアルバム収録曲の英語Ver.が海外チャートで再浮上",
        platformMetrics: { xSns: 86, youtube: 89, search: 78, news: 74 },
        relatedKeywords: [
          { keyword: "グローバルチャート", weight: 89, contextType: "music", note: "海外フェス効果でストリーミング伸長" },
          { keyword: "年末授賞式", weight: 80, contextType: "live_event", note: "パフォーマンス賞受賞がニュースに" },
        ],
      },
      quarter_ago: {
        score: 77,
        delta: 9,
        primaryContext: "sns_buzz",
        hotSummary: "カムバック曲のサビ振付がショート動画で流行",
        platformMetrics: { xSns: 85, youtube: 83, search: 70, news: 64 },
        relatedKeywords: [
          { keyword: "カムバ初動", weight: 88, contextType: "music", note: "音楽番組1位公約アンコールが話題" },
          { keyword: "チャレンジ動画", weight: 82, contextType: "sns_buzz", note: "一般クリエイターの投稿が急増" },
        ],
      },
    },
    timeline: [
      { dateLabel: "09/28", score: 77, pinnedKeyword: "カムバ＆チャレンジ流行", pinnedContext: "sns_buzz", summary: "ショート動画経由で急拡大" },
      { dateLabel: "10/19", score: 73 },
      { dateLabel: "11/09", score: 79 },
      { dateLabel: "11/28", score: 83, pinnedKeyword: "授賞式パフォーマンス賞", pinnedContext: "live_event", summary: "グローバル話題度アップ" },
      { dateLabel: "12/14", score: 71 },
      { dateLabel: "12/21", score: 74 },
      { dateLabel: "12/27", score: 79 },
      { dateLabel: "12/28", score: 88, pinnedKeyword: "ダンスブレイク切り抜きバズ", pinnedContext: "sns_buzz", summary: "日韓SNSで同時トレンド入り" },
    ],
  },
  {
    id: "fruits-zipper",
    name: "FRUITS ZIPPER",
    kana: "ふるーつじっぱー",
    monogram: "FZ",
    aliases: ["ふるっぱー", "フルッパー", "わたかわ", "NEW KAWAII", "松本かれん", "櫻井優衣"],
    category: "female_idol",
    tagline: "SNSバズ曲の年末特番ラッシュとZ世代ファンダムの熱量で急上昇",
    gradient: ["#ec4899", "#f43f5e"],
    snapshots: {
      now: {
        score: 85,
        delta: 27,
        primaryContext: "sns_buzz",
        hotSummary: "年末特番の" + "「わたしの一番かわいいところ」" + "特別コラボがTikTok・Xで急拡散",
        platformMetrics: { xSns: 91, youtube: 84, search: 80, news: 74 },
        relatedKeywords: [
          { keyword: "特番コラボ歌唱", weight: 94, contextType: "tv_drama", note: "異業種ゲストとの可愛い振付コラボが話題" },
          { keyword: "NEW KAWAII衣装", weight: 86, contextType: "sns_buzz", note: "キラキラの新規パール衣装がSNSで絶賛" },
          { keyword: "コール動画", weight: 79, contextType: "live_event", note: "年末ライブのコール予習動画が再生増" },
          { keyword: "推しカメラ", weight: 73, contextType: "music", note: "メンバー別ショート動画が連鎖バズ" },
        ],
      },
      yesterday: {
        score: 73,
        delta: 10,
        primaryContext: "music",
        hotSummary: "新曲MVのティザー公開とメンバーの衣装解説配信が好評",
        platformMetrics: { xSns: 79, youtube: 78, search: 67, news: 59 },
        relatedKeywords: [
          { keyword: "新曲ティザー", weight: 86, contextType: "music", note: "ポップなサビ音源に期待の声" },
          { keyword: "生配信裏話", weight: 72, contextType: "live_event", note: "撮影エピソードがファン間で話題" },
        ],
      },
      week_ago: {
        score: 76,
        delta: 14,
        primaryContext: "live_event",
        hotSummary: "クリスマス単独ライブのサンタ衣装写真が大拡散",
        platformMetrics: { xSns: 85, youtube: 73, search: 70, news: 64 },
        relatedKeywords: [
          { keyword: "クリスマス単独", weight: 90, contextType: "live_event", note: "撮影可能タイムのファンカムが大量投稿" },
          { keyword: "サンタ衣装", weight: 84, contextType: "sns_buzz", note: "メンバー別ビジュアルがバズ" },
        ],
      },
      month_ago: {
        score: 70,
        delta: 3,
        primaryContext: "news_collab",
        hotSummary: "コスメブランドアンバサダー就任で女性ファン層の検索増加",
        platformMetrics: { xSns: 74, youtube: 68, search: 76, news: 71 },
        relatedKeywords: [
          { keyword: "コスメコラボ", weight: 85, contextType: "news_collab", note: "使用アイテムまとめがSNSで保存数増" },
          { keyword: "全国ツアー追加", weight: 73, contextType: "live_event", note: "ホール公演追加発表" },
        ],
      },
      quarter_ago: {
        score: 66,
        delta: 6,
        primaryContext: "sns_buzz",
        hotSummary: "学園祭ツアー出演レポと楽曲のTikTokリバイバル",
        platformMetrics: { xSns: 75, youtube: 67, search: 61, news: 52 },
        relatedKeywords: [
          { keyword: "学祭ライブ", weight: 82, contextType: "live_event", note: "学生層の参戦レポが拡散" },
          { keyword: "振付レクチャー", weight: 71, contextType: "sns_buzz", note: "文化祭ダンス動画のBGMとして人気" },
        ],
      },
    },
    timeline: [
      { dateLabel: "09/28", score: 66, pinnedKeyword: "学園祭ツアー盛況", pinnedContext: "live_event", summary: "学生層への浸透が進む" },
      { dateLabel: "10/19", score: 68 },
      { dateLabel: "11/09", score: 72 },
      { dateLabel: "11/28", score: 70, pinnedKeyword: "コスメコラボ就任", pinnedContext: "news_collab", summary: "女性ファン層の検索が増加" },
      { dateLabel: "12/14", score: 71 },
      { dateLabel: "12/21", score: 76, pinnedKeyword: "クリスマス単独撮影可能曲", pinnedContext: "sns_buzz", summary: "ファンカム動画がXで大量拡散" },
      { dateLabel: "12/27", score: 73 },
      { dateLabel: "12/28", score: 85, pinnedKeyword: "年末特番コラボ歌唱", pinnedContext: "tv_drama", summary: "お茶の間への露出で一気に急伸" },
    ],
  },
  {
    id: "kuzuha",
    name: "葛葉",
    kana: "くずは",
    monogram: "KZ",
    aliases: ["くずは", "にじさんじ", "ChroNoiR", "クロノワ", "サーニャ"],
    category: "vtuber",
    tagline: "年末大型ゲーム大会の主催＆名場面切り抜きでXとYouTubeが同時過熱",
    gradient: ["#ef4444", "#7c3aed"],
    snapshots: {
      now: {
        score: 86,
        delta: 29,
        primaryContext: "live_event",
        hotSummary: "年末カスタム大会の本番配信で同接15万人突破、名実況がトレンド席巻",
        platformMetrics: { xSns: 94, youtube: 97, search: 74, news: 56 },
        relatedKeywords: [
          { keyword: "年末カスタム本番", weight: 98, contextType: "live_event", note: "豪華ストリーマー集結の決勝マッチが白熱" },
          { keyword: "クラッチ神プレイ", weight: 89, contextType: "sns_buzz", note: "最終ラウンドの逆転劇が即切り抜き化" },
          { keyword: "ChroNoiR年末特番", weight: 80, contextType: "live_event", note: "叶との年末企画予告も同時トレンド" },
          { keyword: "プロレス掛け合い", weight: 74, contextType: "sns_buzz", note: "チームメンバーとのボイスチャットが爆笑を呼ぶ" },
        ],
      },
      yesterday: {
        score: 81,
        delta: 18,
        primaryContext: "live_event",
        hotSummary: "大会前夜スクリム配信が深夜まで白熱し、切り抜き動画が急上昇",
        platformMetrics: { xSns: 88, youtube: 91, search: 69, news: 48 },
        relatedKeywords: [
          { keyword: "前夜スクリム", weight: 92, contextType: "live_event", note: "練習試合でのドラマチックな展開が話題" },
          { keyword: "コーチング回", weight: 77, contextType: "sns_buzz", note: "プロ選手からの指導シーンが人気" },
        ],
      },
      week_ago: {
        score: 72,
        delta: 5,
        primaryContext: "news_collab",
        hotSummary: "大会チーム分け発表ドラフト配信が大盛り上がり",
        platformMetrics: { xSns: 82, youtube: 83, search: 62, news: 46 },
        relatedKeywords: [
          { keyword: "ドラフト会議", weight: 89, contextType: "live_event", note: "予想外のチーム編成にSNSが沸く" },
          { keyword: "新グッズ受注", weight: 71, contextType: "news_collab", note: "冬ビジュアルグッズの予約開始" },
        ],
      },
      month_ago: {
        score: 78,
        delta: 12,
        primaryContext: "music",
        hotSummary: "ユニット新曲MVと3Dライブ発表でファンダム熱量上昇",
        platformMetrics: { xSns: 86, youtube: 87, search: 70, news: 58 },
        relatedKeywords: [
          { keyword: "ChroNoiR新曲", weight: 91, contextType: "music", note: "ダークファンタジー調のMVが高評価" },
          { keyword: "誕生祭振り返り", weight: 76, contextType: "live_event", note: "3D記念ライブのアーカイブ再生が伸長" },
        ],
      },
      quarter_ago: {
        score: 68,
        delta: -2,
        primaryContext: "live_event",
        hotSummary: "大型コラボサーバー企画でのロールプレイが連日話題",
        platformMetrics: { xSns: 79, youtube: 81, search: 58, news: 44 },
        relatedKeywords: [
          { keyword: "コラボ鯖RP", weight: 87, contextType: "live_event", note: "深夜のドラマ展開が切り抜きで人気" },
          { keyword: "名言まとめ", weight: 72, contextType: "sns_buzz", note: "ファンメイドまとめ動画が急伸" },
        ],
      },
    },
    timeline: [
      { dateLabel: "09/28", score: 68, pinnedKeyword: "大型コラボ鯖RP", pinnedContext: "live_event", summary: "深夜帯の切り抜き再生が安定" },
      { dateLabel: "10/19", score: 71 },
      { dateLabel: "11/09", score: 83, pinnedKeyword: "誕生祭3Dライブ", pinnedContext: "live_event", summary: "記念配信で同接急増" },
      { dateLabel: "11/28", score: 78, pinnedKeyword: "ユニット新曲MV", pinnedContext: "music", summary: "音楽方面でも急上昇入り" },
      { dateLabel: "12/14", score: 69 },
      { dateLabel: "12/21", score: 72, pinnedKeyword: "大会ドラフト発表", pinnedContext: "live_event", summary: "チーム編成発表で盛り上がり開始" },
      { dateLabel: "12/27", score: 81 },
      { dateLabel: "12/28", score: 86, pinnedKeyword: "年末カスタム本番", pinnedContext: "live_event", summary: "同接15万人超えの名勝負" },
    ],
  },
  {
    id: "yoshizawa-ryo",
    name: "吉沢亮",
    kana: "よしざわりょう",
    monogram: "YR",
    aliases: ["お亮", "よしざわ", "国宝", "キングダム"],
    category: "actor",
    tagline: "主演映画の特報解禁と年末バラエティ出演で検索・ニュースが急上昇",
    gradient: ["#f97316", "#ea580c"],
    snapshots: {
      now: {
        score: 82,
        delta: 22,
        primaryContext: "tv_drama",
        hotSummary: "大型主演映画の本予告映像＆年末トーク番組での天然エピソードが同時バズ",
        platformMetrics: { xSns: 83, youtube: 75, search: 91, news: 90 },
        relatedKeywords: [
          { keyword: "主演映画本予告", weight: 94, contextType: "tv_drama", note: "圧巻の演技カットに映画ファンから絶賛の声" },
          { keyword: "年末トーク番組", weight: 85, contextType: "tv_drama", note: "共演者との軽妙な掛け合いがSNSで話題" },
          { keyword: "完成披露試写会", weight: 76, contextType: "news_collab", note: "登壇コメント記事がYahoo・Xで拡散" },
          { keyword: "横顔美しすぎ", weight: 71, contextType: "sns_buzz", note: "予告編のワンカット画像が話題" },
        ],
      },
      yesterday: {
        score: 69,
        delta: 7,
        primaryContext: "news_collab",
        hotSummary: "映画雑誌の表紙ビジュアル解禁＆インタビュー抜粋が話題",
        platformMetrics: { xSns: 72, youtube: 58, search: 77, news: 79 },
        relatedKeywords: [
          { keyword: "雑誌表紙解禁", weight: 83, contextType: "news_collab", note: "予約ランキング急上昇" },
          { keyword: "役作りインタビュー", weight: 74, contextType: "tv_drama", note: "ストイックな稽古エピソードに注目" },
        ],
      },
      week_ago: {
        score: 65,
        delta: 2,
        primaryContext: "tv_drama",
        hotSummary: "過去主演作の年末一挙放送で再評価ツイートが増加",
        platformMetrics: { xSns: 69, youtube: 54, search: 74, news: 68 },
        relatedKeywords: [
          { keyword: "年末一挙放送", weight: 80, contextType: "tv_drama", note: "名シーンの実況ポストが盛り上がる" },
          { keyword: "CM新バージョン", weight: 66, contextType: "news_collab", note: "冬限定CMが放送開始" },
        ],
      },
      month_ago: {
        score: 74,
        delta: 11,
        primaryContext: "news_collab",
        hotSummary: "映画賞ノミネート発表でニュース露出が急増",
        platformMetrics: { xSns: 75, youtube: 60, search: 82, news: 88 },
        relatedKeywords: [
          { keyword: "映画賞ノミネート", weight: 90, contextType: "news_collab", note: "主演男優賞候補として大きく報道" },
          { keyword: "監督コメント", weight: 72, contextType: "tv_drama", note: "撮影現場の秘話が記事化" },
        ],
      },
      quarter_ago: {
        score: 62,
        delta: -4,
        primaryContext: "tv_drama",
        hotSummary: "クランクアップ報告とティザービジュアル公開",
        platformMetrics: { xSns: 66, youtube: 52, search: 70, news: 73 },
        relatedKeywords: [
          { keyword: "クランクアップ", weight: 81, contextType: "tv_drama", note: "約半年間の撮影終了コメント" },
          { keyword: "ティザー公開", weight: 74, contextType: "news_collab", note: "初解禁カットが話題" },
        ],
      },
    },
    timeline: [
      { dateLabel: "09/28", score: 62, pinnedKeyword: "映画クランクアップ", pinnedContext: "tv_drama", summary: "ティザービジュアル初公開" },
      { dateLabel: "10/19", score: 64 },
      { dateLabel: "11/09", score: 69 },
      { dateLabel: "11/28", score: 74, pinnedKeyword: "映画賞ノミネート", pinnedContext: "news_collab", summary: "ニュース媒体を中心に急伸" },
      { dateLabel: "12/14", score: 66 },
      { dateLabel: "12/21", score: 65 },
      { dateLabel: "12/27", score: 69 },
      { dateLabel: "12/28", score: 82, pinnedKeyword: "主演映画本予告＆年末特番", pinnedContext: "tv_drama", summary: "検索・ニュースとも高水準へ" },
    ],
  },
  {
    id: "timelesz",
    name: "timelesz",
    kana: "たいむれす",
    monogram: "TL",
    aliases: ["タイムレス", "タイプロ", "菊池風磨", "佐藤勝利", "松島聡"],
    category: "male_idol",
    tagline: "オーディション企画の最新回配信ごとにX実況が毎回トレンド入り",
    gradient: ["#2563eb", "#06b6d4"],
    snapshots: {
      now: {
        score: 84,
        delta: 19,
        primaryContext: "tv_drama",
        hotSummary: "オーディション最新エピソードの審査結果＆名言がSNS実況で大反響",
        platformMetrics: { xSns: 95, youtube: 79, search: 86, news: 77 },
        relatedKeywords: [
          { keyword: "タイプロ最新回", weight: 97, contextType: "tv_drama", note: "配信直後から感想と考察ポストが急増" },
          { keyword: "チーム課題曲", weight: 87, contextType: "music", note: "パフォーマンスの成長物語に涙する声" },
          { keyword: "菊池風磨の言葉", weight: 81, contextType: "sns_buzz", note: "候補生への熱いフィードバックが共感を呼ぶ" },
          { keyword: "ビハインド映像", weight: 74, contextType: "live_event", note: "YouTube公式の練習密着が急上昇" },
        ],
      },
      yesterday: {
        score: 89,
        delta: 26,
        primaryContext: "sns_buzz",
        hotSummary: "最新回配信当日のリアタイ実況でXトレンド上位を複数ワードが占有",
        platformMetrics: { xSns: 98, youtube: 82, search: 90, news: 80 },
        relatedKeywords: [
          { keyword: "リアタイ実況", weight: 96, contextType: "sns_buzz", note: "配信開始10分でトレンド1位獲得" },
          { keyword: "通過メンバー予想", weight: 85, contextType: "tv_drama", note: "次審査の組み合わせ議論が白熱" },
        ],
      },
      week_ago: {
        score: 77,
        delta: 8,
        primaryContext: "tv_drama",
        hotSummary: "次回予告の緊張感あるカットが話題になり期待値上昇",
        platformMetrics: { xSns: 86, youtube: 74, search: 79, news: 68 },
        relatedKeywords: [
          { keyword: "次回予告考察", weight: 88, contextType: "tv_drama", note: "課題曲の割り振りを巡りファンが考察" },
          { keyword: "候補生プロフィール", weight: 75, contextType: "sns_buzz", note: "注目候補生の検索が急増" },
        ],
      },
      month_ago: {
        score: 81,
        delta: 15,
        primaryContext: "sns_buzz",
        hotSummary: "合宿審査スタートで切り抜き名言がバズりライト層も視聴開始",
        platformMetrics: { xSns: 90, youtube: 76, search: 84, news: 74 },
        relatedKeywords: [
          { keyword: "合宿審査開始", weight: 92, contextType: "tv_drama", note: "ドキュメンタリー性の高さが口コミで拡散" },
          { keyword: "名言構文", weight: 83, contextType: "sns_buzz", note: "SNSミームとして一般層にも波及" },
        ],
      },
      quarter_ago: {
        score: 70,
        delta: 12,
        primaryContext: "news_collab",
        hotSummary: "オーディション番組配信開始＆初回反響で注目度急上昇",
        platformMetrics: { xSns: 81, youtube: 68, search: 77, news: 75 },
        relatedKeywords: [
          { keyword: "初回配信スタート", weight: 89, contextType: "tv_drama", note: "新体制への本気度が伝わり好意的な反響" },
          { keyword: "3人の覚悟", weight: 74, contextType: "news_collab", note: "インタビュー記事が広く読まれる" },
        ],
      },
    },
    timeline: [
      { dateLabel: "09/28", score: 70, pinnedKeyword: "オーディション初回配信", pinnedContext: "tv_drama", summary: "配信開始と同時にSNS反響" },
      { dateLabel: "10/19", score: 74 },
      { dateLabel: "11/09", score: 78 },
      { dateLabel: "11/28", score: 81, pinnedKeyword: "合宿審査＆名言バズ", pinnedContext: "sns_buzz", summary: "ミーム化でライト層流入" },
      { dateLabel: "12/14", score: 76 },
      { dateLabel: "12/21", score: 77 },
      { dateLabel: "12/27", score: 89, pinnedKeyword: "最新回リアタイ実況", pinnedContext: "sns_buzz", summary: "配信当日ピークを記録" },
      { dateLabel: "12/28", score: 84 },
    ],
  },
  {
    id: "aespa",
    name: "aespa",
    kana: "えすぱ",
    monogram: "AE",
    aliases: ["エスパ", "カリナ", "ウィンター", "ニンニン", "ジゼル", "Whiplash", "Supernova"],
    category: "kpop",
    tagline: "鉄味サウンドの年末アレンジとビジュアル話題で圧倒的存在感",
    gradient: ["#8b5cf6", "#38bdf8"],
    snapshots: {
      now: {
        score: 83,
        delta: 15,
        primaryContext: "music",
        hotSummary: "年末授賞式でのロックアレンジメドレーがYouTube急上昇音楽にランクイン",
        platformMetrics: { xSns: 87, youtube: 92, search: 79, news: 71 },
        relatedKeywords: [
          { keyword: "ロックアレンジメドレー", weight: 94, contextType: "music", note: "鉄味サウンド×生バンドの破壊力が絶賛" },
          { keyword: "カリナビジュアル", weight: 86, contextType: "sns_buzz", note: "AI超えと話題のステージ写真が拡散" },
          { keyword: "Whiplash首ダンス", weight: 80, contextType: "sns_buzz", note: "年末もショート動画でチャレンジ継続" },
          { keyword: "日本ドーム公演期待", weight: 71, contextType: "live_event", note: "来年ツアー日程の発表を待つ声" },
        ],
      },
      yesterday: {
        score: 78,
        delta: 8,
        primaryContext: "live_event",
        hotSummary: "韓国年末ステージのオープニング演出が話題",
        platformMetrics: { xSns: 83, youtube: 86, search: 73, news: 65 },
        relatedKeywords: [
          { keyword: "オープニング演出", weight: 89, contextType: "live_event", note: "CG演出とリンクした登場シーンが圧巻" },
          { keyword: "ウィンター高音", weight: 79, contextType: "music", note: "生歌パートの安定感が高評価" },
        ],
      },
      week_ago: {
        score: 75,
        delta: 4,
        primaryContext: "music",
        hotSummary: "年間ベストソング選出ラッシュで音楽メディアからの評価が集中",
        platformMetrics: { xSns: 78, youtube: 81, search: 74, news: 76 },
        relatedKeywords: [
          { keyword: "年間ベスト選出", weight: 86, contextType: "news_collab", note: "海外音楽誌でも上位ランクイン" },
          { keyword: "Supernova再燃", weight: 77, contextType: "music", note: "年間振り返りプレイリストで再生増" },
        ],
      },
      month_ago: {
        score: 90,
        delta: 25,
        primaryContext: "live_event",
        hotSummary: "MAMA大賞受賞＆圧巻の受賞スピーチでSNSが祝福ムード一色",
        platformMetrics: { xSns: 95, youtube: 94, search: 86, news: 84 },
        relatedKeywords: [
          { keyword: "大賞受賞", weight: 97, contextType: "news_collab", note: "今年の顔として複数部門制覇" },
          { keyword: "授賞式フルステージ", weight: 91, contextType: "live_event", note: "公式動画が公開1日で500万再生" },
        ],
      },
      quarter_ago: {
        score: 82,
        delta: 14,
        primaryContext: "music",
        hotSummary: "新ミニアルバムティザー公開でコンセプトの鋭さが大反響",
        platformMetrics: { xSns: 88, youtube: 87, search: 78, news: 72 },
        relatedKeywords: [
          { keyword: "コンセプトフォト", weight: 90, contextType: "sns_buzz", note: "サイバーパンク調の世界観が話題" },
          { keyword: "先行ティザー", weight: 84, contextType: "music", note: "ビートの中毒性に期待集中" },
        ],
      },
    },
    timeline: [
      { dateLabel: "09/28", score: 82, pinnedKeyword: "新アルバムティザー", pinnedContext: "music", summary: "コンセプトフォトで急上昇" },
      { dateLabel: "10/19", score: 86, pinnedKeyword: "Whiplashリリース", pinnedContext: "music", summary: "MV・ショート動画が同時ヒット" },
      { dateLabel: "11/09", score: 81 },
      { dateLabel: "11/28", score: 90, pinnedKeyword: "授賞式 大賞受賞", pinnedContext: "live_event", summary: "年間最大のピークを記録" },
      { dateLabel: "12/14", score: 74 },
      { dateLabel: "12/21", score: 75 },
      { dateLabel: "12/27", score: 78 },
      { dateLabel: "12/28", score: 83, pinnedKeyword: "ロックアレンジメドレー", pinnedContext: "music", summary: "年末ステージ映像が急伸" },
    ],
  },
  {
    id: "nogizaka46",
    name: "乃木坂46",
    kana: "のぎざか46",
    monogram: "N46",
    aliases: ["乃木坂", "のぎざか", "井上和", "遠藤さくら", "賀喜遥香", "6期生"],
    category: "female_idol",
    tagline: "紅白曲目＆新期生ティザーへの期待感でファンダムとニュースが連動",
    gradient: ["#9333ea", "#c084fc"],
    snapshots: {
      now: {
        score: 80,
        delta: 13,
        primaryContext: "tv_drama",
        hotSummary: "紅白リハのドレス衣装公開＆年末大感謝祭の振り返りポストが盛り上がり",
        platformMetrics: { xSns: 85, youtube: 74, search: 82, news: 83 },
        relatedKeywords: [
          { keyword: "紅白ドレス衣装", weight: 90, contextType: "tv_drama", note: "乃木坂らしい上品な新衣装が記事化" },
          { keyword: "大感謝祭レポ", weight: 81, contextType: "live_event", note: "ユニット企画のセトリが話題" },
          { keyword: "6期生オーディション", weight: 76, contextType: "news_collab", note: "お披露目時期の予想がSNSで過熱" },
          { keyword: "乃木坂配信中", weight: 70, contextType: "sns_buzz", note: "年末企画のオフショット動画が人気" },
        ],
      },
      yesterday: {
        score: 74,
        delta: 6,
        primaryContext: "tv_drama",
        hotSummary: "音楽特番での代表曲メドレー＆センター表情管理が話題",
        platformMetrics: { xSns: 80, youtube: 70, search: 74, news: 72 },
        relatedKeywords: [
          { keyword: "特番メドレー", weight: 86, contextType: "tv_drama", note: "カメラ抜きカットがSNSで拡散" },
          { keyword: "写真集オフショ", weight: 72, contextType: "sns_buzz", note: "メンバーソロ写真集の先行カット公開" },
        ],
      },
      week_ago: {
        score: 81,
        delta: 16,
        primaryContext: "live_event",
        hotSummary: "年末大感謝祭ライブのサプライズ演出＆卒業セレモニーで感動の渦",
        platformMetrics: { xSns: 90, youtube: 75, search: 83, news: 79 },
        relatedKeywords: [
          { keyword: "大感謝祭ライブ", weight: 94, contextType: "live_event", note: "2日間の特別構成が絶賛" },
          { keyword: "サプライズ演出", weight: 82, contextType: "live_event", note: "名曲のオリジナルメンバー再現に涙" },
        ],
      },
      month_ago: {
        score: 77,
        delta: 9,
        primaryContext: "music",
        hotSummary: "最新シングル発売＆MV考察スレッドが伸びる",
        platformMetrics: { xSns: 83, youtube: 80, search: 76, news: 74 },
        relatedKeywords: [
          { keyword: "新シングルMV", weight: 89, contextType: "music", note: "映像美とフォーメーションダンスが話題" },
          { keyword: "選抜発表振り返り", weight: 74, contextType: "tv_drama", note: "冠番組でのトークが反響" },
        ],
      },
      quarter_ago: {
        score: 73,
        delta: 4,
        primaryContext: "live_event",
        hotSummary: "真夏の全国ツアー完走後のドキュメンタリー映像公開",
        platformMetrics: { xSns: 78, youtube: 76, search: 71, news: 68 },
        relatedKeywords: [
          { keyword: "神宮公演裏側", weight: 85, contextType: "live_event", note: "YouTube密着動画がロングヒット" },
          { keyword: "5期生センター", weight: 76, contextType: "music", note: "新世代の台頭が記事化" },
        ],
      },
    },
    timeline: [
      { dateLabel: "09/28", score: 73, pinnedKeyword: "神宮公演ドキュメンタリー", pinnedContext: "live_event", summary: "夏ツアー余韻でYouTube再生伸長" },
      { dateLabel: "10/19", score: 71 },
      { dateLabel: "11/09", score: 75 },
      { dateLabel: "11/28", score: 77, pinnedKeyword: "新シングル発売", pinnedContext: "music", summary: "MV公開と音楽番組出演で上昇" },
      { dateLabel: "12/14", score: 74 },
      { dateLabel: "12/21", score: 81, pinnedKeyword: "年末大感謝祭ライブ", pinnedContext: "live_event", summary: "ファンダム熱量がピークへ" },
      { dateLabel: "12/27", score: 74 },
      { dateLabel: "12/28", score: 80, pinnedKeyword: "紅白リハ＆新衣装公開", pinnedContext: "tv_drama", summary: "ニュース露出が再び拡大" },
    ],
  },
  {
    id: "reiwa-roman",
    name: "令和ロマン",
    kana: "れいわろまん",
    monogram: "RR",
    aliases: ["くるま", "ケムリ", "髙比良くるま", "松井ケムリ", "M-1"],
    category: "comedy_other",
    tagline: "M-1分析動画と年末お笑い特番ラッシュでYouTube＆Xが連日話題",
    gradient: ["#eab308", "#f97316"],
    snapshots: {
      now: {
        score: 87,
        delta: 16,
        primaryContext: "sns_buzz",
        hotSummary: "M-1振り返り考察動画の再生数が急伸＆年末特番のキレあるツッコミが拡散",
        platformMetrics: { xSns: 91, youtube: 95, search: 84, news: 78 },
        relatedKeywords: [
          { keyword: "M-1振り返り動画", weight: 96, contextType: "sns_buzz", note: "構造分析トークが面白すぎるとYouTube急上昇" },
          { keyword: "年末特番ロケ", weight: 84, contextType: "tv_drama", note: "バラエティでの瞬発力に称賛" },
          { keyword: "くるま語録", weight: 78, contextType: "sns_buzz", note: "ラジオ・配信の名フレーズがミーム化" },
          { keyword: "単独ライブ倍率", weight: 70, contextType: "live_event", note: "年明けツアーのチケット争奪戦が話題" },
        ],
      },
      yesterday: {
        score: 85,
        delta: 5,
        primaryContext: "tv_drama",
        hotSummary: "お笑い特番ハシゴ出演でタイムラインの実況が途切れず",
        platformMetrics: { xSns: 89, youtube: 88, search: 82, news: 76 },
        relatedKeywords: [
          { keyword: "特番ハシゴ", weight: 90, contextType: "tv_drama", note: "ネタ番組とトーク番組の振り幅が話題" },
          { keyword: "ラジオ神回", weight: 80, contextType: "sns_buzz", note: "M-1裏話トークが切り抜き拡散" },
        ],
      },
      week_ago: {
        score: 97,
        delta: 42,
        primaryContext: "tv_drama",
        hotSummary: "M-1グランプリ当日〜翌朝の熱狂で全プラットフォーム最大値を記録",
        platformMetrics: { xSns: 100, youtube: 96, search: 99, news: 98 },
        relatedKeywords: [
          { keyword: "M-1グランプリ", weight: 100, contextType: "tv_drama", note: "決勝ネタの構成力と展開が歴史的話題に" },
          { keyword: "審査員コメント", weight: 91, contextType: "tv_drama", note: "高得点評価と講評がSNSで拡散" },
          { keyword: "優勝会見", weight: 86, contextType: "news_collab", note: "冷静かつユーモアある受け答えが記事化" },
        ],
      },
      month_ago: {
        score: 71,
        delta: 8,
        primaryContext: "live_event",
        hotSummary: "M-1準決勝進出＆公式YouTubeの企画動画が好調",
        platformMetrics: { xSns: 77, youtube: 82, search: 70, news: 64 },
        relatedKeywords: [
          { keyword: "準決勝進出", weight: 86, contextType: "live_event", note: "連覇への期待がSNSで高まる" },
          { keyword: "YouTube企画", weight: 75, contextType: "sns_buzz", note: "定番シリーズが安定再生" },
        ],
      },
      quarter_ago: {
        score: 64,
        delta: 2,
        primaryContext: "news_collab",
        hotSummary: "著書ヒット＆企業タイアップ動画の企画力が話題",
        platformMetrics: { xSns: 70, youtube: 75, search: 63, news: 62 },
        relatedKeywords: [
          { keyword: "漫才考察本", weight: 82, contextType: "news_collab", note: "重版決定のニュースが拡散" },
          { keyword: "学園祭トーク", weight: 68, contextType: "live_event", note: "大学祭レポが好評" },
        ],
      },
    },
    timeline: [
      { dateLabel: "09/28", score: 64, pinnedKeyword: "著書重版＆学祭ツアー", pinnedContext: "news_collab", summary: "お笑いファン外にも認知拡大" },
      { dateLabel: "10/19", score: 67 },
      { dateLabel: "11/09", score: 70 },
      { dateLabel: "11/28", score: 71, pinnedKeyword: "M-1準決勝進出", pinnedContext: "live_event", summary: "決勝への期待感で上昇開始" },
      { dateLabel: "12/14", score: 79 },
      { dateLabel: "12/21", score: 97, pinnedKeyword: "M-1グランプリ熱狂", pinnedContext: "tv_drama", summary: "全媒体で今年最大のスパイク" },
      { dateLabel: "12/27", score: 85 },
      { dateLabel: "12/28", score: 87, pinnedKeyword: "M-1分析動画急上昇", pinnedContext: "sns_buzz", summary: "YouTube主導で高熱量を維持" },
    ],
  },
  {
    id: "imada-mio",
    name: "今田美桜",
    kana: "いまだみお",
    monogram: "IM",
    aliases: ["みおちゃん", "朝ドラ", "あんぱん"],
    category: "actor",
    tagline: "来春朝ドラの最新ビジュアル解禁と年末CM好感度ランキングで話題",
    gradient: ["#fb7185", "#f59e0b"],
    snapshots: {
      now: {
        score: 79,
        delta: 17,
        primaryContext: "tv_drama",
        hotSummary: "来春朝ドラのキービジュアル公開＆紅白ゲスト審査員出演への期待で検索増",
        platformMetrics: { xSns: 78, youtube: 66, search: 89, news: 91 },
        relatedKeywords: [
          { keyword: "朝ドラキービジュアル", weight: 93, contextType: "tv_drama", note: "レトロ衣装の笑顔ショットが各紙一面級で報道" },
          { keyword: "紅白審査員", weight: 84, contextType: "tv_drama", note: "ドレス衣装予想やコメントへの期待" },
          { keyword: "CM女王ランキング", weight: 78, contextType: "news_collab", note: "年間CM起用社数トップクラスの記事が話題" },
          { keyword: "年末グラビア", weight: 69, contextType: "sns_buzz", note: "雑誌オフショットがInstagram・Xで拡散" },
        ],
      },
      yesterday: {
        score: 70,
        delta: 6,
        primaryContext: "news_collab",
        hotSummary: "冬の新作CMメイキング公開でYouTube・ニュースが上昇",
        platformMetrics: { xSns: 70, youtube: 64, search: 76, news: 80 },
        relatedKeywords: [
          { keyword: "新作CMメイキング", weight: 84, contextType: "news_collab", note: "撮影現場の笑顔カットが好評" },
          { keyword: "衣装ブランド", weight: 71, contextType: "sns_buzz", note: "着用ニットの特定ポストが伸びる" },
        ],
      },
      week_ago: {
        score: 68,
        delta: 3,
        primaryContext: "tv_drama",
        hotSummary: "紅白ゲスト審査員決定の公式発表でニュース急増",
        platformMetrics: { xSns: 72, youtube: 56, search: 79, news: 85 },
        relatedKeywords: [
          { keyword: "審査員決定", weight: 88, contextType: "tv_drama", note: "豪華メンバー発表の中で特に注目" },
          { keyword: "朝ドラ共演者", weight: 73, contextType: "tv_drama", note: "キャスト相関図の検索が増加" },
        ],
      },
      month_ago: {
        score: 72,
        delta: 8,
        primaryContext: "news_collab",
        hotSummary: "年間CM起用社数ランキング発表でニュース露出が集中",
        platformMetrics: { xSns: 71, youtube: 59, search: 81, news: 89 },
        relatedKeywords: [
          { keyword: "年間CMランキング", weight: 91, contextType: "news_collab", note: "幅広いジャンルの起用実績が話題" },
          { keyword: "ジュエリーアンバサダー", weight: 74, contextType: "news_collab", note: "イベント登壇ドレス姿が拡散" },
        ],
      },
      quarter_ago: {
        score: 65,
        delta: 1,
        primaryContext: "tv_drama",
        hotSummary: "朝ドラクランクイン報道と高知ロケ目撃話題",
        platformMetrics: { xSns: 67, youtube: 54, search: 74, news: 78 },
        relatedKeywords: [
          { keyword: "朝ドラクランクイン", weight: 85, contextType: "tv_drama", note: "撮影開始のコメントがニュース化" },
          { keyword: "方言トレーニング", weight: 70, contextType: "tv_drama", note: "役作りエピソードが注目" },
        ],
      },
    },
    timeline: [
      { dateLabel: "09/28", score: 65, pinnedKeyword: "朝ドラクランクイン", pinnedContext: "tv_drama", summary: "撮影開始ニュースで検索増" },
      { dateLabel: "10/19", score: 63 },
      { dateLabel: "11/09", score: 67 },
      { dateLabel: "11/28", score: 72, pinnedKeyword: "年間CMランキング上位", pinnedContext: "news_collab", summary: "ニュース媒体で大きく露出" },
      { dateLabel: "12/14", score: 66 },
      { dateLabel: "12/21", score: 68, pinnedKeyword: "紅白審査員発表", pinnedContext: "tv_drama", summary: "年末特番関連で再浮上" },
      { dateLabel: "12/27", score: 70 },
      { dateLabel: "12/28", score: 79, pinnedKeyword: "朝ドラキービジュアル解禁", pinnedContext: "tv_drama", summary: "検索とニュースが同時上昇" },
    ],
  },
  {
    id: "naniwa-danshi",
    name: "なにわ男子",
    kana: "なにわだんし",
    monogram: "ND",
    aliases: ["なにわ", "道枝駿佑", "みっちー", "大橋和也", "大西流星"],
    category: "male_idol",
    tagline: "アジアツアー密着映像と冬バラード披露で国内外ファンが反応",
    gradient: ["#ec4899", "#38bdf8"],
    snapshots: {
      now: {
        score: 76,
        delta: 12,
        primaryContext: "music",
        hotSummary: "冬ラブソングの特別パフォーマンス＆アジアツアーVlog公開でほっこり拡散",
        platformMetrics: { xSns: 83, youtube: 79, search: 73, news: 68 },
        relatedKeywords: [
          { keyword: "アジアツアーVlog", weight: 88, contextType: "live_event", note: "現地グルメを楽しむ仲良し動画が急上昇" },
          { keyword: "冬ソング披露", weight: 82, contextType: "music", note: "白ニット衣装のビジュアルが好評" },
          { keyword: "道枝駿佑ビジュ", weight: 76, contextType: "sns_buzz", note: "海外ファンからの引用ポストも増加" },
          { keyword: "なにわTube", weight: 71, contextType: "sns_buzz", note: "年末ドライブ企画がトレンド入り" },
        ],
      },
      yesterday: {
        score: 71,
        delta: 5,
        primaryContext: "tv_drama",
        hotSummary: "音楽特番のキラキラ王子様衣装が話題",
        platformMetrics: { xSns: 78, youtube: 70, search: 69, news: 64 },
        relatedKeywords: [
          { keyword: "キラキラ衣装", weight: 84, contextType: "tv_drama", note: "王道アイドル演出に称賛" },
          { keyword: "特番オフショ", weight: 72, contextType: "sns_buzz", note: "公式SNSの集合写真が拡散" },
        ],
      },
      week_ago: {
        score: 74,
        delta: 9,
        primaryContext: "live_event",
        hotSummary: "アジアツアー台北公演の現地熱狂レポが拡散",
        platformMetrics: { xSns: 82, youtube: 73, search: 72, news: 71 },
        relatedKeywords: [
          { keyword: "台北公演レポ", weight: 90, contextType: "live_event", note: "現地語MCへの努力がファンに響く" },
          { keyword: "空港お出迎え", weight: 75, contextType: "news_collab", note: "現地メディア報道が日本でも話題" },
        ],
      },
      month_ago: {
        score: 69,
        delta: 2,
        primaryContext: "music",
        hotSummary: "ライブBlu-ray特典映像のダイジェスト公開",
        platformMetrics: { xSns: 74, youtube: 75, search: 66, news: 60 },
        relatedKeywords: [
          { keyword: "円盤ダイジェスト", weight: 83, contextType: "music", note: "MC集の面白さが切り抜かれる" },
          { keyword: "年末企画予告", weight: 68, contextType: "sns_buzz", note: "YouTube特別編への期待" },
        ],
      },
      quarter_ago: {
        score: 72,
        delta: 7,
        primaryContext: "tv_drama",
        hotSummary: "メンバー主演映画・ドラマの番宣ラッシュ",
        platformMetrics: { xSns: 77, youtube: 68, search: 75, news: 74 },
        relatedKeywords: [
          { keyword: "映画番宣", weight: 84, contextType: "tv_drama", note: "バラエティ出演時の天然発言がバズ" },
          { keyword: "新曲タイアップ", weight: 76, contextType: "music", note: "爽やかな主題歌が話題" },
        ],
      },
    },
    timeline: [
      { dateLabel: "09/28", score: 72, pinnedKeyword: "映画番宣＆主題歌", pinnedContext: "tv_drama", summary: "メンバー個人仕事と連動" },
      { dateLabel: "10/19", score: 68 },
      { dateLabel: "11/09", score: 70 },
      { dateLabel: "11/28", score: 69 },
      { dateLabel: "12/14", score: 71 },
      { dateLabel: "12/21", score: 74, pinnedKeyword: "アジアツアー台北公演", pinnedContext: "live_event", summary: "海外ファン熱量と現地報道で上昇" },
      { dateLabel: "12/27", score: 71 },
      { dateLabel: "12/28", score: 76, pinnedKeyword: "ツアーVlog＆冬ソング", pinnedContext: "music", summary: "YouTube＆Xで安定推移" },
    ],
  },
  {
    id: "illit",
    name: "ILLIT",
    kana: "あいりっと",
    monogram: "IL",
    aliases: ["アイリット", "モカ", "イロハ", "ウォンヒ", "Magnetic"],
    category: "kpop",
    tagline: "紅白初出場ステージへの期待とキャッチーな振付で若年層を中心に人気",
    gradient: ["#f472b6", "#a78bfa"],
    snapshots: {
      now: {
        score: 78,
        delta: 19,
        primaryContext: "tv_drama",
        hotSummary: "紅白初出場リハのキュートな会見＆特別バージョン振付予告が話題",
        platformMetrics: { xSns: 83, youtube: 81, search: 79, news: 76 },
        relatedKeywords: [
          { keyword: "紅白初出場リハ", weight: 91, contextType: "tv_drama", note: "日本人メンバーのコメントが温かく報道" },
          { keyword: "Magnetic特別版", weight: 85, contextType: "music", note: "年末スペシャルアレンジへの期待" },
          { keyword: "指ダンスチャレンジ", weight: 77, contextType: "sns_buzz", note: "忘年会・ショート動画で再流行" },
          { keyword: "衣装リボンコーデ", weight: 69, contextType: "sns_buzz", note: "バレエコア衣装がZ世代に人気" },
        ],
      },
      yesterday: {
        score: 70,
        delta: 8,
        primaryContext: "music",
        hotSummary: "年末音楽特番の出演映像がショートで拡散",
        platformMetrics: { xSns: 75, youtube: 77, search: 68, news: 63 },
        relatedKeywords: [
          { keyword: "特番ショート切り抜き", weight: 84, contextType: "sns_buzz", note: "サビの表情管理が可愛いと話題" },
          { keyword: "新人賞受賞", weight: 76, contextType: "news_collab", note: "今年のブレイク組として紹介" },
        ],
      },
      week_ago: {
        score: 68,
        delta: 4,
        primaryContext: "sns_buzz",
        hotSummary: "クリスマス限定コンテンツとメンバー手書きメッセージが好評",
        platformMetrics: { xSns: 74, youtube: 72, search: 65, news: 58 },
        relatedKeywords: [
          { keyword: "クリスマスVlog", weight: 82, contextType: "sns_buzz", note: "飾らない素顔トークが人気" },
          { keyword: "日本ファンミ期待", weight: 70, contextType: "live_event", note: "来年イベント予想が盛り上がる" },
        ],
      },
      month_ago: {
        score: 82,
        delta: 24,
        primaryContext: "news_collab",
        hotSummary: "紅白歌合戦初出場決定のニュースで一気に認知拡大",
        platformMetrics: { xSns: 86, youtube: 80, search: 88, news: 87 },
        relatedKeywords: [
          { keyword: "紅白初出場決定", weight: 95, contextType: "news_collab", note: "デビュー年での抜擢が大きく報道" },
          { keyword: "レコード大賞新人賞", weight: 83, contextType: "news_collab", note: "W受賞への期待が高まる" },
        ],
      },
      quarter_ago: {
        score: 71,
        delta: 9,
        primaryContext: "music",
        hotSummary: "2ndミニアルバムのカムバック予告とコンセプトフィルム公開",
        platformMetrics: { xSns: 77, youtube: 79, search: 68, news: 62 },
        relatedKeywords: [
          { keyword: "カムバックフィルム", weight: 86, contextType: "music", note: "幻想的な映像世界が話題" },
          { keyword: "タイトル曲ティザー", weight: 78, contextType: "music", note: "サビ中毒性に注目" },
        ],
      },
    },
    timeline: [
      { dateLabel: "09/28", score: 71, pinnedKeyword: "カムバック予告", pinnedContext: "music", summary: "新コンセプトで注目度アップ" },
      { dateLabel: "10/19", score: 76 },
      { dateLabel: "11/09", score: 72 },
      { dateLabel: "11/28", score: 82, pinnedKeyword: "紅白初出場決定", pinnedContext: "news_collab", summary: "一般層からの検索が一気に急増" },
      { dateLabel: "12/14", score: 69 },
      { dateLabel: "12/21", score: 68 },
      { dateLabel: "12/27", score: 70 },
      { dateLabel: "12/28", score: 78, pinnedKeyword: "紅白リハ会見", pinnedContext: "tv_drama", summary: "本番直前で再び上昇カーブ" },
    ],
  },
  {
    id: "usada-pekora",
    name: "兎田ぺこら",
    kana: "うさだぺこら",
    monogram: "UP",
    aliases: ["ぺこーら", "ぺこら", "ホロライブ", "野うさぎ"],
    category: "vtuber",
    tagline: "年末年始の大型耐久企画＆コラボ配信でYouTube同接ランキング常連",
    gradient: ["#38bdf8", "#818cf8"],
    snapshots: {
      now: {
        score: 77,
        delta: 14,
        primaryContext: "live_event",
        hotSummary: "年末マイクラ企画＆年越し運試し配信のスケジュール公開で期待感MAX",
        platformMetrics: { xSns: 81, youtube: 90, search: 69, news: 52 },
        relatedKeywords: [
          { keyword: "年末企画スケジュール", weight: 90, contextType: "live_event", note: "怒涛の毎日企画ラインナップに歓喜の声" },
          { keyword: "マイクラ大建築", weight: 82, contextType: "live_event", note: "コラボ建築のハプニングが切り抜き拡散" },
          { keyword: "年越しガチャ耐久", weight: 76, contextType: "sns_buzz", note: "毎年恒例の運試し企画がトレンド入り" },
          { keyword: "ソロライブ円盤", weight: 67, contextType: "music", note: "ファン間の同時視聴会が盛り上がる" },
        ],
      },
      yesterday: {
        score: 73,
        delta: 7,
        primaryContext: "live_event",
        hotSummary: "コラボゲーム配信での裏切り展開が大ウケし切り抜き急上昇",
        platformMetrics: { xSns: 78, youtube: 86, search: 64, news: 45 },
        relatedKeywords: [
          { keyword: "コラボ裏切り劇", weight: 88, contextType: "sns_buzz", note: "お約束のオチが爆笑を呼ぶ" },
          { keyword: "同接ランキング", weight: 75, contextType: "live_event", note: "女性ストリーマー世界トップクラス維持" },
        ],
      },
      week_ago: {
        score: 79,
        delta: 15,
        primaryContext: "live_event",
        hotSummary: "毎年恒例のクリスマスチキン配信が今年もXトレンド1位級の大反響",
        platformMetrics: { xSns: 89, youtube: 92, search: 74, news: 58 },
        relatedKeywords: [
          { keyword: "クリスマス配信", weight: 95, contextType: "sns_buzz", note: "恒例ネタと温かな企画構成が大盛り上がり" },
          { keyword: "プレゼント企画", weight: 79, contextType: "live_event", note: "ホロメンとの掛け合いが話題" },
        ],
      },
      month_ago: {
        score: 71,
        delta: 3,
        primaryContext: "news_collab",
        hotSummary: "大手ゲームタイトルとの公式コラボ案件配信が好評",
        platformMetrics: { xSns: 74, youtube: 82, search: 67, news: 55 },
        relatedKeywords: [
          { keyword: "公式コラボ配信", weight: 85, contextType: "news_collab", note: "ゲーム愛あふれる実況が好感" },
          { keyword: "新衣装アンケート", weight: 70, contextType: "sns_buzz", note: "ファン参加型企画で交流" },
        ],
      },
      quarter_ago: {
        score: 74,
        delta: 6,
        primaryContext: "live_event",
        hotSummary: "大型ハードコア企画の最終回が感動のフィナーレ",
        platformMetrics: { xSns: 80, youtube: 88, search: 66, news: 50 },
        relatedKeywords: [
          { keyword: "ハードコア最終回", weight: 91, contextType: "live_event", note: "メンバー総力戦の結末が話題" },
          { keyword: "エンディング演出", weight: 76, contextType: "sns_buzz", note: "感動の切り抜き動画が伸びる" },
        ],
      },
    },
    timeline: [
      { dateLabel: "09/28", score: 74, pinnedKeyword: "ハードコア企画最終回", pinnedContext: "live_event", summary: "大型企画フィナーレで高同接" },
      { dateLabel: "10/19", score: 70 },
      { dateLabel: "11/09", score: 69 },
      { dateLabel: "11/28", score: 71 },
      { dateLabel: "12/14", score: 72 },
      { dateLabel: "12/21", score: 79, pinnedKeyword: "クリスマス恒例配信", pinnedContext: "sns_buzz", summary: "毎年の名物配信でSNS熱狂" },
      { dateLabel: "12/27", score: 73 },
      { dateLabel: "12/28", score: 77, pinnedKeyword: "年末年始企画解禁", pinnedContext: "live_event", summary: "YouTube中心に再び上昇" },
    ],
  },
  {
    id: "sakurazaka46",
    name: "櫻坂46",
    kana: "さくらざか46",
    monogram: "S46",
    aliases: ["櫻坂", "さくらざか", "森田ひかる", "山﨑天", "山下瞳月", "Buddies"],
    category: "female_idol",
    tagline: "圧巻のダンスパフォーマンスと海外フェス反響で音楽ファン層も獲得",
    gradient: ["#f43f5e", "#ec4899"],
    snapshots: {
      now: {
        score: 75,
        delta: 11,
        primaryContext: "music",
        hotSummary: "年末特番での一糸乱れぬフォーメーションダンスが「鳥肌レベル」と話題",
        platformMetrics: { xSns: 82, youtube: 80, search: 71, news: 69 },
        relatedKeywords: [
          { keyword: "圧巻フォーメーション", weight: 91, contextType: "music", note: "カメラワークとシンクロ率がSNSで絶賛" },
          { keyword: "紅白リハーサル", weight: 82, contextType: "tv_drama", note: "気迫あふれるステージ構成に注目" },
          { keyword: "3期生パフォーマンス", weight: 75, contextType: "live_event", note: "新世代メンバーの表現力が話題" },
          { keyword: "アニラ振り返り", weight: 68, contextType: "live_event", note: "周年記念ライブ映像の感想が再燃" },
        ],
      },
      yesterday: {
        score: 72,
        delta: 8,
        primaryContext: "tv_drama",
        hotSummary: "音楽特番の生パフォーマンス直後に楽曲検索が急伸",
        platformMetrics: { xSns: 79, youtube: 76, search: 70, news: 65 },
        relatedKeywords: [
          { keyword: "生パフォーマンス", weight: 87, contextType: "tv_drama", note: "他界隈ファンからの称賛ポスト多数" },
          { keyword: "センター表現力", weight: 78, contextType: "sns_buzz", note: "表情の切り替えが話題" },
        ],
      },
      week_ago: {
        score: 69,
        delta: 3,
        primaryContext: "music",
        hotSummary: "ライブ映像作品トレーラー公開でYouTube再生増",
        platformMetrics: { xSns: 74, youtube: 77, search: 65, news: 61 },
        relatedKeywords: [
          { keyword: "ライブ映像トレーラー", weight: 84, contextType: "music", note: "東京ドーム公演の熱気が蘇る" },
          { keyword: "海外フェス密着", weight: 72, contextType: "live_event", note: "現地ファンの歓声シーンが人気" },
        ],
      },
      month_ago: {
        score: 80,
        delta: 18,
        primaryContext: "live_event",
        hotSummary: "アニバーサリーライブ満員開催＆海外公演発表で大盛り上がり",
        platformMetrics: { xSns: 88, youtube: 81, search: 78, news: 77 },
        relatedKeywords: [
          { keyword: "アニバーサリーライブ", weight: 94, contextType: "live_event", note: "スタジアム級の演出と新曲披露が話題" },
          { keyword: "海外展開発表", weight: 80, contextType: "news_collab", note: "グローバル活動の広がりに期待" },
        ],
      },
      quarter_ago: {
        score: 68,
        delta: 5,
        primaryContext: "music",
        hotSummary: "新シングルMV公開とダンスプラクティス動画が話題",
        platformMetrics: { xSns: 75, youtube: 78, search: 66, news: 62 },
        relatedKeywords: [
          { keyword: "新曲MV解禁", weight: 87, contextType: "music", note: "アート性の高い映像美が評価" },
          { keyword: "ダンプラ動画", weight: 76, contextType: "music", note: "足音まで揃うダンスが拡散" },
        ],
      },
    },
    timeline: [
      { dateLabel: "09/28", score: 68, pinnedKeyword: "新曲MV＆ダンプラ", pinnedContext: "music", summary: "パフォーマンス動画で評価上昇" },
      { dateLabel: "10/19", score: 72 },
      { dateLabel: "11/09", score: 75 },
      { dateLabel: "11/28", score: 80, pinnedKeyword: "アニバーサリーライブ", pinnedContext: "live_event", summary: "ライブ熱量と海外展開発表でピーク" },
      { dateLabel: "12/14", score: 68 },
      { dateLabel: "12/21", score: 69 },
      { dateLabel: "12/27", score: 72 },
      { dateLabel: "12/28", score: 75, pinnedKeyword: "年末特番フォーメーション", pinnedContext: "music", summary: "他界隈からの反響で再浮上" },
    ],
  },
  {
    id: "yokohama-ryusei",
    name: "横浜流星",
    kana: "よこはまりゅうせい",
    monogram: "YL",
    aliases: ["りゅうせい", "大河ドラマ", "べらぼう", "正体"],
    category: "actor",
    tagline: "主演大河ドラマ放送直前の特番ラッシュ＆映画高評価で注目集中",
    gradient: ["#0284c7", "#3b82f6"],
    snapshots: {
      now: {
        score: 81,
        delta: 20,
        primaryContext: "tv_drama",
        hotSummary: "年明け放送スタートの大河ドラマ直前SPと主演映画の口コミ絶賛が同時進行",
        platformMetrics: { xSns: 80, youtube: 71, search: 90, news: 92 },
        relatedKeywords: [
          { keyword: "大河ドラマ直前SP", weight: 95, contextType: "tv_drama", note: "第1話先行カットと時代背景解説が話題" },
          { keyword: "主演映画の演技力", weight: 86, contextType: "tv_drama", note: "変幻自在の役作りに映画レビュー高評価" },
          { keyword: "番宣バラエティ", weight: 77, contextType: "tv_drama", note: "ストイックな素顔と笑顔のギャップが好評" },
          { keyword: "舞台挨拶コメント", weight: 69, contextType: "news_collab", note: "観客への真摯なメッセージが記事化" },
        ],
      },
      yesterday: {
        score: 74,
        delta: 9,
        primaryContext: "tv_drama",
        hotSummary: "大河PR番組放送で検索ボリュームが上昇",
        platformMetrics: { xSns: 74, youtube: 64, search: 82, news: 83 },
        relatedKeywords: [
          { keyword: "大河PR特番", weight: 88, contextType: "tv_drama", note: "豪華共演陣とのトークが反響" },
          { keyword: "原作・歴史予習", weight: 74, contextType: "news_collab", note: "関連書籍の検索も連動増加" },
        ],
      },
      week_ago: {
        score: 76,
        delta: 11,
        primaryContext: "news_collab",
        hotSummary: "主演映画の興行ランキング上位キープと絶賛口コミが拡散",
        platformMetrics: { xSns: 79, youtube: 67, search: 81, news: 82 },
        relatedKeywords: [
          { keyword: "映画口コミ絶賛", weight: 90, contextType: "sns_buzz", note: "「今年ベスト級」の感想ポストが相次ぐ" },
          { keyword: "大河ポスター解禁", weight: 78, contextType: "tv_drama", note: "メインビジュアル公開がニュース化" },
        ],
      },
      month_ago: {
        score: 78,
        delta: 16,
        primaryContext: "tv_drama",
        hotSummary: "主演映画公開初日舞台挨拶でメディア露出が集中",
        platformMetrics: { xSns: 79, youtube: 70, search: 85, news: 89 },
        relatedKeywords: [
          { keyword: "映画初日挨拶", weight: 92, contextType: "news_collab", note: "全国の劇場中継も盛況" },
          { keyword: "役作り減量秘話", weight: 79, contextType: "tv_drama", note: "プロ意識の高さが話題に" },
        ],
      },
      quarter_ago: {
        score: 63,
        delta: 2,
        primaryContext: "news_collab",
        hotSummary: "大河ドラマ追加キャスト発表と試写会情報解禁",
        platformMetrics: { xSns: 65, youtube: 55, search: 71, news: 76 },
        relatedKeywords: [
          { keyword: "追加キャスト発表", weight: 83, contextType: "tv_drama", note: "豪華布陣に期待の声" },
          { keyword: "映画予告第2弾", weight: 73, contextType: "tv_drama", note: "サスペンス演出に注目" },
        ],
      },
    },
    timeline: [
      { dateLabel: "09/28", score: 63, pinnedKeyword: "大河追加キャスト発表", pinnedContext: "tv_drama", summary: "来年の注目作として話題化" },
      { dateLabel: "10/19", score: 66 },
      { dateLabel: "11/09", score: 70 },
      { dateLabel: "11/28", score: 78, pinnedKeyword: "主演映画公開＆舞台挨拶", pinnedContext: "news_collab", summary: "メディア露出と口コミで急上昇" },
      { dateLabel: "12/14", score: 74 },
      { dateLabel: "12/21", score: 76 },
      { dateLabel: "12/27", score: 74 },
      { dateLabel: "12/28", score: 81, pinnedKeyword: "大河ドラマ直前SP", pinnedContext: "tv_drama", summary: "初回放送直前で最高値へ" },
    ],
  },
  {
    id: "ado",
    name: "Ado",
    kana: "あど",
    monogram: "AD",
    aliases: ["アド", "唱", "うっせぇわ", "新時代", "Hibana"],
    category: "comedy_other",
    tagline: "ワールドツアー追加公演＆新曲タイアップ発表で音楽シーンを牽引",
    gradient: ["#1d4ed8", "#7c3aed"],
    snapshots: {
      now: {
        score: 74,
        delta: 10,
        primaryContext: "music",
        hotSummary: "新曲MVの迫力あるボーカルと来年ワールドツアーのグッズ解禁が話題",
        platformMetrics: { xSns: 79, youtube: 88, search: 74, news: 70 },
        relatedKeywords: [
          { keyword: "新曲MV公開", weight: 90, contextType: "music", note: "がなりとハイトーンの表現力に称賛" },
          { keyword: "ワールドツアー", weight: 82, contextType: "live_event", note: "海外会場の規模感に驚きの声" },
          { keyword: "歌ってみた解説", weight: 71, contextType: "sns_buzz", note: "ボイトレ系YouTuberの解説動画が連鎖" },
        ],
      },
      yesterday: {
        score: 69,
        delta: 4,
        primaryContext: "music",
        hotSummary: "年末カウントダウン特番でのスペシャル映像出演が発表",
        platformMetrics: { xSns: 73, youtube: 81, search: 69, news: 65 },
        relatedKeywords: [
          { keyword: "特番映像出演", weight: 84, contextType: "tv_drama", note: "シルエット演出のライブ映像に期待" },
          { keyword: "ベストアルバム", weight: 73, contextType: "music", note: "収録曲予想が盛り上がる" },
        ],
      },
      week_ago: {
        score: 72,
        delta: 7,
        primaryContext: "news_collab",
        hotSummary: "人気アニメ映画の主題歌担当発表でSNSが沸騰",
        platformMetrics: { xSns: 80, youtube: 82, search: 76, news: 78 },
        relatedKeywords: [
          { keyword: "アニメ映画主題歌", weight: 91, contextType: "news_collab", note: "作品世界観との親和性に期待集中" },
          { keyword: "予告音源解禁", weight: 79, contextType: "music", note: "サビの一部が即切り抜き拡散" },
        ],
      },
      month_ago: {
        score: 76,
        delta: 12,
        primaryContext: "live_event",
        hotSummary: "世界ツアー日程解禁で海外ファンからも膨大な反響",
        platformMetrics: { xSns: 84, youtube: 86, search: 78, news: 77 },
        relatedKeywords: [
          { keyword: "世界ツアー解禁", weight: 93, contextType: "live_event", note: "欧米・アジア公演の規模がニュース化" },
          { keyword: "チケット先行", weight: 78, contextType: "live_event", note: "国内公演の倍率が話題" },
        ],
      },
      quarter_ago: {
        score: 70,
        delta: 3,
        primaryContext: "music",
        hotSummary: "ボカロPコラボ楽曲＆ライブ音源配信が好調",
        platformMetrics: { xSns: 74, youtube: 83, search: 68, news: 61 },
        relatedKeywords: [
          { keyword: "ボカロPコラボ", weight: 85, contextType: "music", note: "待望のタッグに音楽ファン歓喜" },
          { keyword: "国立競技場映像", weight: 74, contextType: "live_event", note: "ライブ切り抜きがロングヒット" },
        ],
      },
    },
    timeline: [
      { dateLabel: "09/28", score: 70, pinnedKeyword: "ボカロPコラボ曲", pinnedContext: "music", summary: "YouTube再生が安定推移" },
      { dateLabel: "10/19", score: 71 },
      { dateLabel: "11/09", score: 74 },
      { dateLabel: "11/28", score: 76, pinnedKeyword: "ワールドツアー解禁", pinnedContext: "live_event", summary: "国内外でニュース拡散" },
      { dateLabel: "12/14", score: 69 },
      { dateLabel: "12/21", score: 72, pinnedKeyword: "アニメ映画主題歌発表", pinnedContext: "news_collab", summary: "アニメ層にも話題波及" },
      { dateLabel: "12/27", score: 69 },
      { dateLabel: "12/28", score: 74, pinnedKeyword: "新曲MV公開", pinnedContext: "music", summary: "年末も音楽話題をキープ" },
    ],
  },
];

export function searchEntities(query: string): TrendEntity[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return [];

  return TREND_ENTITIES.filter((entity) => {
    if (entity.name.toLowerCase().includes(normalized)) return true;
    if (entity.kana.toLowerCase().includes(normalized)) return true;
    if (entity.aliases.some((alias) => alias.toLowerCase().includes(normalized))) {
      return true;
    }
    // 最新の関連ワードにもマッチさせる
    if (
      entity.snapshots.now.relatedKeywords.some((kw) =>
        kw.keyword.toLowerCase().includes(normalized)
      )
    ) {
      return true;
    }
    return false;
  });
}
