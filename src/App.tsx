import React, { useCallback, useEffect, useState } from 'react';
import { Playlist, Track } from './types';
import { useAppearance } from './hooks/useAppearance';
import { useLibrary } from './hooks/useLibrary';
import { usePlaybackEngine } from './hooks/usePlaybackEngine';
import { useMediaImporter } from './hooks/useMediaImporter';
import { YouTubeAudioBridge } from './components/YouTubeAudioBridge';
import { AddToPlaylistModal } from './components/AddToPlaylistModal';
import { SettingsModal } from './components/SettingsModal';
import { AppHeader } from './components/AppHeader';
import { PlayerStage } from './components/PlayerStage';
import { LibraryWorkspace } from './components/LibraryWorkspace';
import { BottomNavigation } from './components/BottomNavigation';

export default function App() {
  // Toast notification state shared across modules
  const [feedbackMsg, setFeedbackMsg] = useState<{ text: string; type: 'info' | 'error' } | null>(
    null
  );
  const notify = useCallback((text: string, type: 'info' | 'error' = 'info') => {
    setFeedbackMsg({ text, type });
  }, []);

  useEffect(() => {
    if (!feedbackMsg) return;
    const timer = setTimeout(() => setFeedbackMsg(null), 3500);
    return () => clearTimeout(timer);
  }, [feedbackMsg]);

  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [modalTrackForPlaylist, setModalTrackForPlaylist] = useState<Track | null>(null);

  // 1. Appearance & Workspace Layout Module
  const appearance = useAppearance({ notify });

  // 2. Library & Persistence Module (Queue, Playlists, Channels, History & Ref-Batched 90-Day Listening Stats)
  const library = useLibrary({ notify });

  // 3. Unified Playback Engine Module (YouTube + Local VGM + Compressor + Sleep Timer + MediaSession)
  const playback = usePlaybackEngine({
    queue: library.queue,
    currentIndex: library.currentIndex,
    currentTrack: library.currentTrack,
    savedPositions: library.savedPositions,
    setCurrentIndex: library.setCurrentIndex,
    markEpisodeSeen: library.markEpisodeSeen,
    recordHistory: library.recordHistory,
    saveTrackPosition: library.saveTrackPosition,
    incrementDailyListening: library.incrementDailyListening,
    flushDailyListening: library.flushDailyListening,
    notify,
  });

  // 4. YouTube URL & Local VGM/VGZ Importer Module
  const importer = useMediaImporter({
    prependTracksAndSelect: library.prependTracksAndSelect,
    appendTracks: library.appendTracks,
    enqueueSingleTrack: library.enqueueSingleTrack,
    startPlaybackForTrack: playback.startPlaybackForTrack,
    setActiveTab: appearance.setActiveTab,
    notify,
  });

  // Cross-module orchestration helpers
  const playSpecificTrack = useCallback(
    (track: Track, resumeSec = 0) => {
      const existingIdx = library.queue.findIndex((t) => t.videoId === track.videoId);
      if (existingIdx !== -1) {
        library.setCurrentIndex(existingIdx);
      } else {
        library.prependTracksAndSelect([track]);
      }
      playback.startPlaybackForTrack(track, true, resumeSec);
      notify(`Reproduciendo: ${track.title}`);
    },
    [library, playback, notify]
  );

  const handlePlayEntirePlaylist = useCallback(
    (pl: Playlist, startIndex = 0) => {
      if (pl.tracks.length === 0) {
        notify('Esta lista aún no tiene pistas', 'error');
        return;
      }
      const safeIndex = Math.max(0, Math.min(startIndex, pl.tracks.length - 1));
      const target = pl.tracks[safeIndex];
      library.setQueue([...pl.tracks]);
      library.setCurrentIndex(safeIndex);
      appearance.setActiveTab('player');
      if (target) {
        playback.startPlaybackForTrack(target, true, 0);
      }
      notify(`Reproduciendo lista: ${pl.name}`);
    },
    [library, appearance, playback, notify]
  );

  const handleRemoveQueueTrack = useCallback(
    (index: number) => {
      const remaining = library.queue.filter((_, idx) => idx !== index);
      const { removedCurrent, nextIndex } = library.removeQueueTrack(index);
      if (removedCurrent && remaining[nextIndex]) {
        playback.startPlaybackForTrack(remaining[nextIndex], playback.isPlaying, 0);
      }
    },
    [library, playback]
  );

  const {
    isMobileLandscape,
    isSplitLayout,
    activeTab,
    setActiveTab,
    swipeTab,
    rightActiveTab,
    tabTransitionClass,
    rActionBtnClass,
    rIconBtnClass,
    rRowArtworkClass,
    themeMode,
    setThemeMode,
    systemPrefersDark,
    isOnline,
  } = appearance;

  // Touch swipe tracking for horizontal window transitions on mobile
  const touchSwipeStartRef = React.useRef<{
    x: number;
    y: number;
    time: number;
    ignore: boolean;
  } | null>(null);

  const handleMainTouchStart = useCallback(
    (e: React.TouchEvent<HTMLElement>) => {
      if (isSplitLayout || e.touches.length !== 1) {
        touchSwipeStartRef.current = null;
        return;
      }
      const touch = e.touches[0];
      const targetEl = e.target instanceof HTMLElement ? e.target : null;
      const shouldIgnore = Boolean(
        targetEl?.closest(
          'input[type="range"], .overflow-x-auto, [data-no-tab-swipe]'
        )
      );
      touchSwipeStartRef.current = {
        x: touch.clientX,
        y: touch.clientY,
        time: Date.now(),
        ignore: shouldIgnore,
      };
    },
    [isSplitLayout]
  );

  const handleMainTouchEnd = useCallback(
    (e: React.TouchEvent<HTMLElement>) => {
      const start = touchSwipeStartRef.current;
      touchSwipeStartRef.current = null;
      if (!start || start.ignore || isSplitLayout || e.changedTouches.length !== 1) {
        return;
      }
      const touch = e.changedTouches[0];
      const deltaX = touch.clientX - start.x;
      const deltaY = touch.clientY - start.y;
      const elapsed = Date.now() - start.time;

      if (
        elapsed <= 650 &&
        Math.abs(deltaX) >= 56 &&
        Math.abs(deltaX) > Math.abs(deltaY) * 1.6
      ) {
        swipeTab(deltaX < 0 ? 'next' : 'prev');
      }
    },
    [isSplitLayout, swipeTab]
  );

  return (
    <div className="h-[100dvh] w-full bg-[#F8FAFC] dark:bg-[#090A0F] text-slate-900 dark:text-[#F1F5F9] flex flex-col overflow-hidden select-none transition-colors duration-200">
      {/* Adapter 1: Client-Side YouTube Audio Bridge (Disabled when playing local VGM/VGZ) */}
      {library.currentTrack && !library.currentTrack.isLocalVgm && (
        <YouTubeAudioBridge
          videoId={library.currentTrack.videoId}
          isPlaying={playback.isPlaying}
          playbackRate={playback.playbackRate}
          isMuted={playback.isMuted}
          volume={playback.effectiveBridgeVolume}
          seekTrigger={playback.seekTrigger}
          onBridgeActiveChange={playback.setIsBridgeActive}
          onAudioQualityChange={playback.handleBridgeAudioQualityChange}
          onTimeProgress={playback.handleBridgeTimeProgress}
          onEnded={playback.handleBridgeEnded}
        />
      )}

      {/* Adapter 2 & Background MediaSession Carrier: Native HTML5 Audio Element */}
      <audio
        ref={playback.audioRef}
        preload="auto"
        loop={!library.currentTrack?.isLocalVgm}
        onPlaying={playback.clearBuffering}
        onCanPlay={playback.clearBuffering}
        onError={playback.handleAudioError}
        onLoadedMetadata={playback.handleAudioLoadedMetadata}
        onTimeUpdate={playback.handleAudioTimeUpdate}
        onEnded={playback.handleAudioEnded}
      />

      {/* Top Header Bar & Simplified Add Content Popover */}
      <AppHeader
        isMobileLandscape={isMobileLandscape}
        isOnline={isOnline}
        urlInput={importer.urlInput}
        showUrlPopover={importer.showUrlPopover}
        isResolving={importer.isResolving}
        isParsingVgm={importer.isParsingVgm}
        feedbackMsg={feedbackMsg}
        onSelectBrand={() => setActiveTab('player')}
        onOpenSettings={() => setShowSettingsModal(true)}
        onToggleUrlPopover={() => importer.setShowUrlPopover((prev) => !prev)}
        onCloseUrlPopover={() => importer.setShowUrlPopover(false)}
        onChangeUrlInput={importer.setUrlInput}
        onSubmitUrl={() => importer.handleAddUrl('play')}
        onPasteFromClipboard={importer.handlePasteAndLoadClipboard}
        onImportVgmFiles={importer.handleImportVgmFiles}
      />

      {/* Main Content Area — Clean Fixed Dual-Column Split on Desktop & Landscape */}
      <main
        onTouchStart={handleMainTouchStart}
        onTouchEnd={handleMainTouchEnd}
        className={`flex-1 min-h-0 max-w-7xl w-full mx-auto ${
          isMobileLandscape ? 'px-2.5 py-2 gap-2.5' : 'px-3 sm:px-6 py-2.5 sm:py-4 gap-3 sm:gap-5'
        } overflow-hidden flex ${isSplitLayout ? 'flex-row items-stretch' : 'flex-col'}`}
      >
        {/* LEFT COLUMN: PLAYER STAGE (with Queue & Más Bottom Sheets) */}
        <PlayerStage
          currentTrack={library.currentTrack}
          queue={library.queue}
          currentIndex={library.currentIndex}
          savedPositions={library.savedPositions}
          newlyQueuedVideoId={library.newlyQueuedVideoId}
          queueListRef={library.queueListRef}
          isPlaying={playback.isPlaying}
          isBuffering={playback.isBuffering}
          currentTime={playback.currentTime}
          effectiveDuration={playback.effectiveDuration}
          progressPercent={playback.progressPercent}
          playbackRate={playback.playbackRate}
          repeatMode={playback.repeatMode}
          sleepRemainingSec={playback.sleepRemainingSec}
          sleepOnTrackEnd={playback.sleepOnTrackEnd}
          isMobileLandscape={isMobileLandscape}
          isSplitLayout={isSplitLayout}
          activeTab={activeTab}
          tabTransitionClass={tabTransitionClass}
          rIconBtnClass={rIconBtnClass}
          rRowArtworkClass={rRowArtworkClass}
          isCurrentAuthorSubscribed={library.isCurrentAuthorSubscribed}
          isSubscribingChannel={library.isSubscribingChannel}
          onTogglePlayPause={playback.togglePlayPause}
          onPrevTrack={playback.handlePrevTrack}
          onNextTrack={playback.handleNextTrack}
          onSeekBySeconds={playback.seekBySeconds}
          onSeekToAbsolute={playback.seekToAbsolute}
          onChangePlaybackRate={playback.setPlaybackRate}
          onSelectSleepOption={playback.handleSelectSleepOption}
          onCycleRepeatMode={playback.cycleRepeatMode}
          onToggleSubscribeCurrentTrack={() =>
            library.toggleSubscribeCurrentTrack(() => setActiveTab('channels'))
          }
          onOpenAddToPlaylist={setModalTrackForPlaylist}
          onPlayTrackAtIndex={(idx) => playback.playTrackAtIndex(idx, true)}
          onReorderQueueTrack={library.reorderQueueTrack}
          onRemoveQueueTrack={handleRemoveQueueTrack}
          onSaveQueueAsPlaylist={() => library.saveQueueAsPlaylist(() => setActiveTab('library'))}
          onDropVgmFiles={(files) => importer.handleImportVgmFiles(files, 'queue')}
          onNotify={notify}
        />

        {/* RIGHT COLUMN: WORKSPACE TABS (BIBLIOTECA = LISTAS + HISTORIAL / CANALES) */}
        <LibraryWorkspace
          activeTab={activeTab}
          rightActiveTab={rightActiveTab}
          isSplitLayout={isSplitLayout}
          isMobileLandscape={isMobileLandscape}
          rActionBtnClass={rActionBtnClass}
          rIconBtnClass={rIconBtnClass}
          rRowArtworkClass={rRowArtworkClass}
          tabTransitionClass={tabTransitionClass}
          currentTrack={library.currentTrack}
          isPlaying={playback.isPlaying}
          savedPositions={library.savedPositions}
          subscriptions={library.subscriptions}
          selectedChannelFilter={library.selectedChannelFilter}
          displayedChannelEpisodes={library.displayedChannelEpisodes}
          newCountByChannel={library.newCountByChannel}
          isEpisodeNew={library.isEpisodeNew}
          isSubscribingChannel={library.isSubscribingChannel}
          isRefreshingFeed={library.isRefreshingFeed}
          playlists={library.playlists}
          activePlaylist={library.activePlaylist}
          history={library.history}
          dailyListeningSeconds={library.dailyListeningSeconds}
          onSelectTab={setActiveTab}
          onSelectChannelFilter={library.setSelectedChannelFilter}
          onSubscribeByQuery={library.subscribeByQuery}
          onRefreshChannelsFeed={library.refreshChannelsFeed}
          onUnsubscribeChannel={library.unsubscribeChannel}
          onMarkAllEpisodesAsSeen={library.markAllEpisodesAsSeen}
          onPlaySpecificTrack={playSpecificTrack}
          onReorderChannelEpisode={library.reorderChannelEpisode}
          onEnqueueSingleTrack={library.enqueueSingleTrack}
          onDeleteChannelEpisode={library.deleteChannelEpisode}
          onSelectPlaylist={library.setSelectedPlaylistId}
          onCreatePlaylist={library.createPlaylist}
          onAddTrackToPlaylist={library.addTrackToPlaylist}
          onPlayEntirePlaylist={handlePlayEntirePlaylist}
          onDeletePlaylist={library.deletePlaylist}
          onReorderPlaylistTrack={library.reorderPlaylistTrack}
          onRemoveTrackFromPlaylist={library.removeTrackFromPlaylist}
          onReorderHistoryByIds={library.reorderHistoryByIds}
          onDeleteHistoryItem={library.deleteHistoryItem}
          onClearHistory={library.clearHistory}
          onOpenAddToPlaylist={setModalTrackForPlaylist}
        />
      </main>

      {/* Mobile Mini-Player & 3-Tab Bottom Navigation */}
      <BottomNavigation
        activeTab={activeTab}
        rightActiveTab={rightActiveTab}
        isSplitLayout={isSplitLayout}
        isMobileLandscape={isMobileLandscape}
        currentTrack={library.currentTrack}
        isPlaying={playback.isPlaying}
        currentTime={playback.currentTime}
        newEpisodesTotal={library.newCountByChannel.total}
        onSelectTab={setActiveTab}
        onTogglePlayPause={playback.togglePlayPause}
        onNextTrack={playback.handleNextTrack}
      />

      {/* Modal to Add any Track to Custom Playlists */}
      <AddToPlaylistModal
        track={modalTrackForPlaylist}
        playlists={library.playlists}
        onClose={() => setModalTrackForPlaylist(null)}
        onAddTrackToPlaylist={library.addTrackToPlaylist}
        onCreatePlaylistWithTrack={library.createPlaylistWithTrack}
      />

      {/* Simplified Settings Modal (Theme, Volume Leveling & JSON Backup) */}
      <SettingsModal
        isOpen={showSettingsModal}
        onClose={() => setShowSettingsModal(false)}
        themeMode={themeMode}
        systemPrefersDark={systemPrefersDark}
        compressorSettings={playback.compressorSettings}
        onChangeThemeMode={setThemeMode}
        onChangeCompressorSettings={playback.setCompressorSettings}
        playlists={library.playlists}
        queue={library.queue}
        savedPositions={library.savedPositions}
        subscriptions={library.subscriptions}
        history={library.history}
        onImportLibraryBackup={library.importLibraryBackup}
        onNotify={notify}
      />
    </div>
  );
}
