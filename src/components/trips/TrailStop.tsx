import React from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, fontFamilies, shadows, typography } from '@/theme';
import { Trip } from '@/types';
import { getParkById } from '@/data/parks';
import { getParkScene } from '@/data/parkImages';
import ParkIcon from '@/screens/Scrapbook/ParkIcon';
import { parseLocalDate } from '@/utils/dates';
import { formatDistance } from '@/utils/units';
import { useApp } from '@/context/AppContext';
import PressableScale from '@/components/PressableScale';

// "Sep 12 – 15": the year is already the heading above.
function shortRange(start: string, end: string): string {
  const s = parseLocalDate(start);
  const e = parseLocalDate(end);
  const month = (d: Date) => d.toLocaleDateString('en-US', { month: 'short' });
  if (start === end) return `${month(s)} ${s.getDate()}`;
  if (s.getMonth() === e.getMonth()) return `${month(s)} ${s.getDate()} – ${e.getDate()}`;
  return `${month(s)} ${s.getDate()} – ${month(e)} ${e.getDate()}`;
}

interface Props {
  trip: Trip;
  /** Whether the trail runs on above or below this stop within its year. */
  first: boolean;
  last: boolean;
  onPress: () => void;
}

export default function TrailStop({ trip, first, last, onPress }: Props) {
  const { isTripPending, userProfile } = useApp();
  const name = getParkById(trip.parkId)?.name ?? 'Unknown Park';
  const meta = [shortRange(trip.startDate, trip.endDate), trip.milesHiked ? formatDistance(trip.milesHiked, userProfile.units) : '']
    .filter(Boolean)
    .join(' · ');
  const extra = isTripPending(trip.id)
    ? 'Not synced yet'
    : trip.photos.length
      ? `${trip.photos.length} ${trip.photos.length === 1 ? 'photo' : 'photos'}`
      : '';
  const rating = trip.rating ?? 0;

  return (
    <View style={styles.row}>
      <View style={styles.rail}>
        <View style={[styles.line, first && styles.lineFirst, last && styles.lineLast]} />
        <View style={styles.medal}>
          <ParkIcon parkId={trip.parkId} size={MEDAL - 6} />
        </View>
      </View>
      <PressableScale
        onPress={onPress}
        containerStyle={styles.fill}
        style={styles.card}
        accessibilityLabel={`${name}. ${meta}. ${rating ? `${rating} stars.` : ''} ${extra}`}
      >
        <View style={styles.clip}>
          <View style={styles.side}>
            <Image source={getParkScene(trip.parkId)} style={styles.image} resizeMode="cover" />
            {/* The painting fades into the card so the words stay easy to read. */}
            <LinearGradient
              colors={[colors.surface, `${colors.surface}B0`, `${colors.surface}00`]}
              locations={[0, 0.25, 0.65]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={StyleSheet.absoluteFill}
            />
          </View>
          <View style={styles.words}>
            <Text style={styles.name} numberOfLines={2}>{name}</Text>
            <Text style={styles.meta} numberOfLines={1}>{meta}</Text>
            {(rating > 0 || !!extra) && (
              <View style={styles.foot}>
                {rating > 0 && (
                  <Text style={styles.stars}>
                    {'★'.repeat(rating)}
                    <Text style={styles.starsOff}>{'★'.repeat(Math.max(0, 5 - rating))}</Text>
                  </Text>
                )}
                {!!extra && <Text style={styles.extra}>{extra}</Text>}
              </View>
            )}
          </View>
        </View>
      </PressableScale>
    </View>
  );
}

const MEDAL = 60;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 10 },
  fill: { flex: 1, paddingBottom: 12 },
  rail: { width: MEDAL, alignItems: 'center', justifyContent: 'center', paddingBottom: 12 },
  line: { position: 'absolute', top: 0, bottom: 0, width: 5, backgroundColor: colors.tan },
  lineFirst: { top: '40%' },
  lineLast: { bottom: '50%' },
  medal: {
    width: MEDAL,
    height: MEDAL,
    borderRadius: MEDAL / 2,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.tan,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.md,
  },
  card: { minHeight: 90, borderRadius: 18, backgroundColor: colors.surface, borderBottomWidth: 2, borderBottomColor: colors.border, ...shadows.md },
  clip: { minHeight: 88, borderRadius: 18, overflow: 'hidden', justifyContent: 'center' },
  side: { position: 'absolute', top: 0, right: 0, bottom: 0, width: '66%' },
  image: { position: 'absolute', width: '100%', height: '100%' },
  words: { paddingLeft: 14, paddingVertical: 10, maxWidth: '66%' },
  name: { ...typography.h5, color: colors.textPrimary },
  meta: { fontFamily: fontFamilies.bodyBold, fontSize: 12, color: colors.textSecondary },
  foot: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 },
  stars: { fontSize: 12, letterSpacing: 1, color: colors.orange },
  starsOff: { color: colors.border },
  extra: { fontFamily: fontFamilies.bodyBold, fontSize: 11, color: colors.textSecondary },
});
