import { describe, it, expect } from 'vitest';
import {
  computeEffectiveThemeState,
  getNextRepeatMode,
  isHourWithinSchedule,
  resolveNextTrackIndex,
  resolvePrevTrackAction,
  resolveTrackAudioSource,
} from './playback';
import { COMPRESSOR_PRESETS, computeTrackNormalizationScale } from '../hooks/useAudioCompressor';
import { Track } from '../types';

function makeTrack(overrides: Partial<Track> = {}): Track {
  return {
    videoId: 'dQw4w9WgXcQ',
    url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    title: 'Sample Track',
    author: 'Sample Channel',
    durationSeconds: 212,
    thumbnailUrl: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg',
    addedAt: 1000,
    ...overrides,
  };
}

describe('Playback Domain — Two-Adapter Audio Source Seam', () => {
  it('resolves YouTube tracks to the youtube adapter with fallback stream endpoint', () => {
    const ytTrack = makeTrack();
    const res = resolveTrackAudioSource(ytTrack);
    expect(res).toEqual({
      ok: true,
      adapter: 'youtube',
      src: '/api/youtube/stream?id=dQw4w9WgXcQ&duration=212',
    });
  });

  it('resolves valid local VGM tracks with blob: URLs to the local-vgm adapter', () => {
    const vgmTrack = makeTrack({
      videoId: 'vgm-sonic',
      isLocalVgm: true,
      audioStreamUrl: 'blob:http://localhost:3000/1234-5678',
    });
    const res = resolveTrackAudioSource(vgmTrack);
    expect(res).toEqual({
      ok: true,
      adapter: 'local-vgm',
      src: 'blob:http://localhost:3000/1234-5678',
    });
  });

  it('rejects expired local VGM tracks whose blob: URL is missing after reload', () => {
    const staleVgm = makeTrack({
      videoId: 'vgm-stale',
      isLocalVgm: true,
      audioStreamUrl: undefined,
    });
    const res = resolveTrackAudioSource(staleVgm);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.reason).toContain('sesión anterior');
    }
  });
});

describe('Playback Domain — Transport & Repeat Transitions', () => {
  it('resolves next track index across off, all, and one repeat modes', () => {
    expect(resolveNextTrackIndex(0, 3, 'off')).toEqual({ nextIndex: 1, shouldStop: false });
    expect(resolveNextTrackIndex(2, 3, 'off')).toEqual({ nextIndex: null, shouldStop: true });
    expect(resolveNextTrackIndex(2, 3, 'all')).toEqual({ nextIndex: 0, shouldStop: false });
    expect(resolveNextTrackIndex(0, 0, 'all')).toEqual({ nextIndex: null, shouldStop: true });
  });

  it('resolves previous track action: restart past 4s, step back, or wrap on repeat-all', () => {
    expect(resolvePrevTrackAction(1, 3, 5.2, 'off')).toEqual({ type: 'restart' });
    expect(resolvePrevTrackAction(2, 3, 2.0, 'off')).toEqual({ type: 'switch', targetIndex: 1 });
    expect(resolvePrevTrackAction(0, 3, 1.0, 'all')).toEqual({ type: 'switch', targetIndex: 2 });
    expect(resolvePrevTrackAction(0, 3, 1.0, 'off')).toEqual({ type: 'noop' });
  });

  it('cycles RepeatMode in canonical order: off -> all -> one -> off', () => {
    expect(getNextRepeatMode('off')).toBe('all');
    expect(getNextRepeatMode('all')).toBe('one');
    expect(getNextRepeatMode('one')).toBe('off');
  });
});

describe('Playback Domain — Nocturnal Schedule, Theme & Loudness Normalizer', () => {
  it('evaluates overnight and same-day nocturnal schedules accurately', () => {
    // Overnight window: 20:00 -> 07:00
    expect(isHourWithinSchedule(22, 20, 7)).toBe(true);
    expect(isHourWithinSchedule(3, 20, 7)).toBe(true);
    expect(isHourWithinSchedule(14, 20, 7)).toBe(false);
    expect(isHourWithinSchedule(7, 20, 7)).toBe(false);

    // Same-day window: 01:00 -> 06:00
    expect(isHourWithinSchedule(3, 1, 6)).toBe(true);
    expect(isHourWithinSchedule(23, 1, 6)).toBe(false);
  });

  it('computes effective theme, OLED state, and PWA status bar color', () => {
    const nightSettings = {
      mode: 'auto' as const,
      startHour: 20,
      endHour: 7,
      dimLevelPct: 40,
      pureOledBlack: true,
    };

    const lightState = computeEffectiveThemeState('light', true, nightSettings, 23);
    expect(lightState.isDarkTheme).toBe(false);
    expect(lightState.isNightDimActive).toBe(false);
    expect(lightState.isPureOledActive).toBe(false);
    expect(lightState.themeColorHex).toBe('#F1F5F9');

    const oledNightState = computeEffectiveThemeState('dark', false, nightSettings, 23);
    expect(oledNightState.isDarkTheme).toBe(true);
    expect(oledNightState.isNightDimActive).toBe(true);
    expect(oledNightState.isPureOledActive).toBe(true);
    expect(oledNightState.themeColorHex).toBe('#000000');

    const daytimeDarkState = computeEffectiveThemeState('dark', false, nightSettings, 13);
    expect(daytimeDarkState.isDarkTheme).toBe(true);
    expect(daytimeDarkState.isNightDimActive).toBe(false);
    expect(daytimeDarkState.themeColorHex).toBe('#090A0F');
  });

  it('normalizes loud commercial music more aggressively than quiet podcasts/ambient tracks', () => {
    const enabledBalanced = { enabled: true, ...COMPRESSOR_PRESETS.balanced };
    const disabled = { enabled: false, ...COMPRESSOR_PRESETS.balanced };

    const loudMusic = makeTrack({ title: 'Official Electronic Bass Remix', author: 'Monstercat' });
    const quietPodcast = makeTrack({ title: 'Entrevista Podcast Nocturno', author: 'Charla FM' });

    expect(computeTrackNormalizationScale(loudMusic, disabled)).toBe(1);
    const loudScale = computeTrackNormalizationScale(loudMusic, enabledBalanced);
    const quietScale = computeTrackNormalizationScale(quietPodcast, enabledBalanced);

    expect(loudScale).toBeGreaterThanOrEqual(0.55);
    expect(quietScale).toBeLessThanOrEqual(1.0);
    expect(loudScale).toBeLessThan(quietScale);
  });
});
