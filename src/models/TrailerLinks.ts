/**
 * Pure URL builders for opening YouTube trailers (US10 AC03).
 */

/** Native YouTube app deep link: vnd.youtube on Android, youtube:// on iOS. */
export function buildYouTubeAppUrl(videoKey: string, platform: string): string {
  const key = encodeURIComponent(videoKey.trim());
  return platform === 'ios' ? `youtube://watch?v=${key}` : `vnd.youtube://${key}`;
}

/** Browser fallback, also handed to the YouTube app by Android App Links / iOS Universal Links. */
export function buildYouTubeWebUrl(videoKey: string): string {
  return `https://www.youtube.com/watch?v=${encodeURIComponent(videoKey.trim())}`;
}
