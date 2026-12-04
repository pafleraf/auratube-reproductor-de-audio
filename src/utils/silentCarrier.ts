let cachedSilentBlobUrl: string | null = null;

/**
 * Generates an in-memory 2-second silent WAV Blob URL on the client (~32 KB at 8 kHz mono 16-bit PCM).
 * Used as an offline/instant fallback for /silent-carrier.wav to keep OS MediaSession lock-screen controls alive.
 */
export function getClientSilentCarrierBlobUrl(durationSeconds = 2): string {
  if (cachedSilentBlobUrl) return cachedSilentBlobUrl;

  const sampleRate = 8000;
  const numChannels = 1;
  const bitsPerSample = 16;
  const bytesPerSample = (bitsPerSample / 8) * numChannels;
  const totalSamples = sampleRate * durationSeconds;
  const dataSize = totalSamples * bytesPerSample;
  const totalFileSize = 44 + dataSize;
  const buffer = new ArrayBuffer(totalFileSize);
  const view = new DataView(buffer);

  const writeAscii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) {
      view.setUint8(offset + i, text.charCodeAt(i));
    }
  };

  writeAscii(0, 'RIFF');
  view.setUint32(4, totalFileSize - 8, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * bytesPerSample, true);
  view.setUint16(32, bytesPerSample, true);
  view.setUint16(34, bitsPerSample, true);
  writeAscii(36, 'data');
  view.setUint32(40, dataSize, true);

  // Sub-threshold 1-LSB alternating keep-alive (-90 dB, completely inaudible)
  for (let i = 0; i < totalSamples; i += 64) {
    view.setInt16(44 + i * 2, i % 128 === 0 ? 1 : -1, true);
  }

  const blob = new Blob([buffer], { type: 'audio/wav' });
  cachedSilentBlobUrl = URL.createObjectURL(blob);
  return cachedSilentBlobUrl;
}
