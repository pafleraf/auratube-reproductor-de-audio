import React, { useState } from 'react';
import { ArrowDown, ArrowUp, ListMusic, Play, Plus, Trash2 } from 'lucide-react';
import { Playlist, Track } from '../types';
import { ButtonScale } from '../domain/storageKeys';
import { formatDuration } from '../utils/youtube';
import { TrackArtwork } from './TrackArtwork';

interface PlaylistsPanelProps {
  playlists: Playlist[];
  activePlaylist: Playlist | null;
  currentTrack: Track | undefined;
  selectedVideoKey: string | null;
  isMobileLandscape: boolean;
  rightBtnScale: ButtonScale;
  rActionBtnClass: string;
  rIconBtnClass: string;
  rRowArtworkClass: string;
  tabTransitionClass: string;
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
  isMobileLandscape,
  rightBtnScale,
  rActionBtnClass,
  rIconBtnClass,
  rRowArtworkClass,
  tabTransitionClass,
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
    <div
      key="tab-panel-playlists"
      className={`flex-1 min-h-0 flex flex-col overflow-hidden ${tabTransitionClass}`}
    >
      <div
        className={`${
          isMobileLandscape ? 'p-2 space-y-1.5' : 'p-3 sm:p-4 space-y-2.5'
        } border-b border-slate-200 dark:border-white/[0.06] shrink-0`}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const trimmed = newPlaylistTitle.trim();
            if (!trimmed) return;
            onCreatePlaylist(trimmed);
            setNewPlaylistTitle('');
          }}
          className="flex items-center gap-1.5"
        >
          <input
            type="text"
            value={newPlaylistTitle}
            onChange={(e) => setNewPlaylistTitle(e.target.value)}
            placeholder="Nueva lista de reproducción..."
            className={`flex-1 ${
              rightBtnScale === 'sm' ? 'min-h-[30px] text-xs' : 'min-h-[36px] text-xs sm:text-sm'
            } px-3 rounded-xl bg-slate-50 dark:bg-[#090A0F] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-amber-500`}
          />
          <button
            type="submit"
            disabled={!newPlaylistTitle.trim()}
            className={`${rActionBtnClass} bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold flex items-center gap-1 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Crear</span>
          </button>
        </form>

        {playlists.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto custom-scroll pb-0.5">
            {playlists.map((pl) => {
              const isSelected = activePlaylist?.id === pl.id;
              return (
                <button
                  key={pl.id}
                  onClick={() => onSelectPlaylist(pl.id)}
                  className={`${rActionBtnClass} font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'bg-slate-50 dark:bg-[#090A0F] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <span>{pl.name}</span>
                  <span className="font-mono-tabular opacity-75">({pl.tracks.length})</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto custom-scroll p-2.5 sm:p-4">
        {!activePlaylist ? (
          <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 dark:text-slate-400 p-4">
            <ListMusic className="w-8 h-8 text-slate-400 dark:text-slate-600 mb-2" />
            <p className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300">
              No tienes listas creadas
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-white/[0.06]">
              <div className="min-w-0">
                <h3 className="text-xs sm:text-sm font-semibold font-display text-slate-900 dark:text-white truncate">
                  {activePlaylist.name}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-tabular">
                  {activePlaylist.tracks.length}{' '}
                  {activePlaylist.tracks.length === 1 ? 'pista' : 'pistas'}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {currentTrack && (
                  <button
                    onClick={() => onAddTrackToPlaylist(activePlaylist.id, currentTrack)}
                    className={`${rActionBtnClass} bg-slate-50 dark:bg-[#090A0F] border border-slate-200 dark:border-white/10 hover:border-amber-500/40 font-medium text-slate-700 dark:text-slate-200 flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer`}
                    title="Añadir la pista que está sonando a esta lista"
                  >
                    <Plus className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                    <span>+ Actual</span>
                  </button>
                )}
                <button
                  onClick={() => onPlayEntirePlaylist(activePlaylist, 0)}
                  disabled={activePlaylist.tracks.length === 0}
                  className={`${rActionBtnClass} bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-semibold flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer`}
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Reproducir</span>
                </button>
                <button
                  onClick={() => onDeletePlaylist(activePlaylist.id)}
                  className={`${rIconBtnClass} bg-slate-50 dark:bg-[#090A0F] border border-slate-200 dark:border-white/10 hover:border-red-500/40 text-slate-500 dark:text-slate-400 hover:text-red-500 dark:hover:text-red-400 flex items-center justify-center transition-colors cursor-pointer`}
                  title="Eliminar lista"
                  aria-label="Eliminar lista"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {activePlaylist.tracks.length === 0 ? (
              <div className="py-6 text-center text-slate-500 dark:text-slate-400">
                <p className="text-xs">
                  Lista vacía. Pulsa &ldquo;+ Actual&rdquo; para guardar la pista en reproducción.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-white/[0.05]">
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
                      className={`${
                        rightBtnScale === 'sm' ? 'py-1.5 px-1.5' : 'py-2 px-2'
                      } flex items-center justify-between gap-2 rounded-xl transition-colors ${
                        isSelected
                          ? 'bg-slate-100 dark:bg-white/[0.06] border border-amber-500/40 dark:border-amber-500/30'
                          : 'hover:bg-slate-100/80 dark:hover:bg-white/[0.03] border border-transparent'
                      }`}
                    >
                      <button
                        onClick={() => {
                          onSelectVideoKey(rowKey);
                          onPlayEntirePlaylist(activePlaylist, idx);
                        }}
                        className="flex-1 min-w-0 flex items-center gap-2.5 text-left cursor-pointer"
                      >
                        <TrackArtwork
                          src={track.thumbnailUrl}
                          alt={track.title}
                          className={rRowArtworkClass}
                        />
                        <div className="min-w-0 flex-1">
                          <p
                            className={`${
                              rightBtnScale === 'sm' ? 'text-xs' : 'text-xs sm:text-sm'
                            } font-medium text-slate-900 dark:text-slate-100 truncate`}
                          >
                            {track.title}
                          </p>
                          <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 font-mono-tabular">
                            <span className="font-sans truncate">{track.author}</span>
                            {track.isLocalVgm && track.vgmMetadata?.chips[0] && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-amber-600 dark:text-amber-400 truncate">
                                  {track.vgmMetadata.chips[0]}
                                </span>
                              </>
                            )}
                            <span aria-hidden="true">·</span>
                            <span>{formatDuration(track.durationSeconds)}</span>
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectVideoKey(rowKey);
                            onReorderPlaylistTrack(activePlaylist.id, idx, idx - 1);
                          }}
                          disabled={idx === 0}
                          className={`${rIconBtnClass} text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-white/5 disabled:opacity-25 flex items-center justify-center transition-colors cursor-pointer`}
                          title="Subir vídeo en la lista"
                          aria-label="Subir vídeo en la lista"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectVideoKey(rowKey);
                            onReorderPlaylistTrack(activePlaylist.id, idx, idx + 1);
                          }}
                          disabled={idx === activePlaylist.tracks.length - 1}
                          className={`${rIconBtnClass} text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-white/5 disabled:opacity-25 flex items-center justify-center transition-colors cursor-pointer`}
                          title="Bajar vídeo en la lista"
                          aria-label="Bajar vídeo en la lista"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectVideoKey(rowKey);
                            onEnqueueTrack(track);
                          }}
                          className={`${rIconBtnClass} text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-white/5 flex items-center justify-center transition-colors cursor-pointer`}
                          title="Añadir a la cola"
                          aria-label="Añadir a la cola"
                        >
                          <Plus className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onRemoveTrackFromPlaylist(activePlaylist.id, track.videoId);
                          }}
                          className={`${rIconBtnClass} text-slate-500 dark:text-slate-400 hover:text-red-500 dark:hover:text-red-400 hover:bg-slate-200/70 dark:hover:bg-white/5 flex items-center justify-center transition-colors cursor-pointer`}
                          title="Eliminar de la lista"
                          aria-label="Eliminar de la lista"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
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
    </div>
  );
};
