import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Settings, X } from 'lucide-react';
import {
  ButtonScale,
  NightDimSettings,
  ThemeMode,
} from '../domain/storageKeys';
import { AuraTubeLibraryBackup } from '../domain/library';
import { APP_VERSION } from '../domain/versionHistory';
import { HistoryItem, Playlist, SubscribedChannel, Track } from '../types';
import { AppearanceSettingsSection } from './settings/AppearanceSettingsSection';
import { LayoutSettingsSection } from './settings/LayoutSettingsSection';
import { LocalStorageBackupSection } from './settings/LocalStorageBackupSection';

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
          <AppearanceSettingsSection
            themeMode={themeMode}
            systemPrefersDark={systemPrefersDark}
            isDarkTheme={isDarkTheme}
            nightDim={nightDim}
            isNightDimActive={isNightDimActive}
            systemClock={systemClock}
            onChangeThemeMode={onChangeThemeMode}
            onChangeNightDim={onChangeNightDim}
            onNotify={onNotify}
          />

          <LayoutSettingsSection
            isSplitLayout={isSplitLayout}
            leftSplitPct={leftSplitPct}
            rightBtnScale={rightBtnScale}
            onChangeLeftSplitPct={onChangeLeftSplitPct}
            onChangeRightBtnScale={onChangeRightBtnScale}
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
