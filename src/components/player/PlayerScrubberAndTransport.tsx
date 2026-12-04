import React from 'react';
import {
  Loader2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  SkipBack,
  SkipForward,
} from 'lucide-react';
import { formatDuration } from '../../utils/youtube';

interface PlayerScrubberAndTransportProps {
  isPlaying: boolean;
  isBuffering: boolean;
  currentTime: number;
  effectiveDuration: number;
  progressPercent: number;
  isMobileLandscape: boolean;
  onTogglePlayPause: () => void;
  onPrevTrack: () => void;
  onNextTrack: () => void;
  onSeekBySeconds: (delta: number) => void;
  onSeekToAbsolute: (sec: number) => void;
}

export const PlayerScrubberAndTransport: React.FC<PlayerScrubberAndTransportProps> = ({
  isPlaying,
  isBuffering,
  currentTime,
  effectiveDuration,
  progressPercent,
  isMobileLandscape,
  onTogglePlayPause,
  onPrevTrack,
  onNextTrack,
  onSeekBySeconds,
  onSeekToAbsolute,
}) => {
  return (
    <>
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
    </>
  );
};
