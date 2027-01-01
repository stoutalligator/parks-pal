import { activeTheme } from '@/theme/themeStore';

// Felt patch art, rendered to images by the scripts in docs/mocks/badges-src.
// `large` has stitching and numbers; `small` is the simpler cut for slots
// under about 80pt; the locked pair is unsewn felt for light and dark themes.
export type BadgeVariant = 'large' | 'small' | 'locked';

interface BadgeArt {
  large: number;
  small: number;
  locked: number;
  lockedDark: number;
}

const BADGE_IMAGES: Record<string, BadgeArt> = {
  'first-park': {
    large: require('@/assets/badges/badge-first-park.webp'),
    small: require('@/assets/badges/badge-first-park-sm.webp'),
    locked: require('@/assets/badges/badge-first-park-locked.webp'),
    lockedDark: require('@/assets/badges/badge-first-park-locked-dark.webp'),
  },
  'parks-5': {
    large: require('@/assets/badges/badge-parks-5.webp'),
    small: require('@/assets/badges/badge-parks-5-sm.webp'),
    locked: require('@/assets/badges/badge-parks-5-locked.webp'),
    lockedDark: require('@/assets/badges/badge-parks-5-locked-dark.webp'),
  },
  'parks-10': {
    large: require('@/assets/badges/badge-parks-10.webp'),
    small: require('@/assets/badges/badge-parks-10-sm.webp'),
    locked: require('@/assets/badges/badge-parks-10-locked.webp'),
    lockedDark: require('@/assets/badges/badge-parks-10-locked-dark.webp'),
  },
  'parks-25': {
    large: require('@/assets/badges/badge-parks-25.webp'),
    small: require('@/assets/badges/badge-parks-25-sm.webp'),
    locked: require('@/assets/badges/badge-parks-25-locked.webp'),
    lockedDark: require('@/assets/badges/badge-parks-25-locked-dark.webp'),
  },
  'parks-50': {
    large: require('@/assets/badges/badge-parks-50.webp'),
    small: require('@/assets/badges/badge-parks-50-sm.webp'),
    locked: require('@/assets/badges/badge-parks-50-locked.webp'),
    lockedDark: require('@/assets/badges/badge-parks-50-locked-dark.webp'),
  },
  'parks-all': {
    large: require('@/assets/badges/badge-parks-all.webp'),
    small: require('@/assets/badges/badge-parks-all-sm.webp'),
    locked: require('@/assets/badges/badge-parks-all-locked.webp'),
    lockedDark: require('@/assets/badges/badge-parks-all-locked-dark.webp'),
  },
  hiker: {
    large: require('@/assets/badges/badge-hiker.webp'),
    small: require('@/assets/badges/badge-hiker-sm.webp'),
    locked: require('@/assets/badges/badge-hiker-locked.webp'),
    lockedDark: require('@/assets/badges/badge-hiker-locked-dark.webp'),
  },
  camper: {
    large: require('@/assets/badges/badge-camper.webp'),
    small: require('@/assets/badges/badge-camper-sm.webp'),
    locked: require('@/assets/badges/badge-camper-locked.webp'),
    lockedDark: require('@/assets/badges/badge-camper-locked-dark.webp'),
  },
  wildlife: {
    large: require('@/assets/badges/badge-wildlife.webp'),
    small: require('@/assets/badges/badge-wildlife-sm.webp'),
    locked: require('@/assets/badges/badge-wildlife-locked.webp'),
    lockedDark: require('@/assets/badges/badge-wildlife-locked-dark.webp'),
  },
  photographer: {
    large: require('@/assets/badges/badge-photographer.webp'),
    small: require('@/assets/badges/badge-photographer-sm.webp'),
    locked: require('@/assets/badges/badge-photographer-locked.webp'),
    lockedDark: require('@/assets/badges/badge-photographer-locked-dark.webp'),
  },
  sunrise: {
    large: require('@/assets/badges/badge-sunrise.webp'),
    small: require('@/assets/badges/badge-sunrise-sm.webp'),
    locked: require('@/assets/badges/badge-sunrise-locked.webp'),
    lockedDark: require('@/assets/badges/badge-sunrise-locked-dark.webp'),
  },
  'road-tripper': {
    large: require('@/assets/badges/badge-road-tripper.webp'),
    small: require('@/assets/badges/badge-road-tripper-sm.webp'),
    locked: require('@/assets/badges/badge-road-tripper-locked.webp'),
    lockedDark: require('@/assets/badges/badge-road-tripper-locked-dark.webp'),
  },
  'mountain-region': {
    large: require('@/assets/badges/badge-mountain-region.webp'),
    small: require('@/assets/badges/badge-mountain-region-sm.webp'),
    locked: require('@/assets/badges/badge-mountain-region-locked.webp'),
    lockedDark: require('@/assets/badges/badge-mountain-region-locked-dark.webp'),
  },
  'northeast-region': {
    large: require('@/assets/badges/badge-northeast-region.webp'),
    small: require('@/assets/badges/badge-northeast-region-sm.webp'),
    locked: require('@/assets/badges/badge-northeast-region-locked.webp'),
    lockedDark: require('@/assets/badges/badge-northeast-region-locked-dark.webp'),
  },
  'utah-five': {
    large: require('@/assets/badges/badge-utah-five.webp'),
    small: require('@/assets/badges/badge-utah-five-sm.webp'),
    locked: require('@/assets/badges/badge-utah-five-locked.webp'),
    lockedDark: require('@/assets/badges/badge-utah-five-locked-dark.webp'),
  },
  coastal: {
    large: require('@/assets/badges/badge-coastal.webp'),
    small: require('@/assets/badges/badge-coastal-sm.webp'),
    locked: require('@/assets/badges/badge-coastal-locked.webp'),
    lockedDark: require('@/assets/badges/badge-coastal-locked-dark.webp'),
  },
  'memory-keeper': {
    large: require('@/assets/badges/badge-memory-keeper.webp'),
    small: require('@/assets/badges/badge-memory-keeper-sm.webp'),
    locked: require('@/assets/badges/badge-memory-keeper-locked.webp'),
    lockedDark: require('@/assets/badges/badge-memory-keeper-locked-dark.webp'),
  },
  'adventure-awaits': {
    large: require('@/assets/badges/badge-adventure-awaits.webp'),
    small: require('@/assets/badges/badge-adventure-awaits-sm.webp'),
    locked: require('@/assets/badges/badge-adventure-awaits-locked.webp'),
    lockedDark: require('@/assets/badges/badge-adventure-awaits-locked-dark.webp'),
  },
  'miles-25': {
    large: require('@/assets/badges/badge-miles-25.webp'),
    small: require('@/assets/badges/badge-miles-25-sm.webp'),
    locked: require('@/assets/badges/badge-miles-25-locked.webp'),
    lockedDark: require('@/assets/badges/badge-miles-25-locked-dark.webp'),
  },
  'miles-100': {
    large: require('@/assets/badges/badge-miles-100.webp'),
    small: require('@/assets/badges/badge-miles-100-sm.webp'),
    locked: require('@/assets/badges/badge-miles-100-locked.webp'),
    lockedDark: require('@/assets/badges/badge-miles-100-locked-dark.webp'),
  },
  'miles-250': {
    large: require('@/assets/badges/badge-miles-250.webp'),
    small: require('@/assets/badges/badge-miles-250-sm.webp'),
    locked: require('@/assets/badges/badge-miles-250-locked.webp'),
    lockedDark: require('@/assets/badges/badge-miles-250-locked-dark.webp'),
  },
  'miles-500': {
    large: require('@/assets/badges/badge-miles-500.webp'),
    small: require('@/assets/badges/badge-miles-500-sm.webp'),
    locked: require('@/assets/badges/badge-miles-500-locked.webp'),
    lockedDark: require('@/assets/badges/badge-miles-500-locked-dark.webp'),
  },
  'miles-1000': {
    large: require('@/assets/badges/badge-miles-1000.webp'),
    small: require('@/assets/badges/badge-miles-1000-sm.webp'),
    locked: require('@/assets/badges/badge-miles-1000-locked.webp'),
    lockedDark: require('@/assets/badges/badge-miles-1000-locked-dark.webp'),
  },
  'elevation-1000': {
    large: require('@/assets/badges/badge-elevation-1000.webp'),
    small: require('@/assets/badges/badge-elevation-1000-sm.webp'),
    locked: require('@/assets/badges/badge-elevation-1000-locked.webp'),
    lockedDark: require('@/assets/badges/badge-elevation-1000-locked-dark.webp'),
  },
  'elevation-5000': {
    large: require('@/assets/badges/badge-elevation-5000.webp'),
    small: require('@/assets/badges/badge-elevation-5000-sm.webp'),
    locked: require('@/assets/badges/badge-elevation-5000-locked.webp'),
    lockedDark: require('@/assets/badges/badge-elevation-5000-locked-dark.webp'),
  },
  'elevation-15000': {
    large: require('@/assets/badges/badge-elevation-15000.webp'),
    small: require('@/assets/badges/badge-elevation-15000-sm.webp'),
    locked: require('@/assets/badges/badge-elevation-15000-locked.webp'),
    lockedDark: require('@/assets/badges/badge-elevation-15000-locked-dark.webp'),
  },
  'elevation-30000': {
    large: require('@/assets/badges/badge-elevation-30000.webp'),
    small: require('@/assets/badges/badge-elevation-30000-sm.webp'),
    locked: require('@/assets/badges/badge-elevation-30000-locked.webp'),
    lockedDark: require('@/assets/badges/badge-elevation-30000-locked-dark.webp'),
  },
  'elevation-60000': {
    large: require('@/assets/badges/badge-elevation-60000.webp'),
    small: require('@/assets/badges/badge-elevation-60000-sm.webp'),
    locked: require('@/assets/badges/badge-elevation-60000-locked.webp'),
    lockedDark: require('@/assets/badges/badge-elevation-60000-locked-dark.webp'),
  },
  'channel-islands-fox': {
    large: require('@/assets/badges/badge-channel-islands-fox.webp'),
    small: require('@/assets/badges/badge-channel-islands-fox-sm.webp'),
    locked: require('@/assets/badges/badge-channel-islands-fox-locked.webp'),
    lockedDark: require('@/assets/badges/badge-channel-islands-fox-locked-dark.webp'),
  },
  'acadia-puffin': {
    large: require('@/assets/badges/badge-acadia-puffin.webp'),
    small: require('@/assets/badges/badge-acadia-puffin-sm.webp'),
    locked: require('@/assets/badges/badge-acadia-puffin-locked.webp'),
    lockedDark: require('@/assets/badges/badge-acadia-puffin-locked-dark.webp'),
  },
  'yellowstone-wolf': {
    large: require('@/assets/badges/badge-yellowstone-wolf.webp'),
    small: require('@/assets/badges/badge-yellowstone-wolf-sm.webp'),
    locked: require('@/assets/badges/badge-yellowstone-wolf-locked.webp'),
    lockedDark: require('@/assets/badges/badge-yellowstone-wolf-locked-dark.webp'),
  },
  'pinnacles-condor': {
    large: require('@/assets/badges/badge-pinnacles-condor.webp'),
    small: require('@/assets/badges/badge-pinnacles-condor-sm.webp'),
    locked: require('@/assets/badges/badge-pinnacles-condor-locked.webp'),
    lockedDark: require('@/assets/badges/badge-pinnacles-condor-locked-dark.webp'),
  },
  'everglades-manatee': {
    large: require('@/assets/badges/badge-everglades-manatee.webp'),
    small: require('@/assets/badges/badge-everglades-manatee-sm.webp'),
    locked: require('@/assets/badges/badge-everglades-manatee-locked.webp'),
    lockedDark: require('@/assets/badges/badge-everglades-manatee-locked-dark.webp'),
  },
  'half-dome': {
    large: require('@/assets/badges/badge-half-dome.webp'),
    small: require('@/assets/badges/badge-half-dome-sm.webp'),
    locked: require('@/assets/badges/badge-half-dome-locked.webp'),
    lockedDark: require('@/assets/badges/badge-half-dome-locked-dark.webp'),
  },
  'near-death': {
    large: require('@/assets/badges/badge-near-death.webp'),
    small: require('@/assets/badges/badge-near-death-sm.webp'),
    locked: require('@/assets/badges/badge-near-death-locked.webp'),
    lockedDark: require('@/assets/badges/badge-near-death-locked-dark.webp'),
  },
  'canyonlands-needles': {
    large: require('@/assets/badges/badge-canyonlands-needles.webp'),
    small: require('@/assets/badges/badge-canyonlands-needles-sm.webp'),
    locked: require('@/assets/badges/badge-canyonlands-needles-locked.webp'),
    lockedDark: require('@/assets/badges/badge-canyonlands-needles-locked-dark.webp'),
  },
  'capitol-reef-apples': {
    large: require('@/assets/badges/badge-capitol-reef-apples.webp'),
    small: require('@/assets/badges/badge-capitol-reef-apples-sm.webp'),
    locked: require('@/assets/badges/badge-capitol-reef-apples-locked.webp'),
    lockedDark: require('@/assets/badges/badge-capitol-reef-apples-locked-dark.webp'),
  },
  'delicate-arch': {
    large: require('@/assets/badges/badge-delicate-arch.webp'),
    small: require('@/assets/badges/badge-delicate-arch-sm.webp'),
    locked: require('@/assets/badges/badge-delicate-arch-locked.webp'),
    lockedDark: require('@/assets/badges/badge-delicate-arch-locked-dark.webp'),
  },
  'hoodoo-queen': {
    large: require('@/assets/badges/badge-hoodoo-queen.webp'),
    small: require('@/assets/badges/badge-hoodoo-queen-sm.webp'),
    locked: require('@/assets/badges/badge-hoodoo-queen-locked.webp'),
    lockedDark: require('@/assets/badges/badge-hoodoo-queen-locked-dark.webp'),
  },
  'grand-canyon-both-rims': {
    large: require('@/assets/badges/badge-grand-canyon-both-rims.webp'),
    small: require('@/assets/badges/badge-grand-canyon-both-rims-sm.webp'),
    locked: require('@/assets/badges/badge-grand-canyon-both-rims-locked.webp'),
    lockedDark: require('@/assets/badges/badge-grand-canyon-both-rims-locked-dark.webp'),
  },
  'night-owl': {
    large: require('@/assets/badges/badge-night-owl.webp'),
    small: require('@/assets/badges/badge-night-owl-sm.webp'),
    locked: require('@/assets/badges/badge-night-owl-locked.webp'),
    lockedDark: require('@/assets/badges/badge-night-owl-locked-dark.webp'),
  },
  'globe-trotter': {
    large: require('@/assets/badges/badge-globe-trotter.webp'),
    small: require('@/assets/badges/badge-globe-trotter-sm.webp'),
    locked: require('@/assets/badges/badge-globe-trotter-locked.webp'),
    lockedDark: require('@/assets/badges/badge-globe-trotter-locked-dark.webp'),
  },
  'off-the-map': {
    large: require('@/assets/badges/badge-off-the-map.webp'),
    small: require('@/assets/badges/badge-off-the-map-sm.webp'),
    locked: require('@/assets/badges/badge-off-the-map-locked.webp'),
    lockedDark: require('@/assets/badges/badge-off-the-map-locked-dark.webp'),
  },
  'wildflower-finder': {
    large: require('@/assets/badges/badge-wildflower-finder.webp'),
    small: require('@/assets/badges/badge-wildflower-finder-sm.webp'),
    locked: require('@/assets/badges/badge-wildflower-finder-locked.webp'),
    lockedDark: require('@/assets/badges/badge-wildflower-finder-locked-dark.webp'),
  },
  'among-giants': {
    large: require('@/assets/badges/badge-among-giants.webp'),
    small: require('@/assets/badges/badge-among-giants-sm.webp'),
    locked: require('@/assets/badges/badge-among-giants-locked.webp'),
    lockedDark: require('@/assets/badges/badge-among-giants-locked-dark.webp'),
  },
  'bear-aware': {
    large: require('@/assets/badges/badge-bear-aware.webp'),
    small: require('@/assets/badges/badge-bear-aware-sm.webp'),
    locked: require('@/assets/badges/badge-bear-aware-locked.webp'),
    lockedDark: require('@/assets/badges/badge-bear-aware-locked-dark.webp'),
  },
  'birder': {
    large: require('@/assets/badges/badge-birder.webp'),
    small: require('@/assets/badges/badge-birder-sm.webp'),
    locked: require('@/assets/badges/badge-birder-locked.webp'),
    lockedDark: require('@/assets/badges/badge-birder-locked-dark.webp'),
  },
  'paddler': {
    large: require('@/assets/badges/badge-paddler.webp'),
    small: require('@/assets/badges/badge-paddler-sm.webp'),
    locked: require('@/assets/badges/badge-paddler-locked.webp'),
    lockedDark: require('@/assets/badges/badge-paddler-locked-dark.webp'),
  },
  'four-seasons': {
    large: require('@/assets/badges/badge-four-seasons.webp'),
    small: require('@/assets/badges/badge-four-seasons-sm.webp'),
    locked: require('@/assets/badges/badge-four-seasons-locked.webp'),
    lockedDark: require('@/assets/badges/badge-four-seasons-locked-dark.webp'),
  },
  'snow-day': {
    large: require('@/assets/badges/badge-snow-day.webp'),
    small: require('@/assets/badges/badge-snow-day-sm.webp'),
    locked: require('@/assets/badges/badge-snow-day-locked.webp'),
    lockedDark: require('@/assets/badges/badge-snow-day-locked-dark.webp'),
  },
  'rain-or-shine': {
    large: require('@/assets/badges/badge-rain-or-shine.webp'),
    small: require('@/assets/badges/badge-rain-or-shine-sm.webp'),
    locked: require('@/assets/badges/badge-rain-or-shine-locked.webp'),
    lockedDark: require('@/assets/badges/badge-rain-or-shine-locked-dark.webp'),
  },
  'golden-hour': {
    large: require('@/assets/badges/badge-golden-hour.webp'),
    small: require('@/assets/badges/badge-golden-hour-sm.webp'),
    locked: require('@/assets/badges/badge-golden-hour-locked.webp'),
    lockedDark: require('@/assets/badges/badge-golden-hour-locked-dark.webp'),
  },
  'island-hopper': {
    large: require('@/assets/badges/badge-island-hopper.webp'),
    small: require('@/assets/badges/badge-island-hopper-sm.webp'),
    locked: require('@/assets/badges/badge-island-hopper-locked.webp'),
    lockedDark: require('@/assets/badges/badge-island-hopper-locked-dark.webp'),
  },
  'desert-rat': {
    large: require('@/assets/badges/badge-desert-rat.webp'),
    small: require('@/assets/badges/badge-desert-rat-sm.webp'),
    locked: require('@/assets/badges/badge-desert-rat-locked.webp'),
    lockedDark: require('@/assets/badges/badge-desert-rat-locked-dark.webp'),
  },
  'underground': {
    large: require('@/assets/badges/badge-underground.webp'),
    small: require('@/assets/badges/badge-underground-sm.webp'),
    locked: require('@/assets/badges/badge-underground-locked.webp'),
    lockedDark: require('@/assets/badges/badge-underground-locked-dark.webp'),
  },
  'dark-sky-collector': {
    large: require('@/assets/badges/badge-dark-sky-collector.webp'),
    small: require('@/assets/badges/badge-dark-sky-collector-sm.webp'),
    locked: require('@/assets/badges/badge-dark-sky-collector-locked.webp'),
    lockedDark: require('@/assets/badges/badge-dark-sky-collector-locked-dark.webp'),
  },
  'california-dreaming': {
    large: require('@/assets/badges/badge-california-dreaming.webp'),
    small: require('@/assets/badges/badge-california-dreaming-sm.webp'),
    locked: require('@/assets/badges/badge-california-dreaming-locked.webp'),
    lockedDark: require('@/assets/badges/badge-california-dreaming-locked-dark.webp'),
  },
  'old-friend': {
    large: require('@/assets/badges/badge-old-friend.webp'),
    small: require('@/assets/badges/badge-old-friend-sm.webp'),
    locked: require('@/assets/badges/badge-old-friend-locked.webp'),
    lockedDark: require('@/assets/badges/badge-old-friend-locked-dark.webp'),
  },
  'long-weekend': {
    large: require('@/assets/badges/badge-long-weekend.webp'),
    small: require('@/assets/badges/badge-long-weekend-sm.webp'),
    locked: require('@/assets/badges/badge-long-weekend-locked.webp'),
    lockedDark: require('@/assets/badges/badge-long-weekend-locked-dark.webp'),
  },
  'trail-collector': {
    large: require('@/assets/badges/badge-trail-collector.webp'),
    small: require('@/assets/badges/badge-trail-collector-sm.webp'),
    locked: require('@/assets/badges/badge-trail-collector-locked.webp'),
    lockedDark: require('@/assets/badges/badge-trail-collector-locked-dark.webp'),
  },
  'early-bird': {
    large: require('@/assets/badges/badge-early-bird.webp'),
    small: require('@/assets/badges/badge-early-bird-sm.webp'),
    locked: require('@/assets/badges/badge-early-bird-locked.webp'),
    lockedDark: require('@/assets/badges/badge-early-bird-locked-dark.webp'),
  },
  'new-years-hiker': {
    large: require('@/assets/badges/badge-new-years-hiker.webp'),
    small: require('@/assets/badges/badge-new-years-hiker-sm.webp'),
    locked: require('@/assets/badges/badge-new-years-hiker-locked.webp'),
    lockedDark: require('@/assets/badges/badge-new-years-hiker-locked-dark.webp'),
  },
  'moose-on-the-loose': {
    large: require('@/assets/badges/badge-moose-on-the-loose.webp'),
    small: require('@/assets/badges/badge-moose-on-the-loose-sm.webp'),
    locked: require('@/assets/badges/badge-moose-on-the-loose-locked.webp'),
    lockedDark: require('@/assets/badges/badge-moose-on-the-loose-locked-dark.webp'),
  },
  'perfect-trip': {
    large: require('@/assets/badges/badge-perfect-trip.webp'),
    small: require('@/assets/badges/badge-perfect-trip-sm.webp'),
    locked: require('@/assets/badges/badge-perfect-trip-locked.webp'),
    lockedDark: require('@/assets/badges/badge-perfect-trip-locked-dark.webp'),
  },
};

const ART_LIST = Object.values(BADGE_IMAGES);

function hashString(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i++) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  }
  return hash;
}

// Any badge id missing from BADGE_IMAGES (shouldn't happen once art is kept
// in sync with src/data/badges.ts) borrows a stable, hashed pick from the
// existing set rather than showing a single generic placeholder.
export function getBadgeImage(badgeId: string, variant: BadgeVariant = 'large'): number {
  const art = BADGE_IMAGES[badgeId] ?? ART_LIST[hashString(badgeId) % ART_LIST.length];
  if (variant === 'locked' && activeTheme().dark) return art.lockedDark;
  return art[variant];
}
