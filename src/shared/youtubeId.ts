/**
 * Canonical 11-character YouTube video ID extractor shared between client and server.
 * Supports standard watch URLs, shortened youtu.be links, /shorts/, /live/, /embed/, and raw 11-char IDs.
 * Validates exact domain boundaries (youtube.com, *.youtube.com, youtube-nocookie.com, youtu.be).
 */
export function extractYouTubeId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }

  try {
    const url = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    const host = url.hostname.toLowerCase();

    if (host === 'youtu.be' || host.endsWith('.youtu.be')) {
      const id = url.pathname.split('/').filter(Boolean)[0];
      return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }

    const isYouTubeDomain =
      host === 'youtube.com' ||
      host.endsWith('.youtube.com') ||
      host === 'youtube-nocookie.com' ||
      host.endsWith('.youtube-nocookie.com');

    if (isYouTubeDomain) {
      const vParam = url.searchParams.get('v');
      if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) {
        return vParam;
      }
      const segments = url.pathname.split('/').filter(Boolean);
      if (segments.length >= 2 && ['shorts', 'live', 'embed', 'v'].includes(segments[0])) {
        const candidate = segments[1];
        if (/^[a-zA-Z0-9_-]{11}$/.test(candidate)) {
          return candidate;
        }
      }
    }

    // Input parsed as a URL with a hostname, so do not fall back to loose regex if domain is invalid
    if (host.includes('.')) {
      return null;
    }
  } catch {
    // Only fall back to regex if URL constructor failed on unformatted text containing an explicit YouTube host
  }

  const fallbackMatch = trimmed.match(
    /(?:^|\/\/|(?:www\.|m\.|music\.)?)(?:youtube\.com\/(?:watch\?(?:.*&)?v=|v\/|embed\/|shorts\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/i
  );
  return fallbackMatch ? fallbackMatch[1] : null;
}
