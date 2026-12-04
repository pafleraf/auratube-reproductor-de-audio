import { describe, it, expect } from 'vitest';
import {
  AuraTubeLibraryBackup,
  addTrackToPlaylistEntry,
  appendTracksToQueue,
  applyLibraryBackupToState,
  countNewEpisodes,
  createLibraryBackupPayload,
  createPlaylistEntry,
  filterHistoryItems,
  filterQueueTracks,
  getDisplayedChannelEpisodes,
  isEpisodeUnseen,
  markChannelEpisodesSeen,
  parseLibraryBackupJson,
  prependTracksToQueue,
  pruneDailyListeningRecord,
  recordTrackInHistory,
  removeTrackFromQueue,
  reorderHistoryItems,
  reorderPlaylistTracks,
  reorderQueue,
} from './library';
import { ChannelEpisode, HistoryItem, Playlist, SubscribedChannel, Track } from '../types';

function makeTrack(id: string, overrides: Partial<Track> = {}): Track {
  return {
    videoId: id,
    url: `https://www.youtube.com/watch?v=${id}`,
    title: `Track ${id}`,
    author: `Channel ${id}`,
    durationSeconds: 180,
    thumbnailUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    addedAt: 1000,
    ...overrides,
  };
}

describe('Library Domain — Queue transitions', () => {
  it('reorders tracks while keeping currentIndex pointing to the active Track', () => {
    const q = [makeTrack('a'), makeTrack('b'), makeTrack('c'), makeTrack('d')];

    // Move active track (index 1 -> 3)
    const movedActive = reorderQueue(q, 1, 1, 3);
    expect(movedActive.queue.map((t) => t.videoId)).toEqual(['a', 'c', 'd', 'b']);
    expect(movedActive.currentIndex).toBe(3);

    // Move track from before active to after active (index 0 -> 2, active was 1 -> becomes 0)
    const movedBeforeToAfter = reorderQueue(q, 1, 0, 2);
    expect(movedBeforeToAfter.queue.map((t) => t.videoId)).toEqual(['b', 'c', 'a', 'd']);
    expect(movedBeforeToAfter.currentIndex).toBe(0);

    // Move track from after active to before active (index 3 -> 0, active was 1 -> becomes 2)
    const movedAfterToBefore = reorderQueue(q, 1, 3, 0);
    expect(movedAfterToBefore.queue.map((t) => t.videoId)).toEqual(['d', 'a', 'b', 'c']);
    expect(movedAfterToBefore.currentIndex).toBe(2);
  });

  it('prevents removing the last track from the Queue', () => {
    const q = [makeTrack('only')];
    const res = removeTrackFromQueue(q, 0, 0);
    expect(res.queue).toHaveLength(1);
    expect(res.removedCurrent).toBe(false);
    expect(res.error).toContain('al menos una pista');
  });

  it('adjusts currentIndex accurately when removing before, at, or after currentIndex', () => {
    const q = [makeTrack('a'), makeTrack('b'), makeTrack('c')];

    const remBefore = removeTrackFromQueue(q, 2, 0);
    expect(remBefore.queue.map((t) => t.videoId)).toEqual(['b', 'c']);
    expect(remBefore.currentIndex).toBe(1);
    expect(remBefore.removedCurrent).toBe(false);

    const remCurrent = removeTrackFromQueue(q, 2, 2);
    expect(remCurrent.queue.map((t) => t.videoId)).toEqual(['a', 'b']);
    expect(remCurrent.currentIndex).toBe(1);
    expect(remCurrent.removedCurrent).toBe(true);
  });

  it('prepends and appends tracks while deduplicating by videoId', () => {
    const initial = [makeTrack('a'), makeTrack('b')];
    const prepended = prependTracksToQueue(initial, [makeTrack('b', { title: 'Updated B' }), makeTrack('c')]);
    expect(prepended.map((t) => t.videoId)).toEqual(['b', 'c', 'a']);
    expect(prepended[0].title).toBe('Updated B');

    const appended = appendTracksToQueue(initial, [makeTrack('a', { title: 'Refreshed A' }), makeTrack('d')], true);
    expect(appended.queue.map((t) => t.videoId)).toEqual(['a', 'b', 'd']);
    expect(appended.queue[0].title).toBe('Refreshed A');
    expect(appended.addedTracks.map((t) => t.videoId)).toEqual(['d']);
  });

  it('filters Queue tracks accent-insensitively on title and author', () => {
    const q = [
      makeTrack('1', { title: 'Música Clásica Nocturna', author: 'Estudio Ámbar' }),
      makeTrack('2', { title: 'Synthwave Drive', author: 'Retro FM' }),
    ];
    expect(filterQueueTracks(q, 'musica clasica').map((x) => x.realIdx)).toEqual([0]);
    expect(filterQueueTracks(q, 'ambar').map((x) => x.realIdx)).toEqual([0]);
    expect(filterQueueTracks(q, '').map((x) => x.realIdx)).toEqual([0, 1]);
  });
});

describe('Library Domain — Playlists & Listening History', () => {
  it('creates playlists, prevents duplicate tracks, and reorders tracks cleanly', () => {
    const t1 = makeTrack('1');
    const t2 = makeTrack('2');
    const { playlists: list1, created } = createPlaylistEntry([], 'Focus', 'Desc', [t1], 5000);
    expect(created.id).toBe('pl-5000');

    const dup = addTrackToPlaylistEntry(list1, created.id, t1);
    expect(dup.alreadyExists).toBe(true);
    expect(dup.playlists[0].tracks).toHaveLength(1);

    const added = addTrackToPlaylistEntry(list1, created.id, t2);
    expect(added.alreadyExists).toBe(false);
    expect(added.playlists[0].tracks.map((t) => t.videoId)).toEqual(['1', '2']);

    const reordered = reorderPlaylistTracks(added.playlists, created.id, 1, 0);
    expect(reordered[0].tracks.map((t) => t.videoId)).toEqual(['2', '1']);
  });

  it('records tracks in Listening History with deduplication, 60-item cap, filtering, and reordering', () => {
    let history: HistoryItem[] = [];
    for (let i = 0; i < 65; i++) {
      history = recordTrackInHistory(history, makeTrack(`v${i}`), i * 10, 1000 + i);
    }
    expect(history).toHaveLength(60);
    expect(history[0].track.videoId).toBe('v64');

    // Recording an existing track moves it to top with updated position
    history = recordTrackInHistory(history, makeTrack('v10'), 99.8, 9999);
    expect(history).toHaveLength(60);
    expect(history[0].track.videoId).toBe('v10');
    expect(history[0].lastPosition).toBe(99);

    const filtered = filterHistoryItems(history, 'Track v10');
    expect(filtered).toHaveLength(1);

    const firstId = history[0].id;
    const secondId = history[1].id;
    const swapped = reorderHistoryItems(history, firstId, secondId);
    expect(swapped[0].id).toBe(secondId);
    expect(swapped[1].id).toBe(firstId);
  });
});

describe('Library Domain — Channel Subscriptions & Drive Backup Sync', () => {
  const epOld: ChannelEpisode = {
    ...makeTrack('ep1'),
    channelId: 'ch1',
    channelName: 'Canal Uno',
    publishedAt: 1000,
  };
  const epNew: ChannelEpisode = {
    ...makeTrack('ep2'),
    channelId: 'ch1',
    channelName: 'Canal Uno',
    publishedAt: 5000,
  };
  const ch1: SubscribedChannel = {
    channelId: 'ch1',
    name: 'Canal Uno',
    handle: '@canaluno',
    avatarUrl: '',
    subscribedAt: 500,
    lastCheckedAt: 5000,
    episodes: [epOld, epNew],
  };

  it('counts unseen episodes, sorts unseen first, and marks episodes as seen', () => {
    const seen = { ep1: true };
    expect(isEpisodeUnseen(epOld, seen, 3000)).toBe(false);
    expect(isEpisodeUnseen(epNew, seen, 3000)).toBe(true);

    const counts = countNewEpisodes([ch1], seen, 3000);
    expect(counts.total).toBe(1);
    expect(counts.counts['ch1']).toBe(1);

    const feed = getDisplayedChannelEpisodes([ch1], 'all', [], seen, 3000);
    expect(feed.map((e) => e.videoId)).toEqual(['ep2', 'ep1']);

    const updatedSeen = markChannelEpisodesSeen([ch1], seen, 'ch1');
    expect(countNewEpisodes([ch1], updatedSeen, 3000).total).toBe(0);
  });

  it('exports, parses, merges, and replaces JSON library backups while preserving local progress precedence on merge', () => {
    const localPlaylist: Playlist = {
      id: 'pl-1',
      name: 'Focus',
      description: '',
      createdAt: 100,
      tracks: [makeTrack('local-a')],
    };
    const current = {
      playlists: [localPlaylist],
      queue: [makeTrack('local-a')],
      currentIndex: 0,
      savedPositions: { 'local-a': 120 },
      subscriptions: [ch1],
      history: [],
    };
    const backupPayload: AuraTubeLibraryBackup = createLibraryBackupPayload(
      {
        playlists: [
          {
            id: 'pl-1',
            name: 'Focus',
            description: '',
            createdAt: 100,
            tracks: [makeTrack('local-a'), makeTrack('remote-b')],
          },
        ],
        queue: [makeTrack('remote-b')],
        savedPositions: { 'local-a': 30, 'remote-b': 45 },
        subscriptions: [],
        history: [
          {
            id: 'h-remote-1',
            track: makeTrack('remote-b'),
            playedAt: 8500,
            lastPosition: 45,
          },
        ],
      },
      9000
    );

    const serialized = JSON.stringify(backupPayload, null, 2);
    const parsedBackup = parseLibraryBackupJson(serialized);
    expect(parsedBackup.app).toBe('AuraTube');
    expect(parsedBackup.exportedAt).toBe(9000);

    const merged = applyLibraryBackupToState(current, parsedBackup, 'merge');
    expect(merged.playlists[0].tracks.map((t) => t.videoId)).toEqual(['local-a', 'remote-b']);
    expect(merged.queue.map((t) => t.videoId)).toEqual(['local-a', 'remote-b']);
    // Local saved position takes precedence over older imported value
    expect(merged.savedPositions['local-a']).toBe(120);
    expect(merged.savedPositions['remote-b']).toBe(45);
    expect(merged.history.map((h) => h.track.videoId)).toEqual(['remote-b']);

    const replaced = applyLibraryBackupToState(current, parsedBackup, 'replace');
    expect(replaced.queue.map((t) => t.videoId)).toEqual(['remote-b']);
    expect(replaced.savedPositions['local-a']).toBe(30);
    expect(() => parseLibraryBackupJson('not-json')).toThrow();
  });

  it('prunes dailyListeningSeconds so it retains only the most recent 90 days', () => {
    const rawRecord: Record<string, number> = {};
    const baseDate = new Date('2026-01-01T12:00:00Z');
    for (let i = 0; i < 120; i++) {
      const d = new Date(baseDate.getTime() + i * 86400 * 1000);
      const key = d.toISOString().slice(0, 10);
      rawRecord[key] = (i + 1) * 60;
    }

    const pruned = pruneDailyListeningRecord(rawRecord, 90);
    const keys = Object.keys(pruned).sort();
    expect(keys.length).toBe(90);
    // Oldest 30 days (Jan 1..Jan 30) are discarded; newest day (day 120) is preserved
    expect(pruned['2026-01-01']).toBeUndefined();
    expect(pruned[keys[keys.length - 1]]).toBe(120 * 60);
  });
});
