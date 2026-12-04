import React, { useState } from 'react';
import {
  Check,
  Gauge,
  Moon,
  Repeat,
  Repeat1,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { RepeatMode } from '../../types';
import { formatDuration } from '../../utils/youtube';
import {
  COMPRESSOR_PRESETS,
  DynamicCompressorSettings,
} from '../../hooks/useAudioCompressor';
import { SLEEP_OPTIONS, SPEED_OPTIONS } from '../../domain/storageKeys';

interface PlayerStudioUtilityBarProps {
  playbackRate: number;
  repeatMode: RepeatMode;
  isMuted: boolean;
  compressorSettings: DynamicCompressorSettings;
  reductionDb: number;
  normalizedBridgeScale: number;
  sleepRemainingSec: number | null;
  sleepOnTrackEnd: boolean;
  showSleepMenu: boolean;
  isMobileLandscape: boolean;
  onChangePlaybackRate: (rate: number) => void;
  onChangeCompressorSettings: React.Dispatch<React.SetStateAction<DynamicCompressorSettings>>;
  onToggleSleepMenu: (open: boolean | ((prev: boolean) => boolean)) => void;
  onSelectSleepOption: (minutes: number | 'track' | 0) => void;
  onCycleRepeatMode: () => void;
  onToggleMute: () => void;
  onNotify: (text: string, type?: 'info' | 'error') => void;
}

export const PlayerStudioUtilityBar: React.FC<PlayerStudioUtilityBarProps> = ({
  playbackRate,
  repeatMode,
  isMuted,
  compressorSettings,
  reductionDb,
  normalizedBridgeScale,
  sleepRemainingSec,
  sleepOnTrackEnd,
  showSleepMenu,
  isMobileLandscape,
  onChangePlaybackRate,
  onChangeCompressorSettings,
  onToggleSleepMenu,
  onSelectSleepOption,
  onCycleRepeatMode,
  onToggleMute,
  onNotify,
}) => {
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [showCompressorMenu, setShowCompressorMenu] = useState(false);

  return (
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
  );
};
