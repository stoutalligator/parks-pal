import { useEffect, useState } from 'react';
import { Image } from 'react-native';
import type { Shapes } from '@/data/scrapbookPages';

// A signed photo address changes each time it's made; the part before the "?" doesn't.
const key = (uri: string) => uri.split('?')[0];
const known = new Map<string, number>();

/** Each photo's width over height, so its card on the page can be the same shape. Arrives all at once, so a page settles once. */
export function usePhotoShapes(uris: string[]): Shapes {
  const [shapes, setShapes] = useState<Shapes>({});
  const list = uris.join('\n');
  useEffect(() => {
    let cancelled = false;
    const all = list ? list.split('\n') : [];
    const measure = (uri: string) =>
      new Promise<void>((done) => {
        if (known.has(key(uri))) return done();
        Image.getSize(
          uri,
          (width, height) => {
            if (width && height) known.set(key(uri), width / height);
            done();
          },
          () => done()
        );
      });
    Promise.all(all.map(measure)).then(() => {
      if (!cancelled) setShapes(Object.fromEntries(all.flatMap((uri) => (known.has(key(uri)) ? [[uri, known.get(key(uri))!]] : []))));
    });
    return () => {
      cancelled = true;
    };
  }, [list]);
  return shapes;
}
