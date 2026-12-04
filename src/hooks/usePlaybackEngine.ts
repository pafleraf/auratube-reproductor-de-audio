import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RepeatMode, Track } from '../types';
import {
  AudioQualityEstimate,
  mapYouTubeQualityToAudioEstimate,
} from '../components/YouTubeAudioBridge';
import { SPEED_OPTIONS, STORAGE_KEYS } from '../domain/storageKeys';
import {
  SILENT_CARRIER_URL,
  getNextRepeatMode,
  resolveNextTrackIndex,
  resolvePrevTrackAction,
  resolveTrackAudioSource,
} from '../domain/playback';
import { getClientSilentCarrierBlobUrl } from '../utils/silentCarrier';
import { usePersistedState } from './usePersistedState';
import { useSleepTimer } from './useSleepTimer';
import { useMediaSession } from './useMediaSession';
import {
  COMPRESSOR_PRESETS,
  DEFAULT_COMPRESSOR_SETTINGS,
  DynamicCompressorPreset,
  DynamicCompressorSettings,
  useAudioCompressor,
} from './useAudioCompressor';

interface UsePlaybackEngineOptions {
  queue: Track[];
  currentIndex: number;
  currentTrack: Track | undefined;
  savedPositions: Record<string, number>;
  setCurrentIndex: (index: number) => void;
  markEpisodeSeen: (videoId: string) => void;
  recordHistory: (track: Track, pos?: number) => void;
  saveTrackPosition: (videoId: string, sec: number) => void;
  incrementDailyListening: () => void;
  flushDailyListening?: () => void;
  notify: (text: string, type?: 'info' | 'error') => void;
}

export function usePlaybackEngine({
  queue,
  currentIndex,
  currentTrack,
  savedPositions,
  setCurrentIndex,
  markEpisodeSeen,
  recordHistory,
  saveTrackPosition,
  incrementDailyListening,
  flushDailyListening,
  notify,
}: UsePlaybackEngineOptions) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const pendingStartPosRef = useRef<number>(0);
  const lastSavedSecRef = useRef<number>(-1);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [isBridgeActive, setIsBridgeActive] = useState(false);
  const [audioQuality, setAudioQuality] = useState<AudioQualityEstimate>(() => {
    const navConn = (
      navigator as Navigator & {
        connection?: { saveData?: boolean; effectiveType?: string; downlink?: number };
      }
    ).connection;
    if (navConn?.saveData || navConn?.effectiveType === '2g') {
      return mapYouTubeQualityToAudioEstimate('small');
    }
    if (navConn?.effectiveType === '3g' || (navConn?.downlink && navConn.downlink < 1.5)) {
      return mapYouTubeQualityToAudioEstimate('medium');
    }
    return mapYouTubeQualityToAudioEstimate('hd1080');
  });
  const [seekTrigger, setSeekTrigger] = useState<{ time: number; seq: number } | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('off');

  const [playbackRate, setPlaybackRate] = usePersistedState<number>(STORAGE_KEYS.SPEED, 1, {
    debounceMs: 120,
    serialize: (val) => String(val),
    deserialize: (raw) => {
      const num = parseFloat(raw);
      return (SPEED_OPTIONS as readonly number[]).includes(num) ? num : 1;
    },
  });

  const [compressorSettings, setCompressorSettings] =
    usePersistedState<DynamicCompressorSettings>(
      STORAGE_KEYS.COMPRESSOR,
      DEFAULT_COMPRESSOR_SETTINGS,
      {
        debounceMs: 120,
        deserialize: (raw) => {
          const parsed = JSON.parse(raw) as Partial<DynamicCompressorSettings>;
          const presetKey: DynamicCompressorPreset =
            parsed.preset === 'soft' ||
            parsed.preset === 'balanced' ||
            parsed.preset === 'broadcast'
              ? parsed.preset
              : 'balanced';
          const base = COMPRESSOR_PRESETS[presetKey];
          return {
            enabled: Boolean(parsed.enabled),
            preset: presetKey,
            thresholdDb:
              typeof parsed.thresholdDb === 'number' ? parsed.thresholdDb : base.thresholdDb,
            ratio: typeof parsed.ratio === 'number' ? parsed.ratio : base.ratio,
            kneeDb: typeof parsed.kneeDb === 'number' ? parsed.kneeDb : base.kneeDb,
            attackMs: typeof parsed.attackMs === 'number' ? parsed.attackMs : base.attackMs,
            releaseMs: typeof parsed.releaseMs === 'number' ? parsed.releaseMs : base.releaseMs,
            makeupGainDb:
              typeof parsed.makeupGainDb === 'number' ? parsed.makeupGainDb : base.makeupGainDb,
          };
        },
      }
    );

  // Unregister any stale dev Service Worker that could block audio Range requests
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .getRegistrations()
        .then((regs) => {
          for (const reg of regs) {
            if (reg.active?.scriptURL.includes('dev-sw')) {
              reg.unregister().catch(() => {});
            }
          }
        })
        .catch(() => {});
    }
  }, []);

  // Accumulate daily listening seconds in ref while playing; flush every 30s or immediately on pause
  useEffect(() => {
    if (!isPlaying) {
      flushDailyListening?.();
      return;
    }
    const interval = setInterval(incrementDailyListening, 1000);
    return () => {
      clearInterval(interval);
      flushDailyListening?.();
    };
  }, [isPlaying, incrementDailyListening, flushDailyListening]);

  // Failsafe so isBuffering never stays stuck
  useEffect(() => {
    if (!isBuffering) return;
    const t = setTimeout(() => setIsBuffering(false), 1200);
    return () => clearTimeout(t);
  }, [isBuffering]);

  // Keep HTML5 <audio> carrier near-silent when YouTubeAudioBridge carries audio so OS MediaSession stays alive
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isMuted) {
      audio.volume = 0;
    } else if (!currentTrack?.isLocalVgm) {
      // Static silent carrier is already -90dB; keep volume low so OS MediaSession remains active with zero echo
      audio.volume = 0.01;
    } else {
      audio.volume = volume;
    }
  }, [isMuted, volume, currentTrack]);

  // Sync playbackRate onto HTML5 <audio> (only needed for local VGM tracks; YouTubeAudioBridge handles YouTube rate)
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.playbackRate = currentTrack?.isLocalVgm ? playbackRate : 1;
    (audio as HTMLAudioElement & { preservesPitch?: boolean }).preservesPitch = true;
  }, [playbackRate, currentTrack]);

  // Keep HTML5 <audio> src aligned with currentTrack via the two-adapter seam
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack) return;
    const resolved = resolveTrackAudioSource(currentTrack);
    if (!resolved.ok) return;

    if (resolved.adapter === 'local-vgm') {
      audio.loop = false;
      if (audio.src !== resolved.src) {
        audio.src = resolved.src;
        setDuration(currentTrack.durationSeconds || 120);
      }
      return;
    }

    audio.loop = true;
    const hasCarrierLoaded =
      Boolean(audio.src) &&
      (audio.src.endsWith(SILENT_CARRIER_URL) || !currentTrack.isLocalVgm) &&
      !audio.src.includes('vgm');
    if (!hasCarrierLoaded || !audio.src.endsWith(SILENT_CARRIER_URL)) {
      audio.src = resolved.src;
    }
    setDuration(currentTrack.durationSeconds || 240);
  }, [currentTrack]);

  // Modular Sleep Timer hook (countdown + 5-second volume fade-out)
  const {
    sleepRemainingSec,
    sleepOnTrackEnd,
    setSleepOnTrackEnd,
    showSleepMenu,
    setShowSleepMenu,
    handleSelectSleepOption,
  } = useSleepTimer({
    isPlaying,
    volume,
    isMuted,
    audioRef,
    setIsPlaying,
    notify,
  });

  // Dynamic Audio Compressor & Cross-Track Loudness Normalizer
  const { reductionDb, normalizedBridgeScale } = useAudioCompressor({
    audioRef,
    currentTrack,
    isPlaying,
    isBridgeActive,
    settings: compressorSettings,
  });

  // Start playback for an explicit Track object directly (eliminates stale closure issues)
  const startPlaybackForTrack = useCallback(
    (targetTrack: Track, autoPlay = true, resumePosition?: number) => {
      if (!targetTrack) return;
      markEpisodeSeen(targetTrack.videoId);

      const resolved = resolveTrackAudioSource(targetTrack);
      if (!resolved.ok) {
        notify(resolved.reason, 'error');
        setIsPlaying(false);
        return;
      }

      const startPos =
        typeof resumePosition === 'number'
          ? resumePosition
          : savedPositions[targetTrack.videoId] || 0;

      pendingStartPosRef.current = startPos;
      setCurrentTime(startPos);
      setDuration(targetTrack.durationSeconds || 240);
      setSeekTrigger({ time: startPos, seq: Date.now() });

      const audio = audioRef.current;
      if (audio) {
        if (resolved.adapter === 'local-vgm') {
          audio.loop = false;
          audio.src = resolved.src;
          audio.playbackRate = playbackRate;
        } else {
          audio.loop = true;
          if (!audio.src || !audio.src.endsWith(SILENT_CARRIER_URL)) {
            audio.src = resolved.src;
          }
          audio.playbackRate = 1;
        }
        (audio as HTMLAudioElement & { preservesPitch?: boolean }).preservesPitch = true;

        if (autoPlay) {
          audio.play().catch(() => {
            // Keep playing state for YouTubeAudioBridge if carrier play is deferred
          });
        } else {
          audio.pause();
        }
      }

      if (autoPlay) {
        setIsPlaying(true);
        setIsBuffering(false);
        recordHistory(targetTrack, startPos);
      } else {
        setIsPlaying(false);
      }
    },
    [playbackRate, savedPositions, recordHistory, markEpisodeSeen, notify]
  );

  const playTrackAtIndex = useCallback(
    (index: number, autoPlay = true, resumePosition?: number) => {
      if (index < 0 || index >= queue.length) return;
      const targetTrack = queue[index];
      setCurrentIndex(index);
      if (targetTrack) {
        startPlaybackForTrack(targetTrack, autoPlay, resumePosition);
      }
    },
    [queue, setCurrentIndex, startPlaybackForTrack]
  );

  const handleNextTrack = useCallback(() => {
    const { nextIndex, shouldStop } = resolveNextTrackIndex(
      currentIndex,
      queue.length,
      repeatMode
    );
    if (nextIndex !== null) {
      playTrackAtIndex(nextIndex, true, 0);
    } else if (shouldStop) {
      setIsPlaying(false);
    }
  }, [currentIndex, queue.length, repeatMode, playTrackAtIndex]);

  const handlePrevTrack = useCallback(() => {
    const action = resolvePrevTrackAction(currentIndex, queue.length, currentTime, repeatMode);
    if (action.type === 'restart') {
      if (currentTrack?.isLocalVgm && audioRef.current) {
        audioRef.current.currentTime = 0;
      }
      setCurrentTime(0);
      setSeekTrigger({ time: 0, seq: Date.now() });
    } else if (action.type === 'switch') {
      playTrackAtIndex(action.targetIndex, true, 0);
    }
  }, [currentIndex, queue.length, currentTime, repeatMode, currentTrack, playTrackAtIndex]);

  const togglePlayPause = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack) return;

    const resolved = resolveTrackAudioSource(currentTrack);
    if (!resolved.ok) {
      notify(resolved.reason, 'error');
      return;
    }

    if (resolved.adapter === 'local-vgm') {
      audio.loop = false;
      if (audio.src !== resolved.src) {
        audio.src = resolved.src;
        audio.playbackRate = playbackRate;
      }
    } else {
      audio.loop = true;
      if (!audio.src || !audio.src.endsWith(SILENT_CARRIER_URL)) {
        audio.src = resolved.src;
      }
      audio.playbackRate = 1;
    }

    if (!isPlaying) {
      setIsPlaying(true);
      setIsBuffering(false);
      recordHistory(currentTrack, currentTime);
      audio.play().catch(() => {});
    } else {
      audio.pause();
      setIsPlaying(false);
      setIsBuffering(false);
    }
  }, [currentTrack, playbackRate, isPlaying, currentTime, recordHistory, notify]);

  const seekBySeconds = useCallback(
    (delta: number) => {
      const maxDur = duration > 0 ? duration : currentTrack?.durationSeconds || 240;
      const nextPos = Math.max(0, Math.min(maxDur, currentTime + delta));
      if (currentTrack?.isLocalVgm && audioRef.current) {
        try {
          audioRef.current.currentTime = nextPos;
        } catch {
          // ignore
        }
      }
      setCurrentTime(nextPos);
      setSeekTrigger({ time: nextPos, seq: Date.now() });
    },
    [duration, currentTrack, currentTime]
  );

  const seekToAbsolute = useCallback(
    (targetSec: number) => {
      if (currentTrack?.isLocalVgm && audioRef.current) {
        try {
          audioRef.current.currentTime = targetSec;
        } catch {
          // ignore
        }
      }
      setCurrentTime(targetSec);
      setSeekTrigger({ time: targetSec, seq: Date.now() });
    },
    [currentTrack]
  );

  const cycleRepeatMode = useCallback(() => {
    const next = getNextRepeatMode(repeatMode);
    setRepeatMode(next);
    notify(
      next === 'off'
        ? 'Repetición desactivada'
        : next === 'all'
        ? 'Repetir toda la cola'
        : 'Repetir pista actual'
    );
  }, [repeatMode, notify]);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const nextMute = !prev;
      if (audioRef.current) {
        audioRef.current.muted = nextMute;
      }
      return nextMute;
    });
  }, []);

  // Configure OS Media Session API for Lock Screen & Notification Bar Controls
  useMediaSession({
    currentTrack,
    isPlaying,
    audioRef,
    setIsPlaying,
    onPrevTrack: handlePrevTrack,
    onNextTrack: handleNextTrack,
    onSeekBySeconds: seekBySeconds,
    onSeekToAbsolute: seekToAbsolute,
  });

  const effectiveDuration = duration > 0 ? duration : currentTrack?.durationSeconds || 240;
  const progressPercent = Math.min(100, Math.max(0, (currentTime / effectiveDuration) * 100));

  const effectiveBridgeVolume =
    (sleepRemainingSec !== null && sleepRemainingSec <= 5
      ? Math.max(0.05, (volume * sleepRemainingSec) / 5)
      : volume) * normalizedBridgeScale;

  const persistProgressAndMediaSession = useCallback(
    (nowSec: number, durSec: number) => {
      const flooredSec = Math.floor(nowSec);
      if (
        currentTrack &&
        flooredSec > 2 &&
        flooredSec % 4 === 0 &&
        lastSavedSecRef.current !== flooredSec
      ) {
        lastSavedSecRef.current = flooredSec;
        saveTrackPosition(currentTrack.videoId, flooredSec);
      }

      if ('mediaSession' in navigator && 'setPositionState' in navigator.mediaSession) {
        const validDur = durSec > 0 ? durSec : effectiveDuration;
        if (validDur > 0 && nowSec >= 0 && nowSec <= validDur) {
          try {
            navigator.mediaSession.setPositionState({
              duration: validDur,
              playbackRate: playbackRate || 1,
              position: nowSec,
            });
          } catch {
            // ignore invalid position state
          }
        }
      }
    },
    [currentTrack, saveTrackPosition, effectiveDuration, playbackRate]
  );

  // Event handlers for YouTubeAudioBridge
  const handleBridgeAudioQualityChange = useCallback((q: AudioQualityEstimate) => {
    setAudioQuality((prev) =>
      prev.bitrateKbps === q.bitrateKbps && prev.codec === q.codec ? prev : q
    );
  }, []);

  const handleBridgeTimeProgress = useCallback(
    (cur: number, dur: number) => {
      setIsBuffering(false);
      setCurrentTime(cur);
      if (dur > 0 && Number.isFinite(dur)) {
        setDuration(dur);
      }
      persistProgressAndMediaSession(cur, dur);
    },
    [persistProgressAndMediaSession]
  );

  const handleBridgeEnded = useCallback(() => {
    if (sleepOnTrackEnd) {
      setSleepOnTrackEnd(false);
      setIsPlaying(false);
      audioRef.current?.pause();
      notify('Temporizador: reproducción detenida al finalizar la pista');
      return;
    }
    if (repeatMode === 'one') {
      seekToAbsolute(0);
      return;
    }
    handleNextTrack();
  }, [sleepOnTrackEnd, setSleepOnTrackEnd, notify, repeatMode, seekToAbsolute, handleNextTrack]);

  // Event handlers for native HTML5 <audio>
  const handleAudioError = useCallback(() => {
    setIsBuffering(false);
    const audio = audioRef.current;
    if (!audio || currentTrack?.isLocalVgm) return;
    // If static /silent-carrier.wav failed to load (e.g. offline), swap to in-memory client WAV blob
    if (audio.src.endsWith(SILENT_CARRIER_URL)) {
      audio.src = getClientSilentCarrierBlobUrl(2);
      if (isPlaying) {
        audio.play().catch(() => {});
      }
    }
  }, [currentTrack, isPlaying]);

  const handleAudioLoadedMetadata = useCallback(
    (e: React.SyntheticEvent<HTMLAudioElement>) => {
      const el = e.currentTarget;
      setIsBuffering(false);
      if (currentTrack?.isLocalVgm) {
        if (Number.isFinite(el.duration) && el.duration > 0) {
          setDuration(el.duration);
        } else if (currentTrack.durationSeconds) {
          setDuration(currentTrack.durationSeconds);
        }
        if (pendingStartPosRef.current > 0) {
          try {
            el.currentTime = pendingStartPosRef.current;
          } catch {
            // ignore
          }
          pendingStartPosRef.current = 0;
        }
      }
    },
    [currentTrack]
  );

  const handleAudioTimeUpdate = useCallback(
    (e: React.SyntheticEvent<HTMLAudioElement>) => {
      const el = e.currentTarget;
      setIsBuffering(false);
      if (!currentTrack?.isLocalVgm) {
        // For YouTube tracks, <audio> is a 2-second silent loop; YouTubeAudioBridge drives currentTime
        return;
      }
      const now = el.currentTime;
      setCurrentTime(now);
      persistProgressAndMediaSession(now, effectiveDuration);
    },
    [currentTrack, persistProgressAndMediaSession, effectiveDuration]
  );

  const handleAudioEnded = useCallback(() => {
    if (!currentTrack?.isLocalVgm) {
      // Looping silent carrier keep-alive
      if (isPlaying && audioRef.current) {
        audioRef.current.currentTime = 0;
        audioRef.current.play().catch(() => {});
      }
      return;
    }
    if (sleepOnTrackEnd) {
      setSleepOnTrackEnd(false);
      setIsPlaying(false);
      notify('Temporizador: reproducción detenida al finalizar la pista');
      return;
    }
    if (repeatMode === 'one' && audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(() => {});
      return;
    }
    handleNextTrack();
  }, [currentTrack, isPlaying, sleepOnTrackEnd, setSleepOnTrackEnd, notify, repeatMode, handleNextTrack]);

  return {
    audioRef,
    isPlaying,
    isBuffering,
    isBridgeActive,
    setIsBridgeActive,
    audioQuality,
    seekTrigger,
    currentTime,
    duration,
    effectiveDuration,
    progressPercent,
    isMuted,
    repeatMode,
    playbackRate,
    setPlaybackRate,
    compressorSettings,
    setCompressorSettings,
    reductionDb,
    normalizedBridgeScale,
    sleepRemainingSec,
    sleepOnTrackEnd,
    showSleepMenu,
    setShowSleepMenu,
    handleSelectSleepOption,
    effectiveBridgeVolume,
    startPlaybackForTrack,
    playTrackAtIndex,
    togglePlayPause,
    seekBySeconds,
    seekToAbsolute,
    handleNextTrack,
    handlePrevTrack,
    cycleRepeatMode,
    toggleMute,
    handleBridgeAudioQualityChange,
    handleBridgeTimeProgress,
    handleBridgeEnded,
    handleAudioError,
    handleAudioLoadedMetadata,
    handleAudioTimeUpdate,
    handleAudioEnded,
    clearBuffering: () => setIsBuffering(false),
  };
}
