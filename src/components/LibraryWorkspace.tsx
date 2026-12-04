import React, { useMemo, useState } from 'react';
import {
  CheckCheck,
  FolderPlus,
  History,
  ListMusic,
  Radio,
  Trash2,
} from 'lucide-react';
import {
  ActiveTab,
  ChannelEpisode,
  HistoryItem,
  Playlist,
  SubscribedChannel,
  Track,
} from '../types';
import { ButtonScale } from '../domain/storageKeys';
import { filterQueueTracks } from '../domain/library';
import { QueuePanel } from './QueuePanel';
import { ChannelsPanel } from './ChannelsPanel';
import { PlaylistsPanel } from './PlaylistsPanel';
import { HistoryPanel } from './HistoryPanel';

interface LibraryWorkspaceProps {
  activeTab: ActiveTab;
  rightActiveTab: Exclude<ActiveTab, 'player'>;
  isSplitLayout: boolean;
  isMobileLandscape: boolean;
  rightBtnScale: ButtonScale;
  rActionBtnClass: string;
  rIconBtnClass: string;
  rRowArtworkClass: string;
  tabTransitionClass: string;
  queue: Track[];
  currentIndex: number;
  currentTrack: Track | undefined;
  isPlaying: boolean;
  savedPositions: Record<string, number>;
  newlyQueuedVideoId: string | null;
  queueListRef: React.RefObject<HTMLDivElement | null>;
  subscriptions: SubscribedChannel[];
  selectedChannelFilter: string;
  displayedChannelEpisodes: ChannelEpisode[];
  newCountByChannel: { counts: Record<string, number>; total: number };
  isEpisodeNew: (ep: ChannelEpisode) => boolean;
  isSubscribingChannel: boolean;
  isRefreshingFeed: boolean;
  playlists: Playlist[];
  activePlaylist: Playlist | null;
  history: HistoryItem[];
  dailyListeningSeconds: Record<string, number>;
  onSelectTab: (tab: ActiveTab) => void;
  onPlayTrackAtIndex: (index: number) => void;
  onReorderQueueTrack: (fromIndex: number, toIndex: number) => void;
  onRemoveQueueTrack: (index: number) => void;
  onSaveQueueAsPlaylist: (onSwitchToPlaylists: () => void) => void;
  onDropVgmFiles: (files: FileList | File[]) => void;
  onSelectChannelFilter: (filter: string) => void;
  onSubscribeByQuery: (query: string) => Promise<boolean>;
  onRefreshChannelsFeed: () => Promise<void>;
  onUnsubscribeChannel: (channelId: string, name: string) => void;
  onMarkAllEpisodesAsSeen: () => void;
  onPlaySpecificTrack: (track: Track, resumeSec?: number) => void;
  onReorderChannelEpisode: (fromIndex: number, toIndex: number) => void;
  onEnqueueSingleTrack: (track: Track, duplicateMsg?: string) => boolean;
  onDeleteChannelEpisode: (channelId: string, videoId: string) => void;
  onSelectPlaylist: (id: string) => void;
  onCreatePlaylist: (name: string) => void;
  onAddTrackToPlaylist: (playlistId: string, track: Track) => void;
  onPlayEntirePlaylist: (pl: Playlist, startIndex?: number) => void;
  onDeletePlaylist: (id: string) => void;
  onReorderPlaylistTrack: (playlistId: string, fromIndex: number, toIndex: number) => void;
  onRemoveTrackFromPlaylist: (playlistId: string, videoId: string) => void;
  onReorderHistoryByIds: (sourceId: string, targetId: string) => void;
  onDeleteHistoryItem: (itemId: string) => void;
  onClearHistory: () => void;
  onOpenAddToPlaylist: (track: Track) => void;
}

export const LibraryWorkspace: React.FC<LibraryWorkspaceProps> = ({
  activeTab,
  rightActiveTab,
  isSplitLayout,
  isMobileLandscape,
  rightBtnScale,
  rActionBtnClass,
  rIconBtnClass,
  rRowArtworkClass,
  tabTransitionClass,
  queue,
  currentIndex,
  currentTrack,
  isPlaying,
  savedPositions,
  newlyQueuedVideoId,
  queueListRef,
  subscriptions,
  selectedChannelFilter,
  displayedChannelEpisodes,
  newCountByChannel,
  isEpisodeNew,
  isSubscribingChannel,
  isRefreshingFeed,
  playlists,
  activePlaylist,
  history,
  dailyListeningSeconds,
  onSelectTab,
  onPlayTrackAtIndex,
  onReorderQueueTrack,
  onRemoveQueueTrack,
  onSaveQueueAsPlaylist,
  onDropVgmFiles,
  onSelectChannelFilter,
  onSubscribeByQuery,
  onRefreshChannelsFeed,
  onUnsubscribeChannel,
  onMarkAllEpisodesAsSeen,
  onPlaySpecificTrack,
  onReorderChannelEpisode,
  onEnqueueSingleTrack,
  onDeleteChannelEpisode,
  onSelectPlaylist,
  onCreatePlaylist,
  onAddTrackToPlaylist,
  onPlayEntirePlaylist,
  onDeletePlaylist,
  onReorderPlaylistTrack,
  onRemoveTrackFromPlaylist,
  onReorderHistoryByIds,
  onDeleteHistoryItem,
  onClearHistory,
  onOpenAddToPlaylist,
}) => {
  const [queueSearch, setQueueSearch] = useState('');
  const [selectedVideoKey, setSelectedVideoKey] = useState<string | null>(null);

  const filteredQueue = useMemo(
    () => filterQueueTracks(queue, queueSearch),
    [queue, queueSearch]
  );

  return (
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
                  ? `${filteredQueue.length}/${queue.length}`
                  : queue.length}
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
                ({displayedChannelEpisodes.length})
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
                ({playlists.length})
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
                ({history.length})
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {rightActiveTab === 'queue' && queue.length > 0 && (
            <button
              onClick={() => onSaveQueueAsPlaylist(() => onSelectTab('playlists'))}
              className={`${rActionBtnClass} bg-slate-50 dark:bg-[#090A0F] border border-slate-200 dark:border-white/10 hover:border-amber-500/40 font-medium text-slate-700 dark:text-slate-200 flex items-center justify-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer`}
              title="Guardar cola actual como lista"
              aria-label="Guardar cola actual como lista"
            >
              <FolderPlus className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
              <span className="hidden md:inline">Guardar</span>
            </button>
          )}

          {rightActiveTab === 'channels' && newCountByChannel.total > 0 && (
            <button
              onClick={onMarkAllEpisodesAsSeen}
              className={`${rActionBtnClass} bg-slate-50 dark:bg-[#090A0F] border border-slate-200 dark:border-white/10 hover:border-amber-500/40 font-medium text-amber-600 dark:text-amber-400 flex items-center justify-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer`}
              title="Marcar todos los episodios nuevos como vistos"
              aria-label="Marcar todos los episodios nuevos como vistos"
            >
              <CheckCheck className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden md:inline">Vistos</span>
            </button>
          )}

          {rightActiveTab === 'history' && history.length > 0 && (
            <button
              onClick={onClearHistory}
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
          rightBtnScale={rightBtnScale}
          rIconBtnClass={rIconBtnClass}
          rRowArtworkClass={rRowArtworkClass}
          tabTransitionClass={tabTransitionClass}
          onChangeQueueSearch={setQueueSearch}
          onSelectVideoKey={setSelectedVideoKey}
          onPlayTrackAtIndex={onPlayTrackAtIndex}
          onReorderQueueTrack={onReorderQueueTrack}
          onRemoveQueueTrack={onRemoveQueueTrack}
          onOpenAddToPlaylist={onOpenAddToPlaylist}
          onDropVgmFiles={onDropVgmFiles}
        />
      )}

      {rightActiveTab === 'channels' && (
        <ChannelsPanel
          subscriptions={subscriptions}
          selectedChannelFilter={selectedChannelFilter}
          displayedChannelEpisodes={displayedChannelEpisodes}
          newCountByChannel={newCountByChannel}
          isEpisodeNew={isEpisodeNew}
          currentTrack={currentTrack}
          isPlaying={isPlaying}
          isSubscribingChannel={isSubscribingChannel}
          isRefreshingFeed={isRefreshingFeed}
          selectedVideoKey={selectedVideoKey}
          isMobileLandscape={isMobileLandscape}
          rightBtnScale={rightBtnScale}
          rActionBtnClass={rActionBtnClass}
          rIconBtnClass={rIconBtnClass}
          rRowArtworkClass={rRowArtworkClass}
          tabTransitionClass={tabTransitionClass}
          onSelectChannelFilter={onSelectChannelFilter}
          onSubscribeByQuery={onSubscribeByQuery}
          onRefreshChannelsFeed={onRefreshChannelsFeed}
          onUnsubscribeChannel={onUnsubscribeChannel}
          onSelectVideoKey={setSelectedVideoKey}
          onPlayEpisode={(ep) => onPlaySpecificTrack(ep, 0)}
          onReorderChannelEpisode={onReorderChannelEpisode}
          onEnqueueEpisode={(ep) =>
            onEnqueueSingleTrack(ep, 'El episodio ya está en la cola')
          }
          onOpenAddToPlaylist={onOpenAddToPlaylist}
          onDeleteChannelEpisode={onDeleteChannelEpisode}
        />
      )}

      {rightActiveTab === 'playlists' && (
        <PlaylistsPanel
          playlists={playlists}
          activePlaylist={activePlaylist}
          currentTrack={currentTrack}
          selectedVideoKey={selectedVideoKey}
          isMobileLandscape={isMobileLandscape}
          rightBtnScale={rightBtnScale}
          rActionBtnClass={rActionBtnClass}
          rIconBtnClass={rIconBtnClass}
          rRowArtworkClass={rRowArtworkClass}
          tabTransitionClass={tabTransitionClass}
          onSelectPlaylist={onSelectPlaylist}
          onCreatePlaylist={onCreatePlaylist}
          onAddTrackToPlaylist={onAddTrackToPlaylist}
          onPlayEntirePlaylist={onPlayEntirePlaylist}
          onDeletePlaylist={onDeletePlaylist}
          onReorderPlaylistTrack={onReorderPlaylistTrack}
          onRemoveTrackFromPlaylist={onRemoveTrackFromPlaylist}
          onEnqueueTrack={(track) => onEnqueueSingleTrack(track)}
          onSelectVideoKey={setSelectedVideoKey}
        />
      )}

      {rightActiveTab === 'history' && (
        <HistoryPanel
          history={history}
          savedPositions={savedPositions}
          dailyListeningSeconds={dailyListeningSeconds}
          selectedVideoKey={selectedVideoKey}
          isMobileLandscape={isMobileLandscape}
          rightBtnScale={rightBtnScale}
          rIconBtnClass={rIconBtnClass}
          rRowArtworkClass={rRowArtworkClass}
          tabTransitionClass={tabTransitionClass}
          onSelectVideoKey={setSelectedVideoKey}
          onPlayHistoryTrack={(track, resumeSec) => {
            onPlaySpecificTrack(track, resumeSec);
            if (!isSplitLayout) onSelectTab('player');
          }}
          onReorderHistoryByIds={onReorderHistoryByIds}
          onEnqueueTrack={(track) => onEnqueueSingleTrack(track)}
          onOpenAddToPlaylist={onOpenAddToPlaylist}
          onDeleteHistoryItem={onDeleteHistoryItem}
        />
      )}
    </section>
  );
};
