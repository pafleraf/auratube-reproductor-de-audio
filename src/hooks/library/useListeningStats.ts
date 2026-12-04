import { useCallback, useEffect, useRef } from 'react';
import { HistoryItem, Track } from '../../types';
import { INITIAL_SUGGESTED_TRACKS } from '../../utils/youtube';
import {
  buildInitialDailyListeningSeconds,
  getLocalDateKey,
} from '../../components/ListeningHistoryChart';
import { STORAGE_KEYS } from '../../domain/storageKeys';
import {
  MAX_DAILY_LISTENING_DAYS,
  pruneDailyListeningRecord,
  recordTrackInHistory,
  reorderHistoryItems,
} from '../../domain/library';
import { usePersistedState } from '../usePersistedState';

const LISTENING_FLUSH_INTERVAL_SEC = 30;

interface UseListeningStatsOptions {
  markEpisodeSeen: (videoId: string) => void;
  notify: (text: string, type?: 'info' | 'error') => void;
}

export function useListeningStats({ markEpisodeSeen, notify }: UseListeningStatsOptions) {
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
    debounceMs: 500,
    deserialize: (raw) => {
      const parsed = JSON.parse(raw) as Record<string, number>;
      return pruneDailyListeningRecord(parsed, MAX_DAILY_LISTENING_DAYS);
    },
    serialize: (val) =>
      JSON.stringify(pruneDailyListeningRecord(val, MAX_DAILY_LISTENING_DAYS)),
  });

  // Accumulate listening seconds in a ref without re-rendering the app every second.
  // Flushes to state/localStorage every 30 seconds, on pause, or on tab hide/unload.
  const pendingListeningRef = useRef<{ dateKey: string; seconds: number }>({
    dateKey: getLocalDateKey(),
    seconds: 0,
  });

  const flushDailyListening = useCallback(() => {
    const pending = pendingListeningRef.current;
    if (pending.seconds <= 0) return;

    const delta = pending.seconds;
    const targetDateKey = pending.dateKey || getLocalDateKey();
    pendingListeningRef.current = {
      dateKey: getLocalDateKey(),
      seconds: 0,
    };

    setDailyListeningSeconds((prev) =>
      pruneDailyListeningRecord(
        {
          ...prev,
          [targetDateKey]: (prev[targetDateKey] ?? 0) + delta,
        },
        MAX_DAILY_LISTENING_DAYS
      )
    );
  }, [setDailyListeningSeconds]);

  const incrementDailyListening = useCallback(() => {
    const todayKey = getLocalDateKey();
    if (
      pendingListeningRef.current.dateKey !== todayKey &&
      pendingListeningRef.current.seconds > 0
    ) {
      flushDailyListening();
    }
    pendingListeningRef.current.dateKey = todayKey;
    pendingListeningRef.current.seconds += 1;

    if (pendingListeningRef.current.seconds >= LISTENING_FLUSH_INTERVAL_SEC) {
      flushDailyListening();
    }
  }, [flushDailyListening]);

  // Ensure any accumulated seconds in the ref are flushed when tab hides or page unloads
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushDailyListening();
      }
    };
    const handlePageHide = () => {
      flushDailyListening();
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handlePageHide);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handlePageHide);
      flushDailyListening();
    };
  }, [flushDailyListening]);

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

  return {
    history,
    setHistory,
    savedPositions,
    setSavedPositions,
    dailyListeningSeconds,
    incrementDailyListening,
    flushDailyListening,
    recordHistory,
    saveTrackPosition,
    reorderHistoryByIds,
    deleteHistoryItem,
    clearHistory,
  };
}
