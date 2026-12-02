import { describe, it, expect, vi, afterEach } from 'vitest';
import { extractYouTubeId } from '../shared/youtubeId';
import { buildVgmArtworkDataUri, parseLocalVgmFile } from './vgmParser';

/**
 * Builds a minimal valid VGM v1.50 binary buffer with SN76489 + YM2612 clocks,
 * PSG register writes, wait commands, EOF (0x66), and a UTF-16LE "Gd3 " tag block.
 */
function createSyntheticVgmBuffer(tags: {
  trackEn: string;
  gameEn: string;
  systemEn: string;
  authorEn: string;
  releaseDate: string;
}): ArrayBuffer {
  const headerSize = 0x40;
  // Data stream: SN76489 latch/data + 44100-sample wait (0x61 + 0x44AC) + EOF (0x66)
  const dataBytes = new Uint8Array([
    0x50, 0x80 | 0x0e, // Channel 0 tone low
    0x50, 0x10,        // Channel 0 tone high
    0x50, 0x90,        // Channel 0 volume max
    0x61, 0x44, 0xac,  // Wait 44100 samples (1 second)
    0x66,              // End of sound data
  ]);

  // Build UTF-16LE GD3 strings (11 null-terminated fields)
  const fields = [
    tags.trackEn,
    '',
    tags.gameEn,
    '',
    tags.systemEn,
    '',
    tags.authorEn,
    '',
    tags.releaseDate,
    'AuraTube Test',
    'Synthetic test file',
  ];

  const gd3StringChars: number[] = [];
  for (const field of fields) {
    for (let i = 0; i < field.length; i++) {
      gd3StringChars.push(field.charCodeAt(i));
    }
    gd3StringChars.push(0);
  }
  const gd3DataLen = gd3StringChars.length * 2;
  const gd3TotalLen = 12 + gd3DataLen;

  const gd3Offset = headerSize + dataBytes.length;
  const totalLen = gd3Offset + gd3TotalLen;

  const buf = new ArrayBuffer(totalLen);
  const bytes = new Uint8Array(buf);
  const view = new DataView(buf);

  // "Vgm " magic header
  bytes[0] = 0x56;
  bytes[1] = 0x67;
  bytes[2] = 0x6d;
  bytes[3] = 0x20;
  // EoF offset (relative to 0x04)
  view.setUint32(0x04, totalLen - 4, true);
  // Version 1.50 (BCD)
  view.setUint32(0x08, 0x00000150, true);
  // SN76489 clock (3.579545 MHz)
  view.setUint32(0x0c, 3579545, true);
  // GD3 offset (relative to 0x14)
  view.setUint32(0x14, gd3Offset - 0x14, true);
  // Total samples (44100 = 1s)
  view.setUint32(0x18, 44100, true);
  // YM2612 clock (7.670454 MHz)
  view.setUint32(0x2c, 7670454, true);
  // VGM data offset (relative to 0x34 -> 0x40 - 0x34 = 0x0c)
  view.setUint32(0x34, headerSize - 0x34, true);

  // Write VGM command stream
  bytes.set(dataBytes, headerSize);

  // Write "Gd3 " tag block
  bytes[gd3Offset] = 0x47;
  bytes[gd3Offset + 1] = 0x64;
  bytes[gd3Offset + 2] = 0x33;
  bytes[gd3Offset + 3] = 0x20;
  view.setUint32(gd3Offset + 4, 0x00000100, true);
  view.setUint32(gd3Offset + 8, gd3DataLen, true);

  let pos = gd3Offset + 12;
  for (const code of gd3StringChars) {
    view.setUint16(pos, code, true);
    pos += 2;
  }

  return buf;
}

describe('Shared YouTube ID Extractor', () => {
  it('extracts 11-character IDs from watch, short, shorts, live, embed, and raw IDs', () => {
    expect(extractYouTubeId('https://www.youtube.com/watch?v=5qap5aO4i9A')).toBe('5qap5aO4i9A');
    expect(extractYouTubeId('https://youtu.be/DWcJFNfaw9c?t=42')).toBe('DWcJFNfaw9c');
    expect(extractYouTubeId('https://www.youtube.com/shorts/jfKfPfyJRdk')).toBe('jfKfPfyJRdk');
    expect(extractYouTubeId('https://www.youtube.com/live/4xDzrJKXOOY')).toBe('4xDzrJKXOOY');
    expect(extractYouTubeId('dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(extractYouTubeId('https://example.com/not-youtube')).toBeNull();
  });
});

describe('Local VGM/VGZ Parser & Synthesizer', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('parses GD3 tags, detects active sound chips, and produces a playable local VGM Track', async () => {
    const createObjectUrlSpy = vi
      .spyOn(URL, 'createObjectURL')
      .mockReturnValue('blob:http://localhost:3000/test-vgm-wav');

    const vgmBuf = createSyntheticVgmBuffer({
      trackEn: 'Green Hill Zone',
      gameEn: 'Sonic the Hedgehog',
      systemEn: 'Sega Mega Drive',
      authorEn: 'Masato Nakamura',
      releaseDate: '1991/06/23',
    });

    const fakeFile = {
      name: '01_green_hill.vgm',
      arrayBuffer: async () => vgmBuf,
    } as unknown as File;

    const track = await parseLocalVgmFile(fakeFile);

    expect(createObjectUrlSpy).toHaveBeenCalledTimes(1);
    expect(track.isLocalVgm).toBe(true);
    expect(track.title).toBe('Green Hill Zone — Sonic the Hedgehog');
    expect(track.author).toBe('Masato Nakamura');
    expect(track.audioStreamUrl).toBe('blob:http://localhost:3000/test-vgm-wav');
    expect(track.vgmMetadata?.gameTitle).toBe('Sonic the Hedgehog');
    expect(track.vgmMetadata?.systemName).toBe('Sega Mega Drive');
    expect(track.vgmMetadata?.chips).toEqual(['YM2612 FM', 'SN76489 PSG']);
    expect(track.vgmMetadata?.vgmVersion).toBe('1.50');
    expect(track.thumbnailUrl.startsWith('data:image/svg+xml')).toBe(true);
  });

  it('rejects files that are too small or missing a valid Vgm magic header', async () => {
    const tinyFile = {
      name: 'tiny.vgm',
      arrayBuffer: async () => new Uint8Array([0x00, 0x01, 0x02]).buffer,
    } as unknown as File;
    await expect(parseLocalVgmFile(tinyFile)).rejects.toThrow('demasiado pequeño');

    const badMagicFile = {
      name: 'corrupt.vgm',
      arrayBuffer: async () => new Uint8Array(64).buffer,
    } as unknown as File;
    await expect(parseLocalVgmFile(badMagicFile)).rejects.toThrow('firma "Vgm "');
  });

  it('builds a valid SVG data URI artwork for detected sound chips', () => {
    const uri = buildVgmArtworkDataUri('Streets of Rage', 'Mega Drive', ['YM2612 FM']);
    expect(uri.startsWith('data:image/svg+xml')).toBe(true);
    expect(decodeURIComponent(uri)).toContain('YM2612 FM');
  });
});
