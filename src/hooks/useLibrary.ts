import { useCallback, useRef, useState } from 'react';
import { Playlist, Track } from '../types';
import { INITIAL_SUGGESTED_TRACKS } from '../utils/youtube';
import { STORAGE_KEYS } from '../domain/storageKeys';
import {
  AuraTubeLibraryBackup,
  addTrackToPlaylistEntry,
  appendTracksToQueue,
  applyLibraryBackupToState,
  createPlaylistEntry,
  prependTracksToQueue,
  removeTrackFromQueue,
  reorderPlaylistTracks,
  reorderQueue,
} from '../domain/library';
import { usePersistedState } from './usePersistedState';
import { useChannelSubscriptions } from './library/useChannelSubscriptions';
import { useListeningStats } from './library/useListeningStats';

interface UseLibraryOptions {
  notify: (text: string, type?: 'info' | 'error') => void;
}

export function useLibrary({ notify }: UseLibraryOptions) {
  // Persisted Queue & Active Index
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

  // Persisted Custom Playlists
  const [playlists, setPlaylists] = usePersistedState<Playlist[]>(STORAGE_KEYS.PLAYLISTS, () => [
    {
      id: 'pl-default-focus',
      name: 'Sesiones Deep Focus',
      description: 'Audio continuo para concentración con pantalla apagada',
      createdAt: Date.now() - 86400 * 1000,
      tracks: INITIAL_SUGGESTED_TRACKS.slice(0, 2),
    },
  ]);

  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(null);

  const currentTrack: Track | undefined = queue[currentIndex] || queue[0];
  const activePlaylist =
    playlists.find((p) => p.id === selectedPlaylistId) || playlists[0] || null;

  // Sub-hook 1: Channel Subscriptions & Episode Feed
  const channels = useChannelSubscriptions({ currentTrack, notify });

  // Sub-hook 2: Listening History, Resume Positions & Ref-Batched 90-Day Daily Listening Stats
  const stats = useListeningStats({
    markEpisodeSeen: channels.markEpisodeSeen,
    notify,
  });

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
      channels.markEpisodeSeen(track.videoId);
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
    [queue, channels, notify, setQueue, triggerQueueItemSlideIn]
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

  // Local JSON Backup Import (Merge or Replace into localStorage)
  const importLibraryBackup = useCallback(
    (backup: AuraTubeLibraryBackup, mode: 'merge' | 'replace') => {
      const next = applyLibraryBackupToState(
        {
          playlists,
          queue,
          currentIndex,
          savedPositions: stats.savedPositions,
          subscriptions: channels.subscriptions,
          history: stats.history,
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
      stats.setSavedPositions(next.savedPositions);
      channels.setSubscriptions(next.subscriptions);
      stats.setHistory(next.history);
      notify(next.summaryMessage);
    },
    [
      playlists,
      queue,
      currentIndex,
      stats,
      channels,
      setPlaylists,
      setQueue,
      setCurrentIndex,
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
    history: stats.history,
    savedPositions: stats.savedPositions,
    dailyListeningSeconds: stats.dailyListeningSeconds,
    incrementDailyListening: stats.incrementDailyListening,
    flushDailyListening: stats.flushDailyListening,
    recordHistory: stats.recordHistory,
    saveTrackPosition: stats.saveTrackPosition,
    reorderHistoryByIds: stats.reorderHistoryByIds,
    deleteHistoryItem: stats.deleteHistoryItem,
    clearHistory: stats.clearHistory,
    subscriptions: channels.subscriptions,
    selectedChannelFilter: channels.selectedChannelFilter,
    setSelectedChannelFilter: channels.setSelectedChannelFilter,
    isSubscribingChannel: channels.isSubscribingChannel,
    isRefreshingFeed: channels.isRefreshingFeed,
    isEpisodeNew: channels.isEpisodeNew,
    markEpisodeSeen: channels.markEpisodeSeen,
    newCountByChannel: channels.newCountByChannel,
    displayedChannelEpisodes: channels.displayedChannelEpisodes,
    isCurrentAuthorSubscribed: channels.isCurrentAuthorSubscribed,
    subscribeByQuery: channels.subscribeByQuery,
    toggleSubscribeCurrentTrack: channels.toggleSubscribeCurrentTrack,
    unsubscribeChannel: channels.unsubscribeChannel,
    markAllEpisodesAsSeen: channels.markAllEpisodesAsSeen,
    refreshChannelsFeed: channels.refreshChannelsFeed,
    reorderChannelEpisode: channels.reorderChannelEpisode,
    deleteChannelEpisode: channels.deleteChannelEpisode,
    queueListRef,
    newlyQueuedVideoId,
    triggerQueueItemSlideIn,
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
    importLibraryBackup,
  };
}
