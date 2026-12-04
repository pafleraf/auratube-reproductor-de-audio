import React, { useRef, useState } from 'react';
import { Download, HardDrive, Upload } from 'lucide-react';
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
        <h3 className="text-xs sm:text-[13px] font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
          <HardDrive className="w-4 h-4 text-slate-500 dark:text-slate-400" />
          <span>Copia de seguridad</span>
        </h3>
        <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
          {playlists.length} listas · {subscriptions.length} canales · {history.length} historial
        </span>
      </div>

      {/* Export Library to JSON File */}
      <button
        type="button"
        onClick={handleExportJson}
        className="w-full min-h-[44px] px-4 rounded-xl bg-slate-900 dark:bg-white hover:opacity-90 text-white dark:text-slate-950 font-semibold text-xs sm:text-[13px] flex items-center justify-center gap-2 transition-opacity cursor-pointer"
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>Exportar copia en archivo JSON</span>
      </button>

      {lastExportLabel && (
        <p className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400 text-center">
          Última exportación: {lastExportLabel}
        </p>
      )}

      {/* Import / Restore from JSON File */}
      <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#090A0F] border border-slate-200 dark:border-white/10 space-y-2.5">
        <div
          role="group"
          aria-label="Modo de importación de archivo JSON"
          className="grid grid-cols-2 gap-1.5 bg-slate-200/70 dark:bg-[#12151E] p-1 rounded-xl border border-slate-200 dark:border-white/10"
        >
          <button
            type="button"
            onClick={() => setImportMode('merge')}
            aria-pressed={importMode === 'merge'}
            className={`min-h-[44px] px-2.5 rounded-lg text-xs sm:text-[13px] font-medium transition-colors cursor-pointer ${
              importMode === 'merge'
                ? 'bg-amber-500 text-slate-950 font-semibold shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Fusionar datos
          </button>
          <button
            type="button"
            onClick={() => setImportMode('replace')}
            aria-pressed={importMode === 'replace'}
            className={`min-h-[44px] px-2.5 rounded-lg text-xs sm:text-[13px] font-medium transition-colors cursor-pointer ${
              importMode === 'replace'
                ? 'bg-amber-500 text-slate-950 font-semibold shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Reemplazar todo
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
          className="w-full min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-[#12151E] border border-slate-300 dark:border-white/15 hover:bg-slate-100 dark:hover:bg-white/10 text-slate-800 dark:text-slate-100 font-medium text-xs sm:text-[13px] flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <Upload className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
          <span>Importar archivo JSON</span>
        </button>
      </div>
    </div>
  );
};
