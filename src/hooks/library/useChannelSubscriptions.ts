import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChannelEpisode, SubscribedChannel, Track } from '../../types';
import {
  INITIAL_SUBSCRIBED_CHANNELS,
  resolveYouTubeChannelFeed,
} from '../../utils/youtube';
import { STORAGE_KEYS } from '../../domain/storageKeys';
import {
  countNewEpisodes,
  getDisplayedChannelEpisodes,
  isEpisodeUnseen,
  markChannelEpisodesSeen,
} from '../../domain/library';
import { usePersistedState } from '../usePersistedState';

interface UseChannelSubscriptionsOptions {
  currentTrack: Track | undefined;
  notify: (text: string, type?: 'info' | 'error') => void;
}

export function useChannelSubscriptions({
  currentTrack,
  notify,
}: UseChannelSubscriptionsOptions) {
  const [lastConnectionAt, setLastConnectionAt] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.LAST_CONNECTION);
      const parsed = saved ? parseInt(saved, 10) : 0;
      if (parsed > 0) return parsed;
    } catch {
      // fallback
    }
    return Date.now() - 12 * 3600 * 1000;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.LAST_CONNECTION, String(Date.now()));
    } catch {
      // ignore
    }
  }, []);

  const [subscriptions, setSubscriptions] = usePersistedState<SubscribedChannel[]>(
    STORAGE_KEYS.SUBSCRIPTIONS,
    INITIAL_SUBSCRIBED_CHANNELS,
    {
      deserialize: (raw) => {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_SUBSCRIBED_CHANNELS;
      },
    }
  );

  const [seenEpisodes, setSeenEpisodes] = usePersistedState<Record<string, boolean>>(
    STORAGE_KEYS.SEEN_EPISODES,
    {
      '5qap5aO4i9A': true,
      DWcJFNfaw9c: true,
    }
  );

  const [selectedChannelFilter, setSelectedChannelFilter] = useState<string>('all');
  const [channelEpisodeOrder, setChannelEpisodeOrder] = useState<string[]>([]);
  const [isSubscribingChannel, setIsSubscribingChannel] = useState(false);
  const [isRefreshingFeed, setIsRefreshingFeed] = useState(false);

  const isEpisodeNew = useCallback(
    (ep: ChannelEpisode): boolean => isEpisodeUnseen(ep, seenEpisodes, lastConnectionAt),
    [seenEpisodes, lastConnectionAt]
  );

  const markEpisodeSeen = useCallback(
    (videoId: string) => {
      setSeenEpisodes((prev) => {
        if (prev[videoId]) return prev;
        return { ...prev, [videoId]: true };
      });
    },
    [setSeenEpisodes]
  );

  const newCountByChannel = useMemo(
    () => countNewEpisodes(subscriptions, seenEpisodes, lastConnectionAt),
    [subscriptions, seenEpisodes, lastConnectionAt]
  );

  const displayedChannelEpisodes = useMemo(
    () =>
      getDisplayedChannelEpisodes(
        subscriptions,
        selectedChannelFilter,
        channelEpisodeOrder,
        seenEpisodes,
        lastConnectionAt
      ),
    [subscriptions, selectedChannelFilter, channelEpisodeOrder, seenEpisodes, lastConnectionAt]
  );

  const isCurrentAuthorSubscribed = useMemo(() => {
    if (!currentTrack) return false;
    return subscriptions.some(
      (ch) =>
        ch.name.toLowerCase() === currentTrack.author.toLowerCase() ||
        (currentTrack.channelId && ch.channelId === currentTrack.channelId)
    );
  }, [currentTrack, subscriptions]);

  const subscribeByQuery = useCallback(
    async (queryText: string) => {
      const trimmed = queryText.trim();
      if (!trimmed) {
        notify('Escribe el nombre del canal, @handle o enlace de YouTube', 'error');
        return false;
      }

      setIsSubscribingChannel(true);
      try {
        const channelData = await resolveYouTubeChannelFeed(trimmed);
        setSubscriptions((prev) => {
          const exists = prev.some(
            (c) =>
              c.channelId === channelData.channelId ||
              c.name.toLowerCase() === channelData.name.toLowerCase()
          );
          if (exists) {
            notify(`Ya estás suscrito a ${channelData.name}`);
            return prev;
          }
          notify(
            `Suscrito a ${channelData.name} (${channelData.episodes.length} episodios sincronizados)`
          );
          return [channelData, ...prev];
        });
        setSelectedChannelFilter(channelData.channelId);
        return true;
      } catch (err) {
        notify(err instanceof Error ? err.message : 'No se pudo suscribir al canal', 'error');
        return false;
      } finally {
        setIsSubscribingChannel(false);
      }
    },
    [notify, setSubscriptions]
  );

  const toggleSubscribeCurrentTrack = useCallback(
    async (onOpenChannels: () => void) => {
      if (!currentTrack) return;
      if (isCurrentAuthorSubscribed) {
        const matched = subscriptions.find(
          (ch) =>
            ch.name.toLowerCase() === currentTrack.author.toLowerCase() ||
            (currentTrack.channelId && ch.channelId === currentTrack.channelId)
        );
        if (matched) {
          setSelectedChannelFilter(matched.channelId);
          onOpenChannels();
        }
        return;
      }
      await subscribeByQuery(currentTrack.author);
    },
    [currentTrack, isCurrentAuthorSubscribed, subscriptions, subscribeByQuery]
  );

  const unsubscribeChannel = useCallback(
    (channelId: string, name: string) => {
      setSubscriptions((prev) => prev.filter((c) => c.channelId !== channelId));
      if (selectedChannelFilter === channelId) {
        setSelectedChannelFilter('all');
      }
      notify(`Suscripción a ${name} cancelada`);
    },
    [selectedChannelFilter, setSubscriptions, notify]
  );

  const markAllEpisodesAsSeen = useCallback(() => {
    setSeenEpisodes((prev) =>
      markChannelEpisodesSeen(subscriptions, prev, selectedChannelFilter)
    );
    setLastConnectionAt(Date.now());
    notify('Todos los episodios marcados como vistos');
  }, [subscriptions, selectedChannelFilter, setSeenEpisodes, notify]);

  const refreshChannelsFeed = useCallback(async () => {
    if (subscriptions.length === 0) return;
    setIsRefreshingFeed(true);
    try {
      const refreshed = await Promise.all(
        subscriptions.map(async (ch): Promise<SubscribedChannel> => {
          try {
            const latest = await resolveYouTubeChannelFeed(ch.handle || ch.name);
            const existingIds = new Set(ch.episodes.map((e) => e.videoId));
            const mergedEpisodes = [...ch.episodes];
            for (const ep of latest.episodes) {
              if (!existingIds.has(ep.videoId)) {
                mergedEpisodes.unshift({
                  ...ep,
                  publishedAt: Date.now(),
                });
              }
            }
            return {
              ...ch,
              lastCheckedAt: Date.now(),
              episodes: mergedEpisodes,
            };
          } catch {
            return ch;
          }
        })
      );
      setSubscriptions(refreshed);
      notify('Feed de canales actualizado con éxito');
    } finally {
      setIsRefreshingFeed(false);
    }
  }, [subscriptions, setSubscriptions, notify]);

  const reorderChannelEpisode = useCallback(
    (fromIndex: number, toIndex: number) => {
      if (
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= displayedChannelEpisodes.length ||
        toIndex >= displayedChannelEpisodes.length ||
        fromIndex === toIndex
      ) {
        return;
      }
      const currentOrder = displayedChannelEpisodes.map((ep) => ep.videoId);
      const [moved] = currentOrder.splice(fromIndex, 1);
      currentOrder.splice(toIndex, 0, moved);
      setChannelEpisodeOrder(currentOrder);
    },
    [displayedChannelEpisodes]
  );

  const deleteChannelEpisode = useCallback(
    (channelId: string, videoId: string) => {
      setSubscriptions((prev) =>
        prev.map((ch) =>
          ch.channelId === channelId
            ? { ...ch, episodes: ch.episodes.filter((ep) => ep.videoId !== videoId) }
            : ch
        )
      );
      setChannelEpisodeOrder((prev) => prev.filter((id) => id !== videoId));
      notify('Vídeo eliminado del canal');
    },
    [setSubscriptions, notify]
  );

  return {
    subscriptions,
    setSubscriptions,
    selectedChannelFilter,
    setSelectedChannelFilter,
    isSubscribingChannel,
    isRefreshingFeed,
    isEpisodeNew,
    markEpisodeSeen,
    newCountByChannel,
    displayedChannelEpisodes,
    isCurrentAuthorSubscribed,
    subscribeByQuery,
    toggleSubscribeCurrentTrack,
    unsubscribeChannel,
    markAllEpisodesAsSeen,
    refreshChannelsFeed,
    reorderChannelEpisode,
    deleteChannelEpisode,
  };
}
