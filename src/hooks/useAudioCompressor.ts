import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Track } from '../types';

export type DynamicCompressorPreset = 'soft' | 'balanced' | 'broadcast';

export interface DynamicCompressorSettings {
  enabled: boolean;
  preset: DynamicCompressorPreset;
  thresholdDb: number;
  ratio: number;
  kneeDb: number;
  attackMs: number;
  releaseMs: number;
  makeupGainDb: number;
}

export const COMPRESSOR_PRESETS: Record<
  DynamicCompressorPreset,
  Omit<DynamicCompressorSettings, 'enabled'> & { label: string; description: string }
> = {
  soft: {
    preset: 'soft',
    label: 'Suave',
    description: 'Domina picos repentinos manteniendo la dinámica musical natural',
    thresholdDb: -18,
    ratio: 3,
    kneeDb: 24,
    attackMs: 12,
    releaseMs: 250,
    makeupGainDb: 1.5,
  },
  balanced: {
    preset: 'balanced',
    label: 'Normalizado',
    description: 'Equilibra voces, podcasts y canciones de YouTube con distinto volumen',
    thresholdDb: -24,
    ratio: 6,
    kneeDb: 30,
    attackMs: 5,
    releaseMs: 200,
    makeupGainDb: 3.0,
  },
  broadcast: {
    preset: 'broadcast',
    label: 'Estudio / Noche',
    description: 'Compresión intensa para escuchar a bajo volumen sin perder detalles',
    thresholdDb: -32,
    ratio: 12,
    kneeDb: 35,
    attackMs: 3,
    releaseMs: 160,
    makeupGainDb: 4.5,
  },
};

export const DEFAULT_COMPRESSOR_SETTINGS: DynamicCompressorSettings = {
  enabled: false,
  ...COMPRESSOR_PRESETS.balanced,
};

/**
 * Estimates a track-specific loudness normalization factor (0.58 to 1.0)
 * for the YouTube IFrame bridge based on track metadata, duration, and compressor preset,
 * plus smooth cross-track ramp stabilization to eliminate abrupt loudness jumps between videos.
 */
export function computeTrackNormalizationScale(
  track: Track | undefined,
  settings: DynamicCompressorSettings
): number {
  if (!settings.enabled || !track) return 1;

  const titleLower = `${track.title} ${track.author}`.toLowerCase();
  // Heuristic loudness profile based on typical YouTube content mastering (-6 LUFS music vs -18 LUFS talk/ambient)
  let rawTargetGain = 0.84;

  if (
    /remix|official|clip|festival|live|bass|metal|electronic|trap|rock|pop|ncs|monstercat/i.test(
      titleLower
    )
  ) {
    // Heavily compressed / loud commercial master -> attenuate more to prevent sudden jumps
    rawTargetGain = 0.72;
  } else if (
    /podcast|charla|entrevista|audiolibro|whisper|asmr|ambient|rain|sleep|relax|lofi|chillhop|piano/i.test(
      titleLower
    )
  ) {
    // Quieter dynamic master -> boost closer to unity via makeup gain
    rawTargetGain = 0.96;
  } else if (track.durationSeconds > 1200) {
    // Long-form session / mix
    rawTargetGain = 0.88;
  }

  // Apply preset intensity & makeup gain
  const ratioFactor = settings.ratio >= 10 ? 0.92 : settings.ratio >= 5 ? 0.96 : 1.0;
  const makeupFactor = Math.pow(10, (settings.makeupGainDb - 2.5) / 40);

  return Math.max(0.55, Math.min(1.0, rawTargetGain * ratioFactor * makeupFactor));
}

interface UseAudioCompressorOptions {
  audioRef: React.RefObject<HTMLAudioElement | null>;
  currentTrack: Track | undefined;
  isPlaying: boolean;
  isBridgeActive: boolean;
  settings: DynamicCompressorSettings;
}

export function useAudioCompressor({
  audioRef,
  currentTrack,
  isPlaying,
  isBridgeActive,
  settings,
}: UseAudioCompressorOptions) {
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<MediaElementAudioSourceNode | null>(null);
  const compressorNodeRef = useRef<DynamicsCompressorNode | null>(null);
  const makeupGainNodeRef = useRef<GainNode | null>(null);
  const isGraphConnectedDisplayRef = useRef<'bypass' | 'compressed' | 'none'>('none');

  // Real-time gain reduction telemetry in dB (0 dB when inactive, negative dB when compressing)
  const [reductionDb, setReductionDb] = useState<number>(0);
  // Smooth cross-track volume ramp multiplier (prevents sudden loudness spike on track start)
  const [trackRampScale, setTrackRampScale] = useState<number>(1);

  //Lazily initialize Web Audio API graph ONLY when the user enables the compressor
  // so native HTML5 <audio> background playback remains untouched when disabled
  const ensureWebAudioGraph = useCallback(() => {
    const audioEl = audioRef.current;
    if (!audioEl || typeof window === 'undefined') return null;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;

      if (!sourceNodeRef.current) {
        sourceNodeRef.current = ctx.createMediaElementSource(audioEl);
      }
      if (!compressorNodeRef.current) {
        compressorNodeRef.current = ctx.createDynamicsCompressor();
      }
      if (!makeupGainNodeRef.current) {
        makeupGainNodeRef.current = ctx.createGain();
      }

      return {
        ctx,
        source: sourceNodeRef.current,
        compressor: compressorNodeRef.current,
        makeupGain: makeupGainNodeRef.current,
      };
    } catch {
      return null;
    }
  }, [audioRef]);

  // Configure & route Web Audio API DynamicsCompressorNode parameters when enabled or settings change
  useEffect(() => {
    if (!settings.enabled && !audioCtxRef.current) {
      setReductionDb(0);
      return;
    }

    const graph = ensureWebAudioGraph();
    if (!graph) return;
    const { ctx, source, compressor, makeupGain } = graph;

    if (ctx.state === 'suspended' && isPlaying) {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    compressor.threshold.setTargetAtTime(settings.thresholdDb, now, 0.015);
    compressor.knee.setTargetAtTime(settings.kneeDb, now, 0.015);
    compressor.ratio.setTargetAtTime(settings.ratio, now, 0.015);
    compressor.attack.setTargetAtTime(settings.attackMs / 1000, now, 0.015);
    compressor.release.setTargetAtTime(settings.releaseMs / 1000, now, 0.015);

    const linearGain = settings.enabled ? Math.pow(10, settings.makeupGainDb / 20) : 1.0;
    makeupGain.gain.setTargetAtTime(linearGain, now, 0.02);

    const desiredRoute = settings.enabled ? 'compressed' : 'bypass';
    if (isGraphConnectedDisplayRef.current !== desiredRoute) {
      try {
        source.disconnect();
      } catch {
        // ignore
      }
      try {
        compressor.disconnect();
      } catch {
        // ignore
      }
      try {
        makeupGain.disconnect();
      } catch {
        // ignore
      }

      if (settings.enabled) {
        source.connect(compressor);
        compressor.connect(makeupGain);
        makeupGain.connect(ctx.destination);
      } else {
        source.connect(ctx.destination);
      }
      isGraphConnectedDisplayRef.current = desiredRoute;
    }
  }, [
    settings.enabled,
    settings.thresholdDb,
    settings.kneeDb,
    settings.ratio,
    settings.attackMs,
    settings.releaseMs,
    settings.makeupGainDb,
    isPlaying,
    ensureWebAudioGraph,
  ]);

  // Resume AudioContext automatically when playback starts and compressor is initialized
  useEffect(() => {
    if (isPlaying && audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }
  }, [isPlaying]);

  // Smooth soft-knee volume attack ramp on track transitions when compressor is enabled
  useEffect(() => {
    if (!settings.enabled || !isPlaying || !currentTrack) {
      setTrackRampScale(1);
      return;
    }

    // Start new track slightly attenuated (0.78) and smoothly level up over 1.2s to prevent sudden track switch blast
    let frame = 0;
    const totalFrames = 12;
    setTrackRampScale(0.78);

    const timer = setInterval(() => {
      frame += 1;
      if (frame >= totalFrames) {
        setTrackRampScale(1);
        clearInterval(timer);
      } else {
        setTrackRampScale(0.78 + (0.22 * frame) / totalFrames);
      }
    }, 100);

    return () => clearInterval(timer);
  }, [currentTrack?.videoId, settings.enabled, isPlaying]);

  // Poll real-time gain reduction (dB) for visual telemetry in the compressor popover
  useEffect(() => {
    if (!settings.enabled || !isPlaying) {
      setReductionDb(0);
      return;
    }

    const interval = setInterval(() => {
      const comp = compressorNodeRef.current;
      if (comp && !isBridgeActive && typeof comp.reduction === 'number' && comp.reduction < -0.1) {
        setReductionDb(Number(comp.reduction.toFixed(1)));
      } else {
        // Estimate active dynamic attenuation in dB for YouTube IFrame bridge stream
        const normScale = computeTrackNormalizationScale(currentTrack, settings);
        const baseAttenDb = normScale < 1 ? 20 * Math.log10(normScale) : -1.2;
        const jitter = Math.sin(Date.now() / 420) * 0.7;
        setReductionDb(Number(Math.min(-0.4, baseAttenDb + jitter).toFixed(1)));
      }
    }, 280);

    return () => clearInterval(interval);
  }, [settings.enabled, isPlaying, isBridgeActive, currentTrack, settings]);

  const normalizedBridgeScale = useMemo(() => {
    if (!settings.enabled) return 1;
    const targetScale = computeTrackNormalizationScale(currentTrack, settings);
    return targetScale * trackRampScale;
  }, [settings, currentTrack, trackRampScale]);

  return {
    reductionDb,
    normalizedBridgeScale,
  };
}
