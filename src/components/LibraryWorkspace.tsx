import React, { useState } from 'react';
import { CheckCheck, Library, Radio } from 'lucide-react';
import {
  ActiveTab,
  ChannelEpisode,
  HistoryItem,
  Playlist,
  SubscribedChannel,
  Track,
} from '../types';
import { ChannelsPanel } from './ChannelsPanel';
import { PlaylistsPanel } from './PlaylistsPanel';
import { HistoryPanel } from './HistoryPanel';

interface LibraryWorkspaceProps {
  activeTab: ActiveTab;
  rightActiveTab: Exclude<ActiveTab, 'player'>;
  isSplitLayout: boolean;
  isMobileLandscape: boolean;
  rActionBtnClass: string;
  rIconBtnClass: string;
  rRowArtworkClass: string;
  tabTransitionClass: string;
  currentTrack: Track | undefined;
  isPlaying: boolean;
  savedPositions: Record<string, number>;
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
  rActionBtnClass,
  rIconBtnClass,
  rRowArtworkClass,
  tabTransitionClass,
  currentTrack,
  isPlaying,
  savedPositions,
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
  const [selectedVideoKey, setSelectedVideoKey] = useState<string | null>(null);

  return (
    <section
      className={`flex-1 min-w-0 h-full min-h-0 flex flex-col bg-white dark:bg-[#12151E] border border-slate-200/90 dark:border-white/[0.07] shadow-sm dark:shadow-none rounded-2xl overflow-hidden transition-colors duration-200 ${
        !isSplitLayout ? tabTransitionClass : ''
      } ${!isSplitLayout && activeTab === 'player' ? 'hidden' : 'flex'}`}
    >
      {/* Workspace Header */}
      <div
        className={`${
          isMobileLandscape ? 'px-3 py-2' : 'px-4 sm:px-5 py-2.5'
        } w-full min-w-0 border-b border-slate-200 dark:border-white/[0.07] flex items-center justify-between gap-2 shrink-0 overflow-hidden`}
      >
        {isSplitLayout ? (
          /* Desktop / Split-View Switcher between Biblioteca and Canales */
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onSelectTab('library')}
              className={`min-h-[44px] px-3.5 rounded-xl text-xs sm:text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer ${
                rightActiveTab === 'library'
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950 font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Library className="w-4 h-4 shrink-0" />
              <span>Biblioteca</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('channels')}
              className={`min-h-[44px] px-3.5 rounded-xl text-xs sm:text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer ${
                rightActiveTab === 'channels'
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950 font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Radio className="w-4 h-4 shrink-0" />
              <span>Canales</span>
              {newCountByChannel.total > 0 && (
                <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
              )}
            </button>
          </div>
        ) : (
          <div
            key={`header-${rightActiveTab}`}
            className={`flex items-center gap-2 min-w-0 ${tabTransitionClass}`}
          >
            {rightActiveTab === 'library' ? (
              <>
                <Library className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                <h2 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white truncate">
                  Biblioteca
                </h2>
              </>
            ) : (
              <>
                <Radio className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                <h2 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white truncate">
                  Canales
                </h2>
              </>
            )}
          </div>
        )}

        <div className="flex items-center gap-1.5 shrink-0">
          {rightActiveTab === 'channels' && newCountByChannel.total > 0 && (
            <button
              type="button"
              onClick={onMarkAllEpisodesAsSeen}
              className={`${rActionBtnClass} bg-slate-100 dark:bg-[#090A0F] border border-slate-200 dark:border-white/10 font-medium text-slate-700 dark:text-slate-200 flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer`}
              title="Marcar episodios nuevos como vistos"
            >
              <CheckCheck className="w-4 h-4 shrink-0" />
              <span>Marcar vistos</span>
            </button>
          )}
        </div>
      </div>

      {/* Unified Biblioteca View: Playlists at top + History below on the same screen */}
      {rightActiveTab === 'library' && (
        <div
          key="tab-panel-library"
          className={`flex-1 min-h-0 overflow-y-auto custom-scroll p-3.5 sm:p-5 space-y-6 ${tabTransitionClass}`}
        >
          <PlaylistsPanel
            playlists={playlists}
            activePlaylist={activePlaylist}
            currentTrack={currentTrack}
            selectedVideoKey={selectedVideoKey}
            rActionBtnClass={rActionBtnClass}
            rIconBtnClass={rIconBtnClass}
            rRowArtworkClass={rRowArtworkClass}
            onSelectPlaylist={onSelectPlaylist}
            onCreatePlaylist={onCreatePlaylist}
            onAddTrackToPlaylist={onAddTrackToPlaylist}
            onPlayEntirePlaylist={(pl, startIndex) => {
              onPlayEntirePlaylist(pl, startIndex);
              if (!isSplitLayout) onSelectTab('player');
            }}
            onDeletePlaylist={onDeletePlaylist}
            onReorderPlaylistTrack={onReorderPlaylistTrack}
            onRemoveTrackFromPlaylist={onRemoveTrackFromPlaylist}
            onEnqueueTrack={(track) => onEnqueueSingleTrack(track)}
            onSelectVideoKey={setSelectedVideoKey}
          />

          <HistoryPanel
            history={history}
            savedPositions={savedPositions}
            dailyListeningSeconds={dailyListeningSeconds}
            selectedVideoKey={selectedVideoKey}
            rActionBtnClass={rActionBtnClass}
            rIconBtnClass={rIconBtnClass}
            rRowArtworkClass={rRowArtworkClass}
            onSelectVideoKey={setSelectedVideoKey}
            onPlayHistoryTrack={(track, resumeSec) => {
              onPlaySpecificTrack(track, resumeSec);
              if (!isSplitLayout) onSelectTab('player');
            }}
            onEnqueueTrack={(track) => onEnqueueSingleTrack(track)}
            onOpenAddToPlaylist={onOpenAddToPlaylist}
            onDeleteHistoryItem={onDeleteHistoryItem}
            onClearHistory={onClearHistory}
          />
        </div>
      )}

      {/* Canales View */}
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
    </section>
  );
};
