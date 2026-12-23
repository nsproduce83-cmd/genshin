export type GamePresetId = "genshin" | "hsr" | "zzz" | "mh" | "general";

export interface GamePreset {
  id: GamePresetId;
  name: string;
  shortName: string;
  searchPrefix: string;
  accentColor: string;
  description: string;
  comparisonColumns: string[];
  promptFocus: string;
  sampleQueries: string[];
  labLink?: {
    href: string;
    label: string;
  };
}

export interface YouTubeCandidate {
  videoId: string;
  title: string;
  channelId: string;
  channelTitle: string;
  publishedAt: string;
  thumbnailUrl: string;
  durationSeconds: number;
  durationFormatted: string;
  viewCount: number;
  likeCount: number;
  commentCount: number;
  description: string;
  hasChapters: boolean;
  quantitativeScore: number;
  badges: string[];
}

export interface VideoTimestampItem {
  timeSeconds: number;
  timeLabel: string;
  topic: string;
  detail: string;
  category: string;
}

export interface VideoAnalysisResult {
  videoId: string;
  summary: string;
  keyTakeaways: string[];
  comparisonValues: Record<string, string>;
  timestamps: VideoTimestampItem[];
  qualityScore: number;
  qualityReason: string;
  creatorStyleTags: string[];
  analysisMode: "video" | "metadata_fallback";
}

export interface DivergentPoint {
  topic: string;
  summary: string;
  viewpoints: {
    channelTitle: string;
    videoId: string;
    stance: string;
  }[];
}

export interface ActionStep {
  step: number;
  title: string;
  detail: string;
  refVideoId?: string;
  refChannelTitle?: string;
  refTimeSeconds?: number;
  refTimeLabel?: string;
}

export interface TopicIndexItem {
  videoId: string;
  channelTitle: string;
  videoTitle: string;
  thumbnailUrl: string;
  timeSeconds: number;
  timeLabel: string;
  topic: string;
  detail: string;
}

export interface VideoRankingItem {
  videoId: string;
  title: string;
  channelTitle: string;
  channelId: string;
  thumbnailUrl: string;
  publishedAt: string;
  viewCount: number;
  likeCount: number;
  durationFormatted: string;
  totalRating: number;
  quantitativeScore: number;
  qualityScore: number;
  qualityReason: string;
  creatorStyleTags: string[];
  summary: string;
  analysisMode: "video" | "metadata_fallback";
}

export interface ContextualPrItem {
  id: string;
  tag: string;
  title: string;
  desc: string;
  imageUrl: string;
  amazonQuery: string;
  rakutenQuery: string;
}

export interface SynthesizedGuide {
  gameId: GamePresetId;
  gameName: string;
  query: string;
  generatedAt: string;
  overallConclusion: string;
  consensusPoints: string[];
  divergentPoints: DivergentPoint[];
  actionSteps: ActionStep[];
  comparisonColumns: string[];
  comparisonRows: {
    videoId: string;
    channelTitle: string;
    videoTitle: string;
    totalRating: number;
    values: Record<string, string>;
  }[];
  topicIndex: {
    category: string;
    items: TopicIndexItem[];
  }[];
  videoRankings: VideoRankingItem[];
  contextualPrItems?: ContextualPrItem[];
}
