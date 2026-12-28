export type TrendCategoryId =
  | "all"
  | "male_idol"
  | "female_idol"
  | "kpop"
  | "vtuber"
  | "actor"
  | "comedy_other";

export type ContextType =
  | "music"
  | "tv_drama"
  | "sns_buzz"
  | "live_event"
  | "news_collab";

export type TimeSlotId =
  | "now"
  | "yesterday"
  | "week_ago"
  | "month_ago"
  | "quarter_ago";

export interface CategoryMeta {
  id: TrendCategoryId;
  label: string;
  shortLabel: string;
  accent: string;
}

export interface ContextMeta {
  id: ContextType;
  label: string;
  color: string;
  bg: string;
  border: string;
}

export interface TimeSlotMeta {
  id: TimeSlotId;
  label: string;
  dateLabel: string;
  subtitle: string;
}

export interface RelatedKeyword {
  keyword: string;
  weight: number; // 1 - 100
  contextType: ContextType;
  note: string;
}

export interface PlatformMetrics {
  xSns: number; // 0 - 100
  youtube: number; // 0 - 100
  search: number; // 0 - 100
  news: number; // 0 - 100
}

export interface TimelinePoint {
  dateLabel: string;
  score: number;
  pinnedKeyword?: string;
  pinnedContext?: ContextType;
  summary?: string;
}

export interface EntitySnapshot {
  score: number; // 0 - 100
  delta: number; // 前回比 (-50 ~ +99)
  primaryContext: ContextType;
  hotSummary: string;
  platformMetrics: PlatformMetrics;
  relatedKeywords: RelatedKeyword[];
}

export interface RelatedVideo {
  videoId: string;
  title: string;
  channelTitle: string;
  thumbnailUrl: string;
  viewCount?: number;
  publishedAt?: string;
}

export interface TrendEntity {
  id: string;
  name: string;
  kana: string;
  monogram: string;
  aliases: string[];
  category: Exclude<TrendCategoryId, "all">;
  tagline: string;
  gradient: [string, string];
  snapshots: Record<TimeSlotId, EntitySnapshot>;
  timeline: TimelinePoint[];
  relatedVideos?: RelatedVideo[];
  isLive?: boolean;
  updatedAt?: string;
}
