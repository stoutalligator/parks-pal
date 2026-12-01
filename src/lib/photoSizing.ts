// Pure sizing rules for trip photos (no runtime imports, so tests can load it directly).
// See docs/photo-safety.md: photos are shrunk and re-saved as JPEG on the phone before upload.

/** Longest edge of an uploaded photo, in pixels: plenty for a phone screen and a recap card. */
export const MAX_PHOTO_EDGE = 2000;

/** JPEG quality (0–1) for uploaded photos. */
export const PHOTO_JPEG_QUALITY = 0.8;

/**
 * The size to resize a photo to so its longest edge is at most `maxEdge`, keeping its shape.
 * Returns null when it already fits (never scale a small photo up).
 */
export function fitWithin(
  width: number,
  height: number,
  maxEdge: number = MAX_PHOTO_EDGE
): { width: number; height: number } | null {
  if (!(width > 0) || !(height > 0)) return null;
  const longest = Math.max(width, height);
  if (longest <= maxEdge) return null;
  const scale = maxEdge / longest;
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}
