import React from 'react';
import { BookmarkPlus, Cpu } from 'lucide-react';
import { ActiveTab, RepeatMode, Track } from '../types';
import { formatDuration } from '../utils/youtube';
import { AudioQualityEstimate } from './YouTubeAudioBridge';
import {
  COMPRESSOR_PRESETS,
  DynamicCompressorSettings,
} from '../hooks/useAudioCompressor';
import { NightDimSettings } from '../domain/storageKeys';
import { PlayerHeroArtwork } from './player/PlayerHeroArtwork';
import { PlayerScrubberAndTransport } from './player/PlayerScrubberAndTransport';
import { PlayerStudioUtilityBar } from './player/PlayerStudioUtilityBar';

interface PlayerStageProps {
  currentTrack: Track | undefined;
  isPlaying: boolean;
  isBuffering: boolean;
  currentTime: number;
  effectiveDuration: number;
  progressPercent: number;
  playbackRate: number;
  repeatMode: RepeatMode;
  isMuted: boolean;
  audioQuality: AudioQualityEstimate;
  compressorSettings: DynamicCompressorSettings;
  reductionDb: number;
  normalizedBridgeScale: number;
  sleepRemainingSec: number | null;
  sleepOnTrackEnd: boolean;
  showSleepMenu: boolean;
  isMobileLandscape: boolean;
  isSplitLayout: boolean;
  leftSplitPct: number;
  activeTab: ActiveTab;
  tabTransitionClass: string;
  nightDim: NightDimSettings;
  isNightDimActive: boolean;
  isPureOledActive: boolean;
  systemClock: { hour: number; formatted: string };
  isCurrentAuthorSubscribed: boolean;
  isSubscribingChannel: boolean;
  onTogglePlayPause: () => void;
  onPrevTrack: () => void;
  onNextTrack: () => void;
  onSeekBySeconds: (delta: number) => void;
  onSeekToAbsolute: (sec: number) => void;
  onChangePlaybackRate: (rate: number) => void;
  onChangeCompressorSettings: React.Dispatch<React.SetStateAction<DynamicCompressorSettings>>;
  onToggleSleepMenu: (open: boolean | ((prev: boolean) => boolean)) => void;
  onSelectSleepOption: (minutes: number | 'track' | 0) => void;
  onCycleRepeatMode: () => void;
  onToggleMute: () => void;
  onToggleSubscribeCurrentTrack: () => void;
  onOpenAddToPlaylist: (track: Track) => void;
  onNotify: (text: string, type?: 'info' | 'error') => void;
}

export const PlayerStage: React.FC<PlayerStageProps> = ({
  currentTrack,
  isPlaying,
  isBuffering,
  currentTime,
  effectiveDuration,
  progressPercent,
  playbackRate,
  repeatMode,
  isMuted,
  audioQuality,
  compressorSettings,
  reductionDb,
  normalizedBridgeScale,
  sleepRemainingSec,
  sleepOnTrackEnd,
  showSleepMenu,
  isMobileLandscape,
  isSplitLayout,
  leftSplitPct,
  activeTab,
  tabTransitionClass,
  nightDim,
  isNightDimActive,
  isPureOledActive,
  systemClock,
  isCurrentAuthorSubscribed,
  isSubscribingChannel,
  onTogglePlayPause,
  onPrevTrack,
  onNextTrack,
  onSeekBySeconds,
  onSeekToAbsolute,
  onChangePlaybackRate,
  onChangeCompressorSettings,
  onToggleSleepMenu,
  onSelectSleepOption,
  onCycleRepeatMode,
  onToggleMute,
  onToggleSubscribeCurrentTrack,
  onOpenAddToPlaylist,
  onNotify,
}) => {
  return (
    <section
      style={{
        ...(isSplitLayout ? { width: `${leftSplitPct}%` } : {}),
        ...(isNightDimActive
          ? {
              filter: `brightness(${Math.max(0.5, 1 - nightDim.dimLevelPct / 170).toFixed(2)})`,
            }
          : {}),
      }}
      className={`relative h-full min-h-0 shrink-0 flex flex-col justify-between ${
        isPureOledActive
          ? 'bg-black border-amber-500/15'
          : 'bg-white dark:bg-[#12151E] border-slate-200/90 dark:border-white/[0.08] shadow-sm dark:shadow-none'
      } border rounded-2xl ${
        isMobileLandscape ? 'p-2.5' : 'p-3.5 sm:p-5'
      } overflow-hidden transition-colors duration-300 ${
        !isSplitLayout ? tabTransitionClass : ''
      } ${isSplitLayout || activeTab === 'player' ? 'flex' : 'hidden'}`}
    >
      {/* Ambient Blurred Video Thumbnail Aura Behind Player */}
      {currentTrack?.thumbnailUrl && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-8 z-0 ${
            isPureOledActive ? 'opacity-5' : 'opacity-10 dark:opacity-20'
          } blur-3xl transition-opacity duration-700`}
          style={{
            backgroundImage: `url(${currentTrack.thumbnailUrl})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
      )}

      {/* Top Status Row */}
      <div className="relative z-10 flex items-center justify-between gap-2 text-[11px] sm:text-xs text-slate-600 dark:text-slate-400 shrink-0">
        <div className="flex items-center gap-1.5 truncate">
          <span className="text-amber-600 dark:text-amber-400 font-semibold">
            {currentTrack?.isLocalVgm ? 'VGM Hardware' : 'Audio Puro'}
          </span>
          <span aria-hidden="true">·</span>
          {currentTrack?.isLocalVgm ? (
            <button
              type="button"
              onClick={() =>
                onNotify(
                  `Chip activo: ${
                    currentTrack.vgmMetadata?.chips.join(' + ') || 'VGM'
                  } · Sistema: ${
                    currentTrack.vgmMetadata?.systemName || 'Retro Hardware'
                  } · Síntesis PCM 44.1 kHz`
                )
              }
              title={`Chips detectados en cabecera VGM: ${currentTrack.vgmMetadata?.chips.join(
                ', '
              )}`}
              className="font-mono-tabular text-slate-800 dark:text-slate-200 hover:text-amber-600 dark:hover:text-amber-300 transition-colors truncate cursor-pointer flex items-center gap-1"
            >
              <Cpu className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span>{currentTrack.vgmMetadata?.chips.join(' + ') || 'VGM PSG/FM'}</span>
              <span className="hidden sm:inline text-slate-500 dark:text-slate-400">
                {' '}
                · 44.1 kHz PCM
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() =>
                onNotify(
                  `Calidad de pista actual: ${audioQuality.codec} ~${audioQuality.bitrateKbps} kbps (${audioQuality.tierLabel} · 48 kHz)`
                )
              }
              title={`Bitrate estimado: ~${audioQuality.bitrateKbps} kbps (${audioQuality.codec} · Calidad ${audioQuality.tierLabel})`}
              className="font-mono-tabular text-slate-800 dark:text-slate-200 hover:text-amber-600 dark:hover:text-amber-300 transition-colors truncate cursor-pointer"
            >
              ~{audioQuality.bitrateKbps} kbps {audioQuality.tierLabel}
              <span className="hidden sm:inline text-slate-500 dark:text-slate-400">
                {' '}
                · {audioQuality.codec}
              </span>
            </button>
          )}
          <span aria-hidden="true">·</span>
          <span className="truncate">
            {isMobileLandscape ? '2º Plano' : 'Media Session Activa'}
          </span>
          {compressorSettings.enabled && (
            <>
              <span aria-hidden="true">·</span>
              <span
                className="text-amber-600 dark:text-amber-300 font-mono-tabular truncate"
                title={`Compresor dinámico activo (${
                  COMPRESSOR_PRESETS[compressorSettings.preset].label
                } · ${compressorSettings.thresholdDb} dB · ${compressorSettings.ratio}:1)`}
              >
                Norm {reductionDb < -0.1 ? `${reductionDb} dB` : 'ON'}
              </span>
            </>
          )}
          {isNightDimActive && (
            <>
              <span aria-hidden="true">·</span>
              <span
                className="text-amber-600 dark:text-amber-300/90 font-mono-tabular truncate"
                title={`Tema oscuro forzado / Atenuación activa (${systemClock.formatted})`}
              >
                {isPureOledActive ? 'OLED' : 'Atenuado'} -{nightDim.dimLevelPct}%
              </span>
            </>
          )}
          {sleepRemainingSec !== null && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-amber-600 dark:text-amber-300 font-mono-tabular">
                {formatDuration(sleepRemainingSec)}
              </span>
            </>
          )}
          {sleepOnTrackEnd && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-amber-600 dark:text-amber-300">Fin pista</span>
            </>
          )}
        </div>

        {currentTrack && (
          <button
            onClick={() => onOpenAddToPlaylist(currentTrack)}
            className={`${
              isMobileLandscape ? 'min-h-[28px] px-2 text-[11px]' : 'min-h-[34px] px-2.5 text-xs'
            } rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200 hover:text-amber-600 dark:hover:text-amber-400 flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer`}
            title="Guardar pista actual en una lista"
          >
            <BookmarkPlus className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            <span>Guardar</span>
          </button>
        )}
      </div>

      {/* 1. Hero Artwork, Track Title & Channel Subscribe / VGM Metadata */}
      <PlayerHeroArtwork
        currentTrack={currentTrack}
        isPlaying={isPlaying}
        effectiveDuration={effectiveDuration}
        isMobileLandscape={isMobileLandscape}
        isCurrentAuthorSubscribed={isCurrentAuthorSubscribed}
        isSubscribingChannel={isSubscribingChannel}
        onToggleSubscribeCurrentTrack={onToggleSubscribeCurrentTrack}
      />

      {/* 2. Scrubber Progress Bar & Primary Transport Controls */}
      <PlayerScrubberAndTransport
        isPlaying={isPlaying}
        isBuffering={isBuffering}
        currentTime={currentTime}
        effectiveDuration={effectiveDuration}
        progressPercent={progressPercent}
        isMobileLandscape={isMobileLandscape}
        onTogglePlayPause={onTogglePlayPause}
        onPrevTrack={onPrevTrack}
        onNextTrack={onNextTrack}
        onSeekBySeconds={onSeekBySeconds}
        onSeekToAbsolute={onSeekToAbsolute}
      />

      {/* 3. Studio Audio Utility Bar (Speed, Dynamic Compressor, Sleep Timer, Repeat, Mute) */}
      <PlayerStudioUtilityBar
        playbackRate={playbackRate}
        repeatMode={repeatMode}
        isMuted={isMuted}
        compressorSettings={compressorSettings}
        reductionDb={reductionDb}
        normalizedBridgeScale={normalizedBridgeScale}
        sleepRemainingSec={sleepRemainingSec}
        sleepOnTrackEnd={sleepOnTrackEnd}
        showSleepMenu={showSleepMenu}
        isMobileLandscape={isMobileLandscape}
        onChangePlaybackRate={onChangePlaybackRate}
        onChangeCompressorSettings={onChangeCompressorSettings}
        onToggleSleepMenu={onToggleSleepMenu}
        onSelectSleepOption={onSelectSleepOption}
        onCycleRepeatMode={onCycleRepeatMode}
        onToggleMute={onToggleMute}
        onNotify={onNotify}
      />
    </section>
  );
};
