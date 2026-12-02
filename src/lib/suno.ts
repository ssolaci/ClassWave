/**
 * Extracts a Suno track ID from standard share URLs and builds the embed player URL.
 * Supported examples:
 * - https://suno.com/song/b0e0bef4-e8b1-4b52-aee6-db1bd8124c55
 * - https://suno.com/embed/b0e0bef4-e8b1-4b52-aee6-db1bd8124c55
 * - https://app.suno.ai/song/b0e0bef4-e8b1-4b52-aee6-db1bd8124c55
 */
export function getSunoEmbedUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl.trim());
    const host = parsed.hostname.toLowerCase();
    const isSunoHost =
      host === 'suno.com' ||
      host === 'www.suno.com' ||
      host === 'suno.ai' ||
      host === 'www.suno.ai' ||
      host === 'app.suno.ai';

    if (!isSunoHost) {
      return null;
    }

    const segments = parsed.pathname.split('/').filter(Boolean);
    if (segments.length >= 2 && (segments[0] === 'song' || segments[0] === 'embed')) {
      const songId = segments[1].trim();
      if (/^[a-zA-Z0-9_-]{8,128}$/.test(songId)) {
        return `https://suno.com/embed/${songId}`;
      }
    }

    return null;
  } catch {
    return null;
  }
}
