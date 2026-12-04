import React, { useRef, useState } from 'react';
import { Download, FileJson, HardDrive, Upload } from 'lucide-react';
import {
  AuraTubeLibraryBackup,
  createLibraryBackupPayload,
  parseLibraryBackupJson,
} from '../../domain/library';
import { HistoryItem, Playlist, SubscribedChannel, Track } from '../../types';

interface LocalStorageBackupSectionProps {
  playlists: Playlist[];
  queue: Track[];
  savedPositions: Record<string, number>;
  subscriptions: SubscribedChannel[];
  history: HistoryItem[];
  onImportLibraryBackup: (
    backup: AuraTubeLibraryBackup,
    mode: 'merge' | 'replace'
  ) => void;
  onNotify: (text: string, type?: 'info' | 'error') => void;
}

export const LocalStorageBackupSection: React.FC<LocalStorageBackupSectionProps> = ({
  playlists,
  queue,
  savedPositions,
  subscriptions,
  history,
  onImportLibraryBackup,
  onNotify,
}) => {
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [lastExportLabel, setLastExportLabel] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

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

  return (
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
  );
};
