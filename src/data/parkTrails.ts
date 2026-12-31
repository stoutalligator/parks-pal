import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import { supabase } from '@/lib/supabase';
import { Trail, TrailDifficulty, TrailLine, TrailShape } from '@/types';

interface ParkTrailRow {
  id: string;
  park_id: string;
  name: string;
  area: string;
  shape: string;
  miles: number;
  elevation_gain_ft: number;
  difficulty: string;
  minutes: number;
  popularity_rank: number;
  description: string;
  notice: string | null;
}

const COLUMNS = 'id, park_id, name, area, shape, miles, elevation_gain_ft, difficulty, minutes, popularity_rank, description, notice';
// The API returns at most this many rows at a time.
const PAGE = 1000;

export const SHAPE_LABEL: Record<TrailShape, string> = { outAndBack: 'Out and back', loop: 'Loop', oneWay: 'One way', network: 'Branching' };

/** The measured trail set, or null if it can't be read (offline, or not loaded yet). Lines come separately. */
export async function fetchParkTrails(): Promise<Trail[] | null> {
  const trails: Trail[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase.from('park_trails').select(COLUMNS).order('id').range(from, from + PAGE - 1);
    if (error) return null;
    for (const row of data as ParkTrailRow[]) {
      trails.push({
        id: row.id,
        parkId: row.park_id,
        name: row.name,
        area: row.area,
        shape: row.shape as TrailShape,
        miles: Number(row.miles),
        elevationGainFt: row.elevation_gain_ft,
        difficulty: row.difficulty as TrailDifficulty,
        minutes: row.minutes,
        popularityRank: row.popularity_rank,
        description: row.description,
        notice: row.notice ?? undefined,
      });
    }
    if (data.length < PAGE) return trails.length ? trails : null;
  }
}

const lineCache = new Map<string, Record<string, TrailLine>>();

export async function fetchParkLines(parkId: string): Promise<Record<string, TrailLine> | null> {
  const cached = lineCache.get(parkId);
  if (cached) return cached;
  const { data, error } = await supabase.from('park_trails').select('id, line').eq('park_id', parkId);
  if (error) return savedParkLines(parkId);
  const lines = Object.fromEntries((data as { id: string; line: TrailLine }[]).map((r) => [r.id, r.line]));
  lineCache.set(parkId, lines);
  return lines;
}

const linesFile = (parkId: string) => `${FileSystem.documentDirectory}park-maps/${parkId}/lines.json`;

/** Kept with a downloaded park map, for when there is no signal. */
export async function saveParkLines(parkId: string, lines: Record<string, TrailLine>) {
  await FileSystem.writeAsStringAsync(linesFile(parkId), JSON.stringify(lines));
}

async function savedParkLines(parkId: string): Promise<Record<string, TrailLine> | null> {
  if (Platform.OS === 'web') return null;
  return FileSystem.readAsStringAsync(linesFile(parkId)).then(JSON.parse, () => null);
}

/** How many people have logged each trail. Empty when it can't be read; the default order then stands. */
export async function fetchTrailHikers(parkId: string): Promise<Record<string, number>> {
  const { data, error } = await supabase.rpc('park_trail_popularity', { p_park_id: parkId });
  if (error) return {};
  return Object.fromEntries((data as { trail_id: string; hikers: number }[]).map((r) => [r.trail_id, Number(r.hikers)]));
}

/** Most logged first; trails nobody has logged keep their default order. */
export function byPopularity(trails: Trail[], hikers: Record<string, number>): Trail[] {
  return [...trails].sort(
    (a, b) => (hikers[b.id] ?? 0) - (hikers[a.id] ?? 0) || (a.popularityRank ?? Infinity) - (b.popularityRank ?? Infinity)
  );
}

export function formatMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h ? `${h} hr` : '', m ? `${m} min` : ''].filter(Boolean).join(' ');
}
