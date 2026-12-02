import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Clock,
  Columns2,
  Monitor,
  Moon,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import {
  ButtonScale,
  NightDimSettings,
  ThemeMode,
} from '../domain/storageKeys';
import { HistoryItem, Playlist, SubscribedChannel, Track } from '../types';
import { AuraTubeDriveBackup } from '../services/googleDriveSync';
import { GoogleDriveSyncBar } from './GoogleDriveSyncBar';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  themeMode: ThemeMode;
  systemPrefersDark: boolean;
  isDarkTheme: boolean;
  nightDim: NightDimSettings;
  isNightDimActive: boolean;
  systemClock: { hour: number; formatted: string };
  leftSplitPct: number;
  rightBtnScale: ButtonScale;
  isSplitLayout: boolean;
  isMobileLandscape: boolean;
  playlists: Playlist[];
  queue: Track[];
  savedPositions: Record<string, number>;
  subscriptions: SubscribedChannel[];
  history: HistoryItem[];
  onChangeThemeMode: (mode: ThemeMode) => void;
  onChangeNightDim: React.Dispatch<React.SetStateAction<NightDimSettings>>;
  onChangeLeftSplitPct: (pct: number) => void;
  onChangeRightBtnScale: (scale: ButtonScale) => void;
  onRestoreFromGoogleDrive: (
    backup: AuraTubeDriveBackup,
    mode: 'merge' | 'replace'
  ) => void;
  onNotify: (text: string, type?: 'info' | 'error') => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  themeMode,
  systemPrefersDark,
  isDarkTheme,
  nightDim,
  isNightDimActive,
  systemClock,
  leftSplitPct,
  rightBtnScale,
  isSplitLayout,
  isMobileLandscape,
  playlists,
  queue,
  savedPositions,
  subscriptions,
  history,
  onChangeThemeMode,
  onChangeNightDim,
  onChangeLeftSplitPct,
  onChangeRightBtnScale,
  onRestoreFromGoogleDrive,
  onNotify,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[90] bg-slate-900/60 dark:bg-black/75 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auratube-settings-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[90dvh] flex flex-col rounded-2xl bg-white dark:bg-[#12151E] border border-slate-200 dark:border-white/15 shadow-2xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-4 py-3 sm:px-5 sm:py-3.5 border-b border-slate-200 dark:border-white/10 flex items-center justify-between gap-3 bg-slate-50/80 dark:bg-[#090A0F]/80 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0">
              <Settings className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            </div>
            <div className="min-w-0">
              <h2
                id="auratube-settings-title"
                className="text-sm sm:text-base font-bold font-display text-slate-900 dark:text-white truncate"
              >
                Ajustes de AuraTube
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                Apariencia, visualización de paneles y sincronización en la nube
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] min-w-[36px] rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-white/10 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            title="Cerrar ajustes"
            aria-label="Cerrar ajustes"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto custom-scroll p-4 sm:p-5 space-y-5">
          {/* SECTION 1: APARIENCIA & TEMA */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs sm:text-sm font-semibold font-display text-slate-900 dark:text-white">
                01. Apariencia y Brillo Nocturno
              </h3>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 font-mono-tabular">
                <Clock className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                <span>{systemClock.formatted}</span>
                <span aria-hidden="true">·</span>
                <span className="text-amber-600 dark:text-amber-300">
                  {isDarkTheme ? 'Modo Oscuro' : 'Modo Claro'}
                </span>
              </span>
            </div>

            {/* Theme Mode Selector: Claro / Oscuro / Sistema */}
            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Tema de interfaz
              </span>
              <div
                role="group"
                aria-label="Seleccionar tema de interfaz"
                className="grid grid-cols-3 gap-1.5 bg-slate-100 dark:bg-[#090A0F] p-1 rounded-xl border border-slate-200 dark:border-white/10"
              >
                {(
                  [
                    {
                      id: 'light',
                      label: 'Claro',
                      Icon: Sun,
                      title: 'Interfaz clara (Blanco alabastro)',
                    },
                    {
                      id: 'dark',
                      label: 'Oscuro',
                      Icon: Moon,
                      title: 'Interfaz oscura (Estudio nocturno)',
                    },
                    {
                      id: 'system',
                      label: 'Sistema',
                      Icon: Monitor,
                      title: 'Tema automático según sistema',
                    },
                  ] as const
                ).map(({ id, label, Icon, title }) => {
                  const isSelected = themeMode === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        onChangeThemeMode(id);
                        onNotify(
                          id === 'light'
                            ? 'Tema claro activado'
                            : id === 'dark'
                            ? 'Tema oscuro activado'
                            : `Tema según sistema (${
                                systemPrefersDark ? 'Oscuro' : 'Claro'
                              })`
                        );
                      }}
                      title={title}
                      aria-pressed={isSelected}
                      className={`min-h-[38px] px-2.5 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-amber-500 text-slate-950 font-semibold shadow-xs'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Nocturnal Dimmer Mode Selector: Auto (Hora) / Forzar / Apagado */}
            <div className="space-y-1.5 pt-2 border-t border-slate-200/80 dark:border-white/[0.07]">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  Atenuación nocturna (Modo oscuro)
                </span>
                {isNightDimActive && (
                  <span className="font-mono-tabular text-[11px] text-amber-600 dark:text-amber-400 font-semibold">
                    Activa (-{nightDim.dimLevelPct}%)
                  </span>
                )}
              </div>
              <div className="grid grid-cols-3 gap-1.5 bg-slate-100 dark:bg-[#090A0F] p-1 rounded-xl border border-slate-200 dark:border-white/10">
                {(
                  [
                    { id: 'auto', label: 'Auto (Hora)' },
                    { id: 'forced', label: 'Forzar' },
                    { id: 'off', label: 'Apagado' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      onChangeNightDim((prev) => ({ ...prev, mode: m.id }));
                      if (m.id === 'forced' && !isDarkTheme) {
                        onChangeThemeMode('dark');
                      }
                      onNotify(
                        m.id === 'auto'
                          ? `Atenuación automática (${String(
                              nightDim.startHour
                            ).padStart(2, '0')}:00 - ${String(
                              nightDim.endHour
                            ).padStart(2, '0')}:00)`
                          : m.id === 'forced'
                          ? 'Tema oscuro OLED y atenuación forzados'
                          : 'Atenuación nocturna desactivada'
                      );
                    }}
                    className={`min-h-[36px] px-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      nightDim.mode === m.id
                        ? 'bg-amber-500 text-slate-950 font-semibold'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Automatic System Hour Window Selector */}
            {nightDim.mode === 'auto' && (
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                    Activar desde
                  </label>
                  <select
                    value={nightDim.startHour}
                    onChange={(e) =>
                      onChangeNightDim((prev) => ({
                        ...prev,
                        startHour: parseInt(e.target.value, 10),
                      }))
                    }
                    className="w-full h-9 px-2.5 rounded-xl bg-slate-50 dark:bg-[#090A0F] border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-slate-100 font-mono-tabular focus:outline-none focus:border-amber-500"
                  >
                    {[18, 19, 20, 21, 22, 23, 0].map((hr) => (
                      <option key={hr} value={hr}>
                        {String(hr).padStart(2, '0')}:00
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                    Hasta las
                  </label>
                  <select
                    value={nightDim.endHour}
                    onChange={(e) =>
                      onChangeNightDim((prev) => ({
                        ...prev,
                        endHour: parseInt(e.target.value, 10),
                      }))
                    }
                    className="w-full h-9 px-2.5 rounded-xl bg-slate-50 dark:bg-[#090A0F] border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-slate-100 font-mono-tabular focus:outline-none focus:border-amber-500"
                  >
                    {[5, 6, 7, 8, 9, 10].map((hr) => (
                      <option key={hr} value={hr}>
                        {String(hr).padStart(2, '0')}:00
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {/* Brightness Attenuation Slider & Pure OLED Black Toggle */}
            <div className="space-y-2.5">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-700 dark:text-slate-300">
                    Nivel de atenuación de brillo
                  </span>
                  <span className="text-amber-600 dark:text-amber-400 font-mono-tabular font-semibold">
                    -{nightDim.dimLevelPct}%
                  </span>
                </div>
                <input
                  type="range"
                  min={15}
                  max={75}
                  step={5}
                  value={nightDim.dimLevelPct}
                  onChange={(e) =>
                    onChangeNightDim((prev) => ({
                      ...prev,
                      dimLevelPct: parseInt(e.target.value, 10),
                    }))
                  }
                  className="w-full h-5 audio-scrubber bg-slate-200 dark:bg-white/10 rounded-full"
                  aria-label="Nivel de atenuación de brillo"
                />
              </div>

              <button
                type="button"
                onClick={() =>
                  onChangeNightDim((prev) => ({
                    ...prev,
                    pureOledBlack: !prev.pureOledBlack,
                  }))
                }
                className="w-full min-h-[38px] px-3 rounded-xl bg-slate-50 dark:bg-[#090A0F] border border-slate-200 dark:border-white/10 hover:border-amber-500/40 flex items-center justify-between text-xs text-slate-800 dark:text-slate-200 cursor-pointer transition-colors"
              >
                <span>Tema OLED Negro Puro (#000000)</span>
                <span
                  className={`px-2 py-0.5 rounded-md text-[11px] font-semibold font-mono-tabular ${
                    nightDim.pureOledBlack
                      ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                      : 'bg-slate-200 dark:bg-white/5 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {nightDim.pureOledBlack ? 'ON' : 'OFF'}
                </span>
              </button>
            </div>
          </div>

          {/* SECTION 2: DISEÑO Y VISUALIZACIÓN */}
          <div className="pt-4 border-t border-slate-200 dark:border-white/10 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs sm:text-sm font-semibold font-display text-slate-900 dark:text-white flex items-center gap-1.5">
                <Columns2 className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>02. Diseño y Visualización</span>
              </h3>
              <span className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400">
                {isSplitLayout
                  ? `${leftSplitPct}% / ${100 - leftSplitPct}%`
                  : 'Vista vertical'}
              </span>
            </div>

            {/* Split Ratio Selector: 35/65 (45/65), 42/58, 50/50 */}
            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Proporción de paneles (Reproductor / Biblioteca)
              </span>
              <div
                role="group"
                aria-label="Ajustar proporción de ancho entre reproductor y biblioteca"
                className="grid grid-cols-3 gap-1.5 bg-slate-100 dark:bg-[#090A0F] p-1 rounded-xl border border-slate-200 dark:border-white/10"
              >
                {[
                  { label: '35/65', pct: 35, desc: 'Más espacio para listas' },
                  { label: '42/58', pct: 42, desc: 'Equilibrio estudio' },
                  { label: '50/50', pct: 50, desc: 'Columnas iguales' },
                ].map((preset) => {
                  const isSelected = Math.abs(leftSplitPct - preset.pct) <= 3;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        onChangeLeftSplitPct(preset.pct);
                        onNotify(`Proporción de pantalla ajustada a ${preset.label}`);
                      }}
                      title={preset.desc}
                      aria-pressed={isSelected}
                      className={`min-h-[38px] px-2.5 rounded-lg text-xs font-mono-tabular transition-all cursor-pointer flex flex-col items-center justify-center ${
                        isSelected
                          ? 'bg-amber-500 text-slate-950 font-bold shadow-xs'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <span>{preset.label}</span>
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Se aplica en escritorio y móvil horizontal. También puedes arrastrar la barra divisoria central.
              </p>
            </div>

            {/* Button & List Row Scale Selector: S / M / L */}
            <div className="space-y-1.5 pt-1">
              <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Tamaño de botones y filas en biblioteca
              </span>
              <div
                role="group"
                aria-label="Tamaño de botones en listas"
                className="grid grid-cols-3 gap-1.5 bg-slate-100 dark:bg-[#090A0F] p-1 rounded-xl border border-slate-200 dark:border-white/10"
              >
                {(
                  [
                    { id: 'sm', label: 'S · Compacto' },
                    { id: 'md', label: 'M · Estándar' },
                    { id: 'lg', label: 'L · Grande' },
                  ] as const
                ).map((sz) => {
                  const isSelected = rightBtnScale === sz.id;
                  return (
                    <button
                      key={sz.id}
                      type="button"
                      onClick={() => {
                        onChangeRightBtnScale(sz.id);
                        onNotify(`Tamaño de controles ajustado a ${sz.label}`);
                      }}
                      aria-pressed={isSelected}
                      className={`min-h-[36px] px-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-amber-500 text-slate-950 font-semibold shadow-xs'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {sz.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* SECTION 3: SINCRONIZACIÓN CON GOOGLE DRIVE */}
          <div className="pt-4 border-t border-slate-200 dark:border-white/10 space-y-2.5">
            <div>
              <h3 className="text-xs sm:text-sm font-semibold font-display text-slate-900 dark:text-white">
                03. Sincronización con Google Drive
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Guarda o restaura tus listas de reproducción, cola, canales suscritos e historial en tu cuenta de Google.
              </p>
            </div>

            <GoogleDriveSyncBar
              playlists={playlists}
              queue={queue}
              savedPositions={savedPositions}
              subscriptions={subscriptions}
              history={history}
              onRestoreLibrary={onRestoreFromGoogleDrive}
              onNotify={onNotify}
              compact={isMobileLandscape}
              buttonScale={rightBtnScale}
            />
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-4 py-3 sm:px-5 border-t border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#090A0F]/80 flex items-center justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] px-5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs transition-colors cursor-pointer"
          >
            Listo
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
