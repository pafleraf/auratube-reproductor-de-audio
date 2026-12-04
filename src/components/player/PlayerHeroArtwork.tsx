import React from 'react';
import { ExternalLink, UserCheck, UserPlus } from 'lucide-react';
import { Track } from '../../types';
import { formatDuration } from '../../utils/youtube';
import { TrackArtwork } from '../TrackArtwork';

interface PlayerHeroArtworkProps {
  currentTrack: Track | undefined;
  isPlaying: boolean;
  effectiveDuration: number;
  isMobileLandscape: boolean;
  isCurrentAuthorSubscribed: boolean;
  isSubscribingChannel: boolean;
  onToggleSubscribeCurrentTrack: () => void;
}

export const PlayerHeroArtwork: React.FC<PlayerHeroArtworkProps> = ({
  currentTrack,
  isPlaying,
  effectiveDuration,
  isMobileLandscape,
  isCurrentAuthorSubscribed,
  isSubscribingChannel,
  onToggleSubscribeCurrentTrack,
}) => {
  if (isMobileLandscape) {
    return (
      <div className="relative z-10 flex-1 min-h-[78px] my-1.5 w-full rounded-xl overflow-hidden border border-slate-300 dark:border-white/15 shadow-lg dark:shadow-2xl group bg-slate-900 dark:bg-[#090A0F] flex flex-col justify-end">
        <TrackArtwork
          src={currentTrack?.thumbnailUrl || ''}
          videoId={currentTrack?.videoId}
          variant="hero"
          alt={currentTrack?.title || 'Miniatura del video'}
          isPlaying={isPlaying}
          className=" !absolute inset-0 w-full h-full rounded-none border-0"
        />

        {currentTrack && (
          <div className="relative z-20 flex items-center justify-between gap-1.5 px-2.5 pt-2 mb-auto">
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[#090A0F]/80 backdrop-blur-md border border-white/10 text-[10px] font-medium text-amber-300">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isPlaying ? 'bg-amber-400 animate-pulse' : 'bg-slate-400'
                }`}
              />
              {isPlaying ? 'Reproduciendo' : 'En pausa'}
            </span>

            <a
              href={currentTrack.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#090A0F]/80 backdrop-blur-md border border-white/10 text-[10px] text-slate-200 hover:text-amber-300 transition-colors"
              title="Abrir video en YouTube"
            >
              <span>YouTube</span>
              <ExternalLink className="w-2.5 h-2.5" />
            </a>
          </div>
        )}

        <div className="relative z-20 w-full px-2.5 pb-2 pt-5 bg-gradient-to-t from-[#090A0F] via-[#090A0F]/85 to-transparent flex items-end justify-between gap-2">
          <div className="min-w-0 flex-1">
            <h1 className="text-xs sm:text-sm font-bold font-display text-white truncate leading-tight drop-shadow">
              {currentTrack ? currentTrack.title : 'Pega un enlace de YouTube'}
            </h1>
            <p className="text-[11px] text-slate-300 font-medium truncate mt-0.5">
              {currentTrack ? currentTrack.author : 'Sin pista activa'}
            </p>
          </div>

          {currentTrack && !currentTrack.isLocalVgm && (
            <button
              onClick={onToggleSubscribeCurrentTrack}
              disabled={isSubscribingChannel}
              className={`min-h-[26px] px-2.5 py-0.5 rounded-lg border text-[10px] font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-md ${
                isCurrentAuthorSubscribed
                  ? 'bg-amber-500/25 border-amber-400/50 text-amber-200'
                  : 'bg-[#090A0F]/90 border-white/15 text-slate-100 hover:border-amber-500/50'
              }`}
            >
              {isCurrentAuthorSubscribed ? (
                <>
                  <UserCheck className="w-3 h-3 text-amber-400" />
                  <span>Suscrito</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-3 h-3 text-amber-400" />
                  <span>Suscribir</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="relative z-10 flex-1 min-h-0 flex flex-col items-center justify-center my-1.5 sm:my-2 text-center overflow-hidden">
      <div className="relative w-full max-w-[480px] aspect-video max-h-[32dvh] sm:max-h-[38dvh] rounded-2xl shadow-xl dark:shadow-[0_20px_50px_rgba(0,0,0,0.7)] ring-1 ring-slate-900/10 dark:ring-white/15 overflow-hidden group">
        <TrackArtwork
          src={currentTrack?.thumbnailUrl || ''}
          videoId={currentTrack?.videoId}
          variant="hero"
          alt={currentTrack?.title || 'Miniatura del video'}
          isPlaying={isPlaying}
          className="w-full h-full rounded-2xl border-0"
        />

        {currentTrack && (
          <div className="absolute top-2.5 inset-x-2.5 z-30 flex items-center justify-between gap-2 pointer-events-none">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#090A0F]/80 backdrop-blur-md border border-white/15 text-[11px] font-medium text-amber-300 shadow-lg">
              <span
                className={`w-2 h-2 rounded-full ${
                  isPlaying ? 'bg-amber-400 animate-pulse' : 'bg-slate-400'
                }`}
              />
              <span>{isPlaying ? 'En reproducción' : 'En pausa'}</span>
            </span>

            <a
              href={currentTrack.url}
              target="_blank"
              rel="noopener noreferrer"
              className="pointer-events-auto inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#090A0F]/80 hover:bg-[#090A0F] backdrop-blur-md border border-white/15 text-[11px] font-medium text-slate-200 hover:text-amber-300 transition-colors shadow-lg"
              title="Abrir video original en YouTube"
            >
              <span>YouTube</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        )}

        {currentTrack && effectiveDuration > 0 && (
          <div className="absolute bottom-2.5 right-2.5 z-30 pointer-events-none">
            <span className="px-2 py-0.5 rounded-md bg-[#090A0F]/85 backdrop-blur-md border border-white/15 text-[11px] font-mono-tabular font-semibold text-slate-100 shadow-md">
              {formatDuration(effectiveDuration)}
            </span>
          </div>
        )}
      </div>

      <div className="mt-2.5 sm:mt-3.5 w-full max-w-lg px-1">
        <h1 className="text-base sm:text-xl font-bold font-display text-slate-900 dark:text-white line-clamp-2 leading-snug">
          {currentTrack ? currentTrack.title : 'Pega un enlace de YouTube'}
        </h1>

        <div className="mt-1.5 flex items-center justify-center flex-wrap gap-2 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
          <span className="truncate max-w-[200px] sm:max-w-[260px] font-medium text-slate-700 dark:text-slate-200">
            {currentTrack ? currentTrack.author : 'Sin pista activa'}
          </span>

          {currentTrack?.isLocalVgm && currentTrack.vgmMetadata ? (
            <div className="flex items-center flex-wrap justify-center gap-1.5 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
              {currentTrack.vgmMetadata.gameTitle && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-sans text-slate-700 dark:text-slate-300">
                    {currentTrack.vgmMetadata.gameTitle}
                  </span>
                </>
              )}
              {currentTrack.vgmMetadata.systemName && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{currentTrack.vgmMetadata.systemName}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className="text-amber-600 dark:text-amber-400 font-semibold">
                {currentTrack.vgmMetadata.chips.join(' + ')}
              </span>
            </div>
          ) : (
            currentTrack && (
              <button
                onClick={onToggleSubscribeCurrentTrack}
                disabled={isSubscribingChannel}
                className={`min-h-[30px] px-2.5 py-1 rounded-lg border text-xs font-medium inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isCurrentAuthorSubscribed
                    ? 'bg-amber-500/15 border-amber-500/40 text-amber-700 dark:text-amber-300 hover:bg-amber-500/25'
                    : 'bg-slate-50 dark:bg-[#090A0F] border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:border-amber-500/50 hover:text-amber-600 dark:hover:text-amber-400'
                }`}
                title={
                  isCurrentAuthorSubscribed
                    ? 'Ver episodios del canal suscrito'
                    : 'Suscribirse a este canal para recibir nuevos episodios'
                }
              >
                {isCurrentAuthorSubscribed ? (
                  <>
                    <UserCheck className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                    <span>Suscrito</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                    <span>Suscribirse</span>
                  </>
                )}
              </button>
            )
          )}
        </div>
      </div>
    </div>
  );
};
