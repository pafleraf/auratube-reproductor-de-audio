import React, { useRef } from 'react';
import {
  AlertCircle,
  Check,
  Cpu,
  Disc3,
  Loader2,
  Plus,
  Settings,
  Upload,
  WifiOff,
} from 'lucide-react';

interface AppHeaderProps {
  isMobileLandscape: boolean;
  isPlaying: boolean;
  isOnline: boolean;
  isNightDimActive: boolean;
  urlInput: string;
  showUrlPopover: boolean;
  isResolving: boolean;
  isParsingVgm: boolean;
  feedbackMsg: { text: string; type: 'info' | 'error' } | null;
  onSelectBrand: () => void;
  onOpenSettings: () => void;
  onToggleUrlPopover: () => void;
  onCloseUrlPopover: () => void;
  onChangeUrlInput: (value: string) => void;
  onSubmitUrl: () => void;
  onImportVgmFiles: (files: FileList, mode: 'play' | 'queue') => void;
  onOpenQueueForVgmDrop: () => void;
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  isMobileLandscape,
  isPlaying,
  isOnline,
  isNightDimActive,
  urlInput,
  showUrlPopover,
  isResolving,
  isParsingVgm,
  feedbackMsg,
  onSelectBrand,
  onOpenSettings,
  onToggleUrlPopover,
  onCloseUrlPopover,
  onChangeUrlInput,
  onSubmitUrl,
  onImportVgmFiles,
  onOpenQueueForVgmDrop,
}) => {
  const vgmFileInputRef = useRef<HTMLInputElement | null>(null);

  return (
    <>
      <header
        className={`${
          isMobileLandscape ? 'h-11 px-2.5 gap-2' : 'h-14 px-3 sm:px-6 gap-2 sm:gap-4'
        } border-b border-slate-200 dark:border-white/[0.07] bg-white/95 dark:bg-[#090A0F]/95 backdrop-blur-md flex items-center justify-between shrink-0 z-30 relative transition-colors duration-300`}
      >
        {/* Zone 1: Brand Wordmark & Offline Connectivity Indicator */}
        <div className="flex items-center gap-2 shrink-0">
          <a
            href="#player"
            onClick={(e) => {
              e.preventDefault();
              onSelectBrand();
            }}
            className={`${
              isMobileLandscape ? 'text-sm' : 'text-base sm:text-lg'
            } font-bold font-display tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 flex items-center gap-1.5`}
          >
            <Disc3
              className={`${isMobileLandscape ? 'w-4 h-4' : 'w-5 h-5'} text-amber-500 ${
                isPlaying ? 'animate-spin' : ''
              }`}
              style={{ animationDuration: '6s' }}
            />
            <span>AuraTube</span>
          </a>

          {!isOnline && (
            <div
              role="status"
              aria-live="assertive"
              title="Sin conexión a Internet: la reproducción de audio en segundo plano requiere conectividad para cargar nuevas pistas"
              className={`${
                isMobileLandscape ? 'h-6 px-2 text-[10px]' : 'h-7 px-2.5 text-[11px]'
              } rounded-lg bg-red-500/15 dark:bg-red-500/20 border border-red-500/40 text-red-700 dark:text-red-300 font-semibold flex items-center gap-1.5 whitespace-nowrap animate-pulse`}
            >
              <WifiOff className="w-3.5 h-3.5 text-red-600 dark:text-red-400 shrink-0" />
              <span>Sin conexión</span>
            </div>
          )}
        </div>

        {/* Zone 2: Top-Right Settings Gear Button + Circular (+) Loader Button */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenSettings}
            className={`${
              isMobileLandscape ? 'w-8 h-8' : 'w-9 h-9 sm:w-10 sm:h-10'
            } rounded-full border transition-all flex items-center justify-center shrink-0 cursor-pointer ${
              isNightDimActive
                ? 'bg-amber-500/15 border-amber-500/40 text-amber-600 dark:text-amber-300 hover:bg-amber-500/25'
                : 'bg-slate-100 dark:bg-[#12151E] border-slate-200/90 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:border-amber-500/40'
            }`}
            title="Ajustes (Tema, Visualización y Google Drive)"
            aria-label="Abrir ajustes"
          >
            <Settings className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
          </button>

          <button
            type="button"
            onClick={onToggleUrlPopover}
            className={`${
              isMobileLandscape ? 'w-8 h-8' : 'w-9 h-9 sm:w-10 sm:h-10'
            } rounded-full bg-amber-500 hover:bg-amber-400 active:scale-95 text-slate-950 font-bold shadow-md shadow-amber-500/20 flex items-center justify-center transition-all shrink-0 cursor-pointer`}
            title="Pega enlace YouTube"
            aria-label="Pega enlace YouTube"
            aria-expanded={showUrlPopover}
          >
            <Plus
              className={`w-5 h-5 stroke-[2.5] transition-transform duration-200 ${
                showUrlPopover ? 'rotate-45' : ''
              }`}
            />
          </button>
        </div>
      </header>

      {/* Hidden VGM/VGZ File Input */}
      <input
        ref={vgmFileInputRef}
        type="file"
        accept=".vgm,.vgz"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            onImportVgmFiles(e.target.files, 'play');
          }
          if (vgmFileInputRef.current) {
            vgmFileInputRef.current.value = '';
          }
        }}
      />

      {/* Floating YouTube URL & Local VGM/VGZ Loader Popover */}
      {showUrlPopover && (
        <>
          <div
            className="fixed inset-0 z-40 bg-slate-900/20 dark:bg-black/25"
            onClick={() => {
              if (!isResolving && !isParsingVgm) onCloseUrlPopover();
            }}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-label="Añadir enlace de YouTube o archivo local VGM/VGZ"
            className={`fixed ${
              isMobileLandscape ? 'top-12 right-2.5' : 'top-15 right-3 sm:right-6'
            } z-50 w-[min(92vw,375px)] rounded-2xl bg-white dark:bg-[#12151E] border border-slate-200 dark:border-white/15 shadow-2xl p-3.5 backdrop-blur-xl space-y-3`}
          >
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onSubmitUrl();
              }}
              className="flex flex-col gap-2"
            >
              <label
                htmlFor="youtube-url-popover-input"
                className="text-xs font-semibold text-slate-800 dark:text-slate-200 tracking-wide"
              >
                Pega enlace YouTube
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="youtube-url-popover-input"
                  type="url"
                  autoFocus
                  value={urlInput}
                  onChange={(e) => onChangeUrlInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape' && !isResolving && !isParsingVgm) {
                      onCloseUrlPopover();
                    }
                  }}
                  placeholder="Pega enlace YouTube"
                  className="flex-1 min-w-0 min-h-[40px] px-3 rounded-xl bg-slate-50 dark:bg-[#090A0F] border border-slate-200 dark:border-white/10 text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-amber-500 transition-colors"
                  disabled={isResolving || isParsingVgm}
                />
                <button
                  type="submit"
                  disabled={isResolving || isParsingVgm}
                  className="min-h-[40px] px-4 rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-[0.98] disabled:opacity-50 text-slate-950 font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-all cursor-pointer"
                >
                  {isResolving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Cargar</span>
                </button>
              </div>
            </form>

            {/* Local VGM / VGZ File Uploader inside (+) Popover */}
            <div className="pt-2.5 border-t border-slate-200 dark:border-white/10 flex flex-col gap-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Cpu className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                  <span>Archivos locales VGM / VGZ</span>
                </span>
                <span className="text-[10px] font-mono-tabular text-slate-500 dark:text-slate-400">
                  GD3 · PSG/FM 44.1 kHz
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={isParsingVgm || isResolving}
                  onClick={() => vgmFileInputRef.current?.click()}
                  className="min-h-[38px] px-3 rounded-xl bg-slate-100 dark:bg-[#090A0F] hover:bg-amber-500/15 dark:hover:bg-amber-500/15 border border-slate-200 dark:border-white/10 hover:border-amber-500/40 text-xs font-semibold text-slate-800 dark:text-slate-100 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  {isParsingVgm ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-500" />
                  ) : (
                    <Upload className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                  )}
                  <span>Abrir .VGM / .VGZ</span>
                </button>
                <button
                  type="button"
                  disabled={isParsingVgm || isResolving}
                  onClick={onOpenQueueForVgmDrop}
                  className="min-h-[38px] px-2.5 rounded-xl bg-slate-50 dark:bg-white/[0.04] hover:bg-slate-100 dark:hover:bg-white/[0.08] border border-dashed border-slate-300 dark:border-white/15 text-[11px] font-medium text-slate-600 dark:text-slate-300 flex items-center justify-center gap-1 transition-colors cursor-pointer"
                >
                  <span>Arrastrar a Cola</span>
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Non-intrusive Feedback Banner */}
      {feedbackMsg && (
        <div
          className={`fixed ${
            isMobileLandscape ? 'top-12' : 'top-16'
          } left-1/2 -translate-x-1/2 z-50 max-w-md w-[92%] pointer-events-none`}
        >
          <div
            className={`px-4 py-2 rounded-xl border shadow-xl backdrop-blur-md text-xs font-medium flex items-center gap-2 ${
              feedbackMsg.type === 'error'
                ? 'bg-red-50 dark:bg-red-950/90 border-red-300 dark:border-red-500/40 text-red-800 dark:text-red-200'
                : 'bg-white/95 dark:bg-[#12151E]/95 border-amber-500/50 dark:border-amber-500/40 text-slate-900 dark:text-slate-100'
            }`}
          >
            {feedbackMsg.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-red-500 dark:text-red-400 shrink-0" />
            ) : (
              <Check className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            )}
            <span className="truncate">{feedbackMsg.text}</span>
          </div>
        </div>
      )}
    </>
  );
};
