import React from 'react';
import { Disc3, Library, Pause, Play, Radio, SkipForward } from 'lucide-react';
import { ActiveTab, Track } from '../types';
import { formatDuration } from '../utils/youtube';
import { TrackArtwork } from './TrackArtwork';

interface BottomNavigationProps {
  activeTab: ActiveTab;
  rightActiveTab: Exclude<ActiveTab, 'player'>;
  isSplitLayout: boolean;
  isMobileLandscape: boolean;
  currentTrack: Track | undefined;
  isPlaying: boolean;
  currentTime: number;
  newEpisodesTotal: number;
  onSelectTab: (tab: ActiveTab) => void;
  onTogglePlayPause: () => void;
  onNextTrack: () => void;
}

export const BottomNavigation: React.FC<BottomNavigationProps> = ({
  activeTab,
  rightActiveTab,
  isSplitLayout,
  isMobileLandscape,
  currentTrack,
  isPlaying,
  currentTime,
  newEpisodesTotal,
  onSelectTab,
  onTogglePlayPause,
  onNextTrack,
}) => {
  return (
    <>
      {/* Mobile Portrait Mini-Player Bar when outside Reproduciendo tab */}
      {!isSplitLayout && activeTab !== 'player' && currentTrack && (
        <div className="px-3 py-2 bg-white dark:bg-[#12151E] border-t border-slate-200 dark:border-white/10 flex items-center justify-between gap-3 shrink-0 transition-colors">
          <button
            type="button"
            onClick={() => onSelectTab('player')}
            className="flex-1 min-w-0 flex items-center gap-2.5 text-left cursor-pointer"
          >
            <TrackArtwork
              src={currentTrack.thumbnailUrl}
              alt={currentTrack.title}
              isPlaying={isPlaying}
              className="w-11 h-11 rounded-xl shrink-0"
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs sm:text-[13px] font-semibold text-slate-900 dark:text-white truncate">
                {currentTrack.title}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate font-mono-tabular">
                {currentTrack.author} · {formatDuration(currentTime)}
              </p>
            </div>
          </button>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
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
              type="button"
              onClick={onNextTrack}
              className="min-h-[44px] min-w-[44px] rounded-xl text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white flex items-center justify-center cursor-pointer"
              aria-label="Siguiente pista"
            >
              <SkipForward className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* 3-Tab Bottom Navigation Bar: Reproduciendo · Biblioteca · Canales */}
      <nav
        className={`${
          isMobileLandscape ? 'h-12' : 'h-14'
        } bg-white/95 dark:bg-[#090A0F]/95 backdrop-blur-md border-t border-slate-200 dark:border-white/[0.08] grid grid-cols-3 items-center shrink-0 z-30 transition-colors duration-200`}
        aria-label="Navegación principal"
      >
        <button
          type="button"
          onClick={() => onSelectTab('player')}
          className={`h-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
            activeTab === 'player'
              ? 'text-amber-500 font-semibold'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 font-medium'
          }`}
        >
          <Disc3 className="w-5 h-5" />
          <span className="text-xs leading-none whitespace-nowrap">Reproduciendo</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('library')}
          className={`h-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
            activeTab === 'library' || (isSplitLayout && rightActiveTab === 'library' && activeTab !== 'player')
              ? 'text-amber-500 font-semibold'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 font-medium'
          }`}
        >
          <Library className="w-5 h-5" />
          <span className="text-xs leading-none whitespace-nowrap">Biblioteca</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('channels')}
          className={`h-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
            activeTab === 'channels'
              ? 'text-amber-500 font-semibold'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 font-medium'
          }`}
        >
          <div className="relative inline-flex items-center justify-center">
            <Radio className="w-5 h-5" />
            {newEpisodesTotal > 0 && (
              <span
                aria-label={`${newEpisodesTotal} episodios nuevos`}
                className="absolute -top-0.5 -right-1.5 w-2 h-2 rounded-full bg-amber-500"
              />
            )}
          </div>
          <span className="text-xs leading-none whitespace-nowrap">Canales</span>
        </button>
      </nav>
    </>
  );
};
