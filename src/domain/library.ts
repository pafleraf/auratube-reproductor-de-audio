import { ChannelEpisode, HistoryItem, Playlist, SubscribedChannel, Track } from '../types';

const HISTORY_CAP = 60;

function normalizeSearchText(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/**
 * Reorders a track in the Queue while keeping currentIndex pointing to the active Track.
 */
export function reorderQueue(
  queue: Track[],
  currentIndex: number,
  fromIndex: number,
  toIndex: number
): { queue: Track[]; currentIndex: number } {
  if (
    fromIndex === toIndex ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= queue.length ||
    toIndex >= queue.length
  ) {
    return { queue, currentIndex };
  }

  const nextQueue = [...queue];
  const [moved] = nextQueue.splice(fromIndex, 1);
  nextQueue.splice(toIndex, 0, moved);

  let nextIndex = currentIndex;
  if (currentIndex === fromIndex) {
    nextIndex = toIndex;
  } else if (fromIndex < currentIndex && toIndex >= currentIndex) {
    nextIndex = currentIndex - 1;
  } else if (fromIndex > currentIndex && toIndex <= currentIndex) {
    nextIndex = currentIndex + 1;
  }

  return { queue: nextQueue, currentIndex: nextIndex };
}

/**
 * Removes a track from the Queue, enforcing the invariant that at least one Track remains.
 */
export function removeTrackFromQueue(
  queue: Track[],
  currentIndex: number,
  index: number
): {
  queue: Track[];
  currentIndex: number;
  removedCurrent: boolean;
  error?: string;
} {
  if (queue.length <= 1) {
    return {
      queue,
      currentIndex,
      removedCurrent: false,
      error: 'La cola debe mantener al menos una pista activa',
    };
  }
  if (index < 0 || index >= queue.length) {
    return { queue, currentIndex, removedCurrent: false };
  }

  const nextQueue = queue.filter((_, idx) => idx !== index);
  if (index < currentIndex) {
    return {
      queue: nextQueue,
      currentIndex: Math.max(0, currentIndex - 1),
      removedCurrent: false,
    };
  }
  if (index === currentIndex) {
    return {
      queue: nextQueue,
      currentIndex: Math.min(index, nextQueue.length - 1),
      removedCurrent: true,
    };
  }
  return { queue: nextQueue, currentIndex, removedCurrent: false };
}

/**
 * Places one or more tracks at the front of the Queue, deduplicating by videoId.
 */
export function prependTracksToQueue(queue: Track[], incoming: Track[]): Track[] {
  const incomingIds = new Set(incoming.map((t) => t.videoId));
  return [...incoming, ...queue.filter((t) => !incomingIds.has(t.videoId))];
}

/**
 * Appends tracks to the end of the Queue, replacing stale matching entries (e.g. refreshed local VGM blobs).
 */
export function appendTracksToQueue(
  queue: Track[],
  incoming: Track[],
  replaceExisting = false
): { queue: Track[]; addedTracks: Track[] } {
  const next = [...queue];
  const addedTracks: Track[] = [];
  for (const track of incoming) {
    const existingIdx = next.findIndex((item) => item.videoId === track.videoId);
    if (existingIdx !== -1) {
      if (replaceExisting) {
        next[existingIdx] = track;
      }
    } else {
      next.push(track);
      addedTracks.push(track);
    }
  }
  return { queue: next, addedTracks };
}

/**
 * Filters Queue tracks with accent-insensitive substring matching on title and author.
 */
export function filterQueueTracks(
  queue: Track[],
  query: string
): Array<{ track: Track; realIdx: number }> {
  const normQuery = normalizeSearchText(query);
  return queue
    .map((track, realIdx) => ({ track, realIdx }))
    .filter(({ track }) => {
      if (!normQuery) return true;
      return (
        normalizeSearchText(track.title).includes(normQuery) ||
        normalizeSearchText(track.author).includes(normQuery)
      );
    });
}

/**
 * Creates a new Playlist and prepends it to the user's playlists.
 */
export function createPlaylistEntry(
  playlists: Playlist[],
  name: string,
  description: string,
  tracks: Track[] = [],
  now = Date.now()
): { playlists: Playlist[]; created: Playlist } {
  const created: Playlist = {
    id: `pl-${now}`,
    name: name.trim(),
    description,
    createdAt: now,
    tracks: [...tracks],
  };
  return {
    playlists: [created, ...playlists],
    created,
  };
}

/**
 * Adds a Track to a specific Playlist if not already present.
 */
export function addTrackToPlaylistEntry(
  playlists: Playlist[],
  playlistId: string,
  track: Track
): { playlists: Playlist[]; alreadyExists: boolean; playlistName: string } {
  let alreadyExists = false;
  let playlistName = '';
  const next = playlists.map((pl) => {
    if (pl.id !== playlistId) return pl;
    playlistName = pl.name;
    if (pl.tracks.some((t) => t.videoId === track.videoId)) {
      alreadyExists = true;
      return pl;
    }
    return { ...pl, tracks: [...pl.tracks, track] };
  });
  return { playlists: next, alreadyExists, playlistName };
}

/**
 * Reorders tracks inside a Playlist.
 */
export function reorderPlaylistTracks(
  playlists: Playlist[],
  playlistId: string,
  fromIndex: number,
  toIndex: number
): Playlist[] {
  return playlists.map((pl) => {
    if (pl.id !== playlistId) return pl;
    if (
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= pl.tracks.length ||
      toIndex >= pl.tracks.length ||
      fromIndex === toIndex
    ) {
      return pl;
    }
    const nextTracks = [...pl.tracks];
    const [moved] = nextTracks.splice(fromIndex, 1);
    nextTracks.splice(toIndex, 0, moved);
    return { ...pl, tracks: nextTracks };
  });
}

/**
 * Records a Track in Listening History, moving duplicates to the top and capping at 60 items.
 */
export function recordTrackInHistory(
  history: HistoryItem[],
  track: Track,
  positionSec = 0,
  now = Date.now()
): HistoryItem[] {
  const filtered = history.filter((item) => item.track.videoId !== track.videoId);
  return [
    {
      id: `hist-${track.videoId}-${now}`,
      track,
      playedAt: now,
      lastPosition: Math.floor(positionSec),
    },
    ...filtered,
  ].slice(0, HISTORY_CAP);
}

/**
 * Reorders two Listening History items identified by their unique HistoryItem IDs.
 */
export function reorderHistoryItems(
  history: HistoryItem[],
  sourceId: string,
  targetId: string
): HistoryItem[] {
  const realFrom = history.findIndex((item) => item.id === sourceId);
  const realTo = history.findIndex((item) => item.id === targetId);
  if (realFrom === -1 || realTo === -1 || realFrom === realTo) return history;
  const next = [...history];
  const [moved] = next.splice(realFrom, 1);
  next.splice(realTo, 0, moved);
  return next;
}

/**
 * Filters Listening History items by title or author.
 */
export function filterHistoryItems(history: HistoryItem[], query: string): HistoryItem[] {
  const q = query.toLowerCase();
  if (!q) return history;
  return history.filter(
    (item) =>
      item.track.title.toLowerCase().includes(q) || item.track.author.toLowerCase().includes(q)
  );
}

export const MAX_DAILY_LISTENING_DAYS = 90;

/**
 * Prunes a daily listening seconds record (keyed by YYYY-MM-DD) so it retains at most the most recent `maxDays` days.
 */
export function pruneDailyListeningRecord(
  record: Record<string, number>,
  maxDays = MAX_DAILY_LISTENING_DAYS
): Record<string, number> {
  if (!record || typeof record !== 'object') return {};
  const validEntries = Object.entries(record).filter(
    ([key, val]) => /^\d{4}-\d{2}-\d{2}$/.test(key) && typeof val === 'number' && Number.isFinite(val) && val >= 0
  );
  if (validEntries.length <= maxDays) {
    return Object.fromEntries(validEntries);
  }
  validEntries.sort(([a], [b]) => a.localeCompare(b));
  const kept = validEntries.slice(validEntries.length - maxDays);
  return Object.fromEntries(kept);
}

/**
 * Determines whether a Channel Subscription Episode is unseen/new since the previous visit.
 */
export function isEpisodeUnseen(
  ep: ChannelEpisode,
  seenEpisodes: Record<string, boolean>,
  lastConnectionAt: number
): boolean {
  if (seenEpisodes[ep.videoId]) return false;
  return ep.publishedAt >= lastConnectionAt || !seenEpisodes[ep.videoId];
}

/**
 * Computes unseen Episode counts per Channel Subscription and globally.
 */
export function countNewEpisodes(
  subscriptions: SubscribedChannel[],
  seenEpisodes: Record<string, boolean>,
  lastConnectionAt: number
): { counts: Record<string, number>; total: number } {
  const counts: Record<string, number> = {};
  let total = 0;
  for (const ch of subscriptions) {
    const count = ch.episodes.filter((ep) =>
      isEpisodeUnseen(ep, seenEpisodes, lastConnectionAt)
    ).length;
    counts[ch.channelId] = count;
    total += count;
  }
  return { counts, total };
}

/**
 * Builds the sorted chronological Episode feed, prioritizing manual ordering and unseen Episodes.
 */
export function getDisplayedChannelEpisodes(
  subscriptions: SubscribedChannel[],
  selectedChannelFilter: string,
  channelEpisodeOrder: string[],
  seenEpisodes: Record<string, boolean>,
  lastConnectionAt: number
): ChannelEpisode[] {
  const all: ChannelEpisode[] = [];
  for (const ch of subscriptions) {
    if (selectedChannelFilter !== 'all' && ch.channelId !== selectedChannelFilter) continue;
    for (const ep of ch.episodes) {
      all.push(ep);
    }
  }
  const orderMap = new Map<string, number>();
  channelEpisodeOrder.forEach((vid, i) => orderMap.set(vid, i));

  return all.sort((a, b) => {
    const aOrder = orderMap.get(a.videoId);
    const bOrder = orderMap.get(b.videoId);
    if (aOrder !== undefined && bOrder !== undefined) return aOrder - bOrder;
    if (aOrder !== undefined) return -1;
    if (bOrder !== undefined) return 1;
    const aNew = isEpisodeUnseen(a, seenEpisodes, lastConnectionAt) ? 1 : 0;
    const bNew = isEpisodeUnseen(b, seenEpisodes, lastConnectionAt) ? 1 : 0;
    if (aNew !== bNew) return bNew - aNew;
    return b.publishedAt - a.publishedAt;
  });
}

/**
 * Marks all Episodes in the currently filtered Channel Subscriptions as seen.
 */
export function markChannelEpisodesSeen(
  subscriptions: SubscribedChannel[],
  seenEpisodes: Record<string, boolean>,
  selectedChannelFilter: string
): Record<string, boolean> {
  const updated: Record<string, boolean> = { ...seenEpisodes };
  for (const ch of subscriptions) {
    if (selectedChannelFilter !== 'all' && ch.channelId !== selectedChannelFilter) continue;
    for (const ep of ch.episodes) {
      updated[ep.videoId] = true;
    }
  }
  return updated;
}

export interface LibrarySnapshot {
  playlists: Playlist[];
  queue: Track[];
  currentIndex: number;
  savedPositions: Record<string, number>;
  subscriptions: SubscribedChannel[];
  history: HistoryItem[];
}

export interface AuraTubeLibraryBackup {
  app: 'AuraTube';
  version: number;
  exportedAt: number;
  playlists: Playlist[];
  savedQueue: Track[];
  savedPositions: Record<string, number>;
  subscriptions: SubscribedChannel[];
  history: HistoryItem[];
}

/**
 * Creates a serializable JSON backup object from the current localStorage library state.
 */
export function createLibraryBackupPayload(
  snapshot: Omit<LibrarySnapshot, 'currentIndex'>,
  now = Date.now()
): AuraTubeLibraryBackup {
  return {
    app: 'AuraTube',
    version: 2,
    exportedAt: now,
    playlists: snapshot.playlists,
    savedQueue: snapshot.queue,
    savedPositions: snapshot.savedPositions,
    subscriptions: snapshot.subscriptions,
    history: snapshot.history,
  };
}

/**
 * Parses and validates an imported JSON string into a normalized AuraTubeLibraryBackup.
 */
export function parseLibraryBackupJson(rawJson: string): AuraTubeLibraryBackup {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('El archivo seleccionado no es un JSON válido.');
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('El archivo JSON no tiene un formato de copia de seguridad de AuraTube.');
  }

  const candidate = parsed as Record<string, unknown>;
  const playlists = Array.isArray(candidate.playlists) ? (candidate.playlists as Playlist[]) : null;
  const savedQueue = Array.isArray(candidate.savedQueue)
    ? (candidate.savedQueue as Track[])
    : Array.isArray(candidate.queue)
    ? (candidate.queue as Track[])
    : [];

  if (!playlists && savedQueue.length === 0) {
    throw new Error(
      'El archivo JSON no contiene listas de reproducción ni pistas compatibles con AuraTube.'
    );
  }

  const savedPositions =
    candidate.savedPositions &&
    typeof candidate.savedPositions === 'object' &&
    !Array.isArray(candidate.savedPositions)
      ? (candidate.savedPositions as Record<string, number>)
      : {};

  const subscriptions = Array.isArray(candidate.subscriptions)
    ? (candidate.subscriptions as SubscribedChannel[])
    : [];

  const history = Array.isArray(candidate.history) ? (candidate.history as HistoryItem[]) : [];

  const exportedAt =
    typeof candidate.exportedAt === 'number'
      ? candidate.exportedAt
      : typeof candidate.updatedAt === 'number'
      ? candidate.updatedAt
      : Date.now();

  return {
    app: 'AuraTube',
    version: typeof candidate.version === 'number' ? candidate.version : 2,
    exportedAt,
    playlists: playlists ?? [],
    savedQueue,
    savedPositions,
    subscriptions,
    history,
  };
}

/**
 * Applies an imported JSON Library Backup onto the current localStorage library snapshot via either 'merge' or 'replace'.
 */
export function applyLibraryBackupToState(
  current: LibrarySnapshot,
  backup: AuraTubeLibraryBackup,
  mode: 'merge' | 'replace'
): LibrarySnapshot & { selectedPlaylistId?: string; summaryMessage: string } {
  if (mode === 'replace') {
    return {
      playlists: backup.playlists.length > 0 ? backup.playlists : current.playlists,
      selectedPlaylistId: backup.playlists[0]?.id,
      queue: backup.savedQueue.length > 0 ? backup.savedQueue : current.queue,
      currentIndex: backup.savedQueue.length > 0 ? 0 : current.currentIndex,
      savedPositions: backup.savedPositions ? { ...backup.savedPositions } : current.savedPositions,
      subscriptions:
        backup.subscriptions.length > 0 ? backup.subscriptions : current.subscriptions,
      history: backup.history.length > 0 ? backup.history.slice(0, HISTORY_CAP) : current.history,
      summaryMessage: `Biblioteca restaurada desde archivo JSON (${backup.playlists.length} listas y ${backup.savedQueue.length} pistas)`,
    };
  }

  // Merge playlists without duplicating tracks
  const mergedPlaylists = [...current.playlists];
  for (const remotePl of backup.playlists) {
    const existingIdx = mergedPlaylists.findIndex(
      (p) =>
        p.id === remotePl.id || p.name.toLowerCase() === remotePl.name.toLowerCase()
    );
    if (existingIdx === -1) {
      mergedPlaylists.push(remotePl);
    } else {
      const currentTracks = mergedPlaylists[existingIdx].tracks;
      const seenIds = new Set(currentTracks.map((t) => t.videoId));
      const newTracks = (remotePl.tracks || []).filter((t) => !seenIds.has(t.videoId));
      mergedPlaylists[existingIdx] = {
        ...mergedPlaylists[existingIdx],
        tracks: [...currentTracks, ...newTracks],
      };
    }
  }

  // Merge Queue
  const existingQueueIds = new Set(current.queue.map((t) => t.videoId));
  const mergedQueue = [
    ...current.queue,
    ...backup.savedQueue.filter((t) => !existingQueueIds.has(t.videoId)),
  ];

  // Merge saved positions (local progress takes precedence over older imported progress)
  const mergedPositions = backup.savedPositions
    ? { ...backup.savedPositions, ...current.savedPositions }
    : current.savedPositions;

  // Merge Channel Subscriptions
  const existingSubIds = new Set(current.subscriptions.map((s) => s.channelId));
  const mergedSubscriptions = [
    ...current.subscriptions,
    ...backup.subscriptions.filter((s) => !existingSubIds.has(s.channelId)),
  ];

  // Merge History items without duplicating tracks
  const existingHistoryVideoIds = new Set(current.history.map((h) => h.track?.videoId));
  const mergedHistory = [
    ...current.history,
    ...(backup.history || []).filter(
      (h) => h.track?.videoId && !existingHistoryVideoIds.has(h.track.videoId)
    ),
  ].slice(0, HISTORY_CAP);

  return {
    playlists: mergedPlaylists,
    queue: mergedQueue,
    currentIndex: current.currentIndex,
    savedPositions: mergedPositions,
    subscriptions: mergedSubscriptions,
    history: mergedHistory,
    summaryMessage: `Archivo JSON fusionado en localStorage (${backup.playlists.length} listas y ${backup.savedQueue.length} pistas procesadas)`,
  };
}
