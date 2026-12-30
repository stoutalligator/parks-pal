import React, { useState } from 'react';
import { View, Text, Image, StyleSheet, ScrollView, TouchableOpacity, Alert, Platform, ImageSourcePropType } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { TripsStackParamList } from '@/navigation/types';
import { useApp } from '@/context/AppContext';
import { colors, spacing, radius, shadows, typography } from '@/theme';
import { getParkById } from '@/data/parks';
import { getParkScene } from '@/data/parkImages';
import { convertMiles, convertFeet, distanceLabel, elevationLabel } from '@/utils/units';
import { parseLocalDate, daysUntil, addDays, dayCountBetween, formatDateRange } from '@/utils/dates';
import PrimaryButton from '@/components/PrimaryButton';
import RecapPreview from '@/components/RecapPreview';
import NpsAlertsCard from '@/components/NpsAlertsCard';
import { alertsForPark, isTripInAlertWindow } from '@/data/npsAlerts';
import { getParkGuide } from '@/data/parkGuides';
import { TripDayActivity, TripTrailEntry, Trip, WeatherType } from '@/types';
import { PillSwitch } from '@/screens/LogTrip/TripTicket';
import TapedPage from '@/components/trips/TapedPage';
import TrailThumb from '@/components/trips/TrailThumb';
import { ACTIVITY_PATCHES, WEATHER_PATCHES } from '@/data/patches';
import { ANIMAL_ART } from '@/data/animalArt';
import { PLANT_ART } from '@/data/plantArt';
import { tripRating } from '@/data/tripRules';
import Paper from '@/components/Paper';

type Props = NativeStackScreenProps<TripsStackParamList, 'TripDetail'>;
type PlanTab = 'plan' | 'trails' | 'look';

const WEATHER_LABELS: Record<WeatherType, string> = {
  Sunny: 'Sunny',
  PartlyCloudy: 'Partly Cloudy',
  Cloudy: 'Cloudy',
  Rainy: 'Rainy',
  Stormy: 'Stormy',
  Snowy: 'Snowy',
  FlashFlood: 'Flash Flood',
  ExtremeHeat: 'Extreme Heat',
  Foggy: 'Foggy / Smoky',
  Windy: 'Windy',
};

function BackArrowIcon() {
  return (
    <Svg width={16} height={16} viewBox="0 0 16 16">
      <Path d="M10 2 4 8l6 6" fill="none" stroke={colors.textPrimary} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

function EditIcon() {
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24">
      <Path
        d="M4 20h4l11-11a2.12 2.12 0 0 0-3-3L5 17v3Z"
        fill="none"
        stroke={colors.textPrimary}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function ShareIcon() {
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24">
      <Path
        d="M12 15V3m0 0L7.5 7.5M12 3l4.5 4.5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"
        fill="none"
        stroke={colors.textPrimary}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function TrashIcon() {
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24">
      <Path
        d="M4 7h16M9 7V4h6v3m-9 0 1 13a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-13M10 11v6M14 11v6"
        fill="none"
        stroke={colors.rose}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}


/** One card's worth of a trip: a day, or (day 0) the trip as a whole. */
interface Page {
  day: number;
  activities: TripDayActivity[];
  trails: TripTrailEntry[];
  wildlife: string[];
  flora: string[];
  weather?: WeatherType;
  journal: string;
  rating?: number;
  photos: string[];
}

const hasContent = (p: Page) =>
  p.activities.length + p.trails.length + p.wildlife.length + p.flora.length + p.photos.length > 0 || !!p.weather || !!p.journal.trim() || !!p.rating;

function pagesOf(trip: Trip): { whole: Page; days: Page[] } {
  const dayCount = dayCountBetween(trip.startDate, trip.endDate || trip.startDate);
  const photosOn = (day: number) => trip.photos.filter((_, i) => (trip.photoDays?.[i] ?? 0) === day);
  const page = (day: number): Page => {
    const d = trip.days?.find((x) => x.dayNumber === day);
    return {
      day,
      activities: d?.activities ?? [],
      trails: d?.trailsHiked ?? [],
      wildlife: d?.wildlifeSightings ?? [],
      flora: d?.floraSightings ?? [],
      weather: d?.weather,
      journal: d?.journal ?? '',
      rating: d?.rating,
      photos: photosOn(day),
    };
  };
  const whole = page(0);
  whole.journal = trip.notes;
  // With days rated, trip.rating is their average and belongs in the header only.
  whole.rating = trip.days?.some((d) => d.dayNumber > 0 && d.rating) ? undefined : trip.rating;
  // Trips from before the day-by-day flow keep everything on the trip itself.
  if (!trip.days?.length) {
    whole.activities = trip.activities.map((activity) => ({ activity }));
    whole.trails = trip.trailsHiked ?? [];
    whole.wildlife = trip.wildlifeSightings ?? [];
    whole.flora = trip.floraSightings ?? [];
    whole.weather = trip.weather && trip.weather in WEATHER_PATCHES ? (trip.weather as WeatherType) : undefined;
  }
  const days = Array.from({ length: dayCount }, (_, i) => page(i + 1));
  // Day by day, the trip's stars show in the header only, not on a second card.
  if (dayCount > 1 && days.some(hasContent)) whole.rating = undefined;
  // A one-day trip is its day, so nothing needs a second card.
  if (dayCount === 1 && hasContent(days[0])) {
    const only = days[0];
    days[0] = { ...only, photos: [...only.photos, ...whole.photos], journal: only.journal || whole.journal, rating: only.rating ?? whole.rating };
    whole.photos = [];
    whole.journal = only.journal ? whole.journal : '';
    whole.rating = only.rating ? whole.rating : undefined;
  }
  return { whole, days };
}

function Patch({ art, label, note }: { art?: ImageSourcePropType; label: string; note?: string }) {
  return (
    <View style={styles.patch}>
      {art ? (
        <Image source={art} style={styles.patchArt} />
      ) : (
        <View style={[styles.patchArt, styles.patchPlain]}>
          <Text style={styles.patchLetter}>{label.slice(0, 1).toUpperCase()}</Text>
        </View>
      )}
      <Text style={styles.patchLabel} numberOfLines={2}>{label}</Text>
      {note ? <Text style={styles.patchNote} numberOfLines={2}>{note}</Text> : null}
    </View>
  );
}

export default function TripDetailScreen({ route, navigation }: Props) {
  const { tripId } = route.params;
  const { trips, trails, animals, deleteTrip, isTripPending, userProfile, parkAlerts, alertsSyncedAt } = useApp();
  const units = userProfile.units;
  const insets = useSafeAreaInsets();
  const [recapVisible, setRecapVisible] = useState(false);
  const [tab, setTab] = useState<PlanTab>('plan');
  const trip = trips.find((t) => t.id === tripId);
  const park = trip ? getParkById(trip.parkId) : null;

  if (!trip || !park) return null;

  const planned = trip.tripType === 'planned';
  // A trip saved on this device that hasn't reached the server yet can still
  // be edited, completed or deleted — those changes just join what's waiting.
  const pending = isTripPending(trip.id);
  const { whole, days } = pagesOf(trip);
  const byDay = days.some(hasContent);
  const toStart = daysUntil(trip.startDate);
  const rating = tripRating(trip);
  const alerts = alertsForPark(parkAlerts, trip.parkId);
  const inAlertWindow = isTripInAlertWindow(trip);
  const plannedTrails = [whole, ...days].flatMap((p) => p.trails);

  const edit = () => (navigation as any).navigate('LogTripForm', { tripId: trip.id });
  const open = (screen: string, params: object) => (navigation as any).navigate(screen, params);

  const confirmDelete = () => {
    const remove = () => {
      deleteTrip(trip.id);
      navigation.goBack();
    };
    if (Platform.OS === 'web') {
      if (window.confirm('Delete this trip? This cannot be undone.')) remove();
      return;
    }
    Alert.alert('Delete Trip', 'Delete this trip? This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: remove },
    ]);
  };

  const stats: { value: string; label: string; warm?: boolean }[] = planned
    ? [
        { value: toStart > 0 ? String(toStart) : 'Now', label: toStart === 1 ? 'day to go' : toStart > 0 ? 'days to go' : 'on the trail', warm: true },
        { value: String(days.length), label: days.length === 1 ? 'day' : 'days' },
        { value: String(plannedTrails.length), label: plannedTrails.length === 1 ? 'trail' : 'trails' },
        ...(inAlertWindow && alerts.length ? [{ value: String(alerts.length), label: alerts.length === 1 ? 'alert' : 'alerts', warm: true }] : []),
      ]
    : [
        { value: convertMiles(trip.milesHiked ?? 0, units).toFixed(1), label: distanceLabel(units) === 'mi' ? 'miles' : 'km' },
        { value: Math.round(convertFeet(trip.elevationGainFt ?? 0, units)).toLocaleString(), label: `${elevationLabel(units)} climb` },
        { value: String(days.length), label: days.length === 1 ? 'day' : 'days' },
        ...(rating ? [{ value: `${rating} ★`, label: days.some((d) => d.rating) ? 'avg rating' : 'rating', warm: true }] : []),
      ];

  const trailRow = (t: TripTrailEntry, i: number) => {
    const listed = trails.find((x) => x.id === t.trailId);
    return (
      <TouchableOpacity key={`${t.trailId ?? t.name}-${i}`} style={styles.trailRow} disabled={!listed} onPress={() => open('TrailDetail', { trailId: listed?.id })} activeOpacity={0.7}>
        <TrailThumb trailId={t.trailId} />
        <View style={styles.trailText}>
          <Text style={styles.trailName}>{t.name}</Text>
          <Text style={styles.trailMeta}>
            {convertMiles(t.miles, units).toFixed(1)} {distanceLabel(units)} · {Math.round(convertFeet(t.elevationGainFt, units)).toLocaleString()} {elevationLabel(units)}
          </Text>
        </View>
        {listed ? <Text style={styles.chevron}>›</Text> : null}
      </TouchableOpacity>
    );
  };

  const card = (p: Page) => {
    const date = p.day ? parseLocalDate(addDays(trip.startDate, p.day - 1)) : null;
    const empty = planned && !hasContent(p);
    const patches = [
      ...p.activities.map((a) => ({ key: a.activity, label: a.activity as string, art: ACTIVITY_PATCHES[a.activity], note: a.viewpoint })),
      ...p.wildlife.map((name) => ({ key: `w-${name}`, label: name, art: ANIMAL_ART[name], note: undefined })),
      ...p.flora.map((name) => ({ key: `f-${name}`, label: name, art: PLANT_ART[name], note: undefined })),
    ];
    return (
      <View style={[styles.card, empty && styles.cardEmpty]}>
        <View style={styles.cardHeader}>
          <View style={styles.cardTitleRow}>
            <Text style={styles.cardTitle}>{date ? date.toLocaleDateString('en-US', { weekday: 'long' }) : 'Whole trip'}</Text>
            {date ? <Text style={styles.cardDate}>{date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</Text> : null}
          </View>
          {p.weather ? (
            <View style={styles.weather}>
              <Text style={styles.weatherLabel}>{WEATHER_LABELS[p.weather]}</Text>
              <Image source={WEATHER_PATCHES[p.weather]} style={styles.weatherArt} />
            </View>
          ) : null}
        </View>

        {patches.length > 0 && (
          <View style={styles.patches}>
            {patches.map((x) => (
              <Patch key={x.key} art={x.art} label={x.label} note={x.note} />
            ))}
          </View>
        )}

        {p.trails.map(trailRow)}

        {p.photos.length > 0 && (
          <View style={styles.photos}>
            {p.photos.map((uri) => (
              <TouchableOpacity
                key={uri}
                style={p.photos.length === 1 ? styles.photoOne : p.photos.length === 2 ? styles.photoTwo : styles.photoThree}
                onPress={() => open('TripPhotoAlbum', { tripId: trip.id })}
                activeOpacity={0.85}
                accessibilityLabel="Open trip photos"
              >
                <Image source={{ uri }} style={styles.photo} resizeMode="cover" />
              </TouchableOpacity>
            ))}
          </View>
        )}

        {p.journal.trim() || p.rating ? (
          <TapedPage rating={planned ? undefined : p.rating}>
            {p.journal.trim() ? <Text style={styles.journal}>{p.journal}</Text> : null}
          </TapedPage>
        ) : null}

        {empty && (
          <TouchableOpacity style={styles.add} onPress={edit} activeOpacity={0.7}>
            <Text style={styles.addText}>+ Add a trail or activity</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  // A plan shows every day so the open ones can be filled; a finished trip shows the days that have something.
  const shownDays = planned ? (byDay || !hasContent(whole) ? days : []) : days.filter(hasContent);
  const story = (
    <>
      {hasContent(whole) && card(whole)}
      {shownDays.length > 0 && (
        <View>
          {shownDays.map((p, i) => {
            const open_ = planned && !hasContent(p);
            return (
              <View key={p.day} style={styles.node}>
                <View style={styles.rail}>
                  <View style={[styles.dot, open_ && styles.dotOpen]}>
                    <Text style={[styles.dotText, open_ && styles.dotTextOpen]}>{p.day}</Text>
                  </View>
                  {i < shownDays.length - 1 && <View style={styles.line} />}
                </View>
                <View style={styles.nodeCard}>{card(p)}</View>
              </View>
            );
          })}
        </View>
      )}
      {!planned && !hasContent(whole) && shownDays.length === 0 && (
        <TouchableOpacity style={styles.add} onPress={edit} activeOpacity={0.7}>
          <Text style={styles.addText}>+ Add what you did</Text>
        </TouchableOpacity>
      )}
    </>
  );

  const onDay = (trailId: string) => days.find((d) => d.trails.some((t) => t.trailId === trailId))?.day;
  const inPlan = (trailId: string) => plannedTrails.some((t) => t.trailId === trailId);
  const parkTrails = trails
    .filter((t) => t.parkId === trip.parkId)
    .sort((a, b) => Number(inPlan(b.id)) - Number(inPlan(a.id)) || a.miles - b.miles);

  return (
    <View style={styles.container}>
      <Paper />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          {/* The frame ignores the header's padding, which would otherwise narrow the painting. */}
          <View style={StyleSheet.absoluteFill}>
            <Image source={getParkScene(park.id)} style={styles.heroImage} resizeMode="cover" />
          </View>
          <LinearGradient colors={['transparent', colors.overlay]} style={styles.heroShade} />
          <TouchableOpacity style={[styles.backBtn, { top: insets.top + 12 }]} onPress={() => navigation.goBack()} accessibilityLabel="Back">
            <BackArrowIcon />
          </TouchableOpacity>
          <View style={[styles.heroActions, { top: insets.top + 12 }]}>
            {!planned && (
              <TouchableOpacity style={styles.heroActionBtn} onPress={() => setRecapVisible(true)} accessibilityLabel="Share trip recap">
                <ShareIcon />
              </TouchableOpacity>
            )}
            <TouchableOpacity style={styles.heroActionBtn} onPress={edit} accessibilityLabel="Edit trip">
              <EditIcon />
            </TouchableOpacity>
            <TouchableOpacity style={styles.heroActionBtn} onPress={confirmDelete} accessibilityLabel="Delete trip">
              <TrashIcon />
            </TouchableOpacity>
          </View>
          <Text style={styles.parkName}>{park.name}</Text>
          <Text style={styles.dates}>{formatDateRange(trip.startDate, trip.endDate || trip.startDate)}</Text>
        </View>

        <View style={styles.statBar}>
          {stats.map((s, i) => (
            <View key={s.label} style={[styles.stat, i > 0 && styles.statRule]}>
              <Text style={[styles.statValue, s.warm && styles.statWarm]} numberOfLines={1}>{s.value}</Text>
              <Text style={styles.statLabel} numberOfLines={1}>{s.label}</Text>
            </View>
          ))}
        </View>

        <View style={styles.content}>
          {pending && <Text style={styles.note}>Saved on this device — will sync once you're back online.</Text>}

          {inAlertWindow && (
            <NpsAlertsCard alerts={alerts} syncedAt={alertsSyncedAt} npsCode={getParkGuide(trip.parkId)?.npsCode} title="Before you go: NPS alerts" />
          )}

          {planned ? (
            <>
              <PillSwitch options={[['plan', 'Plan'], ['trails', 'Trails'], ['look', 'Look for']] as const} value={tab} onChange={setTab} />
              {tab === 'plan' && story}
              {tab === 'trails' && (
                <>
                  <Text style={styles.note}>{parkTrails.length ? `${parkTrails.length} trails in ${park.name}. Tap one to see it.` : `No trails listed for ${park.name} yet.`}</Text>
                  {parkTrails.map((t) => (
                    <TouchableOpacity key={t.id} style={[styles.trailRow, styles.trailCard]} onPress={() => open('TrailDetail', { trailId: t.id })} activeOpacity={0.8}>
                      <TrailThumb trailId={t.id} size={58} />
                      <View style={styles.trailText}>
                        <Text style={styles.trailName}>{t.name}</Text>
                        <Text style={styles.trailMeta}>
                          {convertMiles(t.miles, units).toFixed(1)} {distanceLabel(units)} · {Math.round(convertFeet(t.elevationGainFt, units)).toLocaleString()} {elevationLabel(units)} · {t.difficulty}
                        </Text>
                      </View>
                      {inPlan(t.id) ? (
                        <View style={styles.tag}>
                          <Text style={styles.tagText}>{onDay(t.id) ? `Day ${onDay(t.id)}` : 'Planned'}</Text>
                        </View>
                      ) : (
                        <Text style={styles.chevron}>›</Text>
                      )}
                    </TouchableOpacity>
                  ))}
                </>
              )}
              {tab === 'look' && (
                <>
                  <Text style={styles.note}>Animals people see in {park.name}. Tap one to read about it.</Text>
                  <View style={styles.patches}>
                    {animals
                      .filter((a) => a.parkId === trip.parkId)
                      .map((a) => (
                        <TouchableOpacity key={a.id} style={styles.lookCell} onPress={() => open('AnimalDetail', { animalId: a.id })} activeOpacity={0.8}>
                          {ANIMAL_ART[a.name] ? <Image source={ANIMAL_ART[a.name]} style={styles.lookArt} /> : <View style={[styles.lookArt, styles.patchPlain]} />}
                          <Text style={styles.patchLabel} numberOfLines={2}>{a.name}</Text>
                        </TouchableOpacity>
                      ))}
                  </View>
                </>
              )}
              {toStart > 0 && (
                <Text style={[styles.note, styles.centred]}>
                  You can mark it completed from {parseLocalDate(trip.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}.
                </Text>
              )}
            </>
          ) : (
            story
          )}
        </View>
      </ScrollView>

      {planned && toStart <= 0 && (
        <View style={styles.footer}>
          <PrimaryButton label="MARK AS COMPLETED" onPress={() => open('LogTripForm', { completeTripId: trip.id })} />
        </View>
      )}

      <RecapPreview visible={recapVisible} trip={trip} onClose={() => setRecapVisible(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { paddingBottom: spacing['5xl'] },
  hero: { height: 340, justifyContent: 'flex-end', paddingHorizontal: spacing.xl, paddingBottom: spacing['5xl'], borderBottomLeftRadius: radius['2xl'], borderBottomRightRadius: radius['2xl'], overflow: 'hidden' },
  heroImage: { width: '100%', height: '100%' },
  heroShade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '65%' },
  backBtn: { position: 'absolute', left: 16, width: 38, height: 38, borderRadius: radius.full, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center', ...shadows.md },
  heroActions: { position: 'absolute', right: 16, flexDirection: 'row', gap: spacing.sm },
  heroActionBtn: { width: 38, height: 38, borderRadius: radius.full, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center', ...shadows.md },
  parkName: { ...typography.h2, color: colors.textInverse },
  dates: { ...typography.labelSemiBold, color: colors.textInverse },
  statBar: { flexDirection: 'row', marginHorizontal: spacing.xl, marginTop: -spacing['3xl'], paddingVertical: spacing.md, backgroundColor: colors.surface, borderRadius: radius.lg, ...shadows.lg },
  stat: { flex: 1, alignItems: 'center', paddingHorizontal: spacing.xs },
  statRule: { borderLeftWidth: 1, borderLeftColor: colors.divider },
  statValue: { ...typography.h5, color: colors.textPrimary },
  statWarm: { color: colors.orange },
  statLabel: { ...typography.caption, color: colors.textSecondary },
  content: { paddingHorizontal: spacing.xl, paddingTop: spacing.lg, gap: spacing.lg },
  note: { ...typography.caption, color: colors.textMuted },
  centred: { textAlign: 'center' },

  node: { flexDirection: 'row', gap: spacing.md },
  rail: { width: 28, alignItems: 'center' },
  dot: { width: 28, height: 28, borderRadius: radius.full, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginTop: spacing.md },
  dotOpen: { backgroundColor: colors.background, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.border },
  dotText: { ...typography.labelBold, color: colors.onPrimary },
  dotTextOpen: { color: colors.textMuted },
  line: { flex: 1, width: 3, backgroundColor: colors.border, marginTop: spacing.xs, marginBottom: -spacing.sm },
  nodeCard: { flex: 1, paddingBottom: spacing.md },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md, gap: spacing.md, ...shadows.md },
  cardEmpty: { borderWidth: 2, borderStyle: 'dashed', borderColor: colors.border, shadowOpacity: 0, elevation: 0 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  cardTitleRow: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm, flexShrink: 1 },
  cardTitle: { ...typography.h5, color: colors.textPrimary },
  cardDate: { ...typography.labelSmall, color: colors.textSecondary },
  weather: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  weatherLabel: { ...typography.caption, color: colors.textSecondary },
  weatherArt: { width: 36, height: 36 },

  patches: { flexDirection: 'row', flexWrap: 'wrap', rowGap: spacing.sm },
  patch: { width: '25%', alignItems: 'center', paddingHorizontal: 2 },
  patchArt: { width: 54, height: 54, borderRadius: radius.full },
  patchPlain: { backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  patchLetter: { ...typography.h5, color: colors.brown },
  patchLabel: { ...typography.caption, color: colors.textPrimary, textAlign: 'center', marginTop: 2 },
  patchNote: { ...typography.caption, color: colors.textMuted, textAlign: 'center' },
  lookCell: { width: '33.33%', alignItems: 'center', paddingHorizontal: spacing.xs, marginBottom: spacing.sm },
  lookArt: { width: 88, height: 88, borderRadius: radius.full },

  trailRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  trailCard: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.sm, paddingRight: spacing.md, ...shadows.md },
  trailText: { flex: 1 },
  trailName: { ...typography.labelBold, color: colors.textPrimary },
  trailMeta: { ...typography.caption, color: colors.textSecondary },
  chevron: { ...typography.h4, color: colors.textMuted },
  tag: { backgroundColor: colors.primary, borderRadius: radius.full, paddingHorizontal: spacing.md, paddingVertical: spacing.xs },
  tagText: { ...typography.labelSmall, color: colors.onPrimary },

  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  photoOne: { width: '100%', height: 140 },
  photoTwo: { flexBasis: '45%', flexGrow: 1, height: 100 },
  photoThree: { flexBasis: '30%', flexGrow: 1, height: 90 },
  photo: { width: '100%', height: '100%', borderRadius: radius.md, backgroundColor: colors.surfaceWarm },
  journal: { ...typography.body, color: colors.textPrimary, lineHeight: 28 },
  add: { borderWidth: 2, borderStyle: 'dashed', borderColor: colors.border, borderRadius: radius.md, padding: spacing.md, alignItems: 'center' },
  addText: { ...typography.labelSemiBold, color: colors.primary },
  footer: { paddingHorizontal: spacing.xl, paddingVertical: spacing.md, backgroundColor: colors.background },
});
