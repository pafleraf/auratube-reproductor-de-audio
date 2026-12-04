import React, { useCallback, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookmarkPlus,
  GripVertical,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { Track } from '../types';
import { formatDuration } from '../utils/youtube';
import { TrackArtwork } from './TrackArtwork';

interface QueuePanelProps {
  queue: Track[];
  filteredQueue: Array<{ track: Track; realIdx: number }>;
  currentIndex: number;
  isPlaying: boolean;
  savedPositions: Record<string, number>;
  queueSearch: string;
  selectedVideoKey: string | null;
  newlyQueuedVideoId: string | null;
  queueListRef: React.RefObject<HTMLDivElement | null>;
  isMobileLandscape: boolean;
  rIconBtnClass: string;
  rRowArtworkClass: string;
  tabTransitionClass: string;
  onChangeQueueSearch: (q: string) => void;
  onSelectVideoKey: (key: string) => void;
  onPlayTrackAtIndex: (idx: number) => void;
  onReorderQueueTrack: (fromIdx: number, toIdx: number) => void;
  onRemoveQueueTrack: (idx: number) => void;
  onOpenAddToPlaylist: (track: Track) => void;
  onDropVgmFiles: (files: FileList) => void;
}

export const QueuePanel: React.FC<QueuePanelProps> = ({
  queue,
  filteredQueue,
  currentIndex,
  isPlaying,
  savedPositions,
  queueSearch,
  selectedVideoKey,
  queueListRef,
  rIconBtnClass,
  rRowArtworkClass,
  tabTransitionClass,
  onChangeQueueSearch,
  onSelectVideoKey,
  onPlayTrackAtIndex,
  onReorderQueueTrack,
  onRemoveQueueTrack,
  onOpenAddToPlaylist,
  onDropVgmFiles,
}) => {
  const [isQueueFileDropActive, setIsQueueFileDropActive] = useState(false);
  const [draggingQueueIdx, setDraggingQueueIdx] = useState<number | null>(null);
  const [dragOverQueueIdx, setDragOverQueueIdx] = useState<number | null>(null);
  const activeDragIdxRef = useRef<number | null>(null);

  const handleStartQueueDrag = useCallback(
    (startIndex: number) => {
      activeDragIdxRef.current = startIndex;
      setDraggingQueueIdx(startIndex);
      setDragOverQueueIdx(startIndex);

      const resolveTargetIndexFromY = (clientY: number) => {
        const container = queueListRef.current;
        if (!container) return;

        const containerRect = container.getBoundingClientRect();
        const edgeThreshold = 36;
        if (clientY < containerRect.top + edgeThreshold) {
          container.scrollTop -= 8;
        } else if (clientY > containerRect.bottom - edgeThreshold) {
          container.scrollTop += 8;
        }

        const rows = container.querySelectorAll<HTMLElement>('[data-queue-idx]');
        let targetIdx: number | null = null;

        rows.forEach((row) => {
          const rect = row.getBoundingClientRect();
          const midY = rect.top + rect.height / 2;
          const idxAttr = row.getAttribute('data-queue-idx');
          if (idxAttr === null) return;
          const parsedIdx = parseInt(idxAttr, 10);
          if (!Number.isFinite(parsedIdx)) return;

          if (clientY >= rect.top && clientY <= rect.bottom) {
            targetIdx = parsedIdx;
          } else if (
            activeDragIdxRef.current !== null &&
            parsedIdx < activeDragIdxRef.current &&
            clientY < midY &&
            targetIdx === null
          ) {
            targetIdx = parsedIdx;
          } else if (
            activeDragIdxRef.current !== null &&
            parsedIdx > activeDragIdxRef.current &&
            clientY > midY
          ) {
            targetIdx = parsedIdx;
          }
        });

        if (
          targetIdx !== null &&
          activeDragIdxRef.current !== null &&
          targetIdx !== activeDragIdxRef.current
        ) {
          const fromIdx = activeDragIdxRef.current;
          activeDragIdxRef.current = targetIdx;
          setDraggingQueueIdx(targetIdx);
          setDragOverQueueIdx(targetIdx);
          onReorderQueueTrack(fromIdx, targetIdx);
        }
      };

      const handleTouchMove = (e: TouchEvent) => {
        if (activeDragIdxRef.current === null) return;
        if (e.cancelable) e.preventDefault();
        const touch = e.touches[0];
        if (touch) {
          resolveTargetIndexFromY(touch.clientY);
        }
      };

      const handleMouseMove = (e: MouseEvent) => {
        if (activeDragIdxRef.current === null) return;
        resolveTargetIndexFromY(e.clientY);
      };

      const handleEnd = () => {
        activeDragIdxRef.current = null;
        setDraggingQueueIdx(null);
        setDragOverQueueIdx(null);
        window.removeEventListener('touchmove', handleTouchMove);
        window.removeEventListener('touchend', handleEnd);
        window.removeEventListener('touchcancel', handleEnd);
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleEnd);
      };

      window.addEventListener('touchmove', handleTouchMove, { passive: false });
      window.addEventListener('touchend', handleEnd);
      window.addEventListener('touchcancel', handleEnd);
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleEnd);
    },
    [queueListRef, onReorderQueueTrack]
  );

  return (
    <div
      key="tab-panel-queue"
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes('Files')) {
          e.preventDefault();
          e.dataTransfer.dropEffect = 'copy';
          if (!isQueueFileDropActive) setIsQueueFileDropActive(true);
        }
      }}
      onDragLeave={(e) => {
        if (e.currentTarget.contains(e.relatedTarget as Node)) return;
        setIsQueueFileDropActive(false);
      }}
      onDrop={(e) => {
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
          e.preventDefault();
          setIsQueueFileDropActive(false);
          onDropVgmFiles(e.dataTransfer.files);
        }
      }}
      className={`relative flex-1 min-h-0 flex flex-col overflow-hidden ${tabTransitionClass}`}
    >
      {/* Drag & Drop Overlay for Local .vgm / .vgz Files */}
      {isQueueFileDropActive && (
        <div className="pointer-events-none absolute inset-3 z-30 rounded-2xl bg-slate-900/10 dark:bg-white/10 border-2 border-dashed border-slate-400 dark:border-white/30 backdrop-blur-xs flex flex-col items-center justify-center gap-2 text-center p-4">
          <Upload className="w-7 h-7 text-slate-700 dark:text-slate-200" />
          <p className="text-sm font-semibold text-slate-900 dark:text-white">
            Suelta tus archivos .vgm aquí para añadirlos a la cola
          </p>
        </div>
      )}

      {/* Queue Search Bar */}
      <div className="p-3 sm:p-4 border-b border-slate-200 dark:border-white/[0.06] shrink-0">
        <div className="relative flex items-center">
          <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 pointer-events-none" />
          <input
            type="text"
            value={queueSearch}
            onChange={(e) => onChangeQueueSearch(e.target.value)}
            placeholder="Filtrar cola por título o canal..."
            aria-label="Filtrar cola por título o canal"
            className={`w-full min-h-[44px] text-xs sm:text-sm pl-9 ${
              queueSearch ? 'pr-20' : 'pr-3'
            } rounded-xl bg-slate-50 dark:bg-[#090A0F] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-slate-400 dark:focus:border-white/30 transition-colors`}
          />
          {queueSearch && (
            <div className="absolute right-2 flex items-center gap-1">
              <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400 px-1">
                {filteredQueue.length}/{queue.length}
              </span>
              <button
                type="button"
                onClick={() => onChangeQueueSearch('')}
                className="w-8 h-8 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-white/10 flex items-center justify-center transition-colors cursor-pointer"
                title="Limpiar búsqueda"
                aria-label="Limpiar búsqueda"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      <div
        ref={queueListRef}
        className="flex-1 min-h-0 overflow-y-auto custom-scroll p-3 sm:p-4 space-y-1"
      >
        {filteredQueue.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 dark:text-slate-400 p-4">
            <Search className="w-7 h-7 text-slate-400 dark:text-slate-600 mb-2" />
            <p className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300">
              No se encontraron pistas
            </p>
          </div>
        ) : (
          filteredQueue.map(({ track, realIdx }, visibleIdx) => {
            const isCurrent = realIdx === currentIndex;
            const rowKey = `queue-${track.videoId}-${realIdx}`;
            const isSelected = selectedVideoKey === rowKey;
            const isDraggingThis = draggingQueueIdx === realIdx;
            const isDragOverThis =
              dragOverQueueIdx === realIdx &&
              draggingQueueIdx !== null &&
              draggingQueueIdx !== realIdx;
            const savedPos = savedPositions[track.videoId] || 0;

            const prevTargetRealIdx =
              visibleIdx > 0 ? filteredQueue[visibleIdx - 1].realIdx : realIdx - 1;
            const nextTargetRealIdx =
              visibleIdx < filteredQueue.length - 1
                ? filteredQueue[visibleIdx + 1].realIdx
                : realIdx + 1;

            return (
              <div
                key={rowKey}
                data-queue-idx={realIdx}
                draggable
                onClick={() => onSelectVideoKey(rowKey)}
                onDragStart={(e) => {
                  activeDragIdxRef.current = realIdx;
                  setDraggingQueueIdx(realIdx);
                  setDragOverQueueIdx(realIdx);
                  e.dataTransfer.effectAllowed = 'move';
                  e.dataTransfer.setData('text/plain', String(realIdx));
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'move';
                  if (dragOverQueueIdx !== realIdx) {
                    setDragOverQueueIdx(realIdx);
                  }
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const fromIdx =
                    activeDragIdxRef.current ??
                    parseInt(e.dataTransfer.getData('text/plain'), 10);
                  if (Number.isFinite(fromIdx) && fromIdx !== realIdx) {
                    onReorderQueueTrack(fromIdx, realIdx);
                  }
                  activeDragIdxRef.current = null;
                  setDraggingQueueIdx(null);
                  setDragOverQueueIdx(null);
                }}
                onDragEnd={() => {
                  activeDragIdxRef.current = null;
                  setDraggingQueueIdx(null);
                  setDragOverQueueIdx(null);
                }}
                className={`py-2 px-2.5 rounded-xl flex items-center justify-between gap-2 transition-colors select-none ${
                  isDraggingThis
                    ? 'bg-slate-200 dark:bg-white/15 shadow-lg z-20 relative'
                    : isDragOverThis
                    ? 'bg-slate-100 dark:bg-white/[0.08]'
                    : isCurrent
                    ? 'bg-amber-500/12 dark:bg-amber-500/10 border border-amber-500/35'
                    : isSelected
                    ? 'bg-slate-100 dark:bg-white/[0.06] border border-transparent'
                    : 'hover:bg-slate-100/80 dark:hover:bg-white/[0.03] border border-transparent'
                }`}
              >
                {/* Tactile 44px Drag Handle */}
                <div
                  role="button"
                  tabIndex={0}
                  aria-label={`Arrastrar para reordenar ${track.title}`}
                  title="Arrastra para cambiar el orden en la cola"
                  onTouchStart={(e) => {
                    e.stopPropagation();
                    onSelectVideoKey(rowKey);
                    handleStartQueueDrag(realIdx);
                  }}
                  onMouseDown={(e) => {
                    if (e.button !== 0) return;
                    e.stopPropagation();
                    onSelectVideoKey(rowKey);
                    handleStartQueueDrag(realIdx);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowUp' && prevTargetRealIdx >= 0) {
                      e.preventDefault();
                      onReorderQueueTrack(realIdx, prevTargetRealIdx);
                    } else if (e.key === 'ArrowDown' && nextTargetRealIdx < queue.length) {
                      e.preventDefault();
                      onReorderQueueTrack(realIdx, nextTargetRealIdx);
                    }
                  }}
                  className={`${rIconBtnClass} touch-none cursor-grab active:cursor-grabbing text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 flex items-center justify-center shrink-0 transition-colors`}
                >
                  <GripVertical className="w-4 h-4" />
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onSelectVideoKey(rowKey);
                    onPlayTrackAtIndex(realIdx);
                  }}
                  className="flex-1 min-w-0 flex items-center gap-3 text-left cursor-pointer"
                >
                  <TrackArtwork
                    src={track.thumbnailUrl}
                    alt={track.title}
                    isPlaying={isCurrent && isPlaying}
                    className={rRowArtworkClass}
                  />
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-xs sm:text-sm font-medium truncate ${
                        isCurrent
                          ? 'text-amber-500 font-semibold'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {track.title}
                    </p>
                    <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 truncate font-mono-tabular">
                      <span className="truncate">{track.author}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatDuration(track.durationSeconds)}</span>
                      {savedPos > 5 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{formatDuration(savedPos)}</span>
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
                      onReorderQueueTrack(realIdx, prevTargetRealIdx);
                    }}
                    disabled={visibleIdx === 0 || prevTargetRealIdx < 0}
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
                      onReorderQueueTrack(realIdx, nextTargetRealIdx);
                    }}
                    disabled={
                      visibleIdx === filteredQueue.length - 1 || nextTargetRealIdx >= queue.length
                    }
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
                      onOpenAddToPlaylist(track);
                    }}
                    className={`${rIconBtnClass} text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-white/5 flex items-center justify-center transition-colors cursor-pointer`}
                    title="Añadir a lista"
                    aria-label="Añadir a lista"
                  >
                    <BookmarkPlus className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveQueueTrack(realIdx);
                    }}
                    className={`${rIconBtnClass} text-slate-500 dark:text-slate-400 hover:text-red-500 dark:hover:text-red-400 hover:bg-slate-200/70 dark:hover:bg-white/5 flex items-center justify-center transition-colors cursor-pointer`}
                    title="Eliminar de la cola"
                    aria-label="Eliminar de la cola"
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
