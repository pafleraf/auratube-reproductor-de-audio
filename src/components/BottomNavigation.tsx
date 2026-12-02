import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Disc3,
  FolderPlus,
  History,
  ListMusic,
  Pause,
  Play,
  Radio,
  SkipBack,
  SkipForward,
} from 'lucide-react';
import { ActiveTab, Track } from '../types';
import { formatDuration } from '../utils/youtube';
import { TrackArtwork } from './TrackArtwork';

interface BottomNavigationProps {
  activeTab: ActiveTab;
  rightActiveTab: ActiveTab;
  isDesktop: boolean;
  isSplitLayout: boolean;
  isMobileLandscape: boolean;
  currentTrack: Track | undefined;
  isPlaying: boolean;
  currentTime: number;
  effectiveDuration: number;
  progressPercent: number;
  queueLength: number;
  newEpisodesTotal: number;
  onSelectTab: (tab: ActiveTab) => void;
  onTogglePlayPause: () => void;
  onPrevTrack: () => void;
  onNextTrack: () => void;
  onSeekToAbsolute: (sec: number) => void;
}

export const BottomNavigation: React.FC<BottomNavigationProps> = ({
  activeTab,
  rightActiveTab,
  isDesktop,
  isSplitLayout,
  isMobileLandscape,
  currentTrack,
  isPlaying,
  currentTime,
  effectiveDuration,
  progressPercent,
  queueLength,
  newEpisodesTotal,
  onSelectTab,
  onTogglePlayPause,
  onPrevTrack,
  onNextTrack,
  onSeekToAbsolute,
}) => {
  const [isDesktopMiniPlayerCollapsed, setIsDesktopMiniPlayerCollapsed] = useState(false);

  return (
    <>
      {/* Collapsible Desktop Bottom Mini-Player Overlay */}
      {isDesktop && activeTab !== 'player' && currentTrack && (
        <div
          role="region"
          aria-label="Mini-reproductor flotante de escritorio"
          className={`fixed bottom-16 right-6 z-40 transition-all duration-200 ${
            isDesktopMiniPlayerCollapsed ? 'w-auto' : 'w-[min(92vw,460px)]'
          }`}
        >
          {isDesktopMiniPlayerCollapsed ? (
            <div className="flex items-center gap-2 px-3 py-2 rounded-2xl bg-white/95 dark:bg-[#12151E]/95 backdrop-blur-xl border border-slate-200 dark:border-white/15 shadow-2xl">
              <button
                type="button"
                onClick={onTogglePlayPause}
                className="w-8 h-8 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                aria-label={isPlaying ? 'Pausar' : 'Reproducir'}
              >
                {isPlaying ? (
                  <Pause className="w-4 h-4 fill-current" />
                ) : (
                  <Play className="w-4 h-4 fill-current ml-0.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setIsDesktopMiniPlayerCollapsed(false)}
                className="max-w-[180px] text-left truncate text-xs font-semibold text-slate-900 dark:text-slate-100 hover:text-amber-600 dark:hover:text-amber-400 transition-colors cursor-pointer"
                title="Expandir mini-reproductor"
              >
                {currentTrack.title}
              </button>
              <button
                type="button"
                onClick={() => setIsDesktopMiniPlayerCollapsed(false)}
                className="w-7 h-7 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 flex items-center justify-center cursor-pointer transition-colors"
                title="Expandir mini-reproductor"
                aria-label="Expandir mini-reproductor"
              >
                <ChevronUp className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="rounded-2xl bg-white/95 dark:bg-[#12151E]/95 backdrop-blur-xl border border-slate-200 dark:border-white/15 shadow-2xl p-3 space-y-2">
              <div className="flex items-center justify-between gap-2.5">
                <button
                  type="button"
                  onClick={() => onSelectTab('player')}
                  className="flex-1 min-w-0 flex items-center gap-2.5 text-left cursor-pointer group"
                  title="Ir a la pestaña principal de Audio"
                >
                  <TrackArtwork
                    src={currentTrack.thumbnailUrl}
                    alt={currentTrack.title}
                    isPlaying={isPlaying}
                    className="w-10 h-10 rounded-xl shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-slate-900 dark:text-white truncate group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                      {currentTrack.title}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate font-mono-tabular">
                      {currentTrack.author}
                      {currentTrack.isLocalVgm && currentTrack.vgmMetadata?.chips[0]
                        ? ` · ${currentTrack.vgmMetadata.chips[0]}`
                        : ''}{' '}
                      · {formatDuration(currentTime)} / {formatDuration(effectiveDuration)}
                    </p>
                  </div>
                </button>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={onPrevTrack}
                    className="w-8 h-8 rounded-xl text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 flex items-center justify-center cursor-pointer transition-colors"
                    title="Pista anterior"
                    aria-label="Pista anterior"
                  >
                    <SkipBack className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={onTogglePlayPause}
                    className="w-9 h-9 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 flex items-center justify-center cursor-pointer transition-colors shadow-sm"
                    title={isPlaying ? 'Pausar' : 'Reproducir'}
                    aria-label={isPlaying ? 'Pausar' : 'Reproducir'}
                  >
                    {isPlaying ? (
                      <Pause className="w-4 h-4 fill-current" />
                    ) : (
                      <Play className="w-4 h-4 fill-current ml-0.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={onNextTrack}
                    className="w-8 h-8 rounded-xl text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 flex items-center justify-center cursor-pointer transition-colors"
                    title="Siguiente pista"
                    aria-label="Siguiente pista"
                  >
                    <SkipForward className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsDesktopMiniPlayerCollapsed(true)}
                    className="w-8 h-8 rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 flex items-center justify-center cursor-pointer transition-colors"
                    title="Colapsar mini-reproductor"
                    aria-label="Colapsar mini-reproductor"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="relative flex items-center">
                <div
                  className="absolute left-0 h-1 bg-amber-500 rounded-l-full pointer-events-none"
                  style={{ width: `${progressPercent}%` }}
                />
                <input
                  type="range"
                  min={0}
                  max={effectiveDuration}
                  step={1}
                  value={Math.min(currentTime, effectiveDuration)}
                  onChange={(e) => onSeekToAbsolute(parseFloat(e.target.value))}
                  className="w-full h-3.5 audio-scrubber bg-slate-200 dark:bg-white/10 rounded-full"
                  aria-label="Posición de reproducción en mini-reproductor"
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Mobile Portrait Mini-Player Bar */}
      {!isSplitLayout && activeTab !== 'player' && currentTrack && (
        <div className="px-3 py-2 bg-white dark:bg-[#12151E] border-t border-slate-200 dark:border-white/10 flex items-center justify-between gap-3 shrink-0 transition-colors">
          <button
            onClick={() => onSelectTab('player')}
            className="flex-1 min-w-0 flex items-center gap-2.5 text-left cursor-pointer"
          >
            <TrackArtwork
              src={currentTrack.thumbnailUrl}
              alt={currentTrack.title}
              isPlaying={isPlaying}
              className="w-10 h-10 rounded-lg"
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                {currentTrack.title}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate font-mono-tabular">
                {currentTrack.author}
                {currentTrack.isLocalVgm && currentTrack.vgmMetadata?.chips[0]
                  ? ` · ${currentTrack.vgmMetadata.chips[0]}`
                  : ''}{' '}
                · {formatDuration(currentTime)}
              </p>
            </div>
          </button>
          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={onTogglePlayPause}
              className="min-h-[44px] min-w-[44px] rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center cursor-pointer"
              aria-label={isPlaying ? 'Pausar' : 'Reproducir'}
            >
              {isPlaying ? (
                <Pause className="w-5 h-5 fill-current" />
              ) : (
                <Play className="w-5 h-5 fill-current ml-0.5" />
              )}
            </button>
            <button
              onClick={onNextTrack}
              className="min-h-[44px] min-w-[44px] rounded-xl text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white flex items-center justify-center cursor-pointer"
              aria-label="Siguiente pista"
            >
              <SkipForward className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* Unified Bottom Selection Bar */}
      <nav
        className={`relative ${
          isMobileLandscape ? 'h-11' : 'h-14'
        } bg-white/95 dark:bg-[#090A0F]/95 backdrop-blur-md border-t border-slate-200 dark:border-white/[0.08] grid grid-cols-5 items-center shrink-0 z-30 overflow-hidden transition-colors duration-300`}
        aria-label="Navegación principal"
      >
        <div
          aria-hidden="true"
          className="nav-sliding-carrier absolute inset-y-0 left-0 w-1/5 pointer-events-none"
          style={{
            transform: `translate3d(${
              (['player', 'queue', 'channels', 'playlists', 'history'] as const).indexOf(
                activeTab
              ) * 100
            }%, 0, 0)`,
          }}
        >
          <span className="absolute top-0 inset-x-0 w-full h-[2.5px] bg-amber-500 dark:bg-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.9)]" />
          <span className="absolute inset-x-1 inset-y-1 rounded-xl bg-amber-500/18 dark:bg-amber-500/15 border border-amber-500/35 dark:border-amber-400/30 shadow-[0_0_18px_rgba(245,158,11,0.18)] transition-all duration-200" />
        </div>

        <button
          onClick={() => onSelectTab('player')}
          className={`relative z-10 h-full flex flex-col items-center justify-center transition-colors duration-200 cursor-pointer ${
            activeTab === 'player'
              ? 'text-amber-600 dark:text-amber-400'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          <div className={activeTab === 'player' ? 'nav-icon-active' : 'nav-icon-inactive'}>
            <Disc3 className="w-5 h-5" />
          </div>
          <span
            className={`text-[10px] tracking-tight mt-0.5 whitespace-nowrap transition-all duration-200 ${
              activeTab === 'player'
                ? 'font-semibold text-amber-700 dark:text-amber-300'
                : 'font-medium'
            }`}
          >
            Audio
          </span>
        </button>

        <button
          onClick={() => onSelectTab('queue')}
          className={`relative z-10 h-full flex flex-col items-center justify-center transition-colors duration-200 cursor-pointer ${
            activeTab === 'queue'
              ? 'text-amber-600 dark:text-amber-400'
              : isSplitLayout && rightActiveTab === 'queue'
              ? 'text-amber-600/80 dark:text-amber-300/80'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          <div className={activeTab === 'queue' ? 'nav-icon-active' : 'nav-icon-inactive'}>
            <ListMusic className="w-5 h-5" />
          </div>
          <span
            className={`text-[10px] tracking-tight mt-0.5 whitespace-nowrap transition-all duration-200 ${
              activeTab === 'queue'
                ? 'font-semibold text-amber-700 dark:text-amber-300'
                : 'font-medium'
            }`}
          >
            Cola ({queueLength})
          </span>
        </button>

        <button
          onClick={() => onSelectTab('channels')}
          className={`relative z-10 h-full flex flex-col items-center justify-center transition-colors duration-200 cursor-pointer ${
            activeTab === 'channels'
              ? 'text-amber-600 dark:text-amber-400'
              : newEpisodesTotal > 0
              ? 'text-amber-600 dark:text-amber-300'
              : isSplitLayout && rightActiveTab === 'channels'
              ? 'text-amber-600/80 dark:text-amber-300/80'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          <div
            className={`relative inline-flex items-center justify-center ${
              activeTab === 'channels' ? 'nav-icon-active' : 'nav-icon-inactive'
            }`}
          >
            <Radio className="w-5 h-5" />
            {newEpisodesTotal > 0 && (
              <div className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-amber-500 text-slate-950 text-[9px] font-bold leading-none tabular-nums flex items-center justify-center ring-2 ring-white dark:ring-[#0E1017] shadow-sm pointer-events-none">
                {newEpisodesTotal}
              </div>
            )}
          </div>
          <span
            className={`text-[10px] tracking-tight mt-0.5 whitespace-nowrap transition-all duration-200 ${
              activeTab === 'channels'
                ? 'font-semibold text-amber-700 dark:text-amber-300'
                : 'font-medium'
            }`}
          >
            Canales
          </span>
        </button>

        <button
          onClick={() => onSelectTab('playlists')}
          className={`relative z-10 h-full flex flex-col items-center justify-center transition-colors duration-200 cursor-pointer ${
            activeTab === 'playlists'
              ? 'text-amber-600 dark:text-amber-400'
              : isSplitLayout && rightActiveTab === 'playlists'
              ? 'text-amber-600/80 dark:text-amber-300/80'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          <div className={activeTab === 'playlists' ? 'nav-icon-active' : 'nav-icon-inactive'}>
            <FolderPlus className="w-5 h-5" />
          </div>
          <span
            className={`text-[10px] tracking-tight mt-0.5 whitespace-nowrap transition-all duration-200 ${
              activeTab === 'playlists'
                ? 'font-semibold text-amber-700 dark:text-amber-300'
                : 'font-medium'
            }`}
          >
            Listas
          </span>
        </button>

        <button
          onClick={() => onSelectTab('history')}
          className={`relative z-10 h-full flex flex-col items-center justify-center transition-colors duration-200 cursor-pointer ${
            activeTab === 'history'
              ? 'text-amber-600 dark:text-amber-400'
              : isSplitLayout && rightActiveTab === 'history'
              ? 'text-amber-600/80 dark:text-amber-300/80'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          <div className={activeTab === 'history' ? 'nav-icon-active' : 'nav-icon-inactive'}>
            <History className="w-5 h-5" />
          </div>
          <span
            className={`text-[10px] tracking-tight mt-0.5 whitespace-nowrap transition-all duration-200 ${
              activeTab === 'history'
                ? 'font-semibold text-amber-700 dark:text-amber-300'
                : 'font-medium'
            }`}
          >
            Historial
          </span>
        </button>
      </nav>
    </>
  );
};
