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
  // Show ±10s buttons only on long tracks / podcasts (> 20 minutes)
  const isLongTrack = effectiveDuration > 1200;

  return (
    <>
      {/* Scrubber & Tabular Time Labels */}
      <div className="relative z-10 w-full space-y-1.5 shrink-0">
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
            className="w-full h-6 audio-scrubber bg-slate-200 dark:bg-white/10 rounded-full"
            aria-label="Posición de reproducción"
          />
        </div>
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
          <span>{formatDuration(currentTime)}</span>
          {isBuffering && <span>Cargando...</span>}
          <span>{formatDuration(effectiveDuration)}</span>
        </div>
      </div>

      {/* Primary Transport Controls: Prev, Large Play/Pause, Next (plus ±10s only if > 20 min) */}
      <div
        className={`relative z-10 ${
          isMobileLandscape ? 'mt-1' : 'mt-2 sm:mt-3'
        } flex items-center justify-center gap-4 sm:gap-6 shrink-0`}
      >
        {isLongTrack && (
          <button
            type="button"
            onClick={() => onSeekBySeconds(-10)}
            className="min-h-[44px] min-w-[44px] rounded-xl text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 flex flex-col items-center justify-center transition-colors cursor-pointer"
            title="Retroceder 10 segundos"
            aria-label="Retroceder 10 segundos"
          >
            <RotateCcw className="w-5 h-5" />
            <span className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400">
              -10s
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={onPrevTrack}
          className="min-h-[48px] min-w-[48px] rounded-xl text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 flex items-center justify-center transition-colors cursor-pointer"
          title="Pista anterior"
          aria-label="Pista anterior"
        >
          <SkipBack className="w-6 h-6" />
        </button>

        <button
          type="button"
          onClick={onTogglePlayPause}
          className={`${
            isMobileLandscape ? 'h-14 w-14' : 'h-16 w-16'
          } rounded-full bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md flex items-center justify-center active:scale-95 transition-all cursor-pointer`}
          title={isPlaying ? 'Pausar' : 'Reproducir'}
          aria-label={isPlaying ? 'Pausar' : 'Reproducir'}
        >
          {isBuffering ? (
            <Loader2 className="w-7 h-7 animate-spin" />
          ) : isPlaying ? (
            <Pause className="w-7 h-7 fill-current" />
          ) : (
            <Play className="w-7 h-7 fill-current ml-0.5" />
          )}
        </button>

        <button
          type="button"
          onClick={onNextTrack}
          className="min-h-[48px] min-w-[48px] rounded-xl text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 flex items-center justify-center transition-colors cursor-pointer"
          title="Siguiente pista"
          aria-label="Siguiente pista"
        >
          <SkipForward className="w-6 h-6" />
        </button>

        {isLongTrack && (
          <button
            type="button"
            onClick={() => onSeekBySeconds(10)}
            className="min-h-[44px] min-w-[44px] rounded-xl text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 flex flex-col items-center justify-center transition-colors cursor-pointer"
            title="Adelantar 10 segundos"
            aria-label="Adelantar 10 segundos"
          >
            <RotateCw className="w-5 h-5" />
            <span className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400">
              +10s
            </span>
          </button>
        )}
      </div>
    </>
  );
};
