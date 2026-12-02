import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCheck,
  FolderPlus,
  History,
  ListMusic,
  Radio,
  Trash2,
} from 'lucide-react';
import { Playlist, Track } from './types';
import { extractYouTubeIdClient, resolveYouTubeTrack } from './utils/youtube';
import { parseLocalVgmFile } from './utils/vgmParser';
import { filterQueueTracks } from './domain/library';
import { useAppearance } from './hooks/useAppearance';
import { useLibrary } from './hooks/useLibrary';
import { usePlaybackEngine } from './hooks/usePlaybackEngine';
import { YouTubeAudioBridge } from './components/YouTubeAudioBridge';
import { AddToPlaylistModal } from './components/AddToPlaylistModal';
import { SettingsModal } from './components/SettingsModal';
import { AppHeader } from './components/AppHeader';
import { PlayerStage } from './components/PlayerStage';
import { QueuePanel } from './components/QueuePanel';
import { ChannelsPanel } from './components/ChannelsPanel';
import { PlaylistsPanel } from './components/PlaylistsPanel';
import { HistoryPanel } from './components/HistoryPanel';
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

  // URL / Local VGM Popover & Modal UI states
  const [urlInput, setUrlInput] = useState('');
  const [showUrlPopover, setShowUrlPopover] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [isResolving, setIsResolving] = useState(false);
  const [isParsingVgm, setIsParsingVgm] = useState(false);
  const [queueSearch, setQueueSearch] = useState('');
  const [selectedVideoKey, setSelectedVideoKey] = useState<string | null>(null);
  const [modalTrackForPlaylist, setModalTrackForPlaylist] = useState<Track | null>(null);

  // 1. Deep Appearance & Workspace Layout Module
  const appearance = useAppearance({ notify });

  // 2. Deep Library & Persistence Module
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

  const handleAddUrl = useCallback(
    async (mode: 'play' | 'queue' = 'play', explicitUrl?: string) => {
      const raw = (explicitUrl ?? urlInput).trim();
      if (!raw) {
        notify('Pega un enlace de YouTube válido primero', 'error');
        return;
      }

      const extractedId = extractYouTubeIdClient(raw);
      if (!extractedId) {
        notify('Formato no reconocido. Usa un enlace de youtube.com o youtu.be', 'error');
        return;
      }

      setIsResolving(true);
      try {
        const resolvedTrack = await resolveYouTubeTrack(raw);
        setUrlInput('');
        setShowUrlPopover(false);

        if (mode === 'play') {
          library.prependTracksAndSelect([resolvedTrack]);
          appearance.setActiveTab('player');
          playback.startPlaybackForTrack(resolvedTrack, true, 0);
          notify(`Reproduciendo audio: ${resolvedTrack.title}`);
        } else {
          library.enqueueSingleTrack(resolvedTrack, 'La pista ya está en la cola de reproducción');
        }
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Error al extraer el audio', 'error');
      } finally {
        setIsResolving(false);
      }
    },
    [urlInput, library, appearance, playback, notify]
  );

  const handleImportVgmFiles = useCallback(
    async (fileList: FileList | File[], mode: 'play' | 'queue' = 'play') => {
      const files = Array.from(fileList).filter((f) => /\.(vgm|vgz)$/i.test(f.name));
      if (files.length === 0) {
        notify('Selecciona archivos válidos con extensión .vgm o .vgz', 'error');
        return;
      }

      setIsParsingVgm(true);
      try {
        const parsedTracks: Track[] = [];
        for (const file of files) {
          parsedTracks.push(await parseLocalVgmFile(file));
        }

        if (parsedTracks.length === 0) return;
        setShowUrlPopover(false);

        const firstTrack = parsedTracks[0];
        if (mode === 'play') {
          library.prependTracksAndSelect(parsedTracks);
          playback.startPlaybackForTrack(firstTrack, true, 0);
          const chipSummary = firstTrack.vgmMetadata?.chips.join(' + ') || 'VGM';
          notify(
            parsedTracks.length === 1
              ? `VGM cargado: ${firstTrack.title} (${chipSummary})`
              : `${parsedTracks.length} pistas VGM/VGZ cargadas (reproduciendo ${firstTrack.title})`
          );
        } else {
          library.appendTracks(parsedTracks, true);
          notify(
            parsedTracks.length === 1
              ? `Añadido a la cola VGM: ${firstTrack.title}`
              : `${parsedTracks.length} archivos VGM/VGZ añadidos a la cola`
          );
        }
      } catch (err) {
        notify(
          err instanceof Error ? err.message : 'Error al procesar el archivo VGM/VGZ',
          'error'
        );
      } finally {
        setIsParsingVgm(false);
      }
    },
    [library, playback, notify]
  );

  const filteredQueue = useMemo(
    () => filterQueueTracks(library.queue, queueSearch),
    [library.queue, queueSearch]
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

      {/* Adapter 2 & Background Carrier: Native HTML5 Audio Element */}
      <audio
        ref={playback.audioRef}
        preload="auto"
        onPlaying={playback.clearBuffering}
        onCanPlay={playback.clearBuffering}
        onError={playback.clearBuffering}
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
        urlInput={urlInput}
        showUrlPopover={showUrlPopover}
        isResolving={isResolving}
        isParsingVgm={isParsingVgm}
        feedbackMsg={feedbackMsg}
        onSelectBrand={() => setActiveTab('player')}
        onOpenSettings={() => setShowSettingsModal(true)}
        onToggleUrlPopover={() => setShowUrlPopover((prev) => !prev)}
        onCloseUrlPopover={() => setShowUrlPopover(false)}
        onChangeUrlInput={setUrlInput}
        onSubmitUrl={() => handleAddUrl('play')}
        onImportVgmFiles={handleImportVgmFiles}
        onOpenQueueForVgmDrop={() => {
          setShowUrlPopover(false);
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
        <section
          className={`flex-1 min-w-0 h-full min-h-0 flex flex-col bg-white dark:bg-[#12151E] border border-slate-200/90 dark:border-white/[0.07] shadow-sm dark:shadow-none rounded-2xl overflow-hidden transition-colors duration-300 ${
            !isSplitLayout && activeTab === 'player' ? 'hidden' : 'flex'
          }`}
        >
          {/* Right Panel Sub-Header */}
          <div
            className={`${
              isMobileLandscape ? 'px-2.5 py-1.5' : 'px-3 sm:px-5 py-2'
            } w-full min-w-0 border-b border-slate-200 dark:border-white/[0.07] flex items-center justify-between gap-2 shrink-0 overflow-hidden`}
          >
            <div
              key={`header-${rightActiveTab}`}
              className={`flex items-center gap-2 min-w-0 ${tabTransitionClass}`}
            >
              {rightActiveTab === 'queue' && (
                <>
                  <ListMusic className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  <h2 className="text-xs sm:text-sm font-semibold font-display text-slate-900 dark:text-white truncate">
                    Cola de reproducción
                  </h2>
                  <span className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400">
                    (
                    {queueSearch.trim()
                      ? `${filteredQueue.length}/${library.queue.length}`
                      : library.queue.length}
                    )
                  </span>
                </>
              )}
              {rightActiveTab === 'channels' && (
                <>
                  <Radio className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  <h2 className="text-xs sm:text-sm font-semibold font-display text-slate-900 dark:text-white truncate">
                    Canales suscritos
                  </h2>
                  <span className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400">
                    ({library.displayedChannelEpisodes.length})
                  </span>
                </>
              )}
              {rightActiveTab === 'playlists' && (
                <>
                  <FolderPlus className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  <h2 className="text-xs sm:text-sm font-semibold font-display text-slate-900 dark:text-white truncate">
                    Listas de reproducción
                  </h2>
                  <span className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400">
                    ({library.playlists.length})
                  </span>
                </>
              )}
              {rightActiveTab === 'history' && (
                <>
                  <History className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  <h2 className="text-xs sm:text-sm font-semibold font-display text-slate-900 dark:text-white truncate">
                    Historial de escucha
                  </h2>
                  <span className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400">
                    ({library.history.length})
                  </span>
                </>
              )}
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {rightActiveTab === 'queue' && library.queue.length > 0 && (
                <button
                  onClick={() => library.saveQueueAsPlaylist(() => setActiveTab('playlists'))}
                  className={`${rActionBtnClass} bg-slate-50 dark:bg-[#090A0F] border border-slate-200 dark:border-white/10 hover:border-amber-500/40 font-medium text-slate-700 dark:text-slate-200 flex items-center justify-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer`}
                  title="Guardar cola actual como lista"
                  aria-label="Guardar cola actual como lista"
                >
                  <FolderPlus className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span className="hidden md:inline">Guardar</span>
                </button>
              )}

              {rightActiveTab === 'channels' && library.newCountByChannel.total > 0 && (
                <button
                  onClick={library.markAllEpisodesAsSeen}
                  className={`${rActionBtnClass} bg-slate-50 dark:bg-[#090A0F] border border-slate-200 dark:border-white/10 hover:border-amber-500/40 font-medium text-amber-600 dark:text-amber-400 flex items-center justify-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer`}
                  title="Marcar todos los episodios nuevos como vistos"
                  aria-label="Marcar todos los episodios nuevos como vistos"
                >
                  <CheckCheck className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden md:inline">Vistos</span>
                </button>
              )}

              {rightActiveTab === 'history' && library.history.length > 0 && (
                <button
                  onClick={library.clearHistory}
                  title="Limpiar historial"
                  aria-label="Limpiar historial"
                  className={`${rActionBtnClass} bg-slate-50 dark:bg-[#090A0F] border border-slate-200 dark:border-white/10 hover:border-red-500/40 font-medium text-slate-700 dark:text-slate-300 hover:text-red-500 dark:hover:text-red-300 flex items-center justify-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer`}
                >
                  <Trash2 className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden md:inline">Limpiar</span>
                </button>
              )}
            </div>
          </div>

          {rightActiveTab === 'queue' && (
            <QueuePanel
              queue={library.queue}
              filteredQueue={filteredQueue}
              currentIndex={library.currentIndex}
              isPlaying={playback.isPlaying}
              savedPositions={library.savedPositions}
              queueSearch={queueSearch}
              selectedVideoKey={selectedVideoKey}
              newlyQueuedVideoId={library.newlyQueuedVideoId}
              queueListRef={library.queueListRef}
              isMobileLandscape={isMobileLandscape}
              rightBtnScale={rightBtnScale}
              rIconBtnClass={rIconBtnClass}
              rRowArtworkClass={rRowArtworkClass}
              tabTransitionClass={tabTransitionClass}
              onChangeQueueSearch={setQueueSearch}
              onSelectVideoKey={setSelectedVideoKey}
              onPlayTrackAtIndex={(idx) => playback.playTrackAtIndex(idx, true)}
              onReorderQueueTrack={library.reorderQueueTrack}
              onRemoveQueueTrack={handleRemoveQueueTrack}
              onOpenAddToPlaylist={setModalTrackForPlaylist}
              onDropVgmFiles={(files) => handleImportVgmFiles(files, 'queue')}
            />
          )}

          {rightActiveTab === 'channels' && (
            <ChannelsPanel
              subscriptions={library.subscriptions}
              selectedChannelFilter={library.selectedChannelFilter}
              displayedChannelEpisodes={library.displayedChannelEpisodes}
              newCountByChannel={library.newCountByChannel}
              isEpisodeNew={library.isEpisodeNew}
              currentTrack={library.currentTrack}
              isPlaying={playback.isPlaying}
              isSubscribingChannel={library.isSubscribingChannel}
              isRefreshingFeed={library.isRefreshingFeed}
              selectedVideoKey={selectedVideoKey}
              isMobileLandscape={isMobileLandscape}
              rightBtnScale={rightBtnScale}
              rActionBtnClass={rActionBtnClass}
              rIconBtnClass={rIconBtnClass}
              rRowArtworkClass={rRowArtworkClass}
              tabTransitionClass={tabTransitionClass}
              onSelectChannelFilter={library.setSelectedChannelFilter}
              onSubscribeByQuery={library.subscribeByQuery}
              onRefreshChannelsFeed={library.refreshChannelsFeed}
              onUnsubscribeChannel={library.unsubscribeChannel}
              onSelectVideoKey={setSelectedVideoKey}
              onPlayEpisode={(ep) => playSpecificTrack(ep, 0)}
              onReorderChannelEpisode={library.reorderChannelEpisode}
              onEnqueueEpisode={(ep) =>
                library.enqueueSingleTrack(ep, 'El episodio ya está en la cola')
              }
              onOpenAddToPlaylist={setModalTrackForPlaylist}
              onDeleteChannelEpisode={library.deleteChannelEpisode}
            />
          )}

          {rightActiveTab === 'playlists' && (
            <PlaylistsPanel
              playlists={library.playlists}
              activePlaylist={library.activePlaylist}
              currentTrack={library.currentTrack}
              selectedVideoKey={selectedVideoKey}
              isMobileLandscape={isMobileLandscape}
              rightBtnScale={rightBtnScale}
              rActionBtnClass={rActionBtnClass}
              rIconBtnClass={rIconBtnClass}
              rRowArtworkClass={rRowArtworkClass}
              tabTransitionClass={tabTransitionClass}
              onSelectPlaylist={library.setSelectedPlaylistId}
              onCreatePlaylist={library.createPlaylist}
              onAddTrackToPlaylist={library.addTrackToPlaylist}
              onPlayEntirePlaylist={handlePlayEntirePlaylist}
              onDeletePlaylist={library.deletePlaylist}
              onReorderPlaylistTrack={library.reorderPlaylistTrack}
              onRemoveTrackFromPlaylist={library.removeTrackFromPlaylist}
              onEnqueueTrack={(track) => library.enqueueSingleTrack(track)}
              onSelectVideoKey={setSelectedVideoKey}
            />
          )}

          {rightActiveTab === 'history' && (
            <HistoryPanel
              history={library.history}
              savedPositions={library.savedPositions}
              dailyListeningSeconds={library.dailyListeningSeconds}
              selectedVideoKey={selectedVideoKey}
              isMobileLandscape={isMobileLandscape}
              rightBtnScale={rightBtnScale}
              rIconBtnClass={rIconBtnClass}
              rRowArtworkClass={rRowArtworkClass}
              tabTransitionClass={tabTransitionClass}
              onSelectVideoKey={setSelectedVideoKey}
              onPlayHistoryTrack={(track, resumeSec) => {
                playSpecificTrack(track, resumeSec);
                if (!isSplitLayout) setActiveTab('player');
              }}
              onReorderHistoryByIds={library.reorderHistoryByIds}
              onEnqueueTrack={(track) => library.enqueueSingleTrack(track)}
              onOpenAddToPlaylist={setModalTrackForPlaylist}
              onDeleteHistoryItem={library.deleteHistoryItem}
            />
          )}
        </section>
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

      {/* Unified Settings Modal (Theme, Nocturnal OLED Dimmer, Split View, Button Scale & Google Drive Sync) */}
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
        onRestoreFromGoogleDrive={library.restoreFromGoogleDrive}
        onNotify={notify}
      />
    </div>
  );
}
