import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Clock,
  Columns2,
  Download,
  FileJson,
  HardDrive,
  Monitor,
  Moon,
  Settings,
  Sun,
  Upload,
  X,
} from 'lucide-react';
import {
  ButtonScale,
  NightDimSettings,
  ThemeMode,
} from '../domain/storageKeys';
import {
  AuraTubeLibraryBackup,
  createLibraryBackupPayload,
  parseLibraryBackupJson,
} from '../domain/library';
import { APP_VERSION } from '../domain/versionHistory';
import { HistoryItem, Playlist, SubscribedChannel, Track } from '../types';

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
  onImportLibraryBackup: (
    backup: AuraTubeLibraryBackup,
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
  playlists,
  queue,
  savedPositions,
  subscriptions,
  history,
  onChangeThemeMode,
  onChangeNightDim,
  onChangeLeftSplitPct,
  onChangeRightBtnScale,
  onImportLibraryBackup,
  onNotify,
}) => {
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [lastExportLabel, setLastExportLabel] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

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

  const totalPlaylistTracks = playlists.reduce(
    (acc, pl) => acc + pl.tracks.length,
    0
  );

  const handleExportJson = () => {
    try {
      const payload = createLibraryBackupPayload({
        playlists,
        queue,
        savedPositions,
        subscriptions,
        history,
      });
      const jsonContent = JSON.stringify(payload, null, 2);
      const blob = new Blob([jsonContent], {
        type: 'application/json;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const dateStamp = new Date().toISOString().slice(0, 10);
      const fileName = `auratube-backup-${dateStamp}.json`;

      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = fileName;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);

      const timeStr = new Date().toLocaleTimeString('es-ES', {
        hour: '2-digit',
        minute: '2-digit',
      });
      setLastExportLabel(`${fileName} (${timeStr})`);
      onNotify(
        `Copia exportada: ${playlists.length} listas y ${queue.length} pistas en ${fileName}`
      );
    } catch (err) {
      onNotify(
        err instanceof Error
          ? err.message
          : 'No se pudo generar el archivo JSON de exportación',
        'error'
      );
    }
  };

  const handleImportFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const rawText = await file.text();
      const backup = parseLibraryBackupJson(rawText);
      onImportLibraryBackup(backup, importMode);
    } catch (err) {
      onNotify(
        err instanceof Error
          ? err.message
          : 'Error al importar el archivo JSON seleccionado',
        'error'
      );
    }
  };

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
                Apariencia, proporción de paneles y copia local en JSON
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

          {/* SECTION 3: ALMACENAMIENTO LOCAL (LOCALSTORAGE) Y EXPORTACIÓN / IMPORTACIÓN JSON */}
          <div className="pt-4 border-t border-slate-200 dark:border-white/10 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs sm:text-sm font-semibold font-display text-slate-900 dark:text-white flex items-center gap-1.5">
                <HardDrive className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>03. Almacenamiento Local y Copia JSON</span>
              </h3>
              <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-semibold font-mono-tabular text-emerald-700 dark:text-emerald-300">
                localStorage Activo
              </span>
            </div>

            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Tus listas, pistas en cola, canales suscritos, historial y posiciones se guardan automáticamente en el almacenamiento local (`localStorage`) de este dispositivo.
            </p>

            {/* Live localStorage Summary Metrics */}
            <div className="grid grid-cols-4 gap-1.5 bg-slate-100/90 dark:bg-[#090A0F] p-2.5 rounded-xl border border-slate-200 dark:border-white/10">
              <div className="text-center">
                <span className="block text-xs sm:text-sm font-bold font-mono-tabular text-slate-900 dark:text-white">
                  {playlists.length}
                </span>
                <span className="block text-[10px] text-slate-500 dark:text-slate-400 truncate">
                  Listas ({totalPlaylistTracks})
                </span>
              </div>
              <div className="text-center border-l border-slate-200 dark:border-white/10">
                <span className="block text-xs sm:text-sm font-bold font-mono-tabular text-slate-900 dark:text-white">
                  {queue.length}
                </span>
                <span className="block text-[10px] text-slate-500 dark:text-slate-400 truncate">
                  Pistas cola
                </span>
              </div>
              <div className="text-center border-l border-slate-200 dark:border-white/10">
                <span className="block text-xs sm:text-sm font-bold font-mono-tabular text-slate-900 dark:text-white">
                  {subscriptions.length}
                </span>
                <span className="block text-[10px] text-slate-500 dark:text-slate-400 truncate">
                  Canales
                </span>
              </div>
              <div className="text-center border-l border-slate-200 dark:border-white/10">
                <span className="block text-xs sm:text-sm font-bold font-mono-tabular text-slate-900 dark:text-white">
                  {history.length}
                </span>
                <span className="block text-[10px] text-slate-500 dark:text-slate-400 truncate">
                  Historial
                </span>
              </div>
            </div>

            {/* Export Library to JSON File */}
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#090A0F] border border-slate-200 dark:border-white/10 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="block text-xs font-semibold text-slate-800 dark:text-slate-100">
                    Exportar copia de seguridad (.json)
                  </span>
                  <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                    Descarga un archivo JSON con todas tus listas, pistas, canales, historial y posiciones.
                  </span>
                </div>
                <FileJson className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
              </div>

              <button
                type="button"
                onClick={handleExportJson}
                className="w-full min-h-[38px] px-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-xs"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>Exportar datos en archivo JSON</span>
              </button>

              {lastExportLabel && (
                <p className="text-[11px] font-mono-tabular text-emerald-600 dark:text-emerald-400 text-center">
                  Última exportación: {lastExportLabel}
                </p>
              )}
            </div>

            {/* Import / Restore from JSON File */}
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#090A0F] border border-slate-200 dark:border-white/10 space-y-2.5">
              <div>
                <span className="block text-xs font-semibold text-slate-800 dark:text-slate-100">
                  Importar o restaurar desde archivo JSON
                </span>
                <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                  Elige cómo deseas aplicar el archivo JSON sobre los datos guardados en `localStorage`:
                </span>
              </div>

              <div
                role="group"
                aria-label="Modo de importación de archivo JSON"
                className="grid grid-cols-2 gap-1.5 bg-slate-200/70 dark:bg-[#12151E] p-1 rounded-xl border border-slate-200 dark:border-white/10"
              >
                <button
                  type="button"
                  onClick={() => setImportMode('merge')}
                  aria-pressed={importMode === 'merge'}
                  className={`min-h-[34px] px-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    importMode === 'merge'
                      ? 'bg-amber-500 text-slate-950 font-semibold shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Fusionar con mis datos
                </button>
                <button
                  type="button"
                  onClick={() => setImportMode('replace')}
                  aria-pressed={importMode === 'replace'}
                  className={`min-h-[34px] px-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    importMode === 'replace'
                      ? 'bg-amber-500 text-slate-950 font-semibold shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Reemplazar biblioteca
                </button>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleImportFileChange}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full min-h-[38px] px-3.5 rounded-xl bg-white dark:bg-[#12151E] border border-slate-300 dark:border-white/15 hover:border-amber-500/50 text-slate-800 dark:text-slate-100 font-semibold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Upload className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <span>
                  {importMode === 'merge'
                    ? 'Seleccionar archivo JSON para fusionar'
                    : 'Seleccionar archivo JSON para reemplazar'}
                </span>
              </button>
            </div>
          </div>

          {/* Discreet Application Version Footer Note (History stays internal in code) */}
          <div className="pt-3 border-t border-slate-200/60 dark:border-white/[0.06] flex items-center justify-center">
            <span className="text-[11px] font-mono-tabular text-slate-400 dark:text-slate-500 tracking-wide select-text">
              AuraTube v{APP_VERSION}
            </span>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-4 py-3 sm:px-5 border-t border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#090A0F]/80 flex items-center justify-between gap-3 shrink-0">
          <span className="text-[11px] font-mono-tabular text-slate-400 dark:text-slate-500">
            Versión {APP_VERSION}
          </span>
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
