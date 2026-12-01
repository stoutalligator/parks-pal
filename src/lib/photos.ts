// Getting a picked photo ready to upload: shrink it and re-save it as a JPEG, on the phone.
//
// Why: every upload is checked for safety before it's stored (docs/photo-safety.md), and the checker can only read
// JPEG/PNG/WebP, not iPhone HEIC. Re-saving as JPEG makes every photo checkable, cuts a 5–20 MB upload to about
// 0.5 MB, and drops the photo's metadata (GPS location, camera details).

import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import { fitWithin, PHOTO_JPEG_QUALITY } from '@/lib/photoSizing';

/**
 * Returns the URI of a JPEG copy of the photo, at most MAX_PHOTO_EDGE px on its longest side.
 * `width`/`height` are the picked photo's size (from the image picker's asset). Throws if it can't be read.
 */
export async function preparePhoto(uri: string, width: number, height: number): Promise<string> {
  let context = ImageManipulator.manipulate(uri);
  const size = fitWithin(width, height);
  if (size) context = context.resize(size);
  const image = await context.renderAsync();
  const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: PHOTO_JPEG_QUALITY });
  return saved.uri;
}
