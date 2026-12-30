import AsyncStorage from '@react-native-async-storage/async-storage';
import { DevSettings, Platform } from 'react-native';
import * as Updates from 'expo-updates';
import { colors } from './colors';
import { Theme, ThemeId, themes } from './themes';

const STORAGE_KEY = 'parkpal.theme';

let active: Theme = themes[0];

export function activeTheme(): Theme {
  return active;
}

// Screens copy colors into their StyleSheets as soon as they're imported, so
// this has to finish before the app's modules are loaded (see index.ts).
export async function applySavedTheme(): Promise<void> {
  try {
    const id = await AsyncStorage.getItem(STORAGE_KEY);
    active = themes.find((theme) => theme.id === id) ?? themes[0];
    Object.assign(colors, active.colors);
  } catch {
    // Unreadable storage just means the default colors.
  }
}

// Saves the choice and restarts the JS so every style is rebuilt. Resolves
// false if the restart couldn't be started; the colors apply next launch.
export async function setTheme(id: ThemeId): Promise<boolean> {
  await AsyncStorage.setItem(STORAGE_KEY, id);
  try {
    if (Platform.OS === 'web') window.location.reload();
    else if (__DEV__) DevSettings.reload();
    else await Updates.reloadAsync();
    return true;
  } catch {
    return false;
  }
}
