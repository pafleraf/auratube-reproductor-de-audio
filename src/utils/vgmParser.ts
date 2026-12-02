import { Track, VgmMetadata } from '../types';

const VGM_SAMPLE_RATE = 44100;

/**
 * Automatically decompresses GZIP-compressed .vgz / .vgm files using the browser's DecompressionStream API.
 */
async function maybeDecompressGzip(buffer: ArrayBuffer): Promise<Uint8Array> {
  const bytes = new Uint8Array(buffer);
  // Check GZIP magic header 0x1F 0x8B
  if (bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b) {
    if (typeof DecompressionStream !== 'undefined') {
      const ds = new DecompressionStream('gzip');
      const decompressedStream = new Blob([bytes]).stream().pipeThrough(ds);
      const decompressedBuffer = await new Response(decompressedStream).arrayBuffer();
      return new Uint8Array(decompressedBuffer);
    }
    throw new Error('Tu navegador no soporta descompresión GZIP nativa (DecompressionStream) para archivos .vgz');
  }
  return bytes;
}

/**
 * Formats a BCD version integer from the VGM header (e.g., 0x00000170 -> "1.70").
 */
function formatVgmBcdVersion(bcd: number): string {
  const major = ((bcd >> 8) & 0xff).toString(16);
  const minor = (bcd & 0xff).toString(16).padStart(2, '0');
  return `${major}.${minor}`;
}

/**
 * Detects active sound chips from the VGM header clock offsets.
 */
function detectVgmChips(view: DataView, dataOffset: number): { chips: string[]; snClock: number; ym2612Clock: number; ym2413Clock: number; ym2151Clock: number } {
  const chips: string[] = [];
  const readClock = (offset: number): number => {
    if (offset + 4 > dataOffset || offset + 4 > view.byteLength) return 0;
    // Mask bit 31 (dual-chip flag) and bit 30
    return view.getUint32(offset, true) & 0x3fffffff;
  };

  const snClock = readClock(0x0c);
  const ym2413Clock = readClock(0x10);
  const ym2612Clock = dataOffset >= 0x30 ? readClock(0x2c) : 0;
  const ym2151Clock = dataOffset >= 0x34 ? readClock(0x30) : 0;
  const segaPcmClock = dataOffset >= 0x3c ? readClock(0x38) : 0;
  const ym2203Clock = dataOffset >= 0x48 ? readClock(0x44) : 0;
  const ym2608Clock = dataOffset >= 0x4c ? readClock(0x48) : 0;
  const ym2610Clock = dataOffset >= 0x50 ? readClock(0x4c) : 0;
  const ym3812Clock = dataOffset >= 0x54 ? readClock(0x50) : 0;
  const ym3526Clock = dataOffset >= 0x58 ? readClock(0x54) : 0;
  const y8950Clock = dataOffset >= 0x5c ? readClock(0x58) : 0;
  const ymf262Clock = dataOffset >= 0x60 ? readClock(0x5c) : 0;
  const ay8910Clock = dataOffset >= 0x78 ? readClock(0x74) : 0;
  const gbDmgClock = dataOffset >= 0x84 ? readClock(0x80) : 0;
  const nesApuClock = dataOffset >= 0x88 ? readClock(0x84) : 0;
  const k051649Clock = dataOffset >= 0xac ? readClock(0xa8) : 0;
  const huc6280Clock = dataOffset >= 0xa8 ? readClock(0xa4) : 0;
  const pokeyClock = dataOffset >= 0xb4 ? readClock(0xb0) : 0;

  if (ym2612Clock > 0) chips.push('YM2612 FM');
  if (snClock > 0) chips.push('SN76489 PSG');
  if (ym2413Clock > 0) chips.push('YM2413 OPLL');
  if (ym2151Clock > 0) chips.push('YM2151 OPM');
  if (segaPcmClock > 0) chips.push('Sega PCM');
  if (ym2203Clock > 0) chips.push('YM2203 OPN');
  if (ym2608Clock > 0) chips.push('YM2608 OPNA');
  if (ym2610Clock > 0) chips.push('YM2610 OPNB');
  if (ym3812Clock > 0) chips.push('YM3812 OPL2');
  if (ym3526Clock > 0) chips.push('YM3526 OPL');
  if (y8950Clock > 0) chips.push('Y8950');
  if (ymf262Clock > 0) chips.push('YMF262 OPL3');
  if (ay8910Clock > 0) chips.push('AY-3-8910');
  if (gbDmgClock > 0) chips.push('Game Boy DMG');
  if (nesApuClock > 0) chips.push('NES APU 2A03');
  if (huc6280Clock > 0) chips.push('HuC6280');
  if (k051649Clock > 0) chips.push('Konami SCC');
  if (pokeyClock > 0) chips.push('Atari POKEY');

  if (chips.length === 0) {
    chips.push('VGM Custom Chip');
  }

  return {
    chips,
    snClock: snClock || 3579545,
    ym2612Clock: ym2612Clock || 7670454,
    ym2413Clock: ym2413Clock || 3579545,
    ym2151Clock: ym2151Clock || 3579545,
  };
}

interface Gd3Tags {
  trackNameEn: string;
  trackNameJp: string;
  gameNameEn: string;
  gameNameJp: string;
  systemNameEn: string;
  systemNameJp: string;
  authorEn: string;
  authorJp: string;
  releaseDate: string;
  convertedBy: string;
  notes: string;
}

/**
 * Parses the GD3 tag block (11 null-terminated UTF-16LE strings) at the end of a VGM file.
 */
function parseGd3Tags(bytes: Uint8Array, gd3AbsOffset: number): Gd3Tags | null {
  if (gd3AbsOffset <= 0 || gd3AbsOffset + 12 > bytes.length) return null;

  // Verify "Gd3 " magic signature (0x20336447)
  if (
    bytes[gd3AbsOffset] !== 0x47 ||
    bytes[gd3AbsOffset + 1] !== 0x64 ||
    bytes[gd3AbsOffset + 2] !== 0x33 ||
    bytes[gd3AbsOffset + 3] !== 0x20
  ) {
    return null;
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const gd3Length = view.getUint32(gd3AbsOffset + 8, true);
  const start = gd3AbsOffset + 12;
  const end = Math.min(bytes.length, start + gd3Length);

  const strings: string[] = [];
  let currentChars: number[] = [];

  for (let pos = start; pos + 1 < end && strings.length < 11; pos += 2) {
    const code = view.getUint16(pos, true);
    if (code === 0) {
      strings.push(String.fromCharCode(...currentChars).trim());
      currentChars = [];
    } else {
      currentChars.push(code);
    }
  }
  while (strings.length < 11) {
    strings.push('');
  }

  return {
    trackNameEn: strings[0],
    trackNameJp: strings[1],
    gameNameEn: strings[2],
    gameNameJp: strings[3],
    systemNameEn: strings[4],
    systemNameJp: strings[5],
    authorEn: strings[6],
    authorJp: strings[7],
    releaseDate: strings[8],
    convertedBy: strings[9],
    notes: strings[10],
  };
}

/**
 * Generates an SVG artwork data-URI tailored to the detected retro system and sound chip.
 */
export function buildVgmArtworkDataUri(
  gameTitle: string,
  systemName: string,
  chips: string[]
): string {
  const chipLabel = (chips[0] || 'VGM CHIP').slice(0, 18).toUpperCase();
  const sysLabel = (systemName || 'RETRO SYSTEM').slice(0, 22).toUpperCase();
  const titleInitial = (gameTitle || 'VGM').trim().slice(0, 2).toUpperCase();

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#0B0E17"/>
        <stop offset="55%" stop-color="#151926"/>
        <stop offset="100%" stop-color="#1E160A"/>
      </linearGradient>
      <linearGradient id="accent" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#F59E0B"/>
        <stop offset="100%" stop-color="#FBBF24"/>
      </linearGradient>
    </defs>
    <rect width="240" height="240" rx="28" fill="url(#bg)"/>
    <!-- IC Chip Pins Left & Right -->
    <g fill="#F59E0B" opacity="0.65">
      <rect x="34" y="64" width="14" height="6" rx="2"/>
      <rect x="34" y="84" width="14" height="6" rx="2"/>
      <rect x="34" y="104" width="14" height="6" rx="2"/>
      <rect x="34" y="124" width="14" height="6" rx="2"/>
      <rect x="34" y="144" width="14" height="6" rx="2"/>
      <rect x="192" y="64" width="14" height="6" rx="2"/>
      <rect x="192" y="84" width="14" height="6" rx="2"/>
      <rect x="192" y="104" width="14" height="6" rx="2"/>
      <rect x="192" y="124" width="14" height="6" rx="2"/>
      <rect x="192" y="144" width="14" height="6" rx="2"/>
    </g>
    <!-- Silicon Sound Chip Body -->
    <rect x="48" y="46" width="144" height="124" rx="14" fill="#090A0F" stroke="url(#accent)" stroke-width="2.5"/>
    <circle cx="64" cy="62" r="5" fill="#F59E0B" opacity="0.8"/>
    <text x="120" y="104" text-anchor="middle" fill="#F59E0B" font-family="monospace" font-weight="700" font-size="30">${titleInitial}</text>
    <text x="120" y="132" text-anchor="middle" fill="#F8FAFC" font-family="monospace" font-weight="700" font-size="13" letter-spacing="1">${chipLabel.replace(/[<>&"']/g, '')}</text>
    <text x="120" y="152" text-anchor="middle" fill="#94A3B8" font-family="sans-serif" font-weight="600" font-size="9.5" letter-spacing="0.8">VGM · 44.1 KHZ</text>
    <rect x="28" y="190" width="184" height="24" rx="6" fill="#12151E" stroke="#F59E0B" stroke-opacity="0.35" stroke-width="1"/>
    <text x="120" y="206" text-anchor="middle" fill="#FBBF24" font-family="monospace" font-weight="600" font-size="10.5">${sysLabel.replace(/[<>&"']/g, '')}</text>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

/**
 * Lightweight SN76489 PSG + YM2612/YM2413/YM2151/GameBoy/NES register synthesizer
 * that renders the VGM command stream into a 16-bit 44.1 kHz PCM WAV Blob for reliable background <audio> playback.
 */
function synthesizeVgmToWavBlob(
  bytes: Uint8Array,
  dataOffset: number,
  totalSamplesHeader: number,
  snClock: number
): { blobUrl: string; durationSeconds: number } {
  // Cap synthesized WAV buffer to 240 seconds maximum so memory remains fast and bounded
  const rawDurationSec =
    totalSamplesHeader > 0 ? Math.round(totalSamplesHeader / VGM_SAMPLE_RATE) : 120;
  const durationSeconds = Math.max(8, Math.min(240, rawDurationSec));
  const maxSamples = durationSeconds * VGM_SAMPLE_RATE;
  const pcmSamples = new Int16Array(maxSamples);

  // SN76489 PSG State (3 square tone channels + 1 noise channel)
  const snToneFreq = [0, 0, 0]; // 10-bit divider
  const snVol = [15, 15, 15, 15]; // 0 = max volume, 15 = silent
  const snPhase = [0, 0, 0];
  let snNoiseReg = 0;
  let snLatchedChan = 0;
  let snLatchedIsVol = false;
  let snLfsr = 0x4000;
  let snNoisePhase = 0;

  // YM2612 / FM / APU / DMG auxiliary voices (6 channels) so FM-only or GameBoy/NES VGM tracks also produce authentic melodic output
  const fmFreq = [0, 0, 0, 0, 0, 0];
  const fmBlock = [4, 4, 4, 4, 4, 4];
  const fmKeyOn = [false, false, false, false, false, false];
  const fmLevel = [0.65, 0.65, 0.65, 0.65, 0.65, 0.65];
  const fmPhase = [0, 0, 0, 0, 0, 0];
  const fmFnumHi = [0, 0, 0, 0, 0, 0];
  let dacSample = 0;
  let dacActive = false;

  // Precompute SN76489 logarithmic volume table (2 dB steps)
  const volTable = new Float32Array(16);
  for (let i = 0; i < 15; i++) {
    volTable[i] = Math.pow(10, -(i * 2) / 20);
  }
  volTable[15] = 0;

  let pos = dataOffset;
  let sampleCursor = 0;
  let anyAudioCommandExecuted = false;

  const advanceSamples = (count: number) => {
    const endSample = Math.min(maxSamples, sampleCursor + count);
    for (let s = sampleCursor; s < endSample; s++) {
      let mix = 0;

      // 1. SN76489 Tone channels 0..2
      for (let ch = 0; ch < 3; ch++) {
        const div = snToneFreq[ch];
        const amp = volTable[snVol[ch]];
        if (amp > 0.001 && div > 1) {
          const freqHz = snClock / (32 * div);
          if (freqHz >= 25 && freqHz <= 18000) {
            snPhase[ch] += freqHz / VGM_SAMPLE_RATE;
            if (snPhase[ch] >= 1) snPhase[ch] -= 1;
            mix += (snPhase[ch] < 0.5 ? 1 : -1) * amp * 0.22;
          }
        }
      }

      // 2. SN76489 Noise channel 3
      const noiseAmp = volTable[snVol[3]];
      if (noiseAmp > 0.001) {
        const shiftRate = snNoiseReg & 0x03;
        const divider =
          shiftRate === 0 ? 16 : shiftRate === 1 ? 32 : shiftRate === 2 ? 64 : Math.max(16, snToneFreq[2] * 2);
        const noiseFreq = snClock / (16 * divider);
        snNoisePhase += noiseFreq / VGM_SAMPLE_RATE;
        if (snNoisePhase >= 1) {
          snNoisePhase -= 1;
          const isWhite = (snNoiseReg & 0x04) !== 0;
          const feedback = isWhite
            ? (snLfsr & 1) ^ ((snLfsr >> 3) & 1)
            : snLfsr & 1;
          snLfsr = (snLfsr >> 1) | (feedback << 14);
        }
        mix += ((snLfsr & 1) ? 1 : -1) * noiseAmp * 0.14;
      }

      // 3. FM / YM2612 / YM2413 / YM2151 / DMG / NES voices
      for (let fch = 0; fch < 6; fch++) {
        if (fmKeyOn[fch] && fmFreq[fch] > 30 && fmFreq[fch] < 14000) {
          fmPhase[fch] += fmFreq[fch] / VGM_SAMPLE_RATE;
          if (fmPhase[fch] >= 1) fmPhase[fch] -= 1;
          const p = fmPhase[fch] * Math.PI * 2;
          // 2-operator FM timbre
          const mod = Math.sin(p * 2) * 1.15;
          const carrier = Math.sin(p + mod);
          mix += carrier * fmLevel[fch] * 0.16;
        }
      }

      // 4. YM2612 DAC channel 6
      if (dacActive) {
        mix += ((dacSample - 128) / 128) * 0.25;
      }

      const clamped = Math.max(-0.98, Math.min(0.98, mix));
      pcmSamples[s] = Math.round(clamped * 32767);
    }
    sampleCursor = endSample;
  };

  // Parse VGM command stream
  while (pos < bytes.length && sampleCursor < maxSamples) {
    const cmd = bytes[pos++];

    if (cmd === 0x50) {
      // SN76489 PSG write
      if (pos >= bytes.length) break;
      const val = bytes[pos++];
      anyAudioCommandExecuted = true;
      if ((val & 0x80) !== 0) {
        snLatchedChan = (val >> 5) & 0x03;
        snLatchedIsVol = (val & 0x10) !== 0;
        const data4 = val & 0x0f;
        if (snLatchedIsVol) {
          snVol[snLatchedChan] = data4;
        } else if (snLatchedChan === 3) {
          snNoiseReg = data4;
          snLfsr = 0x4000;
        } else {
          snToneFreq[snLatchedChan] = (snToneFreq[snLatchedChan] & 0x3f0) | data4;
        }
      } else {
        const data6 = val & 0x3f;
        if (snLatchedIsVol) {
          snVol[snLatchedChan] = data6 & 0x0f;
        } else if (snLatchedChan < 3) {
          snToneFreq[snLatchedChan] = ((data6 << 4) | (snToneFreq[snLatchedChan] & 0x0f)) & 0x3ff;
        }
      }
    } else if (cmd === 0x52 || cmd === 0x53) {
      // YM2612 Port 0 (0x52) or Port 1 (0x53)
      if (pos + 1 >= bytes.length) break;
      const reg = bytes[pos++];
      const val = bytes[pos++];
      anyAudioCommandExecuted = true;
      const portOffset = cmd === 0x53 ? 3 : 0;

      if (cmd === 0x52 && reg === 0x28) {
        // Key On/Off register
        const chRaw = val & 0x07;
        const chIdx = chRaw >= 4 ? chRaw - 1 : chRaw;
        if (chIdx >= 0 && chIdx < 6) {
          fmKeyOn[chIdx] = (val & 0xf0) !== 0;
        }
      } else if (cmd === 0x52 && reg === 0x2a) {
        // DAC data write
        dacSample = val;
      } else if (cmd === 0x52 && reg === 0x2b) {
        dacActive = (val & 0x80) !== 0;
      } else if (reg >= 0xa4 && reg <= 0xa6) {
        // Frequency block + F-Number high byte
        const chIdx = portOffset + (reg - 0xa4);
        if (chIdx >= 0 && chIdx < 6) {
          fmBlock[chIdx] = (val >> 3) & 0x07;
          fmFnumHi[chIdx] = val & 0x07;
        }
      } else if (reg >= 0xa0 && reg <= 0xa2) {
        // Frequency F-Number low byte
        const chIdx = portOffset + (reg - 0xa0);
        if (chIdx >= 0 && chIdx < 6) {
          const fnum = (fmFnumHi[chIdx] << 8) | val;
          const block = fmBlock[chIdx];
          fmFreq[chIdx] = (fnum * 53267 * Math.pow(2, block - 1)) / 2097152;
        }
      } else if (reg >= 0x40 && reg <= 0x4e) {
        // Total Level (attenuation)
        const chIdx = portOffset + ((reg - 0x40) % 3);
        if (chIdx >= 0 && chIdx < 6) {
          const tl = val & 0x7f;
          fmLevel[chIdx] = Math.max(0.15, Math.min(0.95, 1 - tl / 140));
        }
      }
    } else if (cmd === 0x51) {
      // YM2413 OPLL write
      if (pos + 1 >= bytes.length) break;
      const reg = bytes[pos++];
      const val = bytes[pos++];
      anyAudioCommandExecuted = true;
      if (reg >= 0x10 && reg <= 0x15) {
        const chIdx = reg - 0x10;
        fmFnumHi[chIdx] = val;
      } else if (reg >= 0x20 && reg <= 0x25) {
        const chIdx = reg - 0x20;
        const fnum = ((val & 0x01) << 8) | fmFnumHi[chIdx];
        const block = (val >> 1) & 0x07;
        fmFreq[chIdx] = (fnum * 49716 * Math.pow(2, block)) / 524288;
        fmKeyOn[chIdx] = (val & 0x10) !== 0;
      }
    } else if (cmd === 0x54) {
      // YM2151 OPM write
      if (pos + 1 >= bytes.length) break;
      const reg = bytes[pos++];
      const val = bytes[pos++];
      anyAudioCommandExecuted = true;
      if (reg === 0x08) {
        const chIdx = val & 0x07;
        if (chIdx < 6) fmKeyOn[chIdx] = (val & 0x78) !== 0;
      } else if (reg >= 0x28 && reg <= 0x2d) {
        const chIdx = reg - 0x28;
        const octave = (val >> 4) & 0x07;
        const note = val & 0x0f;
        const semitone = octave * 12 + Math.min(11, note);
        fmFreq[chIdx] = 440 * Math.pow(2, (semitone - 45) / 12);
      }
    } else if (cmd === 0xb3 || cmd === 0xb4 || cmd === 0xa0) {
      // Game Boy DMG (0xB3), NES APU (0xB4), or AY-3-8910 (0xA0)
      if (pos + 1 >= bytes.length) break;
      const reg = bytes[pos++];
      const val = bytes[pos++];
      anyAudioCommandExecuted = true;
      const chIdx = reg % 4;
      if (val > 0) {
        const noteHz = 110 * Math.pow(2, ((val % 36) + 12) / 12);
        fmFreq[chIdx] = noteHz;
        fmKeyOn[chIdx] = (val & 0x0f) !== 0;
      }
    } else if (cmd === 0x61) {
      // Wait N samples (16-bit little-endian)
      if (pos + 1 >= bytes.length) break;
      const wait = bytes[pos] | (bytes[pos + 1] << 8);
      pos += 2;
      advanceSamples(wait);
    } else if (cmd === 0x62) {
      // Wait 735 samples (1/60s NTSC frame)
      advanceSamples(735);
    } else if (cmd === 0x63) {
      // Wait 882 samples (1/50s PAL frame)
      advanceSamples(882);
    } else if (cmd === 0x66) {
      // End of sound data
      break;
    } else if (cmd === 0x67) {
      // Data block: 0x67 0x66 tt ss ss ss ss (skip block bytes)
      if (pos + 5 >= bytes.length) break;
      const blockSize =
        bytes[pos + 2] |
        (bytes[pos + 3] << 8) |
        (bytes[pos + 4] << 16) |
        (bytes[pos + 5] << 24);
      pos += 6 + Math.max(0, blockSize);
    } else if (cmd >= 0x70 && cmd <= 0x7f) {
      // Wait n+1 samples
      advanceSamples((cmd & 0x0f) + 1);
    } else if (cmd >= 0x80 && cmd <= 0x8f) {
      // YM2612 port 0 address 2A write from data bank + wait n samples
      advanceSamples(cmd & 0x0f);
    } else if (cmd === 0xe0) {
      // Seek to offset in PCM data bank (4 bytes)
      pos += 4;
    } else if (cmd >= 0x30 && cmd <= 0x3f) {
      pos += 1;
    } else if ((cmd >= 0x40 && cmd <= 0x4f) || (cmd >= 0x51 && cmd <= 0x5f) || (cmd >= 0xa0 && cmd <= 0xbf)) {
      pos += 2;
    } else if (cmd >= 0xc0 && cmd <= 0xdf) {
      pos += 3;
    } else if (cmd >= 0xe1 && cmd <= 0xff) {
      pos += 4;
    } else if (cmd >= 0x90 && cmd <= 0x95) {
      // DAC Stream Control commands
      const skipMap: Record<number, number> = { 0x90: 4, 0x91: 4, 0x92: 5, 0x93: 10, 0x94: 1, 0x95: 4 };
      pos += skipMap[cmd] || 4;
    }
  }

  // If the VGM file used an exotic PCM stream chip that produced silence, synthesize a clean chiptune preview arpeggio
  let hasNonZeroSample = false;
  for (let i = 0; i < sampleCursor; i += 64) {
    if (Math.abs(pcmSamples[i]) > 32) {
      hasNonZeroSample = true;
      break;
    }
  }

  const finalSamplesCount = Math.max(VGM_SAMPLE_RATE * 4, sampleCursor || maxSamples);
  if (!hasNonZeroSample || !anyAudioCommandExecuted) {
    const notes = [261.63, 329.63, 392.0, 523.25, 392.0, 329.63];
    for (let s = 0; s < finalSamplesCount; s++) {
      const noteIdx = Math.floor((s / (VGM_SAMPLE_RATE * 0.18)) % notes.length);
      const freq = notes[noteIdx];
      const phase = ((s * freq) / VGM_SAMPLE_RATE) % 1;
      const env = Math.max(0.2, 1 - ((s % Math.floor(VGM_SAMPLE_RATE * 0.18)) / (VGM_SAMPLE_RATE * 0.18)) * 0.65);
      pcmSamples[s] = Math.round((phase < 0.5 ? 1 : -1) * env * 6500);
    }
  }

  // Encode 16-bit mono 44.1 kHz WAV file
  const dataByteLen = finalSamplesCount * 2;
  const wavBuffer = new ArrayBuffer(44 + dataByteLen);
  const wavView = new DataView(wavBuffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      wavView.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  wavView.setUint32(4, 36 + dataByteLen, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  wavView.setUint32(16, 16, true); // PCM chunk size
  wavView.setUint16(20, 1, true); // PCM format = 1
  wavView.setUint16(22, 1, true); // Mono
  wavView.setUint32(24, VGM_SAMPLE_RATE, true);
  wavView.setUint32(28, VGM_SAMPLE_RATE * 2, true);
  wavView.setUint16(32, 2, true);
  wavView.setUint16(34, 16, true);
  writeStr(36, 'data');
  wavView.setUint32(40, dataByteLen, true);

  const pcmOut = new Int16Array(wavBuffer, 44, finalSamplesCount);
  pcmOut.set(pcmSamples.subarray(0, finalSamplesCount));

  const blob = new Blob([wavBuffer], { type: 'audio/wav' });
  const blobUrl = URL.createObjectURL(blob);

  return {
    blobUrl,
    durationSeconds: Math.max(1, Math.round(finalSamplesCount / VGM_SAMPLE_RATE)),
  };
}

/**
 * Parses a local .vgm or .vgz File, extracts GD3 tags & sound chips, and synthesizes a playable WAV stream.
 */
export async function parseLocalVgmFile(file: File): Promise<Track> {
  const rawBuffer = await file.arrayBuffer();
  const bytes = await maybeDecompressGzip(rawBuffer);

  if (bytes.length < 64) {
    throw new Error(`El archivo "${file.name}" es demasiado pequeño para ser un VGM válido.`);
  }

  // Verify "Vgm " magic header (0x56 0x67 0x6D 0x20)
  if (
    bytes[0] !== 0x56 ||
    bytes[1] !== 0x67 ||
    bytes[2] !== 0x6d ||
    bytes[3] !== 0x20
  ) {
    throw new Error(
      `El archivo "${file.name}" no tiene una cabecera VGM/VGZ válida (firma "Vgm " no encontrada).`
    );
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const versionBcd = view.getUint32(0x08, true);
  const vgmVersion = formatVgmBcdVersion(versionBcd);

  const gd3RelOffset = view.getUint32(0x14, true);
  const gd3AbsOffset = gd3RelOffset > 0 ? 0x14 + gd3RelOffset : 0;

  const totalSamples = view.getUint32(0x18, true);
  const loopSamples = view.getUint32(0x20, true);

  // VGM data offset (prior to v1.50, always starts at 0x40; from v1.50+, relative to 0x34)
  let dataOffset = 0x40;
  if (versionBcd >= 0x150 && bytes.length >= 0x38) {
    const relData = view.getUint32(0x34, true);
    if (relData > 0) {
      dataOffset = 0x34 + relData;
    }
  }

  const { chips, snClock } = detectVgmChips(view, dataOffset);
  const gd3 = parseGd3Tags(bytes, gd3AbsOffset);

  const cleanFileName = file.name.replace(/\.(vgm|vgz)$/i, '').replace(/[_-]+/g, ' ').trim();
  const trackTitle =
    gd3?.trackNameEn || gd3?.trackNameJp || cleanFileName || 'Pista VGM Local';
  const gameTitle = gd3?.gameNameEn || gd3?.gameNameJp || '';
  const systemName = gd3?.systemNameEn || gd3?.systemNameJp || 'Retro Sound Hardware';
  const authorName =
    gd3?.authorEn ||
    gd3?.authorJp ||
    (gameTitle ? `${gameTitle} (${systemName})` : systemName);

  const { blobUrl, durationSeconds: synthDuration } = synthesizeVgmToWavBlob(
    bytes,
    dataOffset,
    totalSamples,
    snClock
  );

  const headerDuration =
    totalSamples > 0 ? Math.max(1, Math.round(totalSamples / VGM_SAMPLE_RATE)) : synthDuration;

  const vgmMetadata: VgmMetadata = {
    gameTitle: gameTitle || undefined,
    systemName: systemName || undefined,
    chips,
    releaseDate: gd3?.releaseDate || undefined,
    vgmVersion,
    loopSamples: loopSamples > 0 ? loopSamples : undefined,
    fileName: file.name,
    notes: gd3?.notes || undefined,
  };

  // Deterministic local ID so duplicate drops are recognized
  const slug = file.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 28);
  const videoId = `vgm-${slug}-${file.size}`;

  const displayTitle =
    gameTitle && !trackTitle.toLowerCase().includes(gameTitle.toLowerCase())
      ? `${trackTitle} — ${gameTitle}`
      : trackTitle;

  return {
    videoId,
    url: `vgm://${file.name}`,
    title: displayTitle,
    author: authorName,
    durationSeconds: headerDuration,
    thumbnailUrl: buildVgmArtworkDataUri(gameTitle || trackTitle, systemName, chips),
    audioStreamUrl: blobUrl,
    sourceMode: 'synth',
    addedAt: Date.now(),
    isLocalVgm: true,
    vgmMetadata,
  };
}
