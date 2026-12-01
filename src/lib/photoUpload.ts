// Uploading a trip photo through the upload-trip-photo Edge Function, which checks it for safety before it's
// stored (supabase/functions/upload-trip-photo, docs/photo-safety.md).
//
// Two kinds of failure, handled differently by the caller:
//  - the photo was REFUSED (a result with `rejected`): it can never go through, so drop it and tell the player.
//  - the upload couldn't happen right now (no signal, the check was busy): this THROWS, so the trip's background
//    sync retries it later, as it always has.

import { supabase } from '@/lib/supabase';

export type PhotoRejection = 'flagged' | 'unreadable' | 'blocked' | 'limit' | 'size';
export type PhotoUploadResult = { path: string } | { rejected: PhotoRejection };

export async function uploadTripPhoto(tripId: string, bytes: ArrayBuffer): Promise<PhotoUploadResult> {
  const { data, error } = await supabase.functions.invoke('upload-trip-photo', {
    body: bytes,
    headers: { 'Content-Type': 'image/jpeg', 'x-trip-id': tripId },
  });
  if (!error) {
    const path = (data as { path?: string } | null)?.path;
    if (!path) throw new Error('The photo upload returned no path');
    return { path };
  }
  // A response from the function (not a network failure): read what it said.
  const response = (error as { context?: Response }).context;
  if (response && typeof response.status === 'number') {
    const body = (await response.json().catch(() => ({}))) as { error?: string };
    if (response.status === 422) return { rejected: body.error === 'unreadable' ? 'unreadable' : 'flagged' };
    if (response.status === 403) return { rejected: 'blocked' };
    if (response.status === 429) return { rejected: 'limit' };
    if (response.status === 413 || response.status === 415) return { rejected: 'size' };
  }
  // Network trouble, the check being busy (503), or anything else: let the sync retry.
  throw error;
}

/** What to tell the player about photos that were refused (counts by reason). */
export function rejectionMessage(counts: Partial<Record<PhotoRejection, number>>): string | null {
  const n = (k: PhotoRejection) => counts[k] ?? 0;
  const parts: string[] = [];
  const unusable = n('flagged') + n('unreadable');
  if (unusable) parts.push(`${unusable === 1 ? 'A photo' : `${unusable} photos`} couldn’t be added because ${unusable === 1 ? 'it goes' : 'they go'} against our photo rules.`);
  if (n('size')) parts.push(`${n('size') === 1 ? 'A photo was' : `${n('size')} photos were`} too large to upload. Try a different one.`);
  if (n('limit')) parts.push('You’ve added a lot of photos today. Try again tomorrow.');
  if (n('blocked')) parts.push('Photo uploads are turned off for your account.');
  return parts.length ? parts.join(' ') : null;
}
