import { ComponentType, createElement, useEffect, useState } from 'react';
import { registerRootComponent } from 'expo';
import * as SplashScreen from 'expo-splash-screen';
import { applySavedTheme } from './src/theme/themeStore';

SplashScreen.preventAutoHideAsync().catch(() => {});

// The app is required only after the saved color theme is in place, because
// screens read theme colors as soon as their modules load.
function Root() {
  const [App, setApp] = useState<ComponentType | null>(null);

  useEffect(() => {
    applySavedTheme().finally(() => {
      const loaded: ComponentType = require('./App').default;
      setApp(() => loaded);
    });
  }, []);

  return App ? createElement(App) : null;
}

registerRootComponent(Root);
