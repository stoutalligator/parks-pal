import AsyncStorage from '@react-native-async-storage/async-storage';

// Four things hidden in the map art past its edges. Pulling the map far enough
// to see one finds it; finding all four earns the "Off the Map" badge.
// x/y are map units (see utils/mapProjection).
export const MAP_SECRETS = [
  { id: 'bigfoot', name: 'Bigfoot', x: 180, y: -65 },
  { id: 'serpent', name: 'the sea serpent', x: -72, y: 372 },
  { id: 'island', name: 'treasure island', x: 425, y: 426 },
  { id: 'octopus', name: 'the octopus', x: 195, y: 808 },
] as const;

export type MapSecretId = (typeof MAP_SECRETS)[number]['id'];

const key = (userId: string) => `parkpal.mapSecrets.${userId}`;

export async function loadMapSecrets(userId: string): Promise<MapSecretId[]> {
  try {
    const raw = await AsyncStorage.getItem(key(userId));
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return MAP_SECRETS.map((s) => s.id).filter((id) => parsed.includes(id));
  } catch {
    return [];
  }
}

export function saveMapSecrets(userId: string, found: MapSecretId[]) {
  AsyncStorage.setItem(key(userId), JSON.stringify(found)).catch(() => {});
}
