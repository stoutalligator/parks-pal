import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import { supabaseUrl } from '@/lib/supabase';
import { fetchParkLines, saveParkLines, saveParkProfiles } from '@/data/parkTrails';

/** A park's map as web map tiles in storage (scripts/nps-trails/tiles.py). */
export interface ParkTiles {
  parkId: string;
  version: string;
  bytes: number;
  /** The trails' country, or the ground shown for a park with none: west, south, east, north. */
  box?: [number, number, number, number];
  /** Painted where there are no squares. */
  background: string;
  /** "x/y" names by zoom level. */
  tiles: Record<string, string[]>;
  have: Set<string>;
  minZoom: number;
  maxZoom: number;
  /** Set when the squares are saved on the phone. */
  folder?: string;
}

const remote = (parkId: string) => `${supabaseUrl}/storage/v1/object/public/park-maps/${parkId}`;
// Downloads are kept where the system never clears them. There is no such place in a browser.
const root = Platform.OS === 'web' ? null : `${FileSystem.documentDirectory}park-maps/`;

const cache = new Map<string, ParkTiles>();
const waiting = new Set<() => void>();
const changed = () => waiting.forEach((update) => update());

function read(parkId: string, json: string, folder?: string): ParkTiles {
  const m = JSON.parse(json);
  const zooms = Object.keys(m.tiles).map(Number);
  const have = new Set<string>();
  for (const z of zooms) for (const xy of m.tiles[z]) have.add(`${z}/${xy}`);
  return { ...m, parkId, have, minZoom: Math.min(...zooms), maxZoom: Math.max(...zooms), folder };
}

export function tileUri(map: ParkTiles, name: string): string {
  return map.folder ? `${map.folder}${name.replace(/\//g, '-')}.webp` : `${remote(map.parkId)}/${map.version}/${name}.webp`;
}

async function load(parkId: string) {
  if (root) {
    const folder = `${root}${parkId}/`;
    const saved = await FileSystem.readAsStringAsync(`${folder}manifest.json`).catch(() => null);
    if (saved) {
      cache.set(parkId, read(parkId, saved, folder));
      changed();
      return;
    }
  }
  const response = await fetch(`${remote(parkId)}/manifest.json`);
  if (!response.ok) return;
  cache.set(parkId, read(parkId, await response.text()));
  changed();
}

export function useParkMap(parkId: string | undefined): ParkTiles | undefined {
  const [, setCount] = useState(0);
  useEffect(() => {
    const update = () => setCount((n) => n + 1);
    waiting.add(update);
    // Without it the map still draws its lines.
    if (parkId && !cache.has(parkId)) load(parkId).catch(() => {});
    return () => {
      waiting.delete(update);
    };
  }, [parkId]);
  return parkId ? cache.get(parkId) : undefined;
}

/** Saves every square and the trail lines, so the park's maps work with no signal. */
async function download(map: ParkTiles, onProgress: (share: number) => void) {
  const folder = `${root}${map.parkId}/`;
  await FileSystem.makeDirectoryAsync(folder, { intermediates: true });
  const queue = [...map.have];
  const total = queue.length;
  let done = 0;
  await Promise.all(
    Array.from({ length: 6 }, async () => {
      for (let name = queue.pop(); name; name = queue.pop()) {
        const result = await FileSystem.downloadAsync(tileUri({ ...map, folder: undefined }, name), tileUri({ ...map, folder }, name));
        if (result.status !== 200) throw new Error(`Square ${name}: ${result.status}`);
        onProgress(++done / total);
      }
    })
  );
  const lines = await fetchParkLines(map.parkId);
  if (!lines) throw new Error('No trail lines');
  await saveParkLines(map.parkId, lines);
  await saveParkProfiles(map.parkId);
  // Written last: a download is only used once it is whole.
  const { have, folder: _, parkId, minZoom, maxZoom, ...manifest } = map;
  await FileSystem.writeAsStringAsync(`${folder}manifest.json`, JSON.stringify(manifest));
  cache.set(map.parkId, { ...map, folder });
  changed();
}

export function useParkDownload(map: ParkTiles | undefined) {
  const [progress, setProgress] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const start = useCallback(() => {
    if (!map) return;
    setFailed(false);
    setProgress(0);
    download(map, setProgress)
      .catch(() => setFailed(true))
      .finally(() => setProgress(null));
  }, [map]);
  const remove = useCallback(async () => {
    if (!map) return;
    await FileSystem.deleteAsync(`${root}${map.parkId}/`, { idempotent: true });
    cache.set(map.parkId, { ...map, folder: undefined });
    changed();
  }, [map]);
  return { available: !!root && !!map, saved: !!map?.folder, progress, failed, start, remove };
}
