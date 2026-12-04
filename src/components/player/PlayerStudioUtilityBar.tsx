import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Gauge,
  ListMusic,
  Moon,
  MoreHorizontal,
  Repeat,
  Repeat1,
  X,
} from 'lucide-react';
import { RepeatMode } from '../../types';
import { SLEEP_OPTIONS, SPEED_OPTIONS } from '../../domain/storageKeys';

interface PlayerStudioUtilityBarProps {
  playbackRate: number;
  repeatMode: RepeatMode;
  sleepRemainingSec: number | null;
  sleepOnTrackEnd: boolean;
  queueLength: number;
  onOpenQueueSheet: () => void;
  onChangePlaybackRate: (rate: number) => void;
  onSelectSleepOption: (minutes: number | 'track' | 0) => void;
  onCycleRepeatMode: () => void;
  onNotify: (text: string, type?: 'info' | 'error') => void;
}

export const PlayerStudioUtilityBar: React.FC<PlayerStudioUtilityBarProps> = ({
  playbackRate,
  repeatMode,
  sleepRemainingSec,
  sleepOnTrackEnd,
  queueLength,
  onOpenQueueSheet,
  onChangePlaybackRate,
  onSelectSleepOption,
  onCycleRepeatMode,
  onNotify,
}) => {
  const [isMoreSheetOpen, setIsMoreSheetOpen] = useState(false);

  useEffect(() => {
    if (!isMoreSheetOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMoreSheetOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMoreSheetOpen]);

  const sleepMinutesLeft =
    sleepRemainingSec !== null ? Math.max(1, Math.ceil(sleepRemainingSec / 60)) : null;

  const repeatLabel =
    repeatMode === 'one'
      ? 'Repetir pista'
      : repeatMode === 'all'
      ? 'Repetir cola'
      : 'Desactivado';

  return (
    <>
      <div className="mt-2 pt-2 border-t border-slate-200 dark:border-white/[0.07] flex items-center justify-between gap-2 shrink-0 relative z-20">
        {/* Queue Sheet Trigger Button */}
        <button
          type="button"
          onClick={onOpenQueueSheet}
          className="min-h-[44px] px-3.5 rounded-xl bg-slate-100 dark:bg-white/[0.06] hover:bg-slate-200/80 dark:hover:bg-white/[0.1] border border-slate-200/80 dark:border-white/10 text-xs sm:text-[13px] font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-2 transition-colors cursor-pointer"
          title="Abrir cola de reproducción"
        >
          <ListMusic className="w-4 h-4 text-slate-600 dark:text-slate-300 shrink-0" />
          <span>Cola</span>
          <span className="text-slate-500 dark:text-slate-400 font-mono-tabular">
            {queueLength}
          </span>
        </button>

        {/* Right Side: Active Sleep Timer Indicator (Moon + Minutes) + "Más" Sheet Trigger */}
        <div className="flex items-center gap-2">
          {(sleepMinutesLeft !== null || sleepOnTrackEnd) && (
            <span
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-300 font-mono-tabular"
              title="Temporizador de apagado activo"
            >
              <Moon className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span>{sleepMinutesLeft !== null ? `${sleepMinutesLeft} min` : 'Fin pista'}</span>
            </span>
          )}

          <button
            type="button"
            onClick={() => setIsMoreSheetOpen(true)}
            className="min-h-[44px] px-3.5 rounded-xl bg-slate-100 dark:bg-white/[0.06] hover:bg-slate-200/80 dark:hover:bg-white/[0.1] border border-slate-200/80 dark:border-white/10 text-xs sm:text-[13px] font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Opciones de reproducción (velocidad, temporizador y repetir)"
            aria-expanded={isMoreSheetOpen}
          >
            <MoreHorizontal className="w-4 h-4 text-slate-600 dark:text-slate-300 shrink-0" />
            <span>Más</span>
          </button>
        </div>
      </div>

      {/* Bottom Sheet for Speed, Sleep Timer & Repeat */}
      {isMoreSheetOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[85] bg-black/50 backdrop-blur-xs flex items-end justify-center"
            role="dialog"
            aria-modal="true"
            aria-label="Opciones de reproducción"
            onClick={() => setIsMoreSheetOpen(false)}
          >
            <div
              className="w-full max-w-lg rounded-t-3xl bg-white dark:bg-[#12151E] border-t border-slate-200 dark:border-white/15 shadow-2xl p-4 sm:p-5 space-y-5 max-h-[85dvh] overflow-y-auto custom-scroll"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Grab handle & sheet header */}
              <div>
                <div className="w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mb-3" />
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    Opciones de reproducción
                  </h2>
                  <button
                    type="button"
                    onClick={() => setIsMoreSheetOpen(false)}
                    className="min-h-[44px] min-w-[44px] rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 flex items-center justify-center transition-colors cursor-pointer"
                    aria-label="Cerrar opciones"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* 1. Playback Speed */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs sm:text-[13px] font-medium text-slate-700 dark:text-slate-300">
                  <span className="flex items-center gap-1.5">
                    <Gauge className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                    <span>Velocidad</span>
                  </span>
                  <span className="font-mono-tabular text-slate-500 dark:text-slate-400">
                    {playbackRate}x
                  </span>
                </div>
                <div className="grid grid-cols-6 gap-1.5">
                  {SPEED_OPTIONS.map((rate) => {
                    const isSelected = playbackRate === rate;
                    return (
                      <button
                        key={rate}
                        type="button"
                        onClick={() => {
                          onChangePlaybackRate(rate);
                          onNotify(`Velocidad ajustada a ${rate}x`);
                        }}
                        className={`min-h-[44px] rounded-xl text-xs sm:text-[13px] font-mono-tabular font-medium transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-amber-500 text-slate-950 font-semibold'
                            : 'bg-slate-100 dark:bg-[#090A0F] text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/10'
                        }`}
                      >
                        {rate}x
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. Sleep Timer */}
              <div className="space-y-2 pt-3 border-t border-slate-200 dark:border-white/10">
                <div className="flex items-center justify-between text-xs sm:text-[13px] font-medium text-slate-700 dark:text-slate-300">
                  <span className="flex items-center gap-1.5">
                    <Moon className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                    <span>Temporizador de apagado</span>
                  </span>
                  {(sleepMinutesLeft !== null || sleepOnTrackEnd) && (
                    <span className="font-mono-tabular text-amber-500 font-semibold">
                      {sleepMinutesLeft !== null ? `${sleepMinutesLeft} min` : 'Fin de pista'}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  {SLEEP_OPTIONS.map((opt) => {
                    const isActive =
                      (opt.minutes === 0 && sleepRemainingSec === null && !sleepOnTrackEnd) ||
                      (opt.minutes === 'track' && sleepOnTrackEnd);
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => onSelectSleepOption(opt.minutes)}
                        className={`min-h-[44px] px-3 rounded-xl text-xs sm:text-[13px] font-medium flex items-center justify-between transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-amber-500 text-slate-950 font-semibold'
                            : 'bg-slate-100 dark:bg-[#090A0F] text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/10'
                        }`}
                      >
                        <span>{opt.label}</span>
                        {isActive && <Check className="w-4 h-4 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3. Repeat Mode */}
              <div className="pt-3 border-t border-slate-200 dark:border-white/10 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs sm:text-[13px] font-medium text-slate-700 dark:text-slate-300">
                  {repeatMode === 'one' ? (
                    <Repeat1 className="w-4 h-4 text-amber-500" />
                  ) : (
                    <Repeat className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                  )}
                  <span>Modo de repetición</span>
                </div>
                <button
                  type="button"
                  onClick={onCycleRepeatMode}
                  className={`min-h-[44px] px-4 rounded-xl text-xs sm:text-[13px] font-medium transition-colors cursor-pointer ${
                    repeatMode !== 'off'
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'bg-slate-100 dark:bg-[#090A0F] text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/10'
                  }`}
                >
                  {repeatLabel}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
