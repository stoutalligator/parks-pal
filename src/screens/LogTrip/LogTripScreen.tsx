import React, { useCallback, useEffect, useRef, useState } from 'react';
import { PickChip } from '@/components/Pills';
import { View, Text, Image, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, Dimensions, Platform, NativeSyntheticEvent, NativeScrollEvent, ImageSourcePropType } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import Svg, { Path, Polygon, Circle, Line, Polyline } from 'react-native-svg';
import { useNavigation, useRoute, StackActions } from '@react-navigation/native';
import { useApp } from '@/context/AppContext';
import { colors, spacing, radius, shadows, typography } from '@/theme';
import {
  ActivityType,
  ParkActivityType,
  TripActivity,
  TripTrailEntry,
  TrailDifficulty,
  AnimalRarity,
  TripDayActivity,
  TripDayEntry,
  WeatherType,
  Trail,
  Animal,
  Plant,
  Units,
  TripType,
} from '@/types';
import { getParkGuide } from '@/data/parkGuides';
import PrimaryButton from '@/components/PrimaryButton';
import SecondaryButton from '@/components/SecondaryButton';
import TrailThumb from '@/components/trips/TrailThumb';
import { byPopularity } from '@/data/parkTrails';
import { ANIMAL_ART } from '@/data/animalArt';
import { PLANT_ART } from '@/data/plantArt';
import PhotoCaptionSheet from '@/components/PhotoCaptionSheet';
import { preparePhoto } from '@/lib/photos';
import TripTicket, { TripSheets, PillSwitch } from './TripTicket';
import { showToast } from '@/components/Toast';
import { convertMiles, convertFeet, toMiles, toFeet, distanceLabel, elevationLabel, trailFigures } from '@/utils/units';
import { formatDateRange, addDays, dayCountBetween, parseLocalDate, todayDateString } from '@/utils/dates';
import { successHaptic, selectHaptic } from '@/utils/haptics';
import { MONTH_ABBR, isInBloom } from '@/utils/bloom';
import { FieldGuideIcon, FlowerIcon } from '@/components/FieldGuideIcons';
import Paper from '@/components/Paper';
import TapedPage, { JOURNAL_LINE } from '@/components/trips/TapedPage';
import { photoLimit, spreadNote, toDayByDay, toWholeTrip } from '@/data/tripRules';

type FormMode = 'plan' | 'log' | 'complete';

function BackArrowIcon() {
  return (
    <Svg width={16} height={16} viewBox="0 0 16 16">
      <Path d="M10 2 4 8l6 6" fill="none" stroke={colors.textPrimary} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

function BootIcon({ color, size = 22 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M4 4H11V9L19 12Q21 12.8 21 15V17H4Z"
        fill="none"
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path d="M4 14.5h17" stroke={color} strokeWidth={1.1} strokeLinecap="round" />
      <Path d="M5.3 5.5h4M5.3 7.5h4" stroke={color} strokeWidth={1} strokeLinecap="round" />
    </Svg>
  );
}

function TentIcon({ color, size = 22 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12 3.3 2.6 19.5h18.8L12 3.3z" fill="none" stroke={color} strokeWidth={1.8} strokeLinejoin="round" strokeLinecap="round" />
      <Path d="M12 3.3 8.5 19.5" stroke={color} strokeWidth={1.4} strokeLinecap="round" />
      <Path d="M12 3.3 15.5 19.5" stroke={color} strokeWidth={1.4} strokeLinecap="round" />
      <Path d="M10.2 19.5 12 12.3l1.8 7.2" fill="none" stroke={color} strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M1.5 19.5h21" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
    </Svg>
  );
}

function PawIcon({ color, size = 22 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx="12" cy="15.7" r="5" fill={color} />
      <Circle cx="5.3" cy="9.6" r="2.3" fill={color} />
      <Circle cx="10.6" cy="5.3" r="2.2" fill={color} />
      <Circle cx="15.6" cy="5.3" r="2.2" fill={color} />
      <Circle cx="18.7" cy="9.6" r="2.3" fill={color} />
    </Svg>
  );
}

function PaddleIcon({ color, size = 22 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M5.2 18.8 18.8 5.2" stroke={color} strokeWidth={2.1} strokeLinecap="round" />
      <Path
        d="M2.3 21.7c1.7 0 3.8-.8 4.9-1.9s1.9-3.2 1.9-4.9"
        fill="none"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M21.7 2.3c0 1.7-.8 3.8-1.9 4.9s-3.2 1.9-4.9 1.9"
        fill="none"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx="12" cy="12" r="1.3" fill={color} />
    </Svg>
  );
}

function CarIcon({ color, size = 22 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M4.4 14.6 5.9 9.4a2.2 2.2 0 0 1 2.1-1.6h7.9a2.2 2.2 0 0 1 2.1 1.6l1.5 5.2"
        fill="none"
        stroke={color}
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M2.7 18.9h-.9a1 1 0 0 1-1-1v-2.3a1 1 0 0 1 1-1h20.4a1 1 0 0 1 1 1v2.3a1 1 0 0 1-1 1h-.9"
        fill="none"
        stroke={color}
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path d="M7.9 11.1h8.2" stroke={color} strokeWidth={1.5} strokeLinecap="round" />
      <Circle cx="7" cy="18.9" r="1.9" fill="none" stroke={color} strokeWidth={1.7} />
      <Circle cx="17" cy="18.9" r="1.9" fill="none" stroke={color} strokeWidth={1.7} />
    </Svg>
  );
}

function CameraIcon({ color, size = 22 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M3 8.3A1.8 1.8 0 0 1 4.8 6.5h2.1l1-1.6a1.6 1.6 0 0 1 1.4-.8h5.4a1.6 1.6 0 0 1 1.4.8l1 1.6h2.1A1.8 1.8 0 0 1 21 8.3v9A1.8 1.8 0 0 1 19.2 19H4.8A1.8 1.8 0 0 1 3 17.3z"
        fill="none"
        stroke={color}
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx="12" cy="12.8" r="3.5" fill="none" stroke={color} strokeWidth={1.7} />
      <Circle cx="17.3" cy="9" r="0.6" fill={color} />
    </Svg>
  );
}

function StarIcon({ color, size = 22 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M12 2.4c.4 3.3 1.1 5.4 2.1 6.4s3.1 1.7 6.5 2.1c-3.4.4-5.5 1.1-6.5 2.1s-1.7 3.1-2.1 6.5c-.4-3.4-1.1-5.5-2.1-6.5s-3.1-1.7-6.5-2.1c3.4-.4 5.5-1.1 6.5-2.1s1.7-3.1 2.1-6.4z"
        fill={color}
      />
      <Circle cx="19.3" cy="5" r="1.1" fill={color} />
      <Circle cx="4.3" cy="16.7" r="0.9" fill={color} />
    </Svg>
  );
}

function SunriseIcon({ color, size = 22 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M2 18.6h20" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
      <Path d="M6 18.6a6 6 0 0 1 12 0" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
      <Path
        d="M12 3.4v3.1M5.6 8 7.7 10.1M18.4 8 16.3 10.1"
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
      />
      <Path d="M9.2 15.3 12 12.5l2.8 2.8" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

function SunsetIcon({ color, size = 22 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M2 18.6h20" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
      <Path d="M6 18.6a6 6 0 0 1 12 0" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
      <Path
        d="M12 3.4v3.1M5.6 8 7.7 10.1M18.4 8 16.3 10.1"
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
      />
      <Path d="M9.2 12.5 12 15.3l2.8-2.8" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

function CompassIcon({ color, size = 22 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx="12" cy="12" r="9" fill="none" stroke={color} strokeWidth={1.8} />
      <Path d="M15.3 8.7 13 13l-4.3 2.3L11 11z" fill={color} />
      <Circle cx="12" cy="12" r="1.1" fill={color} />
    </Svg>
  );
}

function BinocularsIcon({ color, size = 22 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx="6.5" cy="15.5" r="4" fill="none" stroke={color} strokeWidth={1.8} />
      <Circle cx="17.5" cy="15.5" r="4" fill="none" stroke={color} strokeWidth={1.8} />
      <Path d="M10.5 15.2h3" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
      <Path d="M3.2 13.2 5.6 5.4a1.6 1.6 0 0 1 3.1.5v5.8M20.8 13.2l-2.4-7.8a1.6 1.6 0 0 0-3.1.5v5.8" fill="none" stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

function AppleIcon({ color, size = 22 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M12 7.6c-1.3-1-3.9-1.5-5.6.2-2 2-1.6 6 .3 9.2 1.3 2.2 2.9 3.6 4.1 3 .7-.3 1.7-.3 2.4 0 1.2.6 2.8-.8 4.1-3 1.9-3.2 2.3-7.2.3-9.2-1.7-1.7-4.3-1.2-5.6-.2z"
        fill="none"
        stroke={color}
        strokeWidth={1.7}
        strokeLinejoin="round"
      />
      <Path d="M12 7.6c0-1.8.6-3.4 1.8-4.6" fill="none" stroke={color} strokeWidth={1.7} strokeLinecap="round" />
      <Path d="M12.6 5.4c1.6-1.4 3.6-1.5 4.8-1-.6 1.6-2.6 2.6-4.8 1z" fill={color} />
    </Svg>
  );
}

const WEATHER_CLOUD_PATH = 'M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z';

export function WeatherSunnyIcon({ color, size = 22 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx="12" cy="12" r="4.2" fill="none" stroke={color} strokeWidth={1.6} />
      <Path
        d="M18.3 12h2.1M16.45 16.45l1.49 1.49M12 18.3v2.1M7.55 16.45l-1.49 1.49M5.7 12H3.6M7.55 7.55 6.06 6.06M12 5.7V3.6M16.45 7.55l1.49-1.49"
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function WeatherPartlyCloudyIcon({ color, size = 22 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx="8.5" cy="8" r="3.2" fill="none" stroke={color} strokeWidth={1.5} />
      <Path
        d="M5.53 10.97 4.4 12.1M4.3 8H2.7M5.53 5.03 4.4 3.9M8.5 3.8V2.2"
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
      />
      <Path
        d={WEATHER_CLOUD_PATH}
        transform="translate(4,4) scale(0.8)"
        fill="none"
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function WeatherCloudyIcon({ color, size = 22 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d={WEATHER_CLOUD_PATH}
        transform="translate(-1,-4) scale(0.55)"
        fill="none"
        stroke={color}
        strokeWidth={1.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d={WEATHER_CLOUD_PATH}
        transform="translate(4,3) scale(0.85)"
        fill="none"
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function WeatherRainyIcon({ color, size = 22 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d={WEATHER_CLOUD_PATH}
        transform="translate(3,-2) scale(0.75)"
        fill="none"
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M8 15 6.5 19M12 15l-1.5 4M16 15l-1.5 4"
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function WeatherStormyIcon({ color, size = 22 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d={WEATHER_CLOUD_PATH}
        transform="translate(3,-2) scale(0.75)"
        fill="none"
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path d="M13 14 9.5 18.5h2.3L10.8 22 15 16.5h-2.4z" fill={color} />
    </Svg>
  );
}

export function WeatherSnowyIcon({ color, size = 22 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d={WEATHER_CLOUD_PATH}
        transform="translate(3,-2) scale(0.75)"
        fill="none"
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M7.5 15.4v2.2M6.4 16.5h2.2M6.62 15.62l1.76 1.76M8.38 15.62 6.62 17.38M12 16.7v2.6M10.7 18h2.6M10.86 16.86l1.28 1.28M12.14 16.86l-1.28 1.28M16.5 15.4v2.2M15.4 16.5h2.2M15.62 15.62l1.76 1.76M17.38 15.62l-1.76 1.76"
        stroke={color}
        strokeWidth={1.3}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function WeatherFlashFloodIcon({ color, size = 22 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d={WEATHER_CLOUD_PATH}
        transform="translate(3,-3) scale(0.7)"
        fill="none"
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path d="M8.5 11.2 7.7 13M12.5 11.2l-.8 1.8M16.5 11.2l-.8 1.8" stroke={color} strokeWidth={1.4} strokeLinecap="round" />
      <Path
        d="M2.5 17c1.6 0 1.6-1.2 3.2-1.2s1.6 1.2 3.2 1.2 1.6-1.2 3.2-1.2 1.6 1.2 3.2 1.2 1.6-1.2 3.2-1.2 1.6 1.2 3 1.2M2.5 20.6c1.6 0 1.6-1.2 3.2-1.2s1.6 1.2 3.2 1.2 1.6-1.2 3.2-1.2 1.6 1.2 3.2 1.2 1.6-1.2 3.2-1.2 1.6 1.2 3 1.2"
        fill="none"
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function WeatherExtremeHeatIcon({ color, size = 22 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M8 4.5a2 2 0 0 1 4 0v9.3a3.8 3.8 0 1 1-4 0z"
        fill="none"
        stroke={color}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      <Circle cx="10" cy="17" r="1.7" fill={color} />
      <Path d="M10 15.3V8" stroke={color} strokeWidth={1.6} strokeLinecap="round" />
      <Path d="M15.5 6.5h2.5M15.5 10h4M15.5 13.5h2.5" stroke={color} strokeWidth={1.5} strokeLinecap="round" />
    </Svg>
  );
}

export function WeatherFoggyIcon({ color, size = 22 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d={WEATHER_CLOUD_PATH}
        transform="translate(3,-3) scale(0.7)"
        fill="none"
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path d="M3 15h13M6 18.2h15M3 21.4h12" stroke={color} strokeWidth={1.6} strokeLinecap="round" />
    </Svg>
  );
}

export function WeatherWindyIcon({ color, size = 22 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M2.5 9h11.3a2.7 2.7 0 1 0-2.6-3.3M2.5 13h16.2a2.8 2.8 0 1 1-2.6 3.6M2.5 17h8.5"
        fill="none"
        stroke={color}
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function TreeIcon({ color, size = 18 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20">
      <Polygon points="10,2 4,10 7,10 3,15 8,15 8,18 12,18 12,15 17,15 13,10 16,10" fill={color} />
    </Svg>
  );
}

function CloseIcon({ color, size = 10 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 10 10">
      <Line x1="1" y1="1" x2="9" y2="9" stroke={color} strokeWidth={1.6} strokeLinecap="round" />
      <Line x1="9" y1="1" x2="1" y2="9" stroke={color} strokeWidth={1.6} strokeLinecap="round" />
    </Svg>
  );
}

function JournalIcon({ color }: { color: string }) {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24">
      <Path d="M6 3h12v18H6zM9 8h6M9 12h6M9 16h3" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

function CheckIcon({ color, size = 14 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 12 12">
      <Polyline points="2,6 5,9 10,3" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

const TRAILS_SHOWN = 8;
const RARITY_RANK: Record<AnimalRarity, number> = { Common: 0, Uncommon: 1, Rare: 2 };

const ACTIVITIES: { label: ActivityType; render: (color: string) => React.ReactElement }[] = [
  { label: 'Hiking', render: (c) => <BootIcon color={c} /> },
  { label: 'Camping', render: (c) => <TentIcon color={c} /> },
  { label: 'Wildlife', render: (c) => <PawIcon color={c} /> },
  { label: 'Kayaking', render: (c) => <PaddleIcon color={c} /> },
  { label: 'Scenic Drive', render: (c) => <CarIcon color={c} /> },
  { label: 'Photography', render: (c) => <CameraIcon color={c} /> },
  { label: 'Stargazing', render: (c) => <StarIcon color={c} /> },
  { label: 'Sunrise', render: (c) => <SunriseIcon color={c} /> },
  { label: 'Sunset', render: (c) => <SunsetIcon color={c} /> },
  { label: 'Viewpoint', render: (c) => <BinocularsIcon color={c} /> },
  { label: 'Other', render: (c) => <CompassIcon color={c} /> },
];

const WEATHER_OPTIONS: { type: WeatherType; label: string; render: (color: string) => React.ReactElement }[] = [
  { type: 'Sunny', label: 'Sunny', render: (c) => <WeatherSunnyIcon color={c} /> },
  { type: 'PartlyCloudy', label: 'Partly Cloudy', render: (c) => <WeatherPartlyCloudyIcon color={c} /> },
  { type: 'Cloudy', label: 'Cloudy', render: (c) => <WeatherCloudyIcon color={c} /> },
  { type: 'Rainy', label: 'Rainy', render: (c) => <WeatherRainyIcon color={c} /> },
  { type: 'Stormy', label: 'Stormy', render: (c) => <WeatherStormyIcon color={c} /> },
  { type: 'Snowy', label: 'Snowy', render: (c) => <WeatherSnowyIcon color={c} /> },
  { type: 'FlashFlood', label: 'Flash Flood', render: (c) => <WeatherFlashFloodIcon color={c} /> },
  { type: 'ExtremeHeat', label: 'Extreme Heat', render: (c) => <WeatherExtremeHeatIcon color={c} /> },
  { type: 'Foggy', label: 'Foggy / Smoky', render: (c) => <WeatherFoggyIcon color={c} /> },
  { type: 'Windy', label: 'Windy', render: (c) => <WeatherWindyIcon color={c} /> },
];

const PARK_ACTIVITY_ICONS: Record<ParkActivityType, (color: string) => React.ReactElement> = {
  'Apple Picking': (c) => <AppleIcon color={c} />,
};

function viewpointPlaceholder(activity: TripActivity): string {
  if (activity === 'Other') return 'What did you do? (optional)';
  if (activity === 'Viewpoint') return 'Which viewpoints? e.g. Sunset Point (optional)';
  return 'Where? (optional)';
}

function RatingStarIcon({ filled, size = 26 }: { filled: boolean; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Polygon
        points="12,2 14.9,9 22.5,9.3 16.4,14 18.5,21.3 12,17.1 5.5,21.3 7.6,14 1.5,9.3 9.1,9"
        fill={filled ? colors.orange : colors.border}
      />
    </Svg>
  );
}

// Per-day form state — one of these per calendar day of the trip, lifted up
// into LogTripScreen's `dayEntries` map so Save can assemble the full
// TripDayEntry[] the same shape AppContext expects.
interface DayFormState {
  activities: TripDayActivity[];
  trails: TripTrailEntry[];
  wildlife: string[];
  flora: string[];
  weather?: WeatherType;
  journal?: string;
  rating?: number;
}

function emptyDay(): DayFormState {
  return { activities: [], trails: [], wildlife: [], flora: [] };
}

/** Day number for things added to the trip as a whole rather than to one day. */
const WHOLE_TRIP = 0;

const hasContent = (e: DayFormState | undefined) =>
  !!e && (e.activities.length + e.trails.length + e.wildlife.length + e.flora.length > 0 || !!e.weather || !!e.journal?.trim() || !!e.rating);

const countItems = (e: DayFormState) => e.activities.length + e.trails.length + e.wildlife.length + e.flora.length + (e.weather ? 1 : 0) + (e.journal?.trim() ? 1 : 0) + (e.rating ? 1 : 0);

// A trip opens on the whole-trip page when that's all it has.
const startsByDay = (trip: { days?: TripDayEntry[]; notes?: string } | undefined) =>
  !!trip?.days?.some((d) => d.dayNumber !== WHOLE_TRIP) || (!trip?.days?.length && !trip?.notes?.trim());

type Pages = { notes: string; rating: number; days: Record<number, DayFormState>; photoDays: (number | null)[] };

const SCREEN_WIDTH = Dimensions.get('window').width;
const PAGE_WIDTH = SCREEN_WIDTH - spacing.xl * 2;
const DAY_TAB_WIDTH = 64;
const MAX_NOTES_LENGTH = 1000;

interface DayPageProps {
  mode: FormMode;
  units: Units;
  parkTrails: Trail[];
  parkAnimals: Animal[];
  parkPlants: Plant[];
  /** Calendar month of this day (1 = January), for the in-bloom dots. */
  month: number;
  parkActivities: ParkActivityType[];
  value: DayFormState;
  onChange: (next: DayFormState) => void;
  width: number;
  tab: DayTab;
  onTab: (tab: DayTab) => void;
  /** This page's journal and rating: a day's own, or the trip's on the whole-trip page. */
  journal: string;
  onJournal: (text: string) => void;
  rating: number;
  onRating: (rating: number) => void;
  wholeTrip: boolean;
  /** This page's photos; `index` is the photo's place in the trip's list. */
  photos: { uri: string; caption: string; index: number }[];
  photosLeft: number;
  onAddPhoto: () => void;
  onRemovePhoto: (index: number) => void;
  onCaption: (index: number) => void;
  photoHint?: string;
}

type DaySectionKey = 'activities' | 'trails' | 'discoveries' | 'weather' | 'journal';
type DayTab = DaySectionKey;

const TAB_LABEL: Record<DayTab, string> = { activities: 'Activities', trails: 'Trails', discoveries: 'Sightings', weather: 'Weather', journal: 'Journal' };

interface DiscoveryChip {
  key: string;
  name: string;
  art?: ImageSourcePropType;
  blooming?: boolean;
}

// One Fauna or Flora group on a day page: the park's chips, then a small
// "add one we don't list" link that opens an input, with custom entries
// (names not in the park's list) shown as removable tags.
function DiscoveryPanel({
  icon,
  title,
  legend,
  chips,
  selected,
  onToggle,
  addLabel,
  placeholder,
}: {
  icon: React.ReactElement;
  title: string;
  legend?: string;
  chips: DiscoveryChip[];
  selected: string[];
  onToggle: (name: string) => void;
  addLabel: string;
  placeholder: string;
}) {
  const [adding, setAdding] = useState(false);
  const [input, setInput] = useState('');
  const isSelected = (name: string) => selected.some((n) => n.toLowerCase() === name.toLowerCase());
  const custom = selected.filter((n) => !chips.some((c) => c.name.toLowerCase() === n.toLowerCase()));

  const add = () => {
    const trimmed = input.trim();
    if (trimmed && !isSelected(trimmed)) onToggle(trimmed);
    setInput('');
    setAdding(false);
  };

  return (
    <View style={styles.discoveryPanel}>
      <View style={styles.discoveryHeader}>
        {icon}
        <Text style={styles.discoveryTitle}>{title}</Text>
        {selected.length > 0 && (
          <View style={styles.discoveryCount}>
            <Text style={styles.discoveryCountText}>{selected.length}</Text>
          </View>
        )}
        {legend ? (
          <View style={styles.discoveryLegend}>
            <View style={styles.bloomDot} />
            <Text style={styles.discoveryLegendText}>{legend}</Text>
          </View>
        ) : null}
      </View>
      {chips.length > 0 && (
        <View style={styles.artGrid}>
          {chips.map((chip) => {
            const active = isSelected(chip.name);
            return (
              <TouchableOpacity
                key={chip.key}
                style={styles.artCell}
                onPress={() => {
                  selectHaptic();
                  onToggle(chip.name);
                }}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={chip.name}
              >
                <View style={[styles.artRing, active && styles.artRingOn]}>
                  {chip.art ? <Image source={chip.art} style={styles.art} /> : <View style={[styles.art, styles.artMissing]}>{icon}</View>}
                  {chip.blooming ? <View style={[styles.bloomDot, styles.artBloom]} /> : null}
                </View>
                <Text style={[styles.artName, active && styles.artNameOn]} numberOfLines={2}>{chip.name}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}
      {custom.length > 0 && (
        <View style={styles.discoveryChipRow}>
          {custom.map((name) => (
            <PickChip
              key={name}
              label={name}
              selected
              onPress={() => onToggle(name)}
              accessibilityLabel={`Remove ${name}`}
              icon={<CloseIcon color={colors.primary} />}
            />
          ))}
        </View>
      )}
      {adding ? (
        <View style={styles.wildlifeInputRow}>
          <TextInput
            style={[styles.wildlifeInput, styles.discoveryInput]}
            placeholder={placeholder}
            placeholderTextColor={colors.textMuted}
            value={input}
            onChangeText={setInput}
            onSubmitEditing={add}
            onBlur={() => !input.trim() && setAdding(false)}
            returnKeyType="done"
            autoFocus
          />
          <TouchableOpacity style={[styles.wildlifeAddBtn, styles.discoveryAddBtn]} onPress={add} activeOpacity={0.8}>
            <Text style={styles.wildlifeAddBtnText}>+</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <TouchableOpacity onPress={() => setAdding(true)} hitSlop={6} activeOpacity={0.7}>
          <Text style={styles.discoveryAddLink}>+ {addLabel}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

// The day pager's per-page content — this is the same picker UI the flat
// form used to show once for the whole trip (activity chips + viewpoint,
// trail picker with custom-add, wildlife picker with custom-add, weather),
// just scoped to a single day's DayFormState instead of the whole trip.
function DayPage({ mode, units, parkTrails, parkAnimals, parkPlants, month, parkActivities, value, onChange, width, tab, onTab, journal, onJournal, rating, onRating, wholeTrip, photos, photosLeft, onAddPhoto, onRemovePhoto, onCaption, photoHint }: DayPageProps) {
  const [addingTrail, setAddingTrail] = useState(false);
  const [trailSearch, setTrailSearch] = useState('');
  const [customTrailName, setCustomTrailName] = useState('');
  const [customTrailMiles, setCustomTrailMiles] = useState('');
  const [customTrailElevation, setCustomTrailElevation] = useState('');
  const [editingTrailKey, setEditingTrailKey] = useState<string | null>(null);
  const [editMiles, setEditMiles] = useState('');
  const [editElevation, setEditElevation] = useState('');

  const pageScrollRef = useRef<ScrollView>(null);
  const pageScrollY = useRef(0);
  const trailCardRefs = useRef<Record<string, View | null>>({});

  const trailKeyOf = (entry: { trailId?: string; name: string }) => entry.trailId ?? entry.name;

  // Scroll the newly-opened edit card into view — it renders down in the
  // "Your Trails" summary list, well below the trail chips someone just
  // tapped, so without this it can pop up entirely off-screen.
  useEffect(() => {
    if (!editingTrailKey) return;
    const card = trailCardRefs.current[editingTrailKey];
    const scroller = pageScrollRef.current;
    if (!card || !scroller) return;
    requestAnimationFrame(() => {
      card.measureInWindow((_cardX, cardY, _w, cardHeight) => {
        // ScrollView's TS types omit measureInWindow even though the
        // underlying native component implements it.
        (scroller as unknown as { measureInWindow: (cb: (x: number, y: number, w: number, h: number) => void) => void }).measureInWindow((_containerX: number, containerY: number, _cw: number, containerHeight: number) => {
          const cardCenter = cardY + cardHeight / 2;
          const viewportCenter = containerY + containerHeight / 2;
          const targetY = Math.max(0, pageScrollY.current + (cardCenter - viewportCenter));
          scroller.scrollTo({ y: targetY, animated: true });
        });
      });
    });
  }, [editingTrailKey]);

  const toggleActivity = (label: TripActivity) => {
    const exists = value.activities.some((a) => a.activity === label);
    onChange({
      ...value,
      activities: exists
        ? value.activities.filter((a) => a.activity !== label)
        : [...value.activities, { activity: label }],
    });
  };

  const setViewpoint = (label: TripActivity, text: string) => {
    onChange({
      ...value,
      activities: value.activities.map((a) => (a.activity === label ? { ...a, viewpoint: text } : a)),
    });
  };

  const toggleTrail = (trailId: string, name: string, miles: number, elevationGainFt: number) => {
    const active = value.trails.some((t) => t.trailId === trailId);
    if (active) {
      onChange({ ...value, trails: value.trails.filter((t) => t.trailId !== trailId) });
      if (editingTrailKey === trailId) setEditingTrailKey(null);
      return;
    }
    onChange({ ...value, trails: [...value.trails, { trailId, name, miles, elevationGainFt, edited: false }] });
  };

  const addCustomTrail = () => {
    const name = customTrailName.trim();
    const enteredDistance = parseFloat(customTrailMiles);
    if (!name || Number.isNaN(enteredDistance)) return;
    const miles = toMiles(enteredDistance, units);
    const elevationGainFt = toFeet(parseFloat(customTrailElevation) || 0, units);
    onChange({ ...value, trails: [...value.trails, { name, miles, elevationGainFt }] });
    setCustomTrailName('');
    setCustomTrailMiles('');
    setCustomTrailElevation('');
    setAddingTrail(false);
  };

  const removeTrail = (entry: TripTrailEntry) => {
    onChange({
      ...value,
      trails: value.trails.filter((t) => (entry.trailId ? t.trailId !== entry.trailId : t.name !== entry.name)),
    });
    if (editingTrailKey === trailKeyOf(entry)) setEditingTrailKey(null);
  };

  const startEditTrail = (entry: TripTrailEntry) => {
    setEditingTrailKey(trailKeyOf(entry));
    setEditMiles(convertMiles(entry.miles, units).toFixed(1));
    setEditElevation(Math.round(convertFeet(entry.elevationGainFt, units)).toString());
  };

  const saveEditTrail = (entry: TripTrailEntry) => {
    const enteredDistance = parseFloat(editMiles);
    // Untouched fields keep their exact value: the text shown is rounded and in the hiker's units.
    const milesKept = Number.isNaN(enteredDistance) || editMiles === convertMiles(entry.miles, units).toFixed(1);
    const climbKept = editElevation === Math.round(convertFeet(entry.elevationGainFt, units)).toString();
    const miles = milesKept ? entry.miles : toMiles(enteredDistance, units);
    const elevationGainFt = climbKept ? entry.elevationGainFt : toFeet(parseFloat(editElevation) || 0, units);
    const edited = entry.trailId ? entry.edited || !milesKept || !climbKept : undefined;
    onChange({
      ...value,
      trails: value.trails.map((t) => (trailKeyOf(t) === trailKeyOf(entry) ? { ...t, miles, elevationGainFt, edited } : t)),
    });
    setEditingTrailKey(null);
  };

  const toggleAnimal = (name: string) => {
    const exists = value.wildlife.some((w) => w.toLowerCase() === name.toLowerCase());
    onChange({
      ...value,
      wildlife: exists
        ? value.wildlife.filter((w) => w.toLowerCase() !== name.toLowerCase())
        : [...value.wildlife, name],
    });
  };

  const togglePlant = (name: string) => {
    const exists = value.flora.some((f) => f.toLowerCase() === name.toLowerCase());
    onChange({
      ...value,
      flora: exists ? value.flora.filter((f) => f.toLowerCase() !== name.toLowerCase()) : [...value.flora, name],
    });
  };

  const plantChips: DiscoveryChip[] = parkPlants
    .map((p) => ({ key: p.id, name: p.name, art: PLANT_ART[p.name], blooming: isInBloom(p, month) }))
    .sort((a, b) => Number(b.blooming) - Number(a.blooming));
  const anyBlooming = plantChips.some((c) => c.blooming);

  const trailMiles = value.trails.reduce((acc, t) => acc + t.miles, 0);
  const trailSummary = value.trails.length
    ? `${value.trails.length} ${value.trails.length === 1 ? 'trail' : 'trails'} · ${convertMiles(trailMiles, units).toFixed(1)} ${distanceLabel(units)}`
    : mode === 'plan'
      ? 'Pick trails you want to hike'
      : 'Pick the trails you hiked';
  const discoverySummary = (() => {
    const parts: string[] = [];
    if (value.wildlife.length) parts.push(`${value.wildlife.length} ${value.wildlife.length === 1 ? 'animal' : 'animals'}`);
    if (value.flora.length) parts.push(`${value.flora.length} ${value.flora.length === 1 ? 'plant' : 'plants'}`);
    if (parts.length) return parts.join(' · ');
    return parkPlants.length ? 'Animals and plants you spotted' : 'Animals you spotted';
  })();
  const weatherLabel = WEATHER_OPTIONS.find((w) => w.type === value.weather)?.label;

  const toggleWeather = (type: WeatherType) => {
    onChange({ ...value, weather: value.weather === type ? undefined : type });
  };


  const activityNames: TripActivity[] = [...ACTIVITIES.map((x) => x.label), ...parkActivities];
  const activitiesBlock = (
    <>
      <View style={styles.discoveryChipRow}>
        {activityNames.map((label) => (
          <PickChip key={label} label={label} selected={value.activities.some((a) => a.activity === label)} onPress={() => toggleActivity(label)} />
        ))}
      </View>
      {/* Hiking and Wildlife already get their "what/where" from the trail
          and animal pickers below, so a separate viewpoint field would just
          duplicate that. "Other" asks what happened instead of where,
          since there's no picker to fall back on for it. */}
      {value.activities.some((a) => a.activity !== 'Hiking' && a.activity !== 'Wildlife') && (
        <View style={styles.viewpointList}>
          {value.activities
            .filter((a) => a.activity !== 'Hiking' && a.activity !== 'Wildlife')
            .map((a) => (
              <View key={a.activity} style={styles.viewpointRow}>
                <Text style={styles.viewpointLabel}>{a.activity}</Text>
                <TextInput
                  style={styles.wildlifeInput}
                  placeholder={viewpointPlaceholder(a.activity)}
                  placeholderTextColor={colors.textMuted}
                  value={a.viewpoint ?? ''}
                  onChangeText={(t) => setViewpoint(a.activity, t)}
                />
              </View>
            ))}
        </View>
      )}
    </>
  );

  const trailMatch = trailSearch.trim().toLowerCase();
  // A park can have well over a hundred trails: the popular ones, anything picked, then search for the rest.
  const listedTrails = trailMatch
    ? parkTrails.filter((t) => t.name.toLowerCase().includes(trailMatch)).slice(0, TRAILS_SHOWN * 3)
    : parkTrails.filter((t, i) => i < TRAILS_SHOWN || value.trails.some((v) => v.trailId === t.id));

  const trailsBlock = (
    <>
            {parkTrails.length > TRAILS_SHOWN && (
              <TextInput
                style={styles.wildlifeInput}
                placeholder={`Search all ${parkTrails.length} trails`}
                placeholderTextColor={colors.textMuted}
                value={trailSearch}
                onChangeText={setTrailSearch}
              />
            )}
            {parkTrails.length > 0 && (
              <View style={styles.trailList}>
                {listedTrails.map((trail) => {
                  const active = value.trails.some((t) => t.trailId === trail.id);
                  return (
                    <TouchableOpacity
                      key={trail.id}
                      style={styles.trailCard}
                      onPress={() => {
                        selectHaptic();
                        toggleTrail(trail.id, trail.name, trail.miles, trail.elevationGainFt);
                      }}
                      activeOpacity={0.8}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                    >
                      <TrailThumb trailId={trail.id} size={48} />
                      <View style={styles.trailCardText}>
                        <Text style={styles.trailCardName}>{trail.name}</Text>
                        <Text style={styles.trailChipMeta}>
                          {trailFigures(trail.miles, trail.elevationGainFt, units)}
                        </Text>
                      </View>
                      <View style={[styles.pickDot, active && styles.pickDotOn]}>
                        {active ? <CheckIcon color={colors.onPrimary} /> : <Text style={styles.pickPlus}>+</Text>}
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            {addingTrail ? (
              <View style={styles.customTrailBox}>
                <TextInput
                  style={[styles.wildlifeInput, styles.customTrailNameInput]}
                  placeholder="Trail name"
                  placeholderTextColor={colors.textMuted}
                  value={customTrailName}
                  onChangeText={setCustomTrailName}
                  autoFocus
                />
                <View style={styles.customTrailRow}>
                  <TextInput
                    style={[styles.wildlifeInput, styles.customTrailNumberInput]}
                    placeholder={distanceLabel(units) === 'mi' ? 'Miles' : 'Kilometers'}
                    placeholderTextColor={colors.textMuted}
                    keyboardType="decimal-pad"
                    value={customTrailMiles}
                    onChangeText={setCustomTrailMiles}
                  />
                  <TextInput
                    style={[styles.wildlifeInput, styles.customTrailNumberInput]}
                    placeholder={`Elev. ${elevationLabel(units)}`}
                    placeholderTextColor={colors.textMuted}
                    keyboardType="decimal-pad"
                    value={customTrailElevation}
                    onChangeText={setCustomTrailElevation}
                  />
                  <TouchableOpacity style={styles.wildlifeAddBtn} onPress={addCustomTrail} activeOpacity={0.8}>
                    <Text style={styles.wildlifeAddBtnText}>+</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <TouchableOpacity onPress={() => setAddingTrail(true)} hitSlop={6} activeOpacity={0.7}>
                <Text style={styles.discoveryAddLink}>+ Add a trail we don't have</Text>
              </TouchableOpacity>
            )}

            {value.trails.length > 0 && (
              <>
                <Text style={[styles.discoveryTitle, styles.yourTrailsLabel]}>Your trails</Text>
                <View style={styles.trailSummaryList}>
                  {value.trails.map((entry) => {
                    const editing = editingTrailKey === trailKeyOf(entry);
                    return (
                      <View
                        key={trailKeyOf(entry)}
                        ref={(node) => { trailCardRefs.current[trailKeyOf(entry)] = node; }}
                        style={styles.trailSummaryCard}
                      >
                        {editing ? (
                          <>
                            <Text style={styles.trailSummaryName}>{entry.name}</Text>
                            <View style={styles.customTrailRow}>
                              <TextInput
                                style={[styles.wildlifeInput, styles.customTrailNumberInput]}
                                placeholder={distanceLabel(units) === 'mi' ? 'Miles' : 'Kilometers'}
                                placeholderTextColor={colors.textMuted}
                                keyboardType="decimal-pad"
                                value={editMiles}
                                onChangeText={setEditMiles}
                                autoFocus
                              />
                              <TextInput
                                style={[styles.wildlifeInput, styles.customTrailNumberInput]}
                                placeholder={`Elev. ${elevationLabel(units)}`}
                                placeholderTextColor={colors.textMuted}
                                keyboardType="decimal-pad"
                                value={editElevation}
                                onChangeText={setEditElevation}
                              />
                              <TouchableOpacity style={styles.wildlifeAddBtn} onPress={() => saveEditTrail(entry)} activeOpacity={0.8}>
                                <CheckIcon color={colors.onPrimary} />
                              </TouchableOpacity>
                            </View>
                          </>
                        ) : (
                          <TouchableOpacity style={styles.trailSummaryRow} onPress={() => startEditTrail(entry)} activeOpacity={0.7}>
                            <View style={styles.trailSummaryText}>
                              <Text style={styles.trailSummaryName}>{entry.name}</Text>
                              <Text style={styles.trailSummaryMeta}>
                                {trailFigures(entry.miles, entry.elevationGainFt, units, ' gain')}
                              </Text>
                            </View>
                            <Text style={styles.trailSummaryEdit}>Edit</Text>
                            <TouchableOpacity onPress={() => removeTrail(entry)} hitSlop={8}>
                              <CloseIcon color={colors.orange} />
                            </TouchableOpacity>
                          </TouchableOpacity>
                        )}
                      </View>
                    );
                  })}
                </View>
              </>
            )}
    </>
  );

  const discoveriesBlock = (
            <View style={styles.discoveryStack}>
              <DiscoveryPanel
                icon={<PawIcon color={colors.brown} size={16} />}
                title="Animals"
                chips={parkAnimals.map((a) => ({ key: a.id, name: a.name, art: ANIMAL_ART[a.name] }))}
                selected={value.wildlife}
                onToggle={toggleAnimal}
                addLabel="Add an animal we don't list"
                placeholder="e.g. Elk, Moose, Bald Eagle..."
              />
              {parkPlants.length > 0 && (
                <DiscoveryPanel
                  icon={<FlowerIcon size={16} />}
                  title="Plants"
                  legend={anyBlooming ? `Blooms in ${MONTH_ABBR[month - 1]}` : undefined}
                  chips={plantChips}
                  selected={value.flora}
                  onToggle={togglePlant}
                  addLabel="Add a plant we don't list"
                  placeholder="e.g. Wild Geranium, Bluebells..."
                />
              )}
            </View>
  );

  const weatherBlock = (
            <View style={styles.weatherRow}>
              {WEATHER_OPTIONS.map(({ type, label, render }) => {
                const active = value.weather === type;
                const iconColor = active ? colors.onPrimary : colors.brown;
                return (
                  <TouchableOpacity
                    key={type}
                    style={[styles.weatherChip, active && styles.weatherChipActive]}
                    onPress={() => toggleWeather(type)}
                    activeOpacity={0.8}
                  >
                    {render(iconColor)}
                    <Text style={[styles.weatherChipLabel, active && styles.weatherChipLabelActive]}>{label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
  );

  // Frames for what's here, plus room to fill out the row while the trip has photos left.
  const emptyFrames = Math.min(photosLeft, Math.max(1, 3 - photos.length));

  const journalBlock = (
    <>
      {mode !== 'plan' && (
        <View style={styles.rateCard}>
          <Text style={styles.discoveryTitle}>{wholeTrip ? 'Rate the trip' : 'Rate this day'}</Text>
          <View style={styles.ratingRow}>
            {[1, 2, 3, 4, 5].map((i) => (
              <TouchableOpacity key={i} onPress={() => onRating(rating === i ? 0 : i)} hitSlop={6} accessibilityLabel={`${i} stars`}>
                <RatingStarIcon filled={i <= rating} />
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      <TapedPage tilt={false}>
        <TextInput
          style={styles.journalInput}
          placeholder={mode === 'plan' ? 'Anything to remember?' : wholeTrip ? 'Write about your trip…' : 'Write about this day…'}
          placeholderTextColor={colors.textMuted}
          multiline
          scrollEnabled={false}
          maxLength={MAX_NOTES_LENGTH}
          value={journal}
          onChangeText={onJournal}
        />
      </TapedPage>

      {mode !== 'plan' && (
        <View style={styles.photoCard}>
          <View style={styles.photoHeader}>
            <Text style={styles.discoveryTitle}>Photos</Text>
            <Text style={styles.photosLeft}>{photosLeft > 0 ? `${photosLeft} left for the trip` : 'All used'}</Text>
          </View>
          <View style={styles.photoRow}>
            {photos.map((photo) => (
              <View key={photo.uri} style={styles.photoItem}>
                <TouchableOpacity onPress={() => onCaption(photo.index)} activeOpacity={0.8}>
                  <Image source={{ uri: photo.uri }} style={styles.photoThumb} resizeMode="cover" />
                </TouchableOpacity>
                <TouchableOpacity style={styles.photoRemoveBadge} onPress={() => onRemovePhoto(photo.index)} hitSlop={8} accessibilityLabel="Remove photo">
                  <CloseIcon color={colors.textInverse} />
                </TouchableOpacity>
                <Text style={styles.photoCaptionText} numberOfLines={1}>{photo.caption || 'Add caption'}</Text>
              </View>
            ))}
            {Array.from({ length: emptyFrames }, (_, i) => (
              <TouchableOpacity key={i} style={[styles.photoItem, styles.photoFrame]} onPress={onAddPhoto} activeOpacity={0.8} accessibilityLabel="Add a photo">
                <Text style={styles.photoAddText}>+ Photo</Text>
              </TouchableOpacity>
            ))}
          </View>
          {photoHint ? <Text style={styles.photoHint}>{photoHint}</Text> : null}
        </View>
      )}
    </>
  );

  const blocks: Record<DayTab, React.ReactNode> = { activities: activitiesBlock, trails: trailsBlock, discoveries: discoveriesBlock, weather: weatherBlock, journal: journalBlock };
  // Sightings and weather only make sense once the trip has happened.
  const parts: DayTab[] = mode === 'plan' ? ['activities', 'trails', 'journal'] : ['activities', 'trails', 'discoveries', 'weather', 'journal'];
  const shownTab = parts.includes(tab) ? tab : 'activities';

  const icons: Record<DayTab, (color: string) => React.ReactElement> = {
    activities: (color) => <CompassIcon color={color} size={20} />,
    trails: (color) => <BootIcon color={color} size={20} />,
    discoveries: (color) => <PawIcon color={color} size={20} />,
    weather: (color) => <WeatherPartlyCloudyIcon color={color} size={20} />,
    journal: (color) => <JournalIcon color={color} />,
  };
  return (
    <View style={[styles.dayPage, { width }]}>
      <View style={styles.partTabs}>
        {parts.map((key) => {
          const on = key === shownTab;
          return (
            <TouchableOpacity
              key={key}
              style={[styles.partTab, on && styles.partTabOn]}
              onPress={() => {
                selectHaptic();
                onTab(key);
              }}
              activeOpacity={0.8}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
            >
              {icons[key](on ? colors.onPrimary : colors.brown)}
              <Text style={[styles.partTabText, on && styles.partTabTextOn]}>{key === 'journal' && mode === 'plan' ? 'Notes' : TAB_LABEL[key]}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
      <ScrollView
        ref={pageScrollRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.dayPageContent}
        nestedScrollEnabled
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        onScroll={(e) => { pageScrollY.current = e.nativeEvent.contentOffset.y; }}
        scrollEventThrottle={16}
      >
        {blocks[shownTab]}
      </ScrollView>
    </View>
  );
}

function DetailRow({ label, value, empty, mark, onPress, ruled }: { label: string; value: string; empty: boolean; mark: string; onPress: () => void; ruled?: boolean }) {
  return (
    <TouchableOpacity style={[styles.detailRow, ruled && styles.detailRule]} onPress={onPress} activeOpacity={0.7} accessibilityRole="button">
      <View style={styles.detailText}>
        <Text style={styles.detailLabel}>{label}</Text>
        <Text style={[styles.detailValue, empty && styles.detailEmpty]} numberOfLines={1}>{value}</Text>
      </View>
      <Text style={styles.detailMark}>{mark}</Text>
    </TouchableOpacity>
  );
}

// The whole-trip stars. When days are rated, trips.rating is only their average, so there's nothing to show here.
const wholeRating = (trip: { rating?: number; days?: TripDayEntry[] } | undefined) =>
  trip?.days?.some((d) => d.dayNumber !== WHOLE_TRIP && d.rating) ? 0 : trip?.rating ?? 0;

function buildDayEntriesMap(trip: { days?: TripDayEntry[] } | undefined): Record<number, DayFormState> {
  const map: Record<number, DayFormState> = {};
  trip?.days?.forEach((d) => {
    map[d.dayNumber] = { activities: d.activities, trails: d.trailsHiked, wildlife: d.wildlifeSightings, flora: d.floraSightings ?? [], weather: d.weather, journal: d.journal, rating: d.rating };
  });
  return map;
}

export default function LogTripScreen() {
  const { parks, trips, trails, animals, plants, logTrip, updateTrip, completeTrip, userProfile } = useApp();
  const units = userProfile.units;
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const editingTrip = route.params?.tripId ? trips.find((t) => t.id === route.params.tripId) : undefined;
  const completingTrip = route.params?.completeTripId ? trips.find((t) => t.id === route.params.completeTripId) : undefined;
  const [newType, setNewType] = useState<TripType>(route.params?.initialTripType ?? 'planned');
  const mode: FormMode = completingTrip
    ? 'complete'
    : editingTrip
      ? (editingTrip.tripType === 'planned' ? 'plan' : 'log')
      : newType === 'planned' ? 'plan' : 'log';
  const [selectedParkId, setSelectedParkId] = useState<string>(editingTrip?.parkId ?? completingTrip?.parkId ?? route.params?.parkId ?? '');
  const [startDate, setStartDate] = useState(editingTrip?.startDate ?? '');
  const [endDate, setEndDate] = useState(editingTrip?.endDate ?? '');
  const [notes, setNotes] = useState(editingTrip?.notes ?? '');
  const [sheet, setSheet] = useState<'park' | 'dates' | null>(null);
  const [photos, setPhotos] = useState<string[]>(editingTrip?.photos ?? []);
  // Index-aligned with `photos`; a missing entry just means no caption.
  const [photoCaptions, setPhotoCaptions] = useState<string[]>(editingTrip?.photoCaptions ?? []);
  // Index-aligned with `photos`: the day each one belongs to, null for the whole trip.
  const [photoDays, setPhotoDays] = useState<(number | null)[]>(editingTrip?.photoDays ?? []);
  const [captionIndex, setCaptionIndex] = useState<number | null>(null);
  const [rating, setRating] = useState<number>(() => wholeRating(editingTrip ?? completingTrip));
  const [saving, setSaving] = useState(false);
  // Step 1 ("details") collects everything trip-wide — park, dates, notes,
  // photos, rating. Step 2 ("days") is the per-day pager. Splitting the form
  // into these two steps (rather than one long scroll of stacked
  // per-day sections) keeps each day's picker UI focused on one day at a
  // time instead of competing for space with every other day at once.
  const [step, setStep] = useState<'details' | 'days'>('details');
  const [pageIndex, setPageIndex] = useState(0);
  const dayScrollRef = useRef<ScrollView>(null);
  const [byDay, setByDay] = useState(() => startsByDay(editingTrip ?? completingTrip));
  const [dayTab, setDayTab] = useState<DayTab>('activities');
  const [dayEntries, setDayEntries] = useState<Record<number, DayFormState>>(() =>
    buildDayEntriesMap(editingTrip ?? completingTrip)
  );
  const today = todayDateString();
  // Both sides of the last switch, so switching straight back puts everything where it was.
  const switched = useRef<{ from: Pages; to: Pages } | null>(null);

  // The LogTrip tab stays mounted once visited, so useState's initial value
  // above only ever applies to the very first time this screen is opened.
  // Re-navigating here later — to edit a different trip, or to log a fresh
  // trip after having just edited one — leaves stale fields from whatever
  // was last shown unless we resync whenever the requested trip/park
  // actually changes. Keyed on the param values (not focus) so it doesn't
  // wipe an in-progress "create" form just from switching tabs and back.
  const editingTripId: string | undefined = route.params?.tripId;
  const completeTripId: string | undefined = route.params?.completeTripId;
  const requestedParkId: string | undefined = route.params?.parkId;
  const requestedType: TripType | undefined = route.params?.initialTripType;
  const resetForm = () => {
    const trip = editingTripId
      ? trips.find((t) => t.id === editingTripId)
      : completeTripId
        ? trips.find((t) => t.id === completeTripId)
        : undefined;
    if (trip) {
      setSelectedParkId(trip.parkId);
      setStartDate(trip.startDate);
      setEndDate(trip.endDate);
      setNotes(trip.notes);
      setPhotos(trip.photos ?? []);
      setPhotoCaptions(trip.photoCaptions ?? []);
      setPhotoDays(trip.photoDays ?? []);
      setRating(wholeRating(trip));
    } else {
      setSelectedParkId(requestedParkId ?? '');
      setStartDate('');
      setEndDate('');
      setNotes('');
      setPhotos([]);
      setPhotoCaptions([]);
      setPhotoDays([]);
      setRating(0);
    }
    setNewType(requestedType ?? 'planned');
    setSheet(null);
    setDayEntries(buildDayEntriesMap(trip));
    setByDay(startsByDay(trip));
    switched.current = null;
    setDayTab('activities');
    setStep('details');
    setPageIndex(0);
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(resetForm, [editingTripId, completeTripId, requestedParkId, requestedType]);

  // Take the finished form off its stack so returning to that tab doesn't
  // show it again, still filled in and one tap from saving a duplicate. A
  // form that's the root of its stack can't be popped, so it's cleared too.
  const allowLeave = useRef(false);
  const leaveForm = () => {
    resetForm();
    if (navigation.getState().index > 0) {
      allowLeave.current = true;
      navigation.dispatch(StackActions.pop());
    }
  };

  const baselineTrip = editingTripId
    ? trips.find((t) => t.id === editingTripId)
    : completeTripId
      ? trips.find((t) => t.id === completeTripId)
      : undefined;
  const isDirty =
    selectedParkId !== (baselineTrip?.parkId ?? requestedParkId ?? '') ||
    startDate !== (baselineTrip?.startDate ?? '') ||
    endDate !== (baselineTrip?.endDate ?? '') ||
    notes !== (baselineTrip?.notes ?? '') ||
    rating !== wholeRating(baselineTrip) ||
    photoDays.join('|') !== (baselineTrip?.photoDays ?? []).join('|') ||
    photos.join('|') !== (baselineTrip?.photos ?? []).join('|') ||
    photoCaptions.join('|') !== (baselineTrip?.photoCaptions ?? []).join('|') ||
    JSON.stringify(dayEntries) !== JSON.stringify(buildDayEntriesMap(baselineTrip));

  // Backing out of a half-filled form (header back, Android back, or the +
  // button jumping to the chooser) asks first instead of silently dropping it.
  useEffect(() => {
    navigation.setOptions({ gestureEnabled: !isDirty });
    return navigation.addListener('beforeRemove', (e: { preventDefault: () => void; data: { action: Readonly<{ type: string }> } }) => {
      if (allowLeave.current || !isDirty) {
        allowLeave.current = false;
        return;
      }
      e.preventDefault();
      const discard = () => {
        allowLeave.current = true;
        resetForm();
        navigation.dispatch(e.data.action);
      };
      const message = 'You have unsaved changes. Leave and discard them?';
      if (Platform.OS === 'web') {
        if (window.confirm(message)) discard();
        return;
      }
      Alert.alert('Discard changes?', message, [
        { text: 'Keep editing', style: 'cancel' },
        { text: 'Discard', style: 'destructive', onPress: discard },
      ]);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigation, isDirty]);

  const selectedPark = parks.find((p) => p.id === selectedParkId);
  const parkTrails = byPopularity(trails.filter((t) => t.parkId === selectedParkId), {});
  const parkAnimals = animals.filter((a) => a.parkId === selectedParkId).sort(
    (a, b) => RARITY_RANK[a.rarity] - RARITY_RANK[b.rarity]
  );
  const parkPlants = plants.filter((p) => p.parkId === selectedParkId);

  const parkActivities = getParkGuide(selectedParkId)?.parkActivities ?? [];

  const dayCount = startDate ? dayCountBetween(startDate, endDate || startDate) : 0;
  const dayNumbers = Array.from({ length: dayCount }, (_, i) => i + 1);

  const setDayEntry = (dayNumber: number, next: DayFormState) => {
    setDayEntries((prev) => ({ ...prev, [dayNumber]: next }));
  };

  const pickPhoto = async (day: number | null) => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Photo access needed', 'Allow photo library access to add trip photos.');
      return;
    }
    // Full quality here: preparePhoto does the shrinking and JPEG re-save once, so photos aren't compressed twice.
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
    });
    if (result.canceled) return;
    const asset = result.assets[0];
    // Shrink and convert to JPEG now, on the phone: iPhone HEIC photos can't be safety-checked, and this also strips
    // location data and cuts the upload from megabytes to a few hundred KB (src/lib/photos.ts).
    let uri: string;
    try {
      uri = await preparePhoto(asset.uri, asset.width, asset.height);
    } catch {
      Alert.alert('Couldn’t add that photo', 'Parks Pal couldn’t read that photo. Try a different one.');
      return;
    }
    const captions = photos.map((_, i) => photoCaptions[i] ?? '');
    const onDays = photos.map((_, i) => photoDays[i] ?? null);
    setPhotos([...photos, uri]);
    setPhotoCaptions([...captions, '']);
    setPhotoDays([...onDays, day]);
  };

  const removePhoto = (index: number) => {
    setPhotos(photos.filter((_, i) => i !== index));
    setPhotoCaptions(photos.map((_, i) => photoCaptions[i] ?? '').filter((_, i) => i !== index));
    setPhotoDays(photos.map((_, i) => photoDays[i] ?? null).filter((_, i) => i !== index));
  };

  const saveCaption = (caption: string) => {
    if (captionIndex === null) return;
    setPhotoCaptions(photos.map((_, i) => (i === captionIndex ? caption : photoCaptions[i] ?? '')));
    setCaptionIndex(null);
  };

  // Everything moves with the switch, so only one side ever holds anything.
  const switchPages = (toDays: boolean) => {
    if (toDays === byDay) return;
    const now: Pages = { notes, rating, days: dayEntries, photoDays };
    const before = switched.current;
    let next: Pages;
    if (before && before.to.notes === notes && before.to.rating === rating && before.to.days === dayEntries && before.to.photoDays === photoDays) {
      next = before.from;
    } else if (toDays) {
      next = { notes: '', rating: 0, days: toDayByDay(notes, rating, dayEntries, emptyDay), photoDays: photos.map((_, i) => photoDays[i] ?? 1) };
    } else {
      next = { ...toWholeTrip(notes, rating, dayEntries, dayCount), photoDays: photos.map(() => null) };
    }
    switched.current = { from: now, to: next };
    setNotes(next.notes);
    setRating(next.rating);
    setDayEntries(next.days);
    setPhotoDays(next.photoDays);
    setByDay(toDays);
  };

  // Journal, rating and photos for one page of the days step.
  const pageProps = (dayNumber: number) => {
    const whole = dayNumber === WHOLE_TRIP;
    const entry = dayEntries[dayNumber] ?? emptyDay();
    // A one-day trip has no whole-trip switch, so its only page holds the trip's own photos too.
    const here = (day: number | null) => (whole ? day === null : day === dayNumber || (dayCount === 1 && day === null));
    const limit = photoLimit(dayCount, byDay);
    return {
      wholeTrip: whole,
      // A one-day trip has no other page, so a note on the trip shows on its day.
      journal: whole ? notes : entry.journal ?? (dayCount === 1 ? notes : ''),
      onJournal: whole
        ? setNotes
        : (journal: string) => {
            setDayEntry(dayNumber, { ...entry, journal });
            if (dayCount === 1) setNotes('');
          },
      rating: whole ? rating : entry.rating ?? 0,
      onRating: whole ? setRating : (next: number) => setDayEntry(dayNumber, { ...entry, rating: next || undefined }),
      photos: photos
        .map((uri, index) => ({ uri, index, caption: photoCaptions[index] ?? '' }))
        .filter((p) => here(photoDays[p.index] ?? null)),
      photosLeft: Math.max(0, limit - photos.length),
      onAddPhoto: () => pickPhoto(whole ? null : dayNumber),
      onRemovePhoto: removePhoto,
      onCaption: setCaptionIndex,
      photoHint: whole && photoLimit(dayCount, true) > limit && photos.every((_, i) => (photoDays[i] ?? null) === null) ? `Track it day by day to add up to ${photoLimit(dayCount, true)} photos.` : undefined,
    };
  };

  const canProceedToDays = !!selectedParkId && !!startDate;

  const pickPark = (id: string) => {
    if (id !== selectedParkId) {
      setSelectedParkId(id);
      // Trails and sightings belong to the park they were picked in.
      setDayEntries({});
    }
    setSheet(startDate ? null : 'dates');
  };

  // A plan is ahead and a logged trip is behind, so dates on the wrong side are cleared.
  const changeType = (type: TripType) => {
    setNewType(type);
    if (startDate && (type === 'logged' ? (endDate || startDate) > today : startDate < today)) {
      setStartDate('');
      setEndDate('');
    }
  };

  // At the root of the tab there is nothing to pop, so closing has to ask and clear the form itself.
  const close = () => {
    if (navigation.getState().index > 0 || !isDirty) {
      navigation.goBack();
      return;
    }
    const discard = () => {
      resetForm();
      navigation.goBack();
    };
    const message = 'You have unsaved changes. Leave and discard them?';
    if (Platform.OS === 'web') {
      if (window.confirm(message)) discard();
      return;
    }
    Alert.alert('Discard changes?', message, [
      { text: 'Keep editing', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: discard },
    ]);
  };

  const handleNext = () => {
    if (!canProceedToDays) {
      Alert.alert('Missing info', 'Please select a park and start date.');
      return;
    }
    setStep('days');
    setPageIndex(0);
    dayScrollRef.current?.scrollTo({ x: 0, animated: false });
  };

  // Web mouse-wheel scrolling never fires a "momentum" phase the way a touch
  // swipe does, so onMomentumScrollEnd alone leaves the dot indicator stuck
  // after a wheel-driven page change — track every scroll event instead.
  const handleDayScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.round(e.nativeEvent.contentOffset.x / PAGE_WIDTH);
    setPageIndex((prev) => (prev === index ? prev : index));
  };

  const handleDayScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.round(e.nativeEvent.contentOffset.x / PAGE_WIDTH);
    setPageIndex(index);
  };

  const goToDay = (index: number) => {
    setPageIndex(index);
    dayScrollRef.current?.scrollTo({ x: index * PAGE_WIDTH, animated: true });
  };

  const buildDays = (entries: Record<number, DayFormState>): TripDayEntry[] => {
    const numbers = byDay ? dayNumbers : hasContent(entries[WHOLE_TRIP]) ? [WHOLE_TRIP] : [];
    return numbers.map((dayNumber) => {
      const entry = entries[dayNumber] ?? emptyDay();
      return {
        dayNumber,
        date: addDays(startDate, Math.max(0, dayNumber - 1)),
        activities: entry.activities,
        trailsHiked: entry.trails.map((t) => ({ ...t, dayNumber })),
        wildlifeSightings: mode === 'plan' ? [] : entry.wildlife,
        floraSightings: mode === 'plan' ? [] : entry.flora,
        weather: mode === 'plan' ? undefined : entry.weather,
        journal: dayNumber === WHOLE_TRIP ? undefined : entry.journal,
        rating: mode === 'plan' || dayNumber === WHOLE_TRIP ? undefined : entry.rating,
      };
    });
  };

  const handleSave = async () => {
    if (saving) return;
    if (!selectedParkId || !startDate) {
      Alert.alert('Missing info', 'Please select a park and start date.');
      return;
    }

    // Day by day, anything still on the trip itself belongs to day 1, as does a photo
    // on a day that the dates no longer include.
    const days = buildDays(byDay ? toDayByDay(notes, 0, dayEntries, emptyDay) : dayEntries);
    const savedNotes = byDay ? '' : notes;
    const savedPhotoDays = photos.map((_, i) => {
      if (!byDay) return null;
      const day = photoDays[i] ?? 1;
      return day >= 1 && day <= dayCount ? day : 1;
    });
    setSaving(true);
    try {
      if (mode === 'complete' && completingTrip) {
        const saved = await completeTrip({
          ...completingTrip,
          parkId: selectedParkId,
          startDate,
          endDate: endDate || startDate,
          activities: [],
          notes: savedNotes,
          photos,
          photoCaptions: photos.map((_, i) => photoCaptions[i] ?? ''),
          photoDays: savedPhotoDays,
          wildlifeSightings: [],
          trailsHiked: [],
          milesHiked: undefined,
          elevationGainFt: undefined,
          rating: rating || undefined,
          days,
        });
        // A failed save has already shown its own error toast; stay on the
        // form so nothing the user typed is lost.
        if (!saved) return;
        successHaptic();
        showToast('Trip completed! A new scrapbook is on your shelf.', 'success');
        leaveForm();
        return;
      }

      if (editingTrip) {
        const saved = await updateTrip({
          ...editingTrip,
          tripType: mode === 'plan' ? 'planned' : 'logged',
          parkId: selectedParkId,
          startDate,
          endDate: endDate || startDate,
          activities: [],
          notes: savedNotes,
          photos,
          photoCaptions: photos.map((_, i) => photoCaptions[i] ?? ''),
          photoDays: savedPhotoDays,
          wildlifeSightings: [],
          trailsHiked: [],
          milesHiked: undefined,
          elevationGainFt: undefined,
          rating: rating || undefined,
          days,
        });
        if (!saved) return;
        successHaptic();
        showToast('Trip updated! Your changes have been saved.', 'success');
        leaveForm();
        return;
      }

      await logTrip({
        parkId: selectedParkId,
        tripType: mode === 'plan' ? 'planned' : 'logged',
        startDate,
        endDate: endDate || startDate,
        activities: [],
        notes: savedNotes,
        photos: mode === 'plan' ? [] : photos,
        photoCaptions: mode === 'plan' ? [] : photos.map((_, i) => photoCaptions[i] ?? ''),
        photoDays: mode === 'plan' ? [] : savedPhotoDays,
        wildlifeSightings: [],
        trailsHiked: [],
        rating: mode === 'plan' ? undefined : rating || undefined,
        days,
      });
      // Alert.alert is a no-op on web (same limitation worked around in
      // SettingsScreen), so success feedback goes through the cross-platform
      // toast instead — and unlike editing/completing a trip above, saving a
      // brand-new one used to just reset the form in place with nothing after
      // it, leaving the user stranded on a blank form instead of seeing where
      // the trip landed.
      successHaptic();
      showToast(mode === 'plan' ? 'Trip planned! We’ll be ready when you are.' : 'Adventure saved! A new scrapbook is on your shelf.', 'success');
      leaveForm();
      (navigation as any).navigate('TripsTab', { screen: 'Trips' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView edges={['top']} style={styles.container}>
      <Paper />
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => (step === 'days' ? setStep('details') : close())}
          hitSlop={10}
          accessibilityLabel={step === 'days' ? 'Back' : 'Close'}
        >
          {step === 'details' && !editingTrip && !completingTrip ? <CloseIcon color={colors.textPrimary} size={14} /> : <BackArrowIcon />}
        </TouchableOpacity>
        <Text style={styles.screenTitle}>
          {mode === 'complete' ? 'Mark as Completed' : editingTrip ? 'Edit Trip' : step === 'details' ? 'New Trip' : mode === 'plan' ? 'Plan a Trip' : 'Log a Trip'}
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      {step === 'details' ? (
        <View style={styles.flexFill}>
          <ScrollView contentContainerStyle={styles.details} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {!editingTrip && !completingTrip && (
              <PillSwitch options={[['planned', 'Plan a trip'], ['logged', 'Log a trip']] as const} value={newType} onChange={changeType} />
            )}

            <TripTicket park={selectedPark} startDate={startDate} endDate={endDate} onPark={() => setSheet('park')} onDates={() => setSheet('dates')} />

            <View style={styles.rows}>
              <DetailRow
                label="Dates"
                value={startDate ? `${formatDateRange(startDate, endDate || startDate)} · ${dayCount} ${dayCount === 1 ? 'day' : 'days'}` : mode === 'plan' ? 'When are you going?' : 'When did you go?'}
                empty={!startDate}
                mark="›"
                onPress={() => setSheet('dates')}
              />
            </View>

            {!canProceedToDays && <Text style={styles.needed}>Pick a park and dates to carry on.</Text>}
          </ScrollView>

          <View style={styles.footer}>
            <View style={styles.footerButton}>
              <PrimaryButton label="NEXT: YOUR DAYS" onPress={handleNext} disabled={!canProceedToDays} />
            </View>
          </View>
        </View>
      ) : (
        <View style={styles.daysStepContainer}>
          <View style={styles.daysHeaderRow}>
            <View style={styles.daysHeaderText}>
              <Text style={styles.daysHeaderTitle} numberOfLines={1}>{selectedPark?.name}</Text>
              <Text style={styles.daysHeaderSubtitle}>
                {formatDateRange(startDate, endDate || startDate)} · {dayCount} {dayCount === 1 ? 'day' : 'days'}
              </Text>
            </View>
            <TouchableOpacity style={styles.editDetailsBtn} onPress={() => setStep('details')} hitSlop={8}>
              <Text style={styles.editDetailsLink}>Edit details</Text>
            </TouchableOpacity>
          </View>

          {(dayCount > 1 || !byDay) && (
            <View style={styles.modeSwitch}>
              <PillSwitch
                options={[['days', 'Day by day'], ['whole', 'Whole trip']] as const}
                value={byDay ? 'days' : 'whole'}
                onChange={(next) => {
                  switchPages(next === 'days');
                  setPageIndex(0);
                  setDayTab('activities');
                }}
              />
            </View>
          )}

          {byDay && dayCount > 1 && (
            <View style={styles.dayNav}>
              <TouchableOpacity style={[styles.dayArrow, pageIndex === 0 && styles.dayArrowOff]} disabled={pageIndex === 0} onPress={() => goToDay(pageIndex - 1)} accessibilityLabel="Previous day">
                <Text style={styles.dayArrowText}>‹</Text>
              </TouchableOpacity>
              <View style={styles.dayNavText}>
                <Text style={styles.dayNavTitle}>Day {pageIndex + 1} of {dayCount}</Text>
                <Text style={styles.daysHeaderSubtitle}>
                  {parseLocalDate(addDays(startDate, pageIndex)).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
                </Text>
              </View>
              <TouchableOpacity style={[styles.dayArrow, pageIndex >= dayCount - 1 && styles.dayArrowOff]} disabled={pageIndex >= dayCount - 1} onPress={() => goToDay(pageIndex + 1)} accessibilityLabel="Next day">
                <Text style={styles.dayArrowText}>›</Text>
              </TouchableOpacity>
            </View>
          )}

          {byDay ? (
            <ScrollView
              ref={dayScrollRef}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={handleDayScrollEnd}
              onScroll={handleDayScroll}
              scrollEventThrottle={32}
              style={styles.dayPager}
            >
              {dayNumbers.map((dayNumber) => (
                <DayPage
                  key={dayNumber}
                  {...pageProps(dayNumber)}
                  tab={dayTab}
                  onTab={setDayTab}
                  mode={mode}
                  units={units}
                  parkTrails={parkTrails}
                  parkAnimals={parkAnimals}
                  parkPlants={parkPlants}
                  month={parseLocalDate(addDays(startDate, dayNumber - 1)).getMonth() + 1}
                  parkActivities={parkActivities}
                  value={dayEntries[dayNumber] ?? emptyDay()}
                  onChange={(next) => setDayEntry(dayNumber, next)}
                  width={PAGE_WIDTH}
                />
              ))}
            </ScrollView>
          ) : (
            <View style={styles.dayPager}>
              <DayPage
                {...pageProps(WHOLE_TRIP)}
                tab={dayTab}
                onTab={setDayTab}
                mode={mode}
                units={units}
                parkTrails={parkTrails}
                parkAnimals={parkAnimals}
                parkPlants={parkPlants}
                month={parseLocalDate(startDate || today).getMonth() + 1}
                parkActivities={parkActivities}
                value={dayEntries[WHOLE_TRIP] ?? emptyDay()}
                onChange={(next) => setDayEntry(WHOLE_TRIP, next)}
                width={PAGE_WIDTH}
              />
            </View>
          )}

          <View style={styles.footer}>
            {byDay && pageIndex < dayCount - 1 ? (
              <>
                <View style={styles.footerButton}>
                  <SecondaryButton label={mode === 'complete' ? 'COMPLETE' : mode === 'plan' ? 'SAVE PLAN' : 'SAVE'} onPress={handleSave} />
                </View>
                <View style={styles.footerButton}>
                  <PrimaryButton
                    label="NEXT DAY"
                    onPress={() => {
                      setDayTab('activities');
                      goToDay(pageIndex + 1);
                    }}
                  />
                </View>
              </>
            ) : (
              <View style={styles.footerButton}>
                <PrimaryButton
                  label={mode === 'complete' ? 'MARK AS COMPLETED' : mode === 'plan' ? 'SAVE PLAN' : editingTrip ? 'SAVE CHANGES' : 'SAVE TRIP'}
                  icon={<TreeIcon color={colors.onPrimary} />}
                  onPress={handleSave}
                  loading={saving}
                />
              </View>
            )}
          </View>
        </View>
      )}

      <TripSheets
        sheet={sheet}
        onClose={() => setSheet(null)}
        parks={parks}
        parkId={selectedParkId}
        onPickPark={pickPark}
        planning={mode === 'plan'}
        today={today}
        startDate={startDate}
        endDate={endDate}
        onDates={(s, e) => {
          setStartDate(s);
          setEndDate(e);
        }}
      />

      <PhotoCaptionSheet
        visible={captionIndex !== null}
        uri={captionIndex !== null ? photos[captionIndex] ?? null : null}
        caption={captionIndex !== null ? photoCaptions[captionIndex] ?? '' : ''}
        onSave={saveCaption}
        onClose={() => setCaptionIndex(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  flexFill: { flex: 1 },
  details: { paddingHorizontal: spacing.xl, paddingTop: spacing.xs, paddingBottom: spacing.lg, gap: spacing.lg },
  rows: { backgroundColor: colors.surface, borderRadius: radius.lg, ...shadows.md },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  detailRule: { borderTopWidth: 1, borderTopColor: colors.divider },
  detailText: { flex: 1 },
  detailLabel: { ...typography.caption, color: colors.textSecondary },
  detailValue: { ...typography.labelSemiBold, color: colors.textPrimary },
  detailEmpty: { color: colors.textMuted },
  detailMark: { ...typography.h4, color: colors.textMuted },
  journalInput: { ...typography.body, color: colors.textPrimary, lineHeight: JOURNAL_LINE, minHeight: JOURNAL_LINE * 3, textAlignVertical: 'top', padding: 0 },
  rateCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md, backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg, ...shadows.md },
  photoCard: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.md, marginTop: spacing.sm, ...shadows.md },
  photoHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  photosLeft: { ...typography.labelSmall, color: colors.orange },
  photoHint: { ...typography.caption, color: colors.textMuted, textAlign: 'center' },
  photoFrame: { height: 90, borderRadius: radius.md, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  photoAddText: { ...typography.labelSmall, color: colors.textSecondary },
  needed: { ...typography.caption, color: colors.textSecondary, textAlign: 'center' },

  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.xl, paddingTop: spacing['2xl'] },
  backBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', ...shadows.sm },
  headerSpacer: { width: 36, height: 36 },
  screenTitle: { ...typography.h3, color: colors.textPrimary },








  trailList: { gap: spacing.sm },
  trailChipMeta: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },

  customTrailRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.sm },
  customTrailNameInput: { width: '100%' },
  customTrailNumberInput: { flex: 1, minWidth: 0 },

  trailSummaryList: { gap: spacing.sm },
  trailSummaryCard: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md, ...shadows.sm },
  trailSummaryRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  trailSummaryText: { flex: 1 },
  trailSummaryName: { ...typography.labelSemiBold, color: colors.textPrimary },
  trailSummaryMeta: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  trailSummaryEdit: { ...typography.labelSmall, color: colors.sage },

  bloomDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.rose },
  discoveryStack: { gap: spacing.md },
  customTrailBox: { gap: spacing.sm },
  yourTrailsLabel: { marginTop: spacing.xs },
  discoveryPanel: { backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.lg, padding: spacing.md, gap: spacing.sm },
  discoveryHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  discoveryTitle: { ...typography.labelBold, color: colors.textPrimary },
  discoveryCount: { minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 6, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  discoveryCountText: { ...typography.caption, fontFamily: typography.labelBold.fontFamily, color: colors.onPrimary },
  discoveryLegend: { flexDirection: 'row', alignItems: 'center', gap: 5, marginLeft: 'auto' },
  discoveryLegendText: { ...typography.caption, color: colors.textSecondary },
  discoveryChipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  discoveryAddLink: { ...typography.labelSmall, color: colors.primary, paddingVertical: 2 },
  discoveryInput: { padding: spacing.sm, shadowOpacity: 0, elevation: 0 },
  discoveryAddBtn: { width: 38, height: 38 },

  wildlifeInputRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  wildlifeInput: { flex: 1, backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md, ...typography.body, color: colors.textPrimary, ...shadows.sm },
  wildlifeAddBtn: { width: 44, height: 44, borderRadius: radius.lg, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', ...shadows.sm },
  wildlifeAddBtnText: { fontSize: 22, lineHeight: 24, color: colors.onPrimary },


  photoRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  photoItem: { width: '30%', gap: spacing.xs },
  photoCaptionText: { ...typography.caption, color: colors.textMuted, textAlign: 'center' },
  photoThumb: { width: '100%', height: 90, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.border },
  photoRemoveBadge: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.orange,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.sm,
  },


  viewpointList: { gap: spacing.md, marginTop: spacing.md },
  viewpointRow: { gap: spacing.xs },
  viewpointLabel: { ...typography.labelSmall, color: colors.textSecondary },

  weatherRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  weatherChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.surface,
    borderRadius: radius.full,
    borderWidth: 2,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  weatherChipActive: { borderColor: colors.primary, backgroundColor: colors.primary },
  weatherChipLabel: { ...typography.labelSmall, color: colors.textSecondary },
  weatherChipLabelActive: { color: colors.onPrimary },

  ratingRow: { flexDirection: 'row', gap: spacing.sm },

  // Step 2 — the day-by-day pager. `daysStepContainer` fills the remaining
  // screen height (unlike step 1's ScrollView) so the horizontal pager has a
  // fixed height to page within.
  daysStepContainer: { flex: 1 },
  daysHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.md,
  },
  daysHeaderText: { flex: 1 },
  daysHeaderTitle: { ...typography.h4, color: colors.textPrimary },
  daysHeaderSubtitle: { ...typography.bodySmall, color: colors.textSecondary, marginTop: 2 },
  editDetailsBtn: {
    borderWidth: 1.5,
    borderColor: colors.sage,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  editDetailsLink: { ...typography.labelSmall, color: colors.sage },

  modeSwitch: { paddingHorizontal: spacing.xl, marginBottom: spacing.sm },
  dayNav: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.xl, marginBottom: spacing.sm },
  dayNavText: { flex: 1, alignItems: 'center' },
  dayNavTitle: { ...typography.h4, color: colors.textPrimary },
  dayArrow: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', ...shadows.md },
  dayArrowOff: { opacity: 0.35 },
  dayArrowText: { fontSize: 22, lineHeight: 24, color: colors.textPrimary },
  footer: { flexDirection: 'row', gap: spacing.md, paddingHorizontal: spacing.xl, paddingBottom: spacing.md },
  footerButton: { flex: 1 },

  partTabs: { flexDirection: 'row', gap: 6, padding: spacing.sm, paddingBottom: 0 },
  partTab: { flex: 1, alignItems: 'center', gap: 2, paddingVertical: spacing.sm, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.border },
  partTabOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  partTabText: { ...typography.caption, color: colors.textSecondary },
  partTabTextOn: { color: colors.onPrimary },

  trailCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.sm, ...shadows.sm },
  trailThumb: { width: 56, height: 56, borderRadius: radius.md },
  trailCardText: { flex: 1 },
  trailCardName: { ...typography.h5, color: colors.textPrimary },
  pickDot: { width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  pickDotOn: { backgroundColor: colors.primary },
  pickPlus: { ...typography.labelBold, color: colors.primary },

  artGrid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: spacing.md },
  artCell: { width: '25%', alignItems: 'center', gap: 4 },
  artRing: { padding: 2, borderRadius: 36, borderWidth: 3, borderColor: 'transparent' },
  artRingOn: { borderColor: colors.primary },
  art: { width: 58, height: 58, borderRadius: 29 },
  artMissing: { backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  artBloom: { position: 'absolute', top: 2, right: 2 },
  artName: { ...typography.caption, color: colors.textSecondary, textAlign: 'center' },
  artNameOn: { color: colors.textPrimary, fontFamily: typography.labelBold.fontFamily },
  dayPager: { flex: 1, width: PAGE_WIDTH, alignSelf: 'center' },
  dayPage: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    marginBottom: spacing.md,
    overflow: 'hidden',
    ...shadows.sm,
  },
  dayPageContent: { padding: spacing.lg },
});
