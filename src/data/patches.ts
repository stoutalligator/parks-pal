import type { ExplorerStyle, TripActivity, WeatherType } from '@/types';

// Felt patches for activities and weather, drawn by docs/mocks/tripdetail/patches.py.
export const ACTIVITY_PATCHES: Partial<Record<TripActivity, number>> = {
  Hiking: require('@/assets/patches/hiking.webp'),
  Camping: require('@/assets/patches/camping.webp'),
  Wildlife: require('@/assets/patches/wildlife.webp'),
  Kayaking: require('@/assets/patches/kayaking.webp'),
  'Scenic Drive': require('@/assets/patches/scenic-drive.webp'),
  Photography: require('@/assets/patches/photography.webp'),
  Stargazing: require('@/assets/patches/stargazing.webp'),
  Sunrise: require('@/assets/patches/sunrise.webp'),
  Sunset: require('@/assets/patches/sunset.webp'),
  Viewpoint: require('@/assets/patches/viewpoint.webp'),
  'Apple Picking': require('@/assets/patches/apple-picking.webp'),
};

export const STYLE_PATCHES: Record<ExplorerStyle, number> = {
  'Casual Explorer': ACTIVITY_PATCHES.Wildlife!,
  'Road Tripper': ACTIVITY_PATCHES['Scenic Drive']!,
  Hiker: ACTIVITY_PATCHES.Hiking!,
  Photographer: ACTIVITY_PATCHES.Photography!,
  Camper: ACTIVITY_PATCHES.Camping!,
  Completionist: ACTIVITY_PATCHES.Viewpoint!,
};

export const WEATHER_PATCHES: Record<WeatherType, number> = {
  Sunny: require('@/assets/patches/w-sunny.webp'),
  PartlyCloudy: require('@/assets/patches/w-partly-cloudy.webp'),
  Cloudy: require('@/assets/patches/w-cloudy.webp'),
  Rainy: require('@/assets/patches/w-rainy.webp'),
  Stormy: require('@/assets/patches/w-stormy.webp'),
  Snowy: require('@/assets/patches/w-snowy.webp'),
  FlashFlood: require('@/assets/patches/w-flash-flood.webp'),
  ExtremeHeat: require('@/assets/patches/w-extreme-heat.webp'),
  Foggy: require('@/assets/patches/w-foggy.webp'),
  Windy: require('@/assets/patches/w-windy.webp'),
};
