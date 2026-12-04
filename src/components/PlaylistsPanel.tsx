import React, { useState } from 'react';
import { ArrowDown, ArrowUp, FolderPlus, ListMusic, Play, Plus, Trash2 } from 'lucide-react';
import { Playlist, Track } from '../types';
import { formatDuration } from '../utils/youtube';
import { TrackArtwork } from './TrackArtwork';

interface PlaylistsPanelProps {
  playlists: Playlist[];
  activePlaylist: Playlist | null;
  currentTrack: Track | undefined;
  selectedVideoKey: string | null;
  rActionBtnClass: string;
  rIconBtnClass: string;
  rRowArtworkClass: string;
  onSelectPlaylist: (id: string) => void;
  onCreatePlaylist: (name: string) => void;
  onAddTrackToPlaylist: (playlistId: string, track: Track) => void;
  onPlayEntirePlaylist: (pl: Playlist, startIndex: number) => void;
  onDeletePlaylist: (id: string) => void;
  onReorderPlaylistTrack: (playlistId: string, fromIdx: number, toIdx: number) => void;
  onRemoveTrackFromPlaylist: (playlistId: string, videoId: string) => void;
  onEnqueueTrack: (track: Track) => void;
  onSelectVideoKey: (key: string) => void;
}

export const PlaylistsPanel: React.FC<PlaylistsPanelProps> = ({
  playlists,
  activePlaylist,
  currentTrack,
  selectedVideoKey,
  rActionBtnClass,
  rIconBtnClass,
  rRowArtworkClass,
  onSelectPlaylist,
  onCreatePlaylist,
  onAddTrackToPlaylist,
  onPlayEntirePlaylist,
  onDeletePlaylist,
  onReorderPlaylistTrack,
  onRemoveTrackFromPlaylist,
  onEnqueueTrack,
  onSelectVideoKey,
}) => {
  const [newPlaylistTitle, setNewPlaylistTitle] = useState('');

  return (
    <div className="space-y-3">
      {/* Section Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FolderPlus className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Listas
          </h3>
          <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
            ({playlists.length})
          </span>
        </div>
      </div>

      {/* Create Playlist Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const trimmed = newPlaylistTitle.trim();
          if (!trimmed) return;
          onCreatePlaylist(trimmed);
          setNewPlaylistTitle('');
        }}
        className="flex items-center gap-2"
      >
        <input
          type="text"
          value={newPlaylistTitle}
          onChange={(e) => setNewPlaylistTitle(e.target.value)}
          placeholder="Nueva lista de reproducción..."
          className="flex-1 min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-[#090A0F] border border-slate-200 dark:border-white/10 text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-slate-400 dark:focus:border-white/30"
        />
        <button
          type="submit"
          disabled={!newPlaylistTitle.trim()}
          className={`${rActionBtnClass} bg-slate-900 dark:bg-white text-white dark:text-slate-950 font-semibold flex items-center gap-1.5 disabled:opacity-40 transition-opacity whitespace-nowrap shrink-0 cursor-pointer`}
        >
          <Plus className="w-4 h-4" />
          <span>Crear</span>
        </button>
      </form>

      {/* Playlist Selector Tabs */}
      {playlists.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto custom-scroll pb-1">
          {playlists.map((pl) => {
            const isSelected = activePlaylist?.id === pl.id;
            return (
              <button
                key={pl.id}
                type="button"
                onClick={() => onSelectPlaylist(pl.id)}
                className={`${rActionBtnClass} font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isSelected
                    ? 'bg-amber-500 text-slate-950 font-semibold'
                    : 'bg-slate-100 dark:bg-[#090A0F] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <span>{pl.name}</span>
                <span className="font-mono-tabular opacity-75">({pl.tracks.length})</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Active Playlist Tracks */}
      {!activePlaylist ? (
        <div className="py-6 flex flex-col items-center justify-center text-center text-slate-500 dark:text-slate-400 rounded-xl border border-slate-200/70 dark:border-white/[0.06]">
          <ListMusic className="w-7 h-7 text-slate-400 dark:text-slate-600 mb-1.5" />
          <p className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300">
            No tienes listas creadas
          </p>
        </div>
      ) : (
        <div className="p-3 sm:p-4 rounded-xl bg-slate-50/70 dark:bg-[#090A0F]/60 border border-slate-200/80 dark:border-white/[0.06] space-y-3">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-200 dark:border-white/[0.06]">
            <div className="min-w-0">
              <h4 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                {activePlaylist.name}
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
                {activePlaylist.tracks.length}{' '}
                {activePlaylist.tracks.length === 1 ? 'pista' : 'pistas'}
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {currentTrack && (
                <button
                  type="button"
                  onClick={() => onAddTrackToPlaylist(activePlaylist.id, currentTrack)}
                  className={`${rActionBtnClass} bg-white dark:bg-[#12151E] border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/10 font-medium text-slate-700 dark:text-slate-200 flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer`}
                  title="Añadir la pista actual a esta lista"
                >
                  <Plus className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                  <span>Actual</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onPlayEntirePlaylist(activePlaylist, 0)}
                disabled={activePlaylist.tracks.length === 0}
                className={`${rActionBtnClass} bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer`}
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Reproducir</span>
              </button>
              <button
                type="button"
                onClick={() => onDeletePlaylist(activePlaylist.id)}
                className={`${rIconBtnClass} bg-white dark:bg-[#12151E] border border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400 hover:text-red-500 dark:hover:text-red-400 flex items-center justify-center transition-colors cursor-pointer`}
                title="Eliminar lista"
                aria-label="Eliminar lista"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {activePlaylist.tracks.length === 0 ? (
            <div className="py-5 text-center text-slate-500 dark:text-slate-400">
              <p className="text-xs sm:text-[13px]">
                Lista vacía. Pulsa &ldquo;Actual&rdquo; para guardar lo que está sonando.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200/70 dark:divide-white/[0.05]">
              {activePlaylist.tracks.map((track, idx) => {
                const rowKey = `pl-${activePlaylist.id}-${track.videoId}-${idx}`;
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
                        onReorderPlaylistTrack(activePlaylist.id, fromIdx, idx);
                      }
                    }}
                    className={`py-2 px-2 flex items-center justify-between gap-2 rounded-xl transition-colors ${
                      isSelected
                        ? 'bg-slate-200/60 dark:bg-white/[0.06]'
                        : 'hover:bg-slate-200/40 dark:hover:bg-white/[0.03]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelectVideoKey(rowKey);
                        onPlayEntirePlaylist(activePlaylist, idx);
                      }}
                      className="flex-1 min-w-0 flex items-center gap-3 text-left cursor-pointer"
                    >
                      <TrackArtwork
                        src={track.thumbnailUrl}
                        alt={track.title}
                        className={rRowArtworkClass}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs sm:text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {track.title}
                        </p>
                        <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
                          <span className="truncate">{track.author}</span>
                          <span aria-hidden="true">·</span>
                          <span>{formatDuration(track.durationSeconds)}</span>
                        </div>
                      </div>
                    </button>

                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectVideoKey(rowKey);
                          onReorderPlaylistTrack(activePlaylist.id, idx, idx - 1);
                        }}
                        disabled={idx === 0}
                        className={`${rIconBtnClass} text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-white/5 disabled:opacity-25 flex items-center justify-center transition-colors cursor-pointer`}
                        title="Subir pista"
                        aria-label="Subir pista"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectVideoKey(rowKey);
                          onReorderPlaylistTrack(activePlaylist.id, idx, idx + 1);
                        }}
                        disabled={idx === activePlaylist.tracks.length - 1}
                        className={`${rIconBtnClass} text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-white/5 disabled:opacity-25 flex items-center justify-center transition-colors cursor-pointer`}
                        title="Bajar pista"
                        aria-label="Bajar pista"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectVideoKey(rowKey);
                          onEnqueueTrack(track);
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
                          onRemoveTrackFromPlaylist(activePlaylist.id, track.videoId);
                        }}
                        className={`${rIconBtnClass} text-slate-500 dark:text-slate-400 hover:text-red-500 dark:hover:text-red-400 hover:bg-slate-200/70 dark:hover:bg-white/5 flex items-center justify-center transition-colors cursor-pointer`}
                        title="Eliminar de la lista"
                        aria-label="Eliminar de la lista"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
