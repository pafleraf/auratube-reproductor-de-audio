import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChannelEpisode, HistoryItem, Playlist, SubscribedChannel, Track } from '../types';
import { AuraTubeDriveBackup } from '../services/googleDriveSync';
import {
  INITIAL_SUBSCRIBED_CHANNELS,
  INITIAL_SUGGESTED_TRACKS,
  resolveYouTubeChannelFeed,
} from '../utils/youtube';
import {
  buildInitialDailyListeningSeconds,
  getLocalDateKey,
} from '../components/ListeningHistoryChart';
import { STORAGE_KEYS } from '../domain/storageKeys';
import {
  addTrackToPlaylistEntry,
  appendTracksToQueue,
  applyDriveBackupToLibrary,
  countNewEpisodes,
  createPlaylistEntry,
  getDisplayedChannelEpisodes,
  isEpisodeUnseen,
  markChannelEpisodesSeen,
  prependTracksToQueue,
  recordTrackInHistory,
  removeTrackFromQueue,
  reorderHistoryItems,
  reorderPlaylistTracks,
  reorderQueue,
} from '../domain/library';
import { usePersistedState } from './usePersistedState';

interface UseLibraryOptions {
  notify: (text: string, type?: 'info' | 'error') => void;
}

export function useLibrary({ notify }: UseLibraryOptions) {
  // Last connection timestamp (captured from previous session before updating)
  const [lastConnectionAt, setLastConnectionAt] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.LAST_CONNECTION);
      const parsed = saved ? parseInt(saved, 10) : 0;
      if (parsed > 0) return parsed;
    } catch {
      // fallback
    }
    return Date.now() - 12 * 3600 * 1000;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.LAST_CONNECTION, String(Date.now()));
    } catch {
      // ignore
    }
  }, []);

  // Persisted Collections
  const [queue, setQueue] = usePersistedState<Track[]>(
    STORAGE_KEYS.QUEUE,
    INITIAL_SUGGESTED_TRACKS,
    {
      deserialize: (raw) => {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_SUGGESTED_TRACKS;
      },
    }
  );

  const [currentIndex, setCurrentIndex] = usePersistedState<number>(
    STORAGE_KEYS.CURRENT_INDEX,
    0,
    {
      debounceMs: 120,
      serialize: (val) => String(val),
      deserialize: (raw) => {
        const parsed = parseInt(raw, 10);
        return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
      },
    }
  );

  const [playlists, setPlaylists] = usePersistedState<Playlist[]>(STORAGE_KEYS.PLAYLISTS, () => [
    {
      id: 'pl-default-focus',
      name: 'Sesiones Deep Focus',
      description: 'Audio continuo para concentración con pantalla apagada',
      createdAt: Date.now() - 86400 * 1000,
      tracks: INITIAL_SUGGESTED_TRACKS.slice(0, 2),
    },
  ]);

  const [history, setHistory] = usePersistedState<HistoryItem[]>(
    STORAGE_KEYS.HISTORY,
    () => [
      {
        id: 'hist-initial-1',
        track: INITIAL_SUGGESTED_TRACKS[0],
        playedAt: Date.now() - 1800 * 1000,
        lastPosition: 45,
      },
    ],
    {
      serialize: (items) => JSON.stringify(items.slice(0, 60)),
    }
  );

  const [savedPositions, setSavedPositions] = usePersistedState<Record<string, number>>(
    STORAGE_KEYS.POSITIONS,
    {},
    { debounceMs: 400 }
  );

  const [dailyListeningSeconds, setDailyListeningSeconds] = usePersistedState<
    Record<string, number>
  >(STORAGE_KEYS.DAILY_LISTENING, buildInitialDailyListeningSeconds, {
    debounceMs: 1000,
  });

  const [subscriptions, setSubscriptions] = usePersistedState<SubscribedChannel[]>(
    STORAGE_KEYS.SUBSCRIPTIONS,
    INITIAL_SUBSCRIBED_CHANNELS,
    {
      deserialize: (raw) => {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_SUBSCRIBED_CHANNELS;
      },
    }
  );

  const [seenEpisodes, setSeenEpisodes] = usePersistedState<Record<string, boolean>>(
    STORAGE_KEYS.SEEN_EPISODES,
    {
      '5qap5aO4i9A': true,
      DWcJFNfaw9c: true,
    }
  );

  // Workspace selection & channel async states
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(null);
  const [selectedChannelFilter, setSelectedChannelFilter] = useState<string>('all');
  const [channelEpisodeOrder, setChannelEpisodeOrder] = useState<string[]>([]);
  const [isSubscribingChannel, setIsSubscribingChannel] = useState(false);
  const [isRefreshingFeed, setIsRefreshingFeed] = useState(false);

  // Queue slide-in highlight animation
  const queueListRef = useRef<HTMLDivElement | null>(null);
  const [newlyQueuedVideoId, setNewlyQueuedVideoId] = useState<string | null>(null);
  const newlyQueuedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const triggerQueueItemSlideIn = useCallback((videoId: string, scrollToBottom = false) => {
    if (newlyQueuedTimerRef.current) {
      clearTimeout(newlyQueuedTimerRef.current);
    }
    setNewlyQueuedVideoId(videoId);
    if (scrollToBottom) {
      requestAnimationFrame(() => {
        const listEl = queueListRef.current;
        if (listEl) {
          listEl.scrollTo({ top: listEl.scrollHeight, behavior: 'smooth' });
        }
      });
    }
    newlyQueuedTimerRef.current = setTimeout(() => {
      setNewlyQueuedVideoId((prev) => (prev === videoId ? null : prev));
    }, 1400);
  }, []);

  const currentTrack: Track | undefined = queue[currentIndex] || queue[0];

  const activePlaylist =
    playlists.find((p) => p.id === selectedPlaylistId) || playlists[0] || null;

  const isEpisodeNew = useCallback(
    (ep: ChannelEpisode): boolean => isEpisodeUnseen(ep, seenEpisodes, lastConnectionAt),
    [seenEpisodes, lastConnectionAt]
  );

  const markEpisodeSeen = useCallback(
    (videoId: string) => {
      setSeenEpisodes((prev) => {
        if (prev[videoId]) return prev;
        return { ...prev, [videoId]: true };
      });
    },
    [setSeenEpisodes]
  );

  const newCountByChannel = useMemo(
    () => countNewEpisodes(subscriptions, seenEpisodes, lastConnectionAt),
    [subscriptions, seenEpisodes, lastConnectionAt]
  );

  const displayedChannelEpisodes = useMemo(
    () =>
      getDisplayedChannelEpisodes(
        subscriptions,
        selectedChannelFilter,
        channelEpisodeOrder,
        seenEpisodes,
        lastConnectionAt
      ),
    [subscriptions, selectedChannelFilter, channelEpisodeOrder, seenEpisodes, lastConnectionAt]
  );

  const isCurrentAuthorSubscribed = useMemo(() => {
    if (!currentTrack) return false;
    return subscriptions.some(
      (ch) =>
        ch.name.toLowerCase() === currentTrack.author.toLowerCase() ||
        (currentTrack.channelId && ch.channelId === currentTrack.channelId)
    );
  }, [currentTrack, subscriptions]);

  // History & Tracking Mutations
  const recordHistory = useCallback(
    (track: Track, pos = 0) => {
      markEpisodeSeen(track.videoId);
      setHistory((prev) => recordTrackInHistory(prev, track, pos));
    },
    [markEpisodeSeen, setHistory]
  );

  const saveTrackPosition = useCallback(
    (videoId: string, flooredSec: number) => {
      setSavedPositions((prev) =>
        prev[videoId] === flooredSec ? prev : { ...prev, [videoId]: flooredSec }
      );
    },
    [setSavedPositions]
  );

  const incrementDailyListening = useCallback(() => {
    const todayKey = getLocalDateKey();
    setDailyListeningSeconds((prev) => ({
      ...prev,
      [todayKey]: (prev[todayKey] ?? 0) + 1,
    }));
  }, [setDailyListeningSeconds]);

  // Queue Mutations
  const reorderQueueTrack = useCallback(
    (fromIndex: number, toIndex: number) => {
      if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0) return;
      const result = reorderQueue(queue, currentIndex, fromIndex, toIndex);
      setQueue(result.queue);
      setCurrentIndex(result.currentIndex);
    },
    [queue, currentIndex, setQueue, setCurrentIndex]
  );

  const removeQueueTrack = useCallback(
    (index: number): { removedCurrent: boolean; nextIndex: number } => {
      const result = removeTrackFromQueue(queue, currentIndex, index);
      if (result.error) {
        notify(result.error, 'error');
        return { removedCurrent: false, nextIndex: currentIndex };
      }
      setQueue(result.queue);
      setCurrentIndex(result.currentIndex);
      return { removedCurrent: result.removedCurrent, nextIndex: result.currentIndex };
    },
    [queue, currentIndex, notify, setQueue, setCurrentIndex]
  );

  const prependTracksAndSelect = useCallback(
    (tracks: Track[]) => {
      if (tracks.length === 0) return;
      setQueue((prev) => prependTracksToQueue(prev, tracks));
      setCurrentIndex(0);
      triggerQueueItemSlideIn(tracks[0].videoId, false);
    },
    [setQueue, setCurrentIndex, triggerQueueItemSlideIn]
  );

  const appendTracks = useCallback(
    (tracks: Track[], replaceExisting = false) => {
      if (tracks.length === 0) return { addedCount: 0 };
      const { queue: nextQueue, addedTracks } = appendTracksToQueue(queue, tracks, replaceExisting);
      setQueue(nextQueue);
      if (replaceExisting || addedTracks.length > 0) {
        const highlightId =
          addedTracks.length > 0
            ? addedTracks[addedTracks.length - 1].videoId
            : tracks[tracks.length - 1].videoId;
        triggerQueueItemSlideIn(highlightId, true);
      }
      return { addedCount: addedTracks.length };
    },
    [queue, setQueue, triggerQueueItemSlideIn]
  );

  const enqueueSingleTrack = useCallback(
    (track: Track, duplicateMsg = 'El vídeo ya está en la cola') => {
      markEpisodeSeen(track.videoId);
      const alreadyExists = queue.some((t) => t.videoId === track.videoId);
      if (alreadyExists) {
        notify(duplicateMsg);
        return false;
      }
      setQueue((prev) => [...prev, track]);
      triggerQueueItemSlideIn(track.videoId, true);
      notify(`Añadido a la cola: ${track.title}`);
      return true;
    },
    [queue, markEpisodeSeen, notify, setQueue, triggerQueueItemSlideIn]
  );

  const saveQueueAsPlaylist = useCallback(
    (onSwitchToPlaylists: () => void) => {
      if (queue.length === 0) return;
      const dateLabel = new Date().toLocaleDateString('es-ES', {
        day: '2-digit',
        month: 'short',
      });
      const { playlists: nextPlaylists, created } = createPlaylistEntry(
        playlists,
        `Cola guardada (${dateLabel})`,
        `${queue.length} pistas de audio`,
        queue
      );
      setPlaylists(nextPlaylists);
      setSelectedPlaylistId(created.id);
      onSwitchToPlaylists();
      notify(`Cola guardada como lista "${created.name}"`);
    },
    [queue, playlists, setPlaylists, notify]
  );

  // Playlist Mutations
  const createPlaylist = useCallback(
    (name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      const { playlists: nextPlaylists, created } = createPlaylistEntry(
        playlists,
        trimmed,
        'Lista personalizada'
      );
      setPlaylists(nextPlaylists);
      setSelectedPlaylistId(created.id);
      notify(`Lista "${trimmed}" creada`);
    },
    [playlists, setPlaylists, notify]
  );

  const addTrackToPlaylist = useCallback(
    (playlistId: string, track: Track) => {
      const { playlists: nextPlaylists, alreadyExists, playlistName } = addTrackToPlaylistEntry(
        playlists,
        playlistId,
        track
      );
      setPlaylists(nextPlaylists);
      if (alreadyExists) {
        notify(`"${track.title}" ya está en ${playlistName}`);
      } else if (playlistName) {
        notify(`Añadido a ${playlistName}`);
      }
    },
    [playlists, setPlaylists, notify]
  );

  const createPlaylistWithTrack = useCallback(
    (name: string, description: string, track: Track) => {
      const { playlists: nextPlaylists } = createPlaylistEntry(playlists, name, description, [
        track,
      ]);
      setPlaylists(nextPlaylists);
      notify(`Lista "${name}" creada con 1 pista`);
    },
    [playlists, setPlaylists, notify]
  );

  const deletePlaylist = useCallback(
    (id: string) => {
      setPlaylists((prev) => prev.filter((pl) => pl.id !== id));
      if (selectedPlaylistId === id) setSelectedPlaylistId(null);
      notify('Lista eliminada');
    },
    [selectedPlaylistId, setPlaylists, notify]
  );

  const removeTrackFromPlaylist = useCallback(
    (playlistId: string, videoId: string) => {
      setPlaylists((prev) =>
        prev.map((pl) =>
          pl.id === playlistId
            ? { ...pl, tracks: pl.tracks.filter((t) => t.videoId !== videoId) }
            : pl
        )
      );
      notify('Vídeo eliminado de la lista');
    },
    [setPlaylists, notify]
  );

  const reorderPlaylistTrack = useCallback(
    (playlistId: string, fromIndex: number, toIndex: number) => {
      setPlaylists((prev) => reorderPlaylistTracks(prev, playlistId, fromIndex, toIndex));
    },
    [setPlaylists]
  );

  // Channel Mutations
  const subscribeByQuery = useCallback(
    async (queryText: string) => {
      const trimmed = queryText.trim();
      if (!trimmed) {
        notify('Escribe el nombre del canal, @handle o enlace de YouTube', 'error');
        return false;
      }

      setIsSubscribingChannel(true);
      try {
        const channelData = await resolveYouTubeChannelFeed(trimmed);
        setSubscriptions((prev) => {
          const exists = prev.some(
            (c) =>
              c.channelId === channelData.channelId ||
              c.name.toLowerCase() === channelData.name.toLowerCase()
          );
          if (exists) {
            notify(`Ya estás suscrito a ${channelData.name}`);
            return prev;
          }
          notify(
            `Suscrito a ${channelData.name} (${channelData.episodes.length} episodios sincronizados)`
          );
          return [channelData, ...prev];
        });
        setSelectedChannelFilter(channelData.channelId);
        return true;
      } catch (err) {
        notify(err instanceof Error ? err.message : 'No se pudo suscribir al canal', 'error');
        return false;
      } finally {
        setIsSubscribingChannel(false);
      }
    },
    [notify, setSubscriptions]
  );

  const toggleSubscribeCurrentTrack = useCallback(
    async (onOpenChannels: () => void) => {
      if (!currentTrack) return;
      if (isCurrentAuthorSubscribed) {
        const matched = subscriptions.find(
          (ch) =>
            ch.name.toLowerCase() === currentTrack.author.toLowerCase() ||
            (currentTrack.channelId && ch.channelId === currentTrack.channelId)
        );
        if (matched) {
          setSelectedChannelFilter(matched.channelId);
          onOpenChannels();
        }
        return;
      }
      await subscribeByQuery(currentTrack.author);
    },
    [currentTrack, isCurrentAuthorSubscribed, subscriptions, subscribeByQuery]
  );

  const unsubscribeChannel = useCallback(
    (channelId: string, name: string) => {
      setSubscriptions((prev) => prev.filter((c) => c.channelId !== channelId));
      if (selectedChannelFilter === channelId) {
        setSelectedChannelFilter('all');
      }
      notify(`Suscripción a ${name} cancelada`);
    },
    [selectedChannelFilter, setSubscriptions, notify]
  );

  const markAllEpisodesAsSeen = useCallback(() => {
    setSeenEpisodes((prev) =>
      markChannelEpisodesSeen(subscriptions, prev, selectedChannelFilter)
    );
    setLastConnectionAt(Date.now());
    notify('Todos los episodios marcados como vistos');
  }, [subscriptions, selectedChannelFilter, setSeenEpisodes, notify]);

  const refreshChannelsFeed = useCallback(async () => {
    if (subscriptions.length === 0) return;
    setIsRefreshingFeed(true);
    try {
      const refreshed = await Promise.all(
        subscriptions.map(async (ch): Promise<SubscribedChannel> => {
          try {
            const latest = await resolveYouTubeChannelFeed(ch.handle || ch.name);
            const existingIds = new Set(ch.episodes.map((e) => e.videoId));
            const mergedEpisodes = [...ch.episodes];
            for (const ep of latest.episodes) {
              if (!existingIds.has(ep.videoId)) {
                mergedEpisodes.unshift({
                  ...ep,
                  publishedAt: Date.now(),
                });
              }
            }
            return {
              ...ch,
              lastCheckedAt: Date.now(),
              episodes: mergedEpisodes,
            };
          } catch {
            return ch;
          }
        })
      );
      setSubscriptions(refreshed);
      notify('Feed de canales actualizado con éxito');
    } finally {
      setIsRefreshingFeed(false);
    }
  }, [subscriptions, setSubscriptions, notify]);

  const reorderChannelEpisode = useCallback(
    (fromIndex: number, toIndex: number) => {
      if (
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= displayedChannelEpisodes.length ||
        toIndex >= displayedChannelEpisodes.length ||
        fromIndex === toIndex
      ) {
        return;
      }
      const currentOrder = displayedChannelEpisodes.map((ep) => ep.videoId);
      const [moved] = currentOrder.splice(fromIndex, 1);
      currentOrder.splice(toIndex, 0, moved);
      setChannelEpisodeOrder(currentOrder);
    },
    [displayedChannelEpisodes]
  );

  const deleteChannelEpisode = useCallback(
    (channelId: string, videoId: string) => {
      setSubscriptions((prev) =>
        prev.map((ch) =>
          ch.channelId === channelId
            ? { ...ch, episodes: ch.episodes.filter((ep) => ep.videoId !== videoId) }
            : ch
        )
      );
      setChannelEpisodeOrder((prev) => prev.filter((id) => id !== videoId));
      notify('Vídeo eliminado del canal');
    },
    [setSubscriptions, notify]
  );

  // History Mutations
  const reorderHistoryByIds = useCallback(
    (sourceId: string, targetId: string) => {
      setHistory((prev) => reorderHistoryItems(prev, sourceId, targetId));
    },
    [setHistory]
  );

  const deleteHistoryItem = useCallback(
    (itemId: string) => {
      setHistory((prev) => prev.filter((item) => item.id !== itemId));
      notify('Vídeo eliminado del historial');
    },
    [setHistory, notify]
  );

  const clearHistory = useCallback(() => {
    setHistory([]);
    notify('Historial de escucha borrado');
  }, [setHistory, notify]);

  // Google Drive Sync Restoration / Merge
  const restoreFromGoogleDrive = useCallback(
    (backup: AuraTubeDriveBackup, mode: 'merge' | 'replace') => {
      const next = applyDriveBackupToLibrary(
        {
          playlists,
          queue,
          currentIndex,
          savedPositions,
          subscriptions,
          history,
        },
        backup,
        mode
      );

      setPlaylists(next.playlists);
      if (next.selectedPlaylistId) {
        setSelectedPlaylistId(next.selectedPlaylistId);
      }
      setQueue(next.queue);
      setCurrentIndex(next.currentIndex);
      setSavedPositions(next.savedPositions);
      setSubscriptions(next.subscriptions);
      setHistory(next.history);
      notify(next.summaryMessage);
    },
    [
      playlists,
      queue,
      currentIndex,
      savedPositions,
      subscriptions,
      history,
      setPlaylists,
      setQueue,
      setCurrentIndex,
      setSavedPositions,
      setSubscriptions,
      setHistory,
      notify,
    ]
  );

  return {
    queue,
    setQueue,
    currentIndex,
    setCurrentIndex,
    currentTrack,
    playlists,
    selectedPlaylistId,
    setSelectedPlaylistId,
    activePlaylist,
    history,
    savedPositions,
    dailyListeningSeconds,
    subscriptions,
    selectedChannelFilter,
    setSelectedChannelFilter,
    isSubscribingChannel,
    isRefreshingFeed,
    queueListRef,
    newlyQueuedVideoId,
    triggerQueueItemSlideIn,
    isEpisodeNew,
    markEpisodeSeen,
    newCountByChannel,
    displayedChannelEpisodes,
    isCurrentAuthorSubscribed,
    recordHistory,
    saveTrackPosition,
    incrementDailyListening,
    reorderQueueTrack,
    removeQueueTrack,
    prependTracksAndSelect,
    appendTracks,
    enqueueSingleTrack,
    saveQueueAsPlaylist,
    createPlaylist,
    addTrackToPlaylist,
    createPlaylistWithTrack,
    deletePlaylist,
    removeTrackFromPlaylist,
    reorderPlaylistTrack,
    subscribeByQuery,
    toggleSubscribeCurrentTrack,
    unsubscribeChannel,
    markAllEpisodesAsSeen,
    refreshChannelsFeed,
    reorderChannelEpisode,
    deleteChannelEpisode,
    reorderHistoryByIds,
    deleteHistoryItem,
    clearHistory,
    restoreFromGoogleDrive,
  };
}
