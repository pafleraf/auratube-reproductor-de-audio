import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BookmarkPlus, History, MoreVertical, Plus, Search, Trash2 } from 'lucide-react';
import { HistoryItem, Track } from '../types';
import { filterHistoryItems } from '../domain/library';
import { formatDuration, formatRelativeTime } from '../utils/youtube';
import { ListeningHistoryChart } from './ListeningHistoryChart';
import { TrackArtwork } from './TrackArtwork';

interface HistoryPanelProps {
  history: HistoryItem[];
  savedPositions: Record<string, number>;
  dailyListeningSeconds: Record<string, number>;
  selectedVideoKey: string | null;
  rActionBtnClass: string;
  rIconBtnClass: string;
  rRowArtworkClass: string;
  onSelectVideoKey: (key: string) => void;
  onPlayHistoryTrack: (track: Track, resumeSec: number) => void;
  onEnqueueTrack: (track: Track) => void;
  onOpenAddToPlaylist: (track: Track) => void;
  onDeleteHistoryItem: (itemId: string) => void;
  onClearHistory: () => void;
}

export const HistoryPanel: React.FC<HistoryPanelProps> = ({
  history,
  savedPositions,
  dailyListeningSeconds,
  selectedVideoKey,
  rActionBtnClass,
  rIconBtnClass,
  rRowArtworkClass,
  onSelectVideoKey,
  onPlayHistoryTrack,
  onEnqueueTrack,
  onOpenAddToPlaylist,
  onDeleteHistoryItem,
  onClearHistory,
}) => {
  const [historySearch, setHistorySearch] = useState('');
  const [openMenuRowKey, setOpenMenuRowKey] = useState<string | null>(null);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);

  const filteredHistory = useMemo(
    () => filterHistoryItems(history, historySearch),
    [history, historySearch]
  );

  useEffect(() => {
    if (!openMenuRowKey) return;

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      if (
        menuContainerRef.current &&
        e.target instanceof Node &&
        !menuContainerRef.current.contains(e.target)
      ) {
        setOpenMenuRowKey(null);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenuRowKey(null);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown, { passive: true });
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openMenuRowKey]);

  return (
    <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-white/[0.08]">
      {/* Section Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <History className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Historial
          </h3>
          <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
            ({history.length})
          </span>
        </div>

        {history.length > 0 && (
          <button
            type="button"
            onClick={onClearHistory}
            title="Limpiar historial"
            className={`${rActionBtnClass} bg-slate-100 dark:bg-[#090A0F] border border-slate-200 dark:border-white/10 font-medium text-slate-600 dark:text-slate-300 hover:text-red-500 dark:hover:text-red-400 flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer`}
          >
            <Trash2 className="w-4 h-4 shrink-0" />
            <span>Limpiar</span>
          </button>
        )}
      </div>

      {/* Native CSS 7-Day Listening Chart */}
      <ListeningHistoryChart
        dailyListeningSeconds={dailyListeningSeconds}
        history={history}
      />

      {/* History Filter Input */}
      <div className="relative flex items-center">
        <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 pointer-events-none" />
        <input
          type="text"
          value={historySearch}
          onChange={(e) => setHistorySearch(e.target.value)}
          placeholder="Filtrar historial por título o canal..."
          className="w-full min-h-[44px] text-xs sm:text-sm pl-9 pr-3 rounded-xl bg-slate-50 dark:bg-[#090A0F] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-slate-400 dark:focus:border-white/30"
        />
      </div>

      {/* History Items List */}
      <div className="divide-y divide-slate-100 dark:divide-white/[0.05]">
        {filteredHistory.length === 0 ? (
          <div className="py-8 flex flex-col items-center justify-center text-center text-slate-500 dark:text-slate-400">
            <History className="w-7 h-7 text-slate-400 dark:text-slate-600 mb-1.5" />
            <p className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300">
              Sin historial de escucha
            </p>
          </div>
        ) : (
          filteredHistory.map((item) => {
            const resumeSec = savedPositions[item.track.videoId] ?? item.lastPosition ?? 0;
            const rowKey = `hist-${item.id}`;
            const isSelected = selectedVideoKey === rowKey;
            const isMenuOpen = openMenuRowKey === rowKey;
            return (
              <div
                key={item.id}
                onClick={() => onSelectVideoKey(rowKey)}
                className={`relative py-2.5 px-1.5 sm:px-2 flex items-center justify-between gap-2 rounded-xl transition-colors ${
                  isSelected || isMenuOpen
                    ? 'bg-slate-100 dark:bg-white/[0.06]'
                    : 'hover:bg-slate-100/80 dark:hover:bg-white/[0.03]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenuRowKey(null);
                    onSelectVideoKey(rowKey);
                    onPlayHistoryTrack(item.track, resumeSec);
                  }}
                  className="flex-1 min-w-0 flex items-center gap-2.5 sm:gap-3 text-left cursor-pointer"
                >
                  <TrackArtwork
                    src={item.track.thumbnailUrl}
                    alt={item.track.title}
                    className={rRowArtworkClass}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] sm:text-sm font-medium text-slate-900 dark:text-slate-100 line-clamp-2 leading-snug break-words">
                      {item.track.title}
                    </p>
                    <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 font-mono-tabular min-w-0">
                      <span className="truncate">{item.track.author}</span>
                      <span aria-hidden="true" className="shrink-0">
                        ·
                      </span>
                      <span className="shrink-0">{formatRelativeTime(item.playedAt)}</span>
                      {resumeSec > 5 && (
                        <>
                          <span aria-hidden="true" className="shrink-0">
                            ·
                          </span>
                          <span className="shrink-0 text-amber-600 dark:text-amber-400 font-medium">
                            En {formatDuration(resumeSec)}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </button>

                {/* Single ⋯ menu button per history row */}
                <div
                  ref={isMenuOpen ? menuContainerRef : undefined}
                  className="relative shrink-0"
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectVideoKey(rowKey);
                      setOpenMenuRowKey((prev) => (prev === rowKey ? null : rowKey));
                    }}
                    className={`${rIconBtnClass} text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-white/5 flex items-center justify-center transition-colors cursor-pointer`}
                    title="Acciones del historial"
                    aria-label="Acciones del historial"
                    aria-expanded={isMenuOpen}
                  >
                    <MoreVertical className="w-4 h-4" />
                  </button>

                  {isMenuOpen && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="absolute right-0 top-full mt-1 z-30 w-48 py-1.5 rounded-xl bg-white dark:bg-[#161924] border border-slate-200 dark:border-white/10 shadow-lg divide-y divide-slate-100 dark:divide-white/[0.06]"
                    >
                      <div className="py-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuRowKey(null);
                            onEnqueueTrack(item.track);
                          }}
                          className="w-full min-h-[42px] px-3.5 text-left text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] flex items-center gap-2.5 transition-colors cursor-pointer"
                        >
                          <Plus className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                          <span>Añadir a la cola</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuRowKey(null);
                            onOpenAddToPlaylist(item.track);
                          }}
                          className="w-full min-h-[42px] px-3.5 text-left text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] flex items-center gap-2.5 transition-colors cursor-pointer"
                        >
                          <BookmarkPlus className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                          <span>Guardar en lista</span>
                        </button>
                      </div>
                      <div className="py-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuRowKey(null);
                            onDeleteHistoryItem(item.id);
                          }}
                          className="w-full min-h-[42px] px-3.5 text-left text-xs sm:text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 flex items-center gap-2.5 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4 shrink-0" />
                          <span>Eliminar del historial</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
