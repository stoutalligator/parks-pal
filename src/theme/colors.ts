// Classic Forest values. A saved theme overwrites these in place at startup
// (see themeStore.ts), before any screen has read them.
export const colors = {
  // Backgrounds
  background: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceWarm: '#F6F7F6',
  cream: '#EAD9B7',

  // Brand / Primary
  primary: '#2D5016',
  primaryLight: '#3D6B20',
  primaryTint: '#EEF3E8',

  // Accents
  sage: '#6B8C5A',
  sky: '#A8C5D4',
  skyTint: '#EEF4F7',
  // Readable-as-text shades of sky/orange (the base accents are too light for small text).
  skyDark: '#2F5A6E',
  tan: '#C9A96E',
  orange: '#D4845A',
  orangeDark: '#A35A33',
  rose: '#C4847A',
  // Field Guide bloom pills: a soft rose fill with readable rose text.
  roseTint: '#F7ECE9',
  roseDark: '#8E4F45',
  brown: '#8B6340',
  brownDark: '#5C4028',

  // Text
  textPrimary: '#1C2B13',
  textSecondary: '#5A6B4E',
  textMuted: '#9BA88D',
  textInverse: '#FFFFFF',
  // Text and icons on a `primary` fill; some themes need them dark.
  onPrimary: '#FFFFFF',
  // Highlight color: stamped checks and favorites.
  accent: '#D4845A',

  // Status: the badges on the Home map's pins, and the filter icons that explain them.
  // Strong, unlike hues so they read on the felt map; every light theme shares them.
  visited: '#1E7B34',
  bucketList: '#E4561B',
  planned: '#1F6FD1',
  notVisited: '#C9A96E',
  // The hairline around every pin, then the rim and symbol of a status badge.
  pinEdge: '#1C2B13',
  pinRim: '#FFFFFF',
  pinIcon: '#FFFFFF',

  // UI
  border: '#E2DAD0',
  divider: '#EDE8E0',
  overlay: 'rgba(28, 43, 19, 0.5)',

  // Trail maps
  mapRoute: '#C2521F',
  mapCasing: '#FFFFFF',
  mapTrail: '#7A5232',
  mapRiver: '#5E93AC',
  mapPosition: '#2F7FD1',

  // Tab bar
  tabActive: '#2D5016',
  tabInactive: '#9BA88D',
  tabBackground: '#FFFFFF',
};

export type ColorKey = keyof typeof colors;
