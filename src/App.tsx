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

  // 1. Deep Appearance & Workspace Layout Module
  const appearance = useAppearance({ notify });

  // 2. Deep Library & Persistence Module (Queue, Playlists, Channels, History & Ref-Batched 90-Day Listening Stats)
  const library = useLibrary({ notify });

  // 3. Deep Unified Playback Engine Module (YouTube + Local VGM + Compressor + Sleep Timer + MediaSession)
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
    isDesktop,
    isSplitLayout,
    leftSplitPct,
    setLeftSplitPct,
    splitContainerRef,
    handleStartDragSplit,
    activeTab,
    setActiveTab,
    rightActiveTab,
    tabTransitionClass,
    rightBtnScale,
    setRightBtnScale,
    rActionBtnClass,
    rIconBtnClass,
    rRowArtworkClass,
    themeMode,
    setThemeMode,
    systemPrefersDark,
    nightDim,
    setNightDim,
    systemClock,
    isDarkTheme,
    isNightDimActive,
    isPureOledActive,
    isOnline,
  } = appearance;

  return (
    <div
      className={`h-[100dvh] w-full ${
        isPureOledActive
          ? 'bg-black text-[#F1F5F9]'
          : 'bg-[#F1F5F9] dark:bg-[#090A0F] text-slate-900 dark:text-[#F1F5F9]'
      } flex flex-col overflow-hidden select-none transition-colors duration-300`}
    >
      {/* Automatic System-Time Brightness Attenuation Veil */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[8500] transition-opacity duration-700"
        style={{
          opacity: isNightDimActive ? nightDim.dimLevelPct / 100 : 0,
          background:
            'radial-gradient(circle at 50% 40%, rgba(4, 3, 2, 0.88), rgba(0, 0, 0, 0.96))',
        }}
      />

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

      {/* Top Header Bar & Floating URL/VGM Loader */}
      <AppHeader
        isMobileLandscape={isMobileLandscape}
        isPlaying={playback.isPlaying}
        isOnline={isOnline}
        isNightDimActive={isNightDimActive}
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
        onImportVgmFiles={importer.handleImportVgmFiles}
        onOpenQueueForVgmDrop={() => {
          importer.setShowUrlPopover(false);
          setActiveTab('queue');
          notify('Arrastra tus archivos .vgm o .vgz directamente sobre la Cola');
        }}
      />

      {/* Main Content Area — Dual-Column Split in Mobile Landscape & Desktop */}
      <main
        ref={splitContainerRef}
        className={`flex-1 min-h-0 max-w-7xl w-full mx-auto ${
          isMobileLandscape ? 'px-2 py-1.5 gap-1.5' : 'px-3 sm:px-6 py-2 sm:py-4 gap-3 sm:gap-4'
        } overflow-hidden flex ${isSplitLayout ? 'flex-row items-stretch' : 'flex-col'}`}
      >
        {/* LEFT COLUMN: PLAYER STAGE */}
        <PlayerStage
          currentTrack={library.currentTrack}
          isPlaying={playback.isPlaying}
          isBuffering={playback.isBuffering}
          currentTime={playback.currentTime}
          effectiveDuration={playback.effectiveDuration}
          progressPercent={playback.progressPercent}
          playbackRate={playback.playbackRate}
          repeatMode={playback.repeatMode}
          isMuted={playback.isMuted}
          audioQuality={playback.audioQuality}
          compressorSettings={playback.compressorSettings}
          reductionDb={playback.reductionDb}
          normalizedBridgeScale={playback.normalizedBridgeScale}
          sleepRemainingSec={playback.sleepRemainingSec}
          sleepOnTrackEnd={playback.sleepOnTrackEnd}
          showSleepMenu={playback.showSleepMenu}
          isMobileLandscape={isMobileLandscape}
          isSplitLayout={isSplitLayout}
          leftSplitPct={leftSplitPct}
          activeTab={activeTab}
          tabTransitionClass={tabTransitionClass}
          nightDim={nightDim}
          isNightDimActive={isNightDimActive}
          isPureOledActive={isPureOledActive}
          systemClock={systemClock}
          isCurrentAuthorSubscribed={library.isCurrentAuthorSubscribed}
          isSubscribingChannel={library.isSubscribingChannel}
          onTogglePlayPause={playback.togglePlayPause}
          onPrevTrack={playback.handlePrevTrack}
          onNextTrack={playback.handleNextTrack}
          onSeekBySeconds={playback.seekBySeconds}
          onSeekToAbsolute={playback.seekToAbsolute}
          onChangePlaybackRate={playback.setPlaybackRate}
          onChangeCompressorSettings={playback.setCompressorSettings}
          onToggleSleepMenu={playback.setShowSleepMenu}
          onSelectSleepOption={playback.handleSelectSleepOption}
          onCycleRepeatMode={playback.cycleRepeatMode}
          onToggleMute={playback.toggleMute}
          onToggleSubscribeCurrentTrack={() =>
            library.toggleSubscribeCurrentTrack(() => setActiveTab('channels'))
          }
          onOpenAddToPlaylist={setModalTrackForPlaylist}
          onNotify={notify}
        />

        {/* Interactive Resizable Divider */}
        {isSplitLayout && (
          <div
            onMouseDown={(e) => {
              e.preventDefault();
              handleStartDragSplit(e.clientX);
            }}
            onTouchStart={(e) => {
              if (e.touches[0]) handleStartDragSplit(e.touches[0].clientX);
            }}
            className="w-2.5 -mx-1 shrink-0 flex flex-col items-center justify-center cursor-col-resize group select-none z-20"
            title="Arrastra para redimensionar el espacio entre reproductor (izquierda) y listas (derecha)"
            role="separator"
            aria-orientation="vertical"
          >
            <div className="w-1 h-12 rounded-full bg-slate-300 dark:bg-white/15 group-hover:bg-amber-500/70 group-active:bg-amber-400 transition-colors" />
          </div>
        )}

        {/* RIGHT COLUMN: WORKSPACE TABS (QUEUE / CHANNELS / PLAYLISTS / HISTORY) */}
        <LibraryWorkspace
          activeTab={activeTab}
          rightActiveTab={rightActiveTab}
          isSplitLayout={isSplitLayout}
          isMobileLandscape={isMobileLandscape}
          rightBtnScale={rightBtnScale}
          rActionBtnClass={rActionBtnClass}
          rIconBtnClass={rIconBtnClass}
          rRowArtworkClass={rRowArtworkClass}
          tabTransitionClass={tabTransitionClass}
          queue={library.queue}
          currentIndex={library.currentIndex}
          currentTrack={library.currentTrack}
          isPlaying={playback.isPlaying}
          savedPositions={library.savedPositions}
          newlyQueuedVideoId={library.newlyQueuedVideoId}
          queueListRef={library.queueListRef}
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
          onPlayTrackAtIndex={(idx) => playback.playTrackAtIndex(idx, true)}
          onReorderQueueTrack={library.reorderQueueTrack}
          onRemoveQueueTrack={handleRemoveQueueTrack}
          onSaveQueueAsPlaylist={library.saveQueueAsPlaylist}
          onDropVgmFiles={(files) => importer.handleImportVgmFiles(files, 'queue')}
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

      {/* Collapsible Desktop Mini-Player, Mobile Mini-Player & Bottom Navigation */}
      <BottomNavigation
        activeTab={activeTab}
        rightActiveTab={rightActiveTab}
        isDesktop={isDesktop}
        isSplitLayout={isSplitLayout}
        isMobileLandscape={isMobileLandscape}
        currentTrack={library.currentTrack}
        isPlaying={playback.isPlaying}
        currentTime={playback.currentTime}
        effectiveDuration={playback.effectiveDuration}
        progressPercent={playback.progressPercent}
        queueLength={library.queue.length}
        newEpisodesTotal={library.newCountByChannel.total}
        onSelectTab={setActiveTab}
        onTogglePlayPause={playback.togglePlayPause}
        onPrevTrack={playback.handlePrevTrack}
        onNextTrack={playback.handleNextTrack}
        onSeekToAbsolute={playback.seekToAbsolute}
      />

      {/* Modal to Add any Track to Custom Playlists */}
      <AddToPlaylistModal
        track={modalTrackForPlaylist}
        playlists={library.playlists}
        onClose={() => setModalTrackForPlaylist(null)}
        onAddTrackToPlaylist={library.addTrackToPlaylist}
        onCreatePlaylistWithTrack={library.createPlaylistWithTrack}
      />

      {/* Unified Settings Modal (Theme, Nocturnal OLED Dimmer, Split View, Button Scale & Local JSON Backup) */}
      <SettingsModal
        isOpen={showSettingsModal}
        onClose={() => setShowSettingsModal(false)}
        themeMode={themeMode}
        systemPrefersDark={systemPrefersDark}
        isDarkTheme={isDarkTheme}
        onChangeThemeMode={setThemeMode}
        nightDim={nightDim}
        isNightDimActive={isNightDimActive}
        systemClock={systemClock}
        onChangeNightDim={setNightDim}
        isSplitLayout={isSplitLayout}
        leftSplitPct={leftSplitPct}
        onChangeLeftSplitPct={setLeftSplitPct}
        rightBtnScale={rightBtnScale}
        onChangeRightBtnScale={setRightBtnScale}
        playlists={library.playlists}
        queue={library.queue}
        savedPositions={library.savedPositions}
        subscriptions={library.subscriptions}
        history={library.history}
        isMobileLandscape={isMobileLandscape}
        onImportLibraryBackup={library.importLibraryBackup}
        onNotify={notify}
      />
    </div>
  );
}
