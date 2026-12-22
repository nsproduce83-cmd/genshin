import type {
  GenshinCharacter,
  GenshinPlayerResponse,
  ScoreBasis,
} from "./types";

export type SavedUidEntry = {
  uid: string;
  nickname: string;
  level: number;
  updatedAt: string;
  isMine: boolean;
};

export type SavedBuildEntry = {
  id: string;
  savedAt: string;
  uid: string;
  nickname: string;
  scoreBasis: ScoreBasis;
  useCustomEffective?: boolean;
  customEffectiveStats?: string[];
  totalScore: number;
  character: GenshinCharacter;
};

export type SavedPartyEntry = {
  id: string;
  name: string;
  savedAt: string;
  uid: string;
  nickname: string;
  scoreBasis: ScoreBasis;
  members: GenshinCharacter[];
};

const KEYS = {
  UIDS: "nsproduce_genshin_uids_v1",
  BUILDS: "nsproduce_genshin_builds_v1",
  PARTIES: "nsproduce_genshin_parties_v1",
  LAST_PLAYER: "nsproduce_genshin_last_player_v1",
  INSTALL_BANNER_DISMISSED: "nsproduce_genshin_pwa_banner_dismissed_v1",
} as const;

function safeRead<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ストレージ容量超過・プライベートモード時は無視
  }
}

export function loadSavedUids(): SavedUidEntry[] {
  return safeRead<SavedUidEntry[]>(KEYS.UIDS, []);
}

export function saveUidEntry(entry: Omit<SavedUidEntry, "updatedAt" | "isMine">): SavedUidEntry[] {
  const current = loadSavedUids();
  const existing = current.find((item) => item.uid === entry.uid);
  const nextItem: SavedUidEntry = {
    ...entry,
    updatedAt: new Date().toISOString(),
    isMine: existing?.isMine ?? current.length === 0,
  };
  const filtered = current.filter((item) => item.uid !== entry.uid);
  const next = [nextItem, ...filtered].slice(0, 8);
  // マイUIDを先頭に並べる
  next.sort((a, b) => Number(b.isMine) - Number(a.isMine));
  safeWrite(KEYS.UIDS, next);
  return next;
}

export function toggleMyUid(uid: string): SavedUidEntry[] {
  const current = loadSavedUids();
  const next = current.map((item) => ({
    ...item,
    isMine: item.uid === uid ? !item.isMine : false,
  }));
  next.sort((a, b) => Number(b.isMine) - Number(a.isMine));
  safeWrite(KEYS.UIDS, next);
  return next;
}

export function deleteSavedUid(uid: string): SavedUidEntry[] {
  const next = loadSavedUids().filter((item) => item.uid !== uid);
  safeWrite(KEYS.UIDS, next);
  return next;
}

export function loadSavedBuilds(): SavedBuildEntry[] {
  return safeRead<SavedBuildEntry[]>(KEYS.BUILDS, []);
}

export function saveBuildEntry(
  entry: Omit<SavedBuildEntry, "id" | "savedAt">,
  fallbackCurrent?: SavedBuildEntry[]
): SavedBuildEntry[] {
  const fromStorage = loadSavedBuilds();
  const current =
    fromStorage.length > 0 ? fromStorage : (fallbackCurrent ?? []);
  // 同一UID・同一キャラ（ID＋名前＋元素）は最新データで上書きし、別キャラはすべて保持（最大50人）
  const filtered = current.filter(
    (item) =>
      !(
        item.uid === entry.uid &&
        item.character.avatarId === entry.character.avatarId &&
        item.character.name === entry.character.name &&
        item.character.element === entry.character.element
      )
  );
  const nextItem: SavedBuildEntry = {
    ...entry,
    id: `${entry.character.avatarId}-${Date.now()}`,
    savedAt: new Date().toISOString(),
  };
  const next = [nextItem, ...filtered].slice(0, 50);
  safeWrite(KEYS.BUILDS, next);
  return next;
}

export function deleteSavedBuild(id: string): SavedBuildEntry[] {
  const next = loadSavedBuilds().filter((item) => item.id !== id);
  safeWrite(KEYS.BUILDS, next);
  return next;
}

export function loadSavedParties(): SavedPartyEntry[] {
  return safeRead<SavedPartyEntry[]>(KEYS.PARTIES, []);
}

export function savePartyEntry(
  entry: Omit<SavedPartyEntry, "id" | "savedAt">
): SavedPartyEntry[] {
  const current = loadSavedParties();
  const nextItem: SavedPartyEntry = {
    ...entry,
    id: `party-${Date.now()}`,
    savedAt: new Date().toISOString(),
  };
  const next = [nextItem, ...current].slice(0, 15);
  safeWrite(KEYS.PARTIES, next);
  return next;
}

export function deleteSavedParty(id: string): SavedPartyEntry[] {
  const next = loadSavedParties().filter((item) => item.id !== id);
  safeWrite(KEYS.PARTIES, next);
  return next;
}

export const GENSHIN_PLAYER_SCHEMA_VERSION = 2;
export const GENSHIN_PLAYER_CACHE_TTL_MS = 60 * 60 * 1000; // 1時間

type CachedLastPlayer = {
  schemaVersion?: number;
  fetchedAt?: number;
  data?: GenshinPlayerResponse;
};

export function loadLastPlayerWithMeta(): {
  player: GenshinPlayerResponse;
  needsRefresh: boolean;
} | null {
  const raw = safeRead<CachedLastPlayer | GenshinPlayerResponse | null>(
    KEYS.LAST_PLAYER,
    null
  );
  if (!raw) return null;
  // 旧形式（ラッパーなし）の場合は最新スキーマ未対応のため即リフレッシュ対象
  if ("characters" in raw && Array.isArray(raw.characters)) {
    return { player: raw, needsRefresh: true };
  }
  const wrapped = raw as CachedLastPlayer;
  if (!wrapped.data || !Array.isArray(wrapped.data.characters)) return null;
  const expired =
    !wrapped.fetchedAt ||
    Date.now() - wrapped.fetchedAt > GENSHIN_PLAYER_CACHE_TTL_MS;
  const outdated = wrapped.schemaVersion !== GENSHIN_PLAYER_SCHEMA_VERSION;
  return { player: wrapped.data, needsRefresh: expired || outdated };
}

export function loadLastPlayer(): GenshinPlayerResponse | null {
  return loadLastPlayerWithMeta()?.player ?? null;
}

export function saveLastPlayer(player: GenshinPlayerResponse): void {
  if (player.isDemo) return;
  safeWrite<CachedLastPlayer>(KEYS.LAST_PLAYER, {
    schemaVersion: GENSHIN_PLAYER_SCHEMA_VERSION,
    fetchedAt: Date.now(),
    data: player,
  });
}

export function isPwaBannerDismissed(): boolean {
  return safeRead<boolean>(KEYS.INSTALL_BANNER_DISMISSED, false);
}

export function dismissPwaBanner(): void {
  safeWrite(KEYS.INSTALL_BANNER_DISMISSED, true);
}
