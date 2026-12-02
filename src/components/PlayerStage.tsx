import React, { useState } from 'react';
import {
  BookmarkPlus,
  Check,
  Cpu,
  ExternalLink,
  Gauge,
  Loader2,
  Moon,
  Pause,
  Play,
  Repeat,
  Repeat1,
  RotateCcw,
  RotateCw,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  UserCheck,
  UserPlus,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ActiveTab, RepeatMode, Track } from '../types';
import { formatDuration } from '../utils/youtube';
import { AudioQualityEstimate } from './YouTubeAudioBridge';
import { TrackArtwork } from './TrackArtwork';
import {
  COMPRESSOR_PRESETS,
  DynamicCompressorSettings,
} from '../hooks/useAudioCompressor';
import {
  NightDimSettings,
  SLEEP_OPTIONS,
  SPEED_OPTIONS,
} from '../domain/storageKeys';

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
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [showCompressorMenu, setShowCompressorMenu] = useState(false);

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
                  `Chip activo: ${currentTrack.vgmMetadata?.chips.join(' + ') || 'VGM'} · Sistema: ${
                    currentTrack.vgmMetadata?.systemName || 'Retro Hardware'
                  } · Síntesis PCM 44.1 kHz`
                )
              }
              title={`Chips detectados en cabecera VGM: ${currentTrack.vgmMetadata?.chips.join(', ')}`}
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
                title={`Compresor dinámico activo (${COMPRESSOR_PRESETS[compressorSettings.preset].label} · ${compressorSettings.thresholdDb} dB · ${compressorSettings.ratio}:1)`}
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

      {/* Center Prominent Video Thumbnail Showcase, Track Title & Channel Subscribe / VGM Metadata */}
      {isMobileLandscape ? (
        <div className="relative z-10 flex-1 min-h-[78px] my-1.5 w-full rounded-xl overflow-hidden border border-slate-300 dark:border-white/15 shadow-lg dark:shadow-2xl group bg-slate-900 dark:bg-[#090A0F] flex flex-col justify-end">
          <TrackArtwork
            src={currentTrack?.thumbnailUrl || ''}
            videoId={currentTrack?.videoId}
            variant="hero"
            alt={currentTrack?.title || 'Miniatura del video'}
            isPlaying={isPlaying}
            className=" !absolute inset-0 w-full h-full rounded-none border-0"
          />

          {currentTrack && (
            <div className="relative z-20 flex items-center justify-between gap-1.5 px-2.5 pt-2 mb-auto">
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[#090A0F]/80 backdrop-blur-md border border-white/10 text-[10px] font-medium text-amber-300">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isPlaying ? 'bg-amber-400 animate-pulse' : 'bg-slate-400'
                  }`}
                />
                {isPlaying ? 'Reproduciendo' : 'En pausa'}
              </span>

              <a
                href={currentTrack.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#090A0F]/80 backdrop-blur-md border border-white/10 text-[10px] text-slate-200 hover:text-amber-300 transition-colors"
                title="Abrir video en YouTube"
              >
                <span>YouTube</span>
                <ExternalLink className="w-2.5 h-2.5" />
              </a>
            </div>
          )}

          <div className="relative z-20 w-full px-2.5 pb-2 pt-5 bg-gradient-to-t from-[#090A0F] via-[#090A0F]/85 to-transparent flex items-end justify-between gap-2">
            <div className="min-w-0 flex-1">
              <h1 className="text-xs sm:text-sm font-bold font-display text-white truncate leading-tight drop-shadow">
                {currentTrack ? currentTrack.title : 'Pega un enlace de YouTube'}
              </h1>
              <p className="text-[11px] text-slate-300 font-medium truncate mt-0.5">
                {currentTrack ? currentTrack.author : 'Sin pista activa'}
              </p>
            </div>

            {currentTrack && (
              <button
                onClick={onToggleSubscribeCurrentTrack}
                disabled={isSubscribingChannel}
                className={`min-h-[26px] px-2.5 py-0.5 rounded-lg border text-[10px] font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-md ${
                  isCurrentAuthorSubscribed
                    ? 'bg-amber-500/25 border-amber-400/50 text-amber-200'
                    : 'bg-[#090A0F]/90 border-white/15 text-slate-100 hover:border-amber-500/50'
                }`}
              >
                {isCurrentAuthorSubscribed ? (
                  <>
                    <UserCheck className="w-3 h-3 text-amber-400" />
                    <span>Suscrito</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-3 h-3 text-amber-400" />
                    <span>Suscribir</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="relative z-10 flex-1 min-h-0 flex flex-col items-center justify-center my-1.5 sm:my-2 text-center overflow-hidden">
          <div className="relative w-full max-w-[480px] aspect-video max-h-[32dvh] sm:max-h-[38dvh] rounded-2xl shadow-xl dark:shadow-[0_20px_50px_rgba(0,0,0,0.7)] ring-1 ring-slate-900/10 dark:ring-white/15 overflow-hidden group">
            <TrackArtwork
              src={currentTrack?.thumbnailUrl || ''}
              videoId={currentTrack?.videoId}
              variant="hero"
              alt={currentTrack?.title || 'Miniatura del video'}
              isPlaying={isPlaying}
              className="w-full h-full rounded-2xl border-0"
            />

            {currentTrack && (
              <div className="absolute top-2.5 inset-x-2.5 z-30 flex items-center justify-between gap-2 pointer-events-none">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#090A0F]/80 backdrop-blur-md border border-white/15 text-[11px] font-medium text-amber-300 shadow-lg">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isPlaying ? 'bg-amber-400 animate-pulse' : 'bg-slate-400'
                    }`}
                  />
                  <span>{isPlaying ? 'En reproducción' : 'En pausa'}</span>
                </span>

                <a
                  href={currentTrack.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pointer-events-auto inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#090A0F]/80 hover:bg-[#090A0F] backdrop-blur-md border border-white/15 text-[11px] font-medium text-slate-200 hover:text-amber-300 transition-colors shadow-lg"
                  title="Abrir video original en YouTube"
                >
                  <span>YouTube</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            )}

            {currentTrack && effectiveDuration > 0 && (
              <div className="absolute bottom-2.5 right-2.5 z-30 pointer-events-none">
                <span className="px-2 py-0.5 rounded-md bg-[#090A0F]/85 backdrop-blur-md border border-white/15 text-[11px] font-mono-tabular font-semibold text-slate-100 shadow-md">
                  {formatDuration(effectiveDuration)}
                </span>
              </div>
            )}
          </div>

          <div className="mt-2.5 sm:mt-3.5 w-full max-w-lg px-1">
            <h1 className="text-base sm:text-xl font-bold font-display text-slate-900 dark:text-white line-clamp-2 leading-snug">
              {currentTrack ? currentTrack.title : 'Pega un enlace de YouTube'}
            </h1>

            <div className="mt-1.5 flex items-center justify-center flex-wrap gap-2 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              <span className="truncate max-w-[200px] sm:max-w-[260px] font-medium text-slate-700 dark:text-slate-200">
                {currentTrack ? currentTrack.author : 'Sin pista activa'}
              </span>

              {currentTrack?.isLocalVgm && currentTrack.vgmMetadata ? (
                <div className="flex items-center flex-wrap justify-center gap-1.5 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
                  {currentTrack.vgmMetadata.gameTitle && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-sans text-slate-700 dark:text-slate-300">
                        {currentTrack.vgmMetadata.gameTitle}
                      </span>
                    </>
                  )}
                  {currentTrack.vgmMetadata.systemName && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{currentTrack.vgmMetadata.systemName}</span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span className="text-amber-600 dark:text-amber-400 font-semibold">
                    {currentTrack.vgmMetadata.chips.join(' + ')}
                  </span>
                </div>
              ) : (
                currentTrack && (
                  <button
                    onClick={onToggleSubscribeCurrentTrack}
                    disabled={isSubscribingChannel}
                    className={`min-h-[30px] px-2.5 py-1 rounded-lg border text-xs font-medium inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isCurrentAuthorSubscribed
                        ? 'bg-amber-500/15 border-amber-500/40 text-amber-700 dark:text-amber-300 hover:bg-amber-500/25'
                        : 'bg-slate-50 dark:bg-[#090A0F] border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:border-amber-500/50 hover:text-amber-600 dark:hover:text-amber-400'
                    }`}
                    title={
                      isCurrentAuthorSubscribed
                        ? 'Ver episodios del canal suscrito'
                        : 'Suscribirse a este canal para recibir nuevos episodios'
                    }
                  >
                    {isCurrentAuthorSubscribed ? (
                      <>
                        <UserCheck className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                        <span>Suscrito</span>
                      </>
                    ) : (
                      <>
                        <UserPlus className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                        <span>Suscribirse</span>
                      </>
                    )}
                  </button>
                )
              )}
            </div>
          </div>
        </div>
      )}

      {/* Scrubber & Time Telemetry */}
      <div className="relative z-10 w-full space-y-1 shrink-0">
        <div className="relative flex items-center">
          <div
            className="absolute left-0 h-1.5 bg-amber-500 rounded-l-full pointer-events-none"
            style={{ width: `${progressPercent}%` }}
          />
          <input
            type="range"
            min={0}
            max={effectiveDuration}
            step={1}
            value={Math.min(currentTime, effectiveDuration)}
            onChange={(e) => onSeekToAbsolute(parseFloat(e.target.value))}
            className={`w-full ${
              isMobileLandscape ? 'h-5' : 'h-6'
            } audio-scrubber bg-slate-200 dark:bg-white/10 rounded-full`}
            aria-label="Posición de reproducción"
          />
        </div>
        <div className="flex items-center justify-between text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
          <span>{formatDuration(currentTime)}</span>
          <span>
            {isBuffering
              ? 'Cargando...'
              : `-${formatDuration(Math.max(0, effectiveDuration - currentTime))}`}
          </span>
          <span>{formatDuration(effectiveDuration)}</span>
        </div>
      </div>

      {/* Primary Transport Controls */}
      <div
        className={`relative z-10 ${
          isMobileLandscape ? 'mt-1' : 'mt-2 sm:mt-3'
        } flex items-center justify-between gap-1 shrink-0`}
      >
        <button
          onClick={() => onSeekBySeconds(-10)}
          className={`${
            isMobileLandscape ? 'min-h-[36px] min-w-[36px]' : 'min-h-[44px] min-w-[44px]'
          } rounded-xl text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 flex flex-col items-center justify-center transition-colors cursor-pointer`}
          title="Retroceder 10 segundos"
          aria-label="Retroceder 10 segundos"
        >
          <RotateCcw className={isMobileLandscape ? 'w-4 h-4' : 'w-5 h-5'} />
          <span className="text-[9px] font-mono-tabular text-slate-500 dark:text-slate-400">
            -10s
          </span>
        </button>

        <button
          onClick={onPrevTrack}
          className={`${
            isMobileLandscape ? 'min-h-[38px] min-w-[38px]' : 'min-h-[48px] min-w-[48px]'
          } rounded-xl text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 flex items-center justify-center transition-colors cursor-pointer`}
          title="Pista anterior"
          aria-label="Pista anterior"
        >
          <SkipBack className={isMobileLandscape ? 'w-5 h-5' : 'w-6 h-6'} />
        </button>

        <button
          onClick={onTogglePlayPause}
          className={`${
            isMobileLandscape ? 'h-11 w-11 rounded-xl' : 'h-14 w-14 sm:h-16 sm:w-16 rounded-2xl'
          } bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-lg shadow-amber-500/20 flex items-center justify-center active:scale-95 transition-all cursor-pointer`}
          title={isPlaying ? 'Pausar' : 'Reproducir en segundo plano'}
          aria-label={isPlaying ? 'Pausar' : 'Reproducir'}
        >
          {isBuffering ? (
            <Loader2 className={`${isMobileLandscape ? 'w-5 h-5' : 'w-7 h-7'} animate-spin`} />
          ) : isPlaying ? (
            <Pause className={`${isMobileLandscape ? 'w-5 h-5' : 'w-7 h-7'} fill-current`} />
          ) : (
            <Play
              className={`${isMobileLandscape ? 'w-5 h-5' : 'w-7 h-7'} fill-current ml-0.5`}
            />
          )}
        </button>

        <button
          onClick={onNextTrack}
          className={`${
            isMobileLandscape ? 'min-h-[38px] min-w-[38px]' : 'min-h-[48px] min-w-[48px]'
          } rounded-xl text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 flex items-center justify-center transition-colors cursor-pointer`}
          title="Siguiente pista"
          aria-label="Siguiente pista"
        >
          <SkipForward className={isMobileLandscape ? 'w-5 h-5' : 'w-6 h-6'} />
        </button>

        <button
          onClick={() => onSeekBySeconds(10)}
          className={`${
            isMobileLandscape ? 'min-h-[36px] min-w-[36px]' : 'min-h-[44px] min-w-[44px]'
          } rounded-xl text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 flex flex-col items-center justify-center transition-colors cursor-pointer`}
          title="Adelantar 10 segundos"
          aria-label="Adelantar 10 segundos"
        >
          <RotateCw className={isMobileLandscape ? 'w-4 h-4' : 'w-5 h-5'} />
          <span className="text-[9px] font-mono-tabular text-slate-500 dark:text-slate-400">
            +10s
          </span>
        </button>
      </div>

      {/* Secondary Studio Audio Utility Bar (Speed, Dynamic Compressor, Sleep Timer, Repeat, Mute) */}
      <div
        className={`${
          isMobileLandscape ? 'mt-1.5 pt-1.5' : 'mt-3 pt-2.5'
        } border-t border-slate-200 dark:border-white/[0.07] flex items-center justify-between gap-1 shrink-0 relative z-20`}
      >
        {/* Playback Speed Control */}
        <div className="relative">
          <button
            onClick={() => {
              setShowSpeedMenu((prev) => !prev);
              onToggleSleepMenu(false);
              setShowCompressorMenu(false);
            }}
            className={`${
              isMobileLandscape ? 'min-h-[32px] px-2 text-[11px]' : 'min-h-[44px] px-2.5 text-xs'
            } rounded-xl border font-mono-tabular font-medium flex items-center gap-1 transition-colors cursor-pointer ${
              playbackRate !== 1
                ? 'bg-amber-500/15 border-amber-500/40 text-amber-700 dark:text-amber-300'
                : 'bg-slate-50 dark:bg-[#090A0F] border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
            title="Velocidad de reproducción"
          >
            <Gauge className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            <span>{playbackRate}x</span>
          </button>

          {showSpeedMenu && (
            <div className="absolute bottom-11 left-0 z-40 w-44 rounded-2xl bg-white dark:bg-[#090A0F] border border-slate-200 dark:border-white/15 p-2 shadow-2xl">
              <p className="px-2 py-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Velocidad de audio
              </p>
              <div className="grid grid-cols-2 gap-1 mt-1">
                {SPEED_OPTIONS.map((rate) => (
                  <button
                    key={rate}
                    onClick={() => {
                      onChangePlaybackRate(rate);
                      setShowSpeedMenu(false);
                      onNotify(`Velocidad ajustada a ${rate}x`);
                    }}
                    className={`min-h-[34px] rounded-xl text-xs font-mono-tabular font-medium transition-colors cursor-pointer ${
                      playbackRate === rate
                        ? 'bg-amber-500 text-slate-950 font-semibold'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10'
                    }`}
                  >
                    {rate}x
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Dynamic Audio Compressor Control */}
        <div className="relative">
          <button
            onClick={() => {
              setShowCompressorMenu((prev) => !prev);
              setShowSpeedMenu(false);
              onToggleSleepMenu(false);
            }}
            className={`${
              isMobileLandscape ? 'min-h-[32px] px-2 text-[11px]' : 'min-h-[44px] px-2.5 text-xs'
            } rounded-xl border font-medium flex items-center gap-1 transition-colors cursor-pointer ${
              compressorSettings.enabled
                ? 'bg-amber-500/15 border-amber-500/40 text-amber-700 dark:text-amber-300'
                : 'bg-slate-50 dark:bg-[#090A0F] border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
            title="Compresor dinámico y normalizador de volumen entre pistas"
            aria-label="Compresor dinámico de audio"
            aria-expanded={showCompressorMenu}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
            <span className="font-mono-tabular">
              {compressorSettings.enabled
                ? COMPRESSOR_PRESETS[compressorSettings.preset].label
                : 'Norm'}
            </span>
          </button>

          {showCompressorMenu && (
            <div className="absolute bottom-11 left-0 sm:left-1/2 sm:-translate-x-1/2 z-40 w-72 rounded-2xl bg-white dark:bg-[#090A0F] border border-slate-200 dark:border-white/15 p-3 shadow-2xl space-y-2.5">
              <div className="flex items-center justify-between gap-2 border-b border-slate-200 dark:border-white/10 pb-2">
                <div>
                  <p className="text-xs font-semibold text-slate-900 dark:text-white">
                    Compresor Dinámico
                  </p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">
                    Normaliza el volumen y evita saltos bruscos
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const nextEnabled = !compressorSettings.enabled;
                    onChangeCompressorSettings((prev) => ({
                      ...prev,
                      enabled: nextEnabled,
                    }));
                    onNotify(
                      nextEnabled
                        ? `Compresor dinámico activado (${COMPRESSOR_PRESETS[compressorSettings.preset].label})`
                        : 'Compresor dinámico desactivado'
                    );
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                    compressorSettings.enabled
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-200 dark:bg-white/10 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {compressorSettings.enabled ? 'ON' : 'OFF'}
                </button>
              </div>

              <div className="space-y-1">
                <span className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                  Perfil de normalización
                </span>
                <div className="grid grid-cols-3 gap-1 bg-slate-100 dark:bg-[#12151E] p-1 rounded-xl border border-slate-200 dark:border-white/10">
                  {(['soft', 'balanced', 'broadcast'] as const).map((key) => {
                    const p = COMPRESSOR_PRESETS[key];
                    const isSelected = compressorSettings.preset === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => {
                          onChangeCompressorSettings({
                            enabled: true,
                            ...p,
                          });
                          onNotify(`Compresor ajustado a perfil: ${p.label}`);
                        }}
                        className={`py-1.5 px-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-amber-500 text-slate-950 font-semibold shadow-xs'
                            : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight pt-0.5">
                  {COMPRESSOR_PRESETS[compressorSettings.preset].description}
                </p>
              </div>

              <div className="space-y-2 pt-1 border-t border-slate-200 dark:border-white/10">
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-700 dark:text-slate-300">Umbral (Threshold)</span>
                    <span className="text-amber-600 dark:text-amber-400 font-mono-tabular font-semibold">
                      {compressorSettings.thresholdDb} dB · {compressorSettings.ratio}:1
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-40}
                    max={-10}
                    step={2}
                    value={compressorSettings.thresholdDb}
                    onChange={(e) =>
                      onChangeCompressorSettings((prev) => ({
                        ...prev,
                        enabled: true,
                        thresholdDb: parseInt(e.target.value, 10),
                      }))
                    }
                    className="w-full h-4 audio-scrubber bg-slate-200 dark:bg-white/10 rounded-full"
                    aria-label="Umbral del compresor en decibelios"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-700 dark:text-slate-300">Ganancia (Makeup)</span>
                    <span className="text-amber-600 dark:text-amber-400 font-mono-tabular font-semibold">
                      +{compressorSettings.makeupGainDb.toFixed(1)} dB
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={8}
                    step={0.5}
                    value={compressorSettings.makeupGainDb}
                    onChange={(e) =>
                      onChangeCompressorSettings((prev) => ({
                        ...prev,
                        enabled: true,
                        makeupGainDb: parseFloat(e.target.value),
                      }))
                    }
                    className="w-full h-4 audio-scrubber bg-slate-200 dark:bg-white/10 rounded-full"
                    aria-label="Ganancia de compensación en decibelios"
                  />
                </div>
              </div>

              <div className="pt-1.5 border-t border-slate-200 dark:border-white/10 flex items-center justify-between text-[10px] font-mono-tabular text-slate-500 dark:text-slate-400">
                <span>Atenuación de picos:</span>
                <span className="text-amber-600 dark:text-amber-400 font-semibold">
                  {compressorSettings.enabled
                    ? `${reductionDb.toFixed(1)} dB (Escala ${Math.round(
                        normalizedBridgeScale * 100
                      )}%)`
                    : '0.0 dB (Bypass)'}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Sleep Timer Control */}
        <div className="relative">
          <button
            onClick={() => {
              onToggleSleepMenu((prev) => !prev);
              setShowSpeedMenu(false);
              setShowCompressorMenu(false);
            }}
            className={`${
              isMobileLandscape ? 'min-h-[32px] px-2 text-[11px]' : 'min-h-[44px] px-2.5 text-xs'
            } rounded-xl border font-medium flex items-center gap-1 transition-colors cursor-pointer ${
              sleepRemainingSec !== null || sleepOnTrackEnd
                ? 'bg-amber-500/15 border-amber-500/40 text-amber-700 dark:text-amber-300'
                : 'bg-slate-50 dark:bg-[#090A0F] border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
            title="Temporizador de apagado automático (Sleep Timer)"
          >
            <Moon className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            <span className="font-mono-tabular">
              {sleepRemainingSec !== null
                ? formatDuration(sleepRemainingSec)
                : sleepOnTrackEnd
                ? 'Fin'
                : 'Timer'}
            </span>
          </button>

          {showSleepMenu && (
            <div className="absolute bottom-11 left-1/2 -translate-x-1/2 z-40 w-44 rounded-2xl bg-white dark:bg-[#090A0F] border border-slate-200 dark:border-white/15 p-2 shadow-2xl">
              <p className="px-2 py-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Apagado automático
              </p>
              <div className="space-y-1 mt-1">
                {SLEEP_OPTIONS.map((opt) => {
                  const isActive =
                    (opt.minutes === 0 && sleepRemainingSec === null && !sleepOnTrackEnd) ||
                    (opt.minutes === 'track' && sleepOnTrackEnd);
                  return (
                    <button
                      key={opt.label}
                      onClick={() => onSelectSleepOption(opt.minutes)}
                      className={`w-full min-h-[34px] px-2.5 rounded-xl text-xs font-medium text-left flex items-center justify-between transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-amber-500 text-slate-950 font-semibold'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10'
                      }`}
                    >
                      <span>{opt.label}</span>
                      {isActive && <Check className="w-3.5 h-3.5" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Repeat Mode Toggle */}
        <button
          onClick={onCycleRepeatMode}
          className={`${
            isMobileLandscape
              ? 'min-h-[32px] min-w-[32px] px-2'
              : 'min-h-[44px] min-w-[44px] px-2.5'
          } rounded-xl border text-xs font-medium flex items-center justify-center gap-1 transition-colors cursor-pointer ${
            repeatMode !== 'off'
              ? 'bg-amber-500/15 border-amber-500/40 text-amber-700 dark:text-amber-300'
              : 'bg-slate-50 dark:bg-[#090A0F] border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
          title="Modo de repetición"
          aria-label="Modo de repetición"
        >
          {repeatMode === 'one' ? (
            <Repeat1 className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
          ) : (
            <Repeat className="w-3.5 h-3.5" />
          )}
        </button>

        {/* Mute / Volume Toggle */}
        <button
          onClick={onToggleMute}
          className={`${
            isMobileLandscape ? 'min-h-[32px] min-w-[32px]' : 'min-h-[44px] min-w-[44px]'
          } rounded-xl bg-slate-50 dark:bg-[#090A0F] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer`}
          title={isMuted ? 'Activar sonido' : 'Silenciar'}
          aria-label={isMuted ? 'Activar sonido' : 'Silenciar'}
        >
          {isMuted ? (
            <VolumeX className="w-3.5 h-3.5 text-red-500 dark:text-red-400" />
          ) : (
            <Volume2 className="w-3.5 h-3.5" />
          )}
        </button>
      </div>
    </section>
  );
};
