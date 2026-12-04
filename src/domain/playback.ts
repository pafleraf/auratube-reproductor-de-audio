import { RepeatMode, Track } from '../types';
import { NightDimSettings, ThemeMode } from './storageKeys';

export const SILENT_CARRIER_URL = '/silent-carrier.wav';

/**
 * Two-adapter playback seam: resolves either a local VGM/VGZ PCM blob URL
 * or the static looping silent carrier (/silent-carrier.wav) for YouTube tracks.
 */
export type ResolvedAudioSource =
  | { ok: true; src: string; adapter: 'youtube' | 'local-vgm' }
  | { ok: false; reason: string };

export function resolveTrackAudioSource(track: Track): ResolvedAudioSource {
  if (track.isLocalVgm) {
    if (!track.audioStreamUrl || !track.audioStreamUrl.startsWith('blob:')) {
      return {
        ok: false,
        reason:
          'El archivo local VGM/VGZ pertenece a una sesión anterior. Vuelve a cargarlo desde (+) o arrástralo a la cola.',
      };
    }
    return {
      ok: true,
      src: track.audioStreamUrl,
      adapter: 'local-vgm',
    };
  }

  return {
    ok: true,
    src: SILENT_CARRIER_URL,
    adapter: 'youtube',
  };
}

/**
 * Resolves the next Queue index based on current position and RepeatMode.
 */
export function resolveNextTrackIndex(
  currentIndex: number,
  queueLength: number,
  repeatMode: RepeatMode
): { nextIndex: number | null; shouldStop: boolean } {
  if (queueLength <= 0) {
    return { nextIndex: null, shouldStop: true };
  }
  if (currentIndex < queueLength - 1) {
    return { nextIndex: currentIndex + 1, shouldStop: false };
  }
  if (repeatMode === 'all') {
    return { nextIndex: 0, shouldStop: false };
  }
  return { nextIndex: null, shouldStop: true };
}

/**
 * Resolves Previous-Track behavior: restarts if past 4 seconds, otherwise moves backward or wraps on 'all'.
 */
export function resolvePrevTrackAction(
  currentIndex: number,
  queueLength: number,
  currentTimeSec: number,
  repeatMode: RepeatMode
): { type: 'restart' } | { type: 'switch'; targetIndex: number } | { type: 'noop' } {
  if (currentTimeSec > 4) {
    return { type: 'restart' };
  }
  if (currentIndex > 0) {
    return { type: 'switch', targetIndex: currentIndex - 1 };
  }
  if (repeatMode === 'all' && queueLength > 0) {
    return { type: 'switch', targetIndex: queueLength - 1 };
  }
  return { type: 'noop' };
}

/**
 * Cycles through RepeatMode: off -> all -> one -> off.
 */
export function getNextRepeatMode(current: RepeatMode): RepeatMode {
  return current === 'off' ? 'all' : current === 'all' ? 'one' : 'off';
}

/**
 * Checks whether a 24-hour clock hour falls inside a nocturnal schedule (supports overnight wraparound).
 */
export function isHourWithinSchedule(
  currentHour: number,
  startHour: number,
  endHour: number
): boolean {
  if (startHour === endHour) return true;
  if (startHour > endHour) {
    return currentHour >= startHour || currentHour < endHour;
  }
  return currentHour >= startHour && currentHour < endHour;
}

/**
 * Computes effective Theme, Nocturnal Dimmer, Pure OLED state, and PWA status-bar color hex.
 */
export function computeEffectiveThemeState(
  themeMode: ThemeMode,
  systemPrefersDark: boolean,
  nightDim: NightDimSettings,
  currentHour: number
): {
  isDarkTheme: boolean;
  isScheduledNightNow: boolean;
  isNightDimActive: boolean;
  isPureOledActive: boolean;
  themeColorHex: '#000000' | '#090A0F' | '#F1F5F9';
} {
  const isDarkTheme = themeMode === 'dark' || (themeMode === 'system' && systemPrefersDark);
  const isScheduledNightNow = isHourWithinSchedule(
    currentHour,
    nightDim.startHour,
    nightDim.endHour
  );
  const isNightDimActive =
    isDarkTheme &&
    (nightDim.mode === 'forced' || (nightDim.mode === 'auto' && isScheduledNightNow));
  const isPureOledActive = isDarkTheme && isNightDimActive && nightDim.pureOledBlack;
  const themeColorHex = isPureOledActive ? '#000000' : isDarkTheme ? '#090A0F' : '#F1F5F9';

  return {
    isDarkTheme,
    isScheduledNightNow,
    isNightDimActive,
    isPureOledActive,
    themeColorHex,
  };
}
