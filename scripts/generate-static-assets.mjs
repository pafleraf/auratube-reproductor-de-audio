import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const publicDir = path.resolve(import.meta.dirname, '..', 'public');

/**
 * Generates a minimal valid PNG icon buffer with dark obsidian background & amber play motif.
 * Used as a build-time safeguard if any static PWA icon in public/ is missing.
 */
function createPwaPngIcon(size, isMaskable) {
  const width = size;
  const height = size;
  const rawData = Buffer.alloc(height * (width * 4 + 1));

  const cx = width / 2;
  const cy = height / 2;
  const outerRadius = isMaskable ? width * 0.34 : width * 0.42;
  const ringRadius = isMaskable ? width * 0.25 : width * 0.31;

  for (let y = 0; y < height; y++) {
    const rowStart = y * (width * 4 + 1);
    rawData[rowStart] = 0;
    for (let x = 0; x < width; x++) {
      const px = rowStart + 1 + x * 4;
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);

      let r = 9;
      let g = 10;
      let b = 15;
      const a = 255;

      if (dist <= outerRadius) {
        r = 18;
        g = 21;
        b = 30;
      }

      if (Math.abs(dist - ringRadius) <= Math.max(2, size * 0.014)) {
        r = 245;
        g = 158;
        b = 11;
      }

      const triScale = isMaskable ? size * 0.11 : size * 0.135;
      const tx = dx + triScale * 0.18;
      const ty = dy;
      if (
        tx >= -triScale * 0.6 &&
        tx <= triScale * 0.95 &&
        Math.abs(ty) <= (triScale * 0.95 - tx) * 0.58
      ) {
        r = 245;
        g = 158;
        b = 11;
      }

      rawData[px] = r;
      rawData[px + 1] = g;
      rawData[px + 2] = b;
      rawData[px + 3] = a;
    }
  }

  const compressed = zlib.deflateSync(rawData);

  function crc32(buf) {
    let c = 0xffffffff;
    for (let i = 0; i < buf.length; i++) {
      c ^= buf[i];
      for (let k = 0; k < 8; k++) {
        c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      }
    }
    return (c ^ 0xffffffff) >>> 0;
  }

  function makeChunk(type, data) {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const typeBuf = Buffer.from(type, 'ascii');
    const crcBuf = Buffer.alloc(4);
    const combined = Buffer.concat([typeBuf, data]);
    crcBuf.writeUInt32BE(crc32(combined), 0);
    return Buffer.concat([len, typeBuf, data, crcBuf]);
  }

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  return Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

/**
 * Generates a short 2-second static silent WAV file (~32 KB) in public/silent-carrier.wav.
 */
function createShortSilentCarrierWav(durationSeconds = 2) {
  const sampleRate = 8000;
  const numChannels = 1;
  const bitsPerSample = 16;
  const bytesPerSample = (bitsPerSample / 8) * numChannels;
  const totalSamples = sampleRate * durationSeconds;
  const dataSize = totalSamples * bytesPerSample;
  const totalFileSize = 44 + dataSize;
  const buf = Buffer.alloc(totalFileSize);

  buf.write('RIFF', 0);
  buf.writeUInt32LE(totalFileSize - 8, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(numChannels, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * bytesPerSample, 28);
  buf.writeUInt16LE(bytesPerSample, 32);
  buf.writeUInt16LE(bitsPerSample, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < totalSamples; i += 64) {
    buf.writeInt16LE(i % 128 === 0 ? 1 : -1, 44 + i * 2);
  }

  return buf;
}

export function ensureStaticPublicAssetsExist() {
  if (!fs.existsSync(publicDir)) {
    fs.mkdirSync(publicDir, { recursive: true });
  }

  const icons = [
    { name: 'apple-touch-icon.png', size: 180, maskable: false },
    { name: 'pwa-192x192.png', size: 192, maskable: false },
    { name: 'pwa-512x512.png', size: 512, maskable: false },
    { name: 'pwa-maskable-512x512.png', size: 512, maskable: true },
  ];

  for (const icon of icons) {
    const filePath = path.join(publicDir, icon.name);
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, createPwaPngIcon(icon.size, icon.maskable));
    }
  }

  const carrierPath = path.join(publicDir, 'silent-carrier.wav');
  if (!fs.existsSync(carrierPath)) {
    fs.writeFileSync(carrierPath, createShortSilentCarrierWav(2));
  }
}

ensureStaticPublicAssetsExist();
