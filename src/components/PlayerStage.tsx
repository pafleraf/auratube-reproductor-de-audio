import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { FolderPlus, ListMusic, X } from 'lucide-react';
import { ActiveTab, RepeatMode, Track } from '../types';
import { filterQueueTracks } from '../domain/library';
import { QueuePanel } from './QueuePanel';
import { PlayerHeroArtwork } from './player/PlayerHeroArtwork';
import { PlayerScrubberAndTransport } from './player/PlayerScrubberAndTransport';
import { PlayerStudioUtilityBar } from './player/PlayerStudioUtilityBar';

interface PlayerStageProps {
  currentTrack: Track | undefined;
  queue: Track[];
  currentIndex: number;
  savedPositions: Record<string, number>;
  newlyQueuedVideoId: string | null;
  queueListRef: React.RefObject<HTMLDivElement | null>;
  isPlaying: boolean;
  isBuffering: boolean;
  currentTime: number;
  effectiveDuration: number;
  progressPercent: number;
  playbackRate: number;
  repeatMode: RepeatMode;
  sleepRemainingSec: number | null;
  sleepOnTrackEnd: boolean;
  isMobileLandscape: boolean;
  isSplitLayout: boolean;
  activeTab: ActiveTab;
  tabTransitionClass: string;
  rIconBtnClass: string;
  rRowArtworkClass: string;
  isCurrentAuthorSubscribed: boolean;
  isSubscribingChannel: boolean;
  onTogglePlayPause: () => void;
  onPrevTrack: () => void;
  onNextTrack: () => void;
  onSeekBySeconds: (delta: number) => void;
  onSeekToAbsolute: (sec: number) => void;
  onChangePlaybackRate: (rate: number) => void;
  onSelectSleepOption: (minutes: number | 'track' | 0) => void;
  onCycleRepeatMode: () => void;
  onToggleSubscribeCurrentTrack: () => void;
  onOpenAddToPlaylist: (track: Track) => void;
  onPlayTrackAtIndex: (index: number) => void;
  onReorderQueueTrack: (fromIndex: number, toIndex: number) => void;
  onRemoveQueueTrack: (index: number) => void;
  onSaveQueueAsPlaylist: () => void;
  onDropVgmFiles: (files: FileList | File[]) => void;
  onNotify: (text: string, type?: 'info' | 'error') => void;
}

export const PlayerStage: React.FC<PlayerStageProps> = ({
  currentTrack,
  queue,
  currentIndex,
  savedPositions,
  newlyQueuedVideoId,
  queueListRef,
  isPlaying,
  isBuffering,
  currentTime,
  effectiveDuration,
  progressPercent,
  playbackRate,
  repeatMode,
  sleepRemainingSec,
  sleepOnTrackEnd,
  isMobileLandscape,
  isSplitLayout,
  activeTab,
  tabTransitionClass,
  rIconBtnClass,
  rRowArtworkClass,
  isCurrentAuthorSubscribed,
  isSubscribingChannel,
  onTogglePlayPause,
  onPrevTrack,
  onNextTrack,
  onSeekBySeconds,
  onSeekToAbsolute,
  onChangePlaybackRate,
  onSelectSleepOption,
  onCycleRepeatMode,
  onToggleSubscribeCurrentTrack,
  onOpenAddToPlaylist,
  onPlayTrackAtIndex,
  onReorderQueueTrack,
  onRemoveQueueTrack,
  onSaveQueueAsPlaylist,
  onDropVgmFiles,
  onNotify,
}) => {
  const [isQueueSheetOpen, setIsQueueSheetOpen] = useState(false);
  const [queueSearch, setQueueSearch] = useState('');
  const [selectedVideoKey, setSelectedVideoKey] = useState<string | null>(null);

  const filteredQueue = useMemo(
    () => filterQueueTracks(queue, queueSearch),
    [queue, queueSearch]
  );

  useEffect(() => {
    if (!isQueueSheetOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsQueueSheetOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isQueueSheetOpen]);

  return (
    <section
      className={`relative h-full min-h-0 shrink-0 flex flex-col justify-between ${
        isSplitLayout ? 'w-[42%] max-w-[520px]' : 'w-full'
      } bg-white dark:bg-[#12151E] border border-slate-200/90 dark:border-white/[0.08] shadow-sm dark:shadow-none rounded-2xl ${
        isMobileLandscape ? 'p-3' : 'p-4 sm:p-5'
      } overflow-hidden transition-colors duration-200 ${
        !isSplitLayout ? tabTransitionClass : ''
      } ${isSplitLayout || activeTab === 'player' ? 'flex' : 'hidden'}`}
    >
      {/* Ambient Blurred Video Thumbnail Aura Behind Player (Stronger 25%-35% presence) */}
      {currentTrack?.thumbnailUrl && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-10 z-0 opacity-25 dark:opacity-35 blur-3xl scale-110 transition-opacity duration-500"
          style={{
            backgroundImage: `url(${currentTrack.thumbnailUrl})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
      )}

      {/* 1. Large Clean Artwork, Legible Track Title (18-20px) & Channel (14px), and Save + Follow Row */}
      <PlayerHeroArtwork
        currentTrack={currentTrack}
        isPlaying={isPlaying}
        isMobileLandscape={isMobileLandscape}
        isCurrentAuthorSubscribed={isCurrentAuthorSubscribed}
        isSubscribingChannel={isSubscribingChannel}
        onToggleSubscribeCurrentTrack={onToggleSubscribeCurrentTrack}
        onOpenAddToPlaylist={onOpenAddToPlaylist}
        onSeekBySeconds={onSeekBySeconds}
      />

      {/* 2. Scrubber Progress Bar & Primary Transport Controls */}
      <PlayerScrubberAndTransport
        isPlaying={isPlaying}
        isBuffering={isBuffering}
        currentTime={currentTime}
        effectiveDuration={effectiveDuration}
        progressPercent={progressPercent}
        isMobileLandscape={isMobileLandscape}
        onTogglePlayPause={onTogglePlayPause}
        onPrevTrack={onPrevTrack}
        onNextTrack={onNextTrack}
        onSeekBySeconds={onSeekBySeconds}
        onSeekToAbsolute={onSeekToAbsolute}
      />

      {/* 3. Footer Bar: Queue Sheet Trigger & "Más" Options Sheet Trigger */}
      <PlayerStudioUtilityBar
        playbackRate={playbackRate}
        repeatMode={repeatMode}
        sleepRemainingSec={sleepRemainingSec}
        sleepOnTrackEnd={sleepOnTrackEnd}
        queueLength={queue.length}
        onOpenQueueSheet={() => setIsQueueSheetOpen(true)}
        onChangePlaybackRate={onChangePlaybackRate}
        onSelectSleepOption={onSelectSleepOption}
        onCycleRepeatMode={onCycleRepeatMode}
        onNotify={onNotify}
      />

      {/* Bottom Sheet for Queue */}
      {isQueueSheetOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[85] bg-black/50 backdrop-blur-xs flex items-end justify-center"
            role="dialog"
            aria-modal="true"
            aria-label="Cola de reproducción"
            onClick={() => setIsQueueSheetOpen(false)}
          >
            <div
              className="w-full max-w-2xl h-[78dvh] rounded-t-3xl bg-white dark:bg-[#12151E] border-t border-slate-200 dark:border-white/15 shadow-2xl flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="pt-2.5 px-4 pb-2.5 border-b border-slate-200 dark:border-white/10 shrink-0">
                <div className="w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mb-2.5" />
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <ListMusic className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                    <h2 className="text-base font-semibold text-slate-900 dark:text-white truncate">
                      Cola de reproducción
                    </h2>
                    <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
                      ({queue.length})
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {queue.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          onSaveQueueAsPlaylist();
                          setIsQueueSheetOpen(false);
                        }}
                        className="min-h-[44px] px-3 rounded-xl bg-slate-100 dark:bg-[#090A0F] hover:bg-slate-200 dark:hover:bg-white/10 border border-slate-200 dark:border-white/10 text-xs sm:text-[13px] font-medium text-slate-700 dark:text-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer"
                        title="Guardar cola actual como lista"
                      >
                        <FolderPlus className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                        <span>Guardar como lista</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setIsQueueSheetOpen(false)}
                      className="min-h-[44px] min-w-[44px] rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 flex items-center justify-center transition-colors cursor-pointer"
                      aria-label="Cerrar cola"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>

              <QueuePanel
                queue={queue}
                filteredQueue={filteredQueue}
                currentIndex={currentIndex}
                isPlaying={isPlaying}
                savedPositions={savedPositions}
                queueSearch={queueSearch}
                selectedVideoKey={selectedVideoKey}
                newlyQueuedVideoId={newlyQueuedVideoId}
                queueListRef={queueListRef}
                isMobileLandscape={isMobileLandscape}
                rIconBtnClass={rIconBtnClass}
                rRowArtworkClass={rRowArtworkClass}
                tabTransitionClass=""
                onChangeQueueSearch={setQueueSearch}
                onSelectVideoKey={setSelectedVideoKey}
                onPlayTrackAtIndex={onPlayTrackAtIndex}
                onReorderQueueTrack={onReorderQueueTrack}
                onRemoveQueueTrack={onRemoveQueueTrack}
                onOpenAddToPlaylist={onOpenAddToPlaylist}
                onDropVgmFiles={onDropVgmFiles}
              />
            </div>
          </div>,
          document.body
        )}
    </section>
  );
};
