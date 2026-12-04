import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, BookmarkPlus, History, Plus, Search, Trash2 } from 'lucide-react';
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
  onReorderHistoryByIds: (sourceId: string, targetId: string) => void;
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
  onReorderHistoryByIds,
  onEnqueueTrack,
  onOpenAddToPlaylist,
  onDeleteHistoryItem,
  onClearHistory,
}) => {
  const [historySearch, setHistorySearch] = useState('');

  const filteredHistory = useMemo(
    () => filterHistoryItems(history, historySearch),
    [history, historySearch]
  );

  const handleReorderFiltered = (fromIndex: number, toIndex: number) => {
    if (
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= filteredHistory.length ||
      toIndex >= filteredHistory.length ||
      fromIndex === toIndex
    ) {
      return;
    }
    const source = filteredHistory[fromIndex];
    const target = filteredHistory[toIndex];
    if (source && target) {
      onReorderHistoryByIds(source.id, target.id);
    }
  };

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
          filteredHistory.map((item, idx) => {
            const resumeSec = savedPositions[item.track.videoId] ?? item.lastPosition ?? 0;
            const rowKey = `hist-${item.id}`;
            const isSelected = selectedVideoKey === rowKey;
            return (
              <div
                key={item.id}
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
                    handleReorderFiltered(fromIdx, idx);
                  }
                }}
                className={`py-2 px-2 flex items-center justify-between gap-2 rounded-xl transition-colors ${
                  isSelected
                    ? 'bg-slate-100 dark:bg-white/[0.06]'
                    : 'hover:bg-slate-100/80 dark:hover:bg-white/[0.03]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    onSelectVideoKey(rowKey);
                    onPlayHistoryTrack(item.track, resumeSec);
                  }}
                  className="flex-1 min-w-0 flex items-center gap-3 text-left cursor-pointer"
                >
                  <TrackArtwork
                    src={item.track.thumbnailUrl}
                    alt={item.track.title}
                    className={rRowArtworkClass}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {item.track.title}
                    </p>
                    <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 font-mono-tabular truncate">
                      <span className="truncate">{item.track.author}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatRelativeTime(item.playedAt)}</span>
                      {resumeSec > 5 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>En {formatDuration(resumeSec)}</span>
                        </>
                      )}
                    </div>
                  </div>
                </button>

                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectVideoKey(rowKey);
                      handleReorderFiltered(idx, idx - 1);
                    }}
                    disabled={idx === 0}
                    className={`${rIconBtnClass} text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-white/5 disabled:opacity-25 flex items-center justify-center transition-colors cursor-pointer`}
                    title="Subir en el historial"
                    aria-label="Subir en el historial"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectVideoKey(rowKey);
                      handleReorderFiltered(idx, idx + 1);
                    }}
                    disabled={idx === filteredHistory.length - 1}
                    className={`${rIconBtnClass} text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-white/5 disabled:opacity-25 flex items-center justify-center transition-colors cursor-pointer`}
                    title="Bajar en el historial"
                    aria-label="Bajar en el historial"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectVideoKey(rowKey);
                      onEnqueueTrack(item.track);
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
                      onOpenAddToPlaylist(item.track);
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
                      onDeleteHistoryItem(item.id);
                    }}
                    className={`${rIconBtnClass} text-slate-500 dark:text-slate-400 hover:text-red-500 dark:hover:text-red-400 hover:bg-slate-200/70 dark:hover:bg-white/5 flex items-center justify-center transition-colors cursor-pointer`}
                    title="Eliminar del historial"
                    aria-label="Eliminar del historial"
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
