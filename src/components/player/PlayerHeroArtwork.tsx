import React, { useRef, useState } from 'react';
import { BookmarkPlus, RotateCcw, RotateCw, UserCheck, UserPlus } from 'lucide-react';
import { Track } from '../../types';
import { TrackArtwork } from '../TrackArtwork';

interface PlayerHeroArtworkProps {
  currentTrack: Track | undefined;
  isPlaying: boolean;
  isMobileLandscape: boolean;
  isCurrentAuthorSubscribed: boolean;
  isSubscribingChannel: boolean;
  onToggleSubscribeCurrentTrack: () => void;
  onOpenAddToPlaylist: (track: Track) => void;
  onSeekBySeconds: (delta: number) => void;
}

export const PlayerHeroArtwork: React.FC<PlayerHeroArtworkProps> = ({
  currentTrack,
  isPlaying,
  isMobileLandscape,
  isCurrentAuthorSubscribed,
  isSubscribingChannel,
  onToggleSubscribeCurrentTrack,
  onOpenAddToPlaylist,
  onSeekBySeconds,
}) => {
  const lastTapRef = useRef<{ time: number; side: 'left' | 'right' } | null>(null);
  const [seekFeedbackSide, setSeekFeedbackSide] = useState<'left' | 'right' | null>(null);

  const handleCoverPointerUp = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!currentTrack) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const side: 'left' | 'right' = e.clientX - rect.left < rect.width / 2 ? 'left' : 'right';
    const now = Date.now();

    if (
      lastTapRef.current &&
      lastTapRef.current.side === side &&
      now - lastTapRef.current.time < 320
    ) {
      lastTapRef.current = null;
      onSeekBySeconds(side === 'left' ? -10 : 10);
      setSeekFeedbackSide(side);
      window.setTimeout(() => setSeekFeedbackSide(null), 550);
    } else {
      lastTapRef.current = { time: now, side };
    }
  };

  return (
    <div className="relative z-10 flex-1 min-h-0 flex flex-col items-center justify-center my-1 sm:my-2 text-center overflow-hidden">
      {/* Large Clean Cover Art (Double-tap left/right to seek ±10s) */}
      <div
        onClick={handleCoverPointerUp}
        title="Doble toque a izquierda o derecha para retroceder o avanzar 10 segundos"
        className={`relative w-full ${
          isMobileLandscape
            ? 'max-w-[240px] max-h-[26dvh]'
            : 'max-w-[440px] max-h-[34dvh] sm:max-h-[40dvh]'
        } aspect-video rounded-2xl shadow-lg dark:shadow-[0_18px_44px_rgba(0,0,0,0.65)] ring-1 ring-slate-900/10 dark:ring-white/10 overflow-hidden select-none cursor-pointer`}
      >
        <TrackArtwork
          src={currentTrack?.thumbnailUrl || ''}
          videoId={currentTrack?.videoId}
          variant="hero"
          alt={currentTrack?.title || 'Miniatura de la pista'}
          isPlaying={isPlaying}
          className="w-full h-full rounded-2xl border-0"
        />

        {seekFeedbackSide && (
          <div
            className={`pointer-events-none absolute inset-y-0 ${
              seekFeedbackSide === 'left' ? 'left-0 rounded-r-3xl' : 'right-0 rounded-l-3xl'
            } w-1/2 bg-black/55 backdrop-blur-xs flex flex-col items-center justify-center text-white text-xs font-semibold gap-1`}
          >
            {seekFeedbackSide === 'left' ? (
              <>
                <RotateCcw className="w-5 h-5" />
                <span className="font-mono-tabular">-10 s</span>
              </>
            ) : (
              <>
                <RotateCw className="w-5 h-5" />
                <span className="font-mono-tabular">+10 s</span>
              </>
            )}
          </div>
        )}
      </div>

      {/* Track Title (18-20px), Channel (14px), and Unified Save + Subscribe Row */}
      <div className="mt-3 sm:mt-4 w-full max-w-lg px-1 flex flex-col items-center">
        <h1 className="text-[18px] sm:text-[20px] font-semibold text-slate-900 dark:text-white line-clamp-2 leading-snug">
          {currentTrack ? currentTrack.title : 'Pega un enlace de YouTube'}
        </h1>

        <p className="mt-1 text-[14px] text-slate-600 dark:text-slate-400 truncate max-w-full">
          {currentTrack ? currentTrack.author : 'Sin pista activa'}
          {currentTrack?.isLocalVgm && currentTrack.vgmMetadata?.systemName
            ? ` · ${currentTrack.vgmMetadata.systemName}`
            : ''}
        </p>

        {/* Compact Row Below Title: Save to Playlist & Follow Channel */}
        {currentTrack && (
          <div className="mt-2.5 flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => onOpenAddToPlaylist(currentTrack)}
              className="min-h-[44px] px-3.5 rounded-xl bg-slate-100 dark:bg-white/[0.06] hover:bg-slate-200/80 dark:hover:bg-white/[0.1] border border-slate-200/80 dark:border-white/10 text-xs sm:text-[13px] font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Añadir pista a una lista"
            >
              <BookmarkPlus className="w-4 h-4 text-slate-600 dark:text-slate-300 shrink-0" />
              <span>Guardar</span>
            </button>

            {!currentTrack.isLocalVgm && (
              <button
                type="button"
                onClick={onToggleSubscribeCurrentTrack}
                disabled={isSubscribingChannel}
                className={`min-h-[44px] px-3.5 rounded-xl border text-xs sm:text-[13px] font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  isCurrentAuthorSubscribed
                    ? 'bg-slate-200/80 dark:bg-white/[0.1] border-slate-300 dark:border-white/20 text-slate-900 dark:text-white'
                    : 'bg-slate-100 dark:bg-white/[0.06] hover:bg-slate-200/80 dark:hover:bg-white/[0.1] border-slate-200/80 dark:border-white/10 text-slate-700 dark:text-slate-200'
                }`}
                title={
                  isCurrentAuthorSubscribed
                    ? 'Ver episodios del canal seguido'
                    : 'Seguir este canal'
                }
              >
                {isCurrentAuthorSubscribed ? (
                  <>
                    <UserCheck className="w-4 h-4 text-amber-500 shrink-0" />
                    <span>Siguiendo</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4 text-slate-600 dark:text-slate-300 shrink-0" />
                    <span>Seguir canal</span>
                  </>
                )}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
