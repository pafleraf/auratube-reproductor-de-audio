import { describe, expect, it } from 'vitest';
import { extractYouTubeId } from './youtubeId';

describe('extractYouTubeId', () => {
  it('accepts raw 11-character video IDs', () => {
    expect(extractYouTubeId('AodSJJ-ZvuI')).toBe('AodSJJ-ZvuI');
    expect(extractYouTubeId('  34GOO-dOZNU  ')).toBe('34GOO-dOZNU');
  });

  it('extracts IDs from youtube.com and legitimate subdomains', () => {
    expect(extractYouTubeId('https://youtube.com/watch?v=AodSJJ-ZvuI')).toBe('AodSJJ-ZvuI');
    expect(extractYouTubeId('https://www.youtube.com/watch?v=AodSJJ-ZvuI&t=42s')).toBe(
      'AodSJJ-ZvuI'
    );
    expect(extractYouTubeId('https://m.youtube.com/watch?v=34GOO-dOZNU')).toBe('34GOO-dOZNU');
    expect(extractYouTubeId('https://music.youtube.com/watch?v=q0fBw_zgcCk')).toBe('q0fBw_zgcCk');
    expect(extractYouTubeId('https://www.youtube-nocookie.com/embed/DWcJFNfaw9c')).toBe(
      'DWcJFNfaw9c'
    );
  });

  it('extracts IDs from youtu.be, shorts, live, and embed paths', () => {
    expect(extractYouTubeId('https://youtu.be/AodSJJ-ZvuI?si=123')).toBe('AodSJJ-ZvuI');
    expect(extractYouTubeId('youtube.com/shorts/34GOO-dOZNU')).toBe('34GOO-dOZNU');
    expect(extractYouTubeId('https://www.youtube.com/live/q0fBw_zgcCk')).toBe('q0fBw_zgcCk');
  });

  it('rejects lookalike or non-YouTube domains containing youtube.com as a substring', () => {
    expect(extractYouTubeId('https://notyoutube.com.example/watch?v=AodSJJ-ZvuI')).toBeNull();
    expect(extractYouTubeId('https://fakeyoutube.com/watch?v=AodSJJ-ZvuI')).toBeNull();
    expect(extractYouTubeId('https://youtube.com.evil.org/watch?v=AodSJJ-ZvuI')).toBeNull();
    expect(extractYouTubeId('https://notyoutu.be/AodSJJ-ZvuI')).toBeNull();
  });
});
