import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookmarkPlus,
  Loader2,
  Plus,
  Radio,
  RefreshCw,
  Search,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { ChannelEpisode, SubscribedChannel, Track } from '../types';
import { formatDuration, formatRelativeTime } from '../utils/youtube';
import { TrackArtwork } from './TrackArtwork';

interface ChannelsPanelProps {
  subscriptions: SubscribedChannel[];
  selectedChannelFilter: string;
  displayedChannelEpisodes: ChannelEpisode[];
  newCountByChannel: { counts: Record<string, number>; total: number };
  isEpisodeNew: (ep: ChannelEpisode) => boolean;
  currentTrack: Track | undefined;
  isPlaying: boolean;
  isSubscribingChannel: boolean;
  isRefreshingFeed: boolean;
  selectedVideoKey: string | null;
  rActionBtnClass: string;
  rIconBtnClass: string;
  rRowArtworkClass: string;
  tabTransitionClass: string;
  onSelectChannelFilter: (channelId: string) => void;
  onSubscribeByQuery: (query: string) => Promise<boolean>;
  onRefreshChannelsFeed: () => void;
  onUnsubscribeChannel: (channelId: string, name: string) => void;
  onSelectVideoKey: (key: string) => void;
  onPlayEpisode: (ep: ChannelEpisode) => void;
  onReorderChannelEpisode: (fromIdx: number, toIdx: number) => void;
  onEnqueueEpisode: (ep: ChannelEpisode) => void;
  onOpenAddToPlaylist: (ep: ChannelEpisode) => void;
  onDeleteChannelEpisode: (channelId: string, videoId: string) => void;
}

export const ChannelsPanel: React.FC<ChannelsPanelProps> = ({
  subscriptions,
  selectedChannelFilter,
  displayedChannelEpisodes,
  newCountByChannel,
  isEpisodeNew,
  currentTrack,
  isPlaying,
  isSubscribingChannel,
  isRefreshingFeed,
  selectedVideoKey,
  rActionBtnClass,
  rIconBtnClass,
  rRowArtworkClass,
  tabTransitionClass,
  onSelectChannelFilter,
  onSubscribeByQuery,
  onRefreshChannelsFeed,
  onUnsubscribeChannel,
  onSelectVideoKey,
  onPlayEpisode,
  onReorderChannelEpisode,
  onEnqueueEpisode,
  onOpenAddToPlaylist,
  onDeleteChannelEpisode,
}) => {
  const [channelQuery, setChannelQuery] = useState('');

  const activeChannel =
    selectedChannelFilter !== 'all'
      ? subscriptions.find((c) => c.channelId === selectedChannelFilter)
      : null;

  return (
    <div
      key="tab-panel-channels"
      className={`flex-1 min-h-0 flex flex-col overflow-hidden ${tabTransitionClass}`}
    >
      {/* Top Subscribe Bar + Refresh Feed */}
      <div className="p-3 sm:p-4 space-y-2.5 border-b border-slate-200 dark:border-white/[0.06] shrink-0">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const ok = await onSubscribeByQuery(channelQuery);
            if (ok) setChannelQuery('');
          }}
          className="flex items-center gap-2"
        >
          <div className="relative flex-1 flex items-center">
            <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 pointer-events-none" />
            <input
              type="text"
              value={channelQuery}
              onChange={(e) => setChannelQuery(e.target.value)}
              placeholder="Buscar canal, @handle o URL..."
              className="w-full min-h-[44px] text-xs sm:text-sm pl-9 pr-3 rounded-xl bg-slate-50 dark:bg-[#090A0F] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-slate-400 dark:focus:border-white/30"
              disabled={isSubscribingChannel}
            />
          </div>
          <button
            type="submit"
            disabled={isSubscribingChannel || !channelQuery.trim()}
            className={`${rActionBtnClass} bg-slate-900 dark:bg-white text-white dark:text-slate-950 font-semibold flex items-center gap-1.5 disabled:opacity-40 transition-opacity whitespace-nowrap shrink-0 cursor-pointer`}
          >
            {isSubscribingChannel ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <UserPlus className="w-4 h-4" />
            )}
            <span>Seguir</span>
          </button>
          <button
            type="button"
            onClick={onRefreshChannelsFeed}
            disabled={isRefreshingFeed || subscriptions.length === 0}
            className={`${rIconBtnClass} bg-slate-50 dark:bg-[#090A0F] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition-colors disabled:opacity-40 cursor-pointer`}
            title="Comprobar nuevos episodios"
            aria-label="Actualizar canales"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshingFeed ? 'animate-spin' : ''}`} />
          </button>
        </form>

        {/* Horizontal Channel Filter Selector */}
        {subscriptions.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto custom-scroll pb-0.5">
            <button
              type="button"
              onClick={() => onSelectChannelFilter('all')}
              className={`${rActionBtnClass} font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedChannelFilter === 'all'
                  ? 'bg-amber-500 text-slate-950 font-semibold'
                  : 'bg-slate-50 dark:bg-[#090A0F] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <span>Todos</span>
              {newCountByChannel.total > 0 && (
                <span className="font-mono-tabular opacity-80">({newCountByChannel.total})</span>
              )}
            </button>

            {subscriptions.map((ch) => {
              const isSelected = selectedChannelFilter === ch.channelId;
              const chNewCount = newCountByChannel.counts[ch.channelId] || 0;
              return (
                <button
                  key={ch.channelId}
                  type="button"
                  onClick={() => onSelectChannelFilter(ch.channelId)}
                  className={`${rActionBtnClass} font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'bg-slate-50 dark:bg-[#090A0F] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <span>{ch.name}</span>
                  {chNewCount > 0 && (
                    <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Active Channel Header */}
      {activeChannel && (
        <div className="px-4 py-2 bg-slate-50 dark:bg-[#090A0F]/60 border-b border-slate-200 dark:border-white/[0.05] flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0 flex items-center gap-1.5 text-xs sm:text-[13px] text-slate-600 dark:text-slate-300">
            <span className="font-semibold text-slate-900 dark:text-white truncate">
              {activeChannel.name}
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-slate-500 dark:text-slate-400 truncate">
              {activeChannel.handle}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular text-slate-500 dark:text-slate-400">
              {activeChannel.episodes.length} ep.
            </span>
          </div>
          <button
            type="button"
            onClick={() => onUnsubscribeChannel(activeChannel.channelId, activeChannel.name)}
            className={`${rActionBtnClass} text-slate-500 dark:text-slate-400 hover:text-red-500 dark:hover:text-red-400 hover:bg-slate-100 dark:hover:bg-white/5 flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer`}
          >
            <Trash2 className="w-4 h-4" />
            <span>Dejar de seguir</span>
          </button>
        </div>
      )}

      {/* Chronological Episodes Feed */}
      <div className="flex-1 min-h-0 overflow-y-auto custom-scroll p-3 sm:p-4 divide-y divide-slate-100 dark:divide-white/[0.05]">
        {displayedChannelEpisodes.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 dark:text-slate-400 p-4">
            <Radio className="w-8 h-8 text-slate-400 dark:text-slate-600 mb-2" />
            <p className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300">
              Sin canales seguidos todavía
            </p>
          </div>
        ) : (
          displayedChannelEpisodes.map((ep, idx) => {
            const isNew = isEpisodeNew(ep);
            const isCurrentlyPlaying = currentTrack?.videoId === ep.videoId && isPlaying;
            const rowKey = `channel-${ep.channelId}-${ep.videoId}`;
            const isSelected = selectedVideoKey === rowKey;

            return (
              <div
                key={rowKey}
                draggable
                onClick={() => onSelectVideoKey(rowKey)}
                onDragStart={(e) => {
                  e.dataTransfer.effectAllowed = 'move';
                  e.dataTransfer.setData('text/plain', String(idx));
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'move';
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const fromIdx = parseInt(e.dataTransfer.getData('text/plain'), 10);
                  if (Number.isFinite(fromIdx) && fromIdx !== idx) {
                    onReorderChannelEpisode(fromIdx, idx);
                  }
                }}
                className={`py-2 px-2.5 rounded-xl flex items-center justify-between gap-2 transition-colors ${
                  isCurrentlyPlaying
                    ? 'bg-amber-500/12 dark:bg-amber-500/10'
                    : isSelected
                    ? 'bg-slate-100 dark:bg-white/[0.06]'
                    : 'hover:bg-slate-100/80 dark:hover:bg-white/[0.03]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    onSelectVideoKey(rowKey);
                    onPlayEpisode(ep);
                  }}
                  className="flex-1 min-w-0 flex items-center gap-3 text-left cursor-pointer"
                >
                  <TrackArtwork
                    src={ep.thumbnailUrl}
                    alt={ep.title}
                    isPlaying={isCurrentlyPlaying}
                    className={rRowArtworkClass}
                  />
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-xs sm:text-sm truncate ${
                        isCurrentlyPlaying
                          ? 'font-semibold text-amber-500'
                          : isNew
                          ? 'font-semibold text-slate-900 dark:text-white'
                          : 'font-medium text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      {ep.title}
                    </p>
                    <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 truncate font-mono-tabular">
                      {isNew && (
                        <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                      )}
                      <span className="text-slate-700 dark:text-slate-300 truncate">
                        {ep.channelName}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{formatDuration(ep.durationSeconds)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatRelativeTime(ep.publishedAt)}</span>
                    </div>
                  </div>
                </button>

                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectVideoKey(rowKey);
                      onReorderChannelEpisode(idx, idx - 1);
                    }}
                    disabled={idx === 0}
                    className={`${rIconBtnClass} text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-white/5 disabled:opacity-25 flex items-center justify-center transition-colors cursor-pointer`}
                    title="Subir episodio"
                    aria-label="Subir episodio"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectVideoKey(rowKey);
                      onReorderChannelEpisode(idx, idx + 1);
                    }}
                    disabled={idx === displayedChannelEpisodes.length - 1}
                    className={`${rIconBtnClass} text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-white/5 disabled:opacity-25 flex items-center justify-center transition-colors cursor-pointer`}
                    title="Bajar episodio"
                    aria-label="Bajar episodio"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectVideoKey(rowKey);
                      onEnqueueEpisode(ep);
                    }}
                    className={`${rIconBtnClass} text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-white/5 flex items-center justify-center transition-colors cursor-pointer`}
                    title="Añadir a la cola"
                    aria-label="Añadir a la cola"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectVideoKey(rowKey);
                      onOpenAddToPlaylist(ep);
                    }}
                    className={`${rIconBtnClass} text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-white/5 flex items-center justify-center transition-colors cursor-pointer`}
                    title="Guardar en lista"
                    aria-label="Guardar en lista"
                  >
                    <BookmarkPlus className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteChannelEpisode(ep.channelId, ep.videoId);
                    }}
                    className={`${rIconBtnClass} text-slate-500 dark:text-slate-400 hover:text-red-500 dark:hover:text-red-400 hover:bg-slate-200/70 dark:hover:bg-white/5 flex items-center justify-center transition-colors cursor-pointer`}
                    title="Eliminar episodio"
                    aria-label="Eliminar episodio"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
