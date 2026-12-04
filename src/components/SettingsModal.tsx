import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Settings, X } from 'lucide-react';
import { ThemeMode } from '../domain/storageKeys';
import { AuraTubeLibraryBackup } from '../domain/library';
import { APP_VERSION } from '../domain/versionHistory';
import { DynamicCompressorSettings } from '../hooks/useAudioCompressor';
import { HistoryItem, Playlist, SubscribedChannel, Track } from '../types';
import { AppearanceSettingsSection } from './settings/AppearanceSettingsSection';
import { LocalStorageBackupSection } from './settings/LocalStorageBackupSection';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  themeMode: ThemeMode;
  systemPrefersDark: boolean;
  compressorSettings: DynamicCompressorSettings;
  playlists: Playlist[];
  queue: Track[];
  savedPositions: Record<string, number>;
  subscriptions: SubscribedChannel[];
  history: HistoryItem[];
  onChangeThemeMode: (mode: ThemeMode) => void;
  onChangeCompressorSettings: React.Dispatch<React.SetStateAction<DynamicCompressorSettings>>;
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
  compressorSettings,
  playlists,
  queue,
  savedPositions,
  subscriptions,
  history,
  onChangeThemeMode,
  onChangeCompressorSettings,
  onImportLibraryBackup,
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
      className="fixed inset-0 z-[90] bg-slate-900/60 dark:bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auratube-settings-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[90dvh] flex flex-col rounded-2xl bg-white dark:bg-[#12151E] border border-slate-200 dark:border-white/15 shadow-2xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-4 py-3 sm:px-5 border-b border-slate-200 dark:border-white/10 flex items-center justify-between gap-3 bg-slate-50/80 dark:bg-[#090A0F]/80 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Settings className="w-4.5 h-4.5 text-slate-600 dark:text-slate-300 shrink-0" />
            <h2
              id="auratube-settings-title"
              className="text-base font-semibold text-slate-900 dark:text-white truncate"
            >
              Ajustes
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] -mr-1 rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-white/10 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            title="Cerrar ajustes"
            aria-label="Cerrar ajustes"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body: Theme, Volume Leveling, and JSON Backup */}
        <div className="flex-1 min-h-0 overflow-y-auto custom-scroll p-4 sm:p-5 space-y-5">
          <AppearanceSettingsSection
            themeMode={themeMode}
            systemPrefersDark={systemPrefersDark}
            compressorSettings={compressorSettings}
            onChangeThemeMode={onChangeThemeMode}
            onChangeCompressorSettings={onChangeCompressorSettings}
            onNotify={onNotify}
          />

          <LocalStorageBackupSection
            playlists={playlists}
            queue={queue}
            savedPositions={savedPositions}
            subscriptions={subscriptions}
            history={history}
            onImportLibraryBackup={onImportLibraryBackup}
            onNotify={onNotify}
          />

          {/* Discreet Application Version Footer Note (History stays internal in code) */}
          <div className="pt-3 border-t border-slate-200/60 dark:border-white/[0.06] flex items-center justify-center">
            <span className="text-xs font-mono-tabular text-slate-400 dark:text-slate-500 select-text">
              AuraTube v{APP_VERSION}
            </span>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
