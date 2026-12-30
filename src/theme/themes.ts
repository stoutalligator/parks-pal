import { colors } from './colors';

export type ThemeColors = typeof colors;
export type ThemeId = 'forest' | 'canyon' | 'glacier' | 'night' | 'poster' | 'wildflower' | 'granite';

export interface Theme {
  id: ThemeId;
  name: string;
  dark: boolean;
  colors: ThemeColors;
}

// Taken before any saved theme is applied, so this is always the original set.
const classic: ThemeColors = { ...colors };

interface Seed {
  page: string;
  surface: string;
  ink: string;
  muted: string;
  main: string;
  onMain: string;
  accent: string;
}

// `amount` of `over` laid on `base`. Both are #RRGGBB.
function mix(base: string, over: string, amount: number): string {
  const channel = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  const out = [0, 1, 2].map((i) => Math.round(channel(base, i) * (1 - amount) + channel(over, i) * amount));
  return `#${out.map((n) => n.toString(16).padStart(2, '0')).join('')}`;
}

// Status, difficulty and map colors carry meaning, so light themes leave them
// as they are. Only the frame around them changes.
function build(seed: Seed, dark = false): ThemeColors {
  const { page, surface, ink, muted, main, onMain, accent } = seed;
  const card = dark ? surface : classic.surface;
  const textMuted = mix(muted, page, 0.3);
  return {
    ...classic,
    background: page,
    surface: card,
    surfaceWarm: surface,
    cream: dark ? mix(page, accent, 0.22) : mix(surface, accent, 0.28),
    primary: main,
    primaryLight: mix(main, '#FFFFFF', 0.15),
    primaryTint: mix(page, main, dark ? 0.18 : 0.09),
    accent,
    onPrimary: onMain,
    textPrimary: ink,
    textSecondary: muted,
    textMuted,
    brownDark: dark ? mix(accent, '#FFFFFF', 0.4) : mix(ink, accent, 0.25),
    border: mix(page, ink, 0.12),
    divider: mix(page, ink, 0.08),
    overlay: dark ? 'rgba(4, 6, 16, 0.65)' : 'rgba(20, 24, 30, 0.5)',
    tabActive: main,
    tabInactive: textMuted,
    tabBackground: card,
    ...(dark && {
      brown: '#D9B98A',
      skyTint: mix(page, classic.sky, 0.16),
      skyDark: '#BFE0EE',
      roseTint: mix(page, classic.rose, 0.2),
      roseDark: '#F0BDB4',
      orangeDark: '#F2B08A',
      // Brighter status badges, to stand out from the moonlit map.
      visited: '#4FD66B',
      bucketList: '#FF8A2A',
      planned: '#4DA3FF',
      pinEdge: '#05081A',
      pinRim: '#E8EAF6',
      pinIcon: '#05081A',
    }),
  };
}

export const themes: Theme[] = [
  { id: 'forest', name: 'Classic Forest', dark: false, colors: classic },
  {
    id: 'canyon',
    name: 'Canyon Sunset',
    dark: false,
    colors: build({ page: '#FFFFFF', surface: '#FBF3EF', ink: '#33202E', muted: '#7C6473', main: '#B8482E', onMain: '#FFF6EE', accent: '#D9713F' }),
  },
  {
    id: 'glacier',
    name: 'Glacier Lake',
    dark: false,
    colors: build({ page: '#F4F9FB', surface: '#E6F1F5', ink: '#0F2F3D', muted: '#54717F', main: '#12607A', onMain: '#F2FBFF', accent: '#E8735A' }),
  },
  {
    id: 'night',
    name: 'Night Sky',
    dark: true,
    colors: build({ page: '#121A33', surface: '#1C2647', ink: '#F3F1FF', muted: '#A9AFD0', main: '#F2B441', onMain: '#1B1F38', accent: '#F2708A' }, true),
  },
  {
    id: 'poster',
    name: 'Park Poster',
    dark: false,
    colors: build({ page: '#FAFAF8', surface: '#EFF0EE', ink: '#1F2A37', muted: '#636E7A', main: '#C33D32', onMain: '#FFF7EF', accent: '#E9B23C' }),
  },
  {
    id: 'wildflower',
    name: 'Wildflower',
    dark: false,
    colors: build({ page: '#FFFFFF', surface: '#F6F2FB', ink: '#2A1B45', muted: '#6E6288', main: '#6A3FA0', onMain: '#FBF6FF', accent: '#E54D7A' }),
  },
  {
    id: 'granite',
    name: 'Granite',
    dark: false,
    colors: build({ page: '#FFFFFF', surface: '#F3F4F5', ink: '#171A1F', muted: '#666D78', main: '#1F242C', onMain: '#FFFFFF', accent: '#FF7A2F' }),
  },
];
