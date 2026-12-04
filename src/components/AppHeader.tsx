import React, { useRef } from 'react';
import {
  AlertCircle,
  Check,
  ClipboardPaste,
  Disc3,
  Loader2,
  Plus,
  Settings,
  WifiOff,
} from 'lucide-react';

interface AppHeaderProps {
  isMobileLandscape: boolean;
  isOnline: boolean;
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
  onPasteFromClipboard: () => void;
  onImportVgmFiles: (files: FileList, mode: 'play' | 'queue') => void;
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  isMobileLandscape,
  isOnline,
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
  onPasteFromClipboard,
  onImportVgmFiles,
}) => {
  const vgmFileInputRef = useRef<HTMLInputElement | null>(null);

  return (
    <>
      <header
        className={`${
          isMobileLandscape ? 'h-12 px-3 gap-2' : 'h-14 px-4 sm:px-6 gap-3'
        } border-b border-slate-200 dark:border-white/[0.07] bg-white/95 dark:bg-[#090A0F]/95 backdrop-blur-md flex items-center justify-between shrink-0 z-30 relative transition-colors duration-200`}
      >
        {/* Zone 1: Brand Wordmark & Offline Connectivity Indicator (no spinning or pulsing) */}
        <div className="flex items-center gap-2.5 shrink-0">
          <a
            href="#player"
            onClick={(e) => {
              e.preventDefault();
              onSelectBrand();
            }}
            className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 flex items-center gap-2"
          >
            <Disc3 className="w-5 h-5 text-slate-700 dark:text-slate-300" />
            <span>AuraTube</span>
          </a>

          {!isOnline && (
            <div
              role="status"
              aria-live="polite"
              title="Sin conexión a Internet"
              className="h-7 px-2.5 text-xs rounded-lg bg-red-500/15 border border-red-500/35 text-red-700 dark:text-red-300 font-medium flex items-center gap-1.5 whitespace-nowrap"
            >
              <WifiOff className="w-3.5 h-3.5 text-red-600 dark:text-red-400 shrink-0" />
              <span>Sin conexión</span>
            </div>
          )}
        </div>

        {/* Zone 2: Top-Right Settings Gear Button + Add Content (+) Button (44px touch targets) */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenSettings}
            className="min-h-[44px] min-w-[44px] rounded-xl bg-slate-100 dark:bg-[#12151E] hover:bg-slate-200/80 dark:hover:bg-white/10 border border-slate-200/90 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors flex items-center justify-center shrink-0 cursor-pointer"
            title="Ajustes (Tema, igualar volumen y copia de seguridad)"
            aria-label="Abrir ajustes"
          >
            <Settings className="w-4.5 h-4.5" />
          </button>

          <button
            type="button"
            onClick={onToggleUrlPopover}
            className="min-h-[44px] min-w-[44px] rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 hover:opacity-90 active:scale-95 font-semibold flex items-center justify-center transition-all shrink-0 cursor-pointer"
            title="Añadir pista o enlace"
            aria-label="Añadir pista o enlace"
            aria-expanded={showUrlPopover}
          >
            <Plus
              className={`w-5 h-5 stroke-[2.25] transition-transform duration-200 ${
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

      {/* Simplified Add Content Popover */}
      {showUrlPopover && (
        <>
          <div
            className="fixed inset-0 z-40 bg-slate-900/20 dark:bg-black/35"
            onClick={() => {
              if (!isResolving && !isParsingVgm) onCloseUrlPopover();
            }}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-label="Añadir contenido"
            className="fixed top-15 right-3 sm:right-6 z-50 w-[min(92vw,380px)] rounded-2xl bg-white dark:bg-[#12151E] border border-slate-200 dark:border-white/15 shadow-2xl p-4 space-y-3"
          >
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onSubmitUrl();
              }}
              className="flex items-center gap-2"
            >
              <input
                id="youtube-url-popover-input"
                type="text"
                autoFocus
                value={urlInput}
                onChange={(e) => onChangeUrlInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape' && !isResolving && !isParsingVgm) {
                    onCloseUrlPopover();
                  }
                }}
                placeholder="https://youtube.com/watch?v=..."
                aria-label="Enlace de YouTube"
                className="flex-1 min-w-0 min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-[#090A0F] border border-slate-200 dark:border-white/10 text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-slate-400 dark:focus:border-white/30 transition-colors"
                disabled={isResolving || isParsingVgm}
              />

              {urlInput.trim() ? (
                <button
                  type="submit"
                  disabled={isResolving || isParsingVgm}
                  className="min-h-[44px] px-4 rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-[0.98] disabled:opacity-50 text-slate-950 font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-all cursor-pointer"
                >
                  {isResolving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Cargar</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onPasteFromClipboard}
                  disabled={isResolving || isParsingVgm}
                  className="min-h-[44px] px-3.5 rounded-xl bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/15 disabled:opacity-50 text-slate-800 dark:text-slate-100 font-medium text-xs sm:text-sm flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                  title="Pegar enlace del portapapeles y reproducir"
                >
                  {isResolving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ClipboardPaste className="w-4 h-4" />
                  )}
                  <span>Pegar</span>
                </button>
              )}
            </form>

            {/* Discreet Secondary Action: Open .vgm File */}
            <div className="pt-2 border-t border-slate-100 dark:border-white/[0.07] flex items-center justify-between">
              <button
                type="button"
                disabled={isParsingVgm || isResolving}
                onClick={() => vgmFileInputRef.current?.click()}
                className="min-h-[44px] px-2 -mx-2 rounded-lg text-xs sm:text-[13px] font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                {isParsingVgm && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Abrir archivo .vgm</span>
              </button>
            </div>
          </div>
        </>
      )}

      {/* Non-intrusive Feedback Banner */}
      {feedbackMsg && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 max-w-md w-[92%] pointer-events-none">
          <div
            className={`px-4 py-2.5 rounded-xl border shadow-lg backdrop-blur-md text-xs sm:text-[13px] font-medium flex items-center gap-2 ${
              feedbackMsg.type === 'error'
                ? 'bg-red-50 dark:bg-red-950/90 border-red-300 dark:border-red-500/40 text-red-800 dark:text-red-200'
                : 'bg-white/95 dark:bg-[#12151E]/95 border-slate-200 dark:border-white/15 text-slate-900 dark:text-slate-100'
            }`}
          >
            {feedbackMsg.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-red-500 dark:text-red-400 shrink-0" />
            ) : (
              <Check className="w-4 h-4 text-amber-500 shrink-0" />
            )}
            <span className="truncate">{feedbackMsg.text}</span>
          </div>
        </div>
      )}
    </>
  );
};
