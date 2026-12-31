import React, { useEffect, useState } from 'react';
import { View, Text, Image, StyleSheet, ScrollView, TouchableOpacity, Pressable, Linking } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Polyline, Path } from 'react-native-svg';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ParksStackParamList } from '@/navigation/types';
import { useApp } from '@/context/AppContext';
import { colors, spacing, radius, shadows, typography, fontFamilies } from '@/theme';
import { getParkScene } from '@/data/parkImages';
import ParkIcon from '@/screens/Scrapbook/ParkIcon';
import { getParkGuide } from '@/data/parkGuides';
import { byPopularity, fetchParkLines, fetchTrailHikers } from '@/data/parkTrails';
import { useParkMap } from '@/data/parkMaps';
import ParkMap from '@/components/ParkMap';
import { TrailLine } from '@/types';
import PARK_NOTES from '@/data/parkTrailNotes.json';
import { alertsForPark } from '@/data/npsAlerts';
import NpsAlertsCard from '@/components/NpsAlertsCard';
import StatusBadge from '@/components/StatusBadge';
import { FlowerIcon, PawIcon, TrailSignIcon } from '@/components/FieldGuideIcons';
import SpeciesCard from '@/components/park/SpeciesCard';
import { ANIMAL_ART } from '@/data/animalArt';
import { PLANT_ART } from '@/data/plantArt';
import PaintedCard from '@/components/park/PaintedCard';
import PressableScale from '@/components/PressableScale';
import { bloomRange, isInBloom } from '@/utils/bloom';
import { trailFigures } from '@/utils/units';
import { formatDateRange } from '@/utils/dates';
import StampButton from '@/components/StampButton';
import { activeTheme } from '@/theme/themeStore';
import Paper from '@/components/Paper';

type Props = NativeStackScreenProps<ParksStackParamList, 'ParkDetail'>;

function SectionHead({ title, note, onPress }: { title: string; note: string; onPress?: () => void }) {
  return (
    <View style={styles.sectionHead}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <Pressable onPress={onPress} disabled={!onPress} hitSlop={10} accessibilityRole={onPress ? 'button' : undefined}>
        <Text style={styles.sectionNote}>{note}{onPress ? ' ›' : ''}</Text>
      </Pressable>
    </View>
  );
}

function BackArrowIcon() {
  return (
    <Svg width={16} height={16} viewBox="0 0 16 16">
      <Polyline
        points="10,2 4,8 10,14"
        fill="none"
        stroke={colors.textPrimary}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function CheckIcon({ color }: { color: string }) {
  return (
    <Svg width={16} height={16} viewBox="0 0 12 12">
      <Polyline points="2,6 5,9 10,3" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

function MoonStarIcon() {
  return (
    <Svg width={14} height={14} viewBox="0 0 24 24">
      <Path d="M15.5 3.5a8.5 8.5 0 1 0 5 15.4A7 7 0 0 1 15.5 3.5z" fill={colors.skyDark} />
      <Path d="M19 3l.7 1.6 1.6.7-1.6.7L19 7.6l-.7-1.6-1.6-.7 1.6-.7z" fill={colors.skyDark} />
    </Svg>
  );
}

// 2,219,791 reads better as 2.2M on a small tile.
function shortAcres(acres: number): string {
  if (acres >= 1_000_000) return `${(acres / 1_000_000).toFixed(1)}M`;
  if (acres >= 10_000) return `${Math.round(acres / 1000)}K`;
  return acres.toLocaleString();
}

const STOP_WIDTH = 232;
const TRAIL_CARDS = 8;
// Species card colors run easy to hard the same way the difficulty inks do.
const DIFFICULTY_TONE = { Easy: 'Common', Moderate: 'Uncommon', Hard: 'Rare' } as const;

// The one-day plan as cards you swipe through, with a dot for each stop.
function DayPlan({ stops }: { stops: { when: string; text: string }[] }) {
  const [at, setAt] = useState(0);
  const step = STOP_WIDTH + spacing.sm;
  return (
    <View>
      <View style={styles.dayPlanHeader}>
        <Image source={require('@/assets/mascot/mascot-tip.png')} style={styles.dayPlanMascot} resizeMode="contain" />
        <Text style={styles.sectionTitle}>Only have a day?</Text>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.strip}
        contentContainerStyle={styles.stripContent}
        snapToInterval={step}
        decelerationRate="fast"
        scrollEventThrottle={32}
        onScroll={({ nativeEvent: { contentOffset, contentSize, layoutMeasurement } }) => {
          // The last card can't reach the left edge, so the end counts as it.
          const atEnd = contentOffset.x >= contentSize.width - layoutMeasurement.width - 8;
          setAt(atEnd ? stops.length - 1 : Math.round(contentOffset.x / step));
        }}
      >
        {stops.map((stop, i) => (
          <View key={stop.when} style={styles.dayPlanStop}>
            <Text style={styles.dayPlanWhen}>{i + 1} · {stop.when}</Text>
            <Text style={styles.dayPlanText}>{stop.text}</Text>
          </View>
        ))}
      </ScrollView>
      <View style={styles.dots}>
        {stops.map((stop, i) => (
          <View key={stop.when} style={[styles.dot, i === at && styles.dotOn]} />
        ))}
      </View>
    </View>
  );
}

// One line that stays visible, with the rest of the small print a tap away.
function SourceNote({ npsCode }: { npsCode?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={styles.sourceNote}>
      <Text style={styles.sourceText}>Not affiliated with the National Park Service. Check conditions before you go.</Text>
      <Pressable onPress={() => setOpen(!open)} hitSlop={8} accessibilityRole="button" accessibilityState={{ expanded: open }}>
        <Text style={styles.sourceLink}>{open ? 'Show less' : 'More about this info'}</Text>
      </Pressable>
      {open && (
        <>
          <Text style={styles.sourceText}>
            Parks Pal is an independent app and isn't affiliated with or endorsed by the National Park
            Service. Park info is gathered from NPS.gov and other public sources and written in our own
            words, and suggestions come from our own trips plus those of fellow users and pals. Cards marked
            NPS Alerts are the exception: they come live from the National Park Service, word for word. Hours,
            roads, permits, and conditions change, so check the official NPS site before you go.
          </Text>
          <Pressable
            onPress={() => Linking.openURL(npsCode ? `https://www.nps.gov/${npsCode}` : 'https://www.nps.gov')}
            hitSlop={8}
            accessibilityRole="link"
          >
            <Text style={styles.sourceLink}>{npsCode ? `Visit nps.gov/${npsCode}` : 'Visit nps.gov'} ›</Text>
          </Pressable>
        </>
      )}
    </View>
  );
}

export default function ParkDetailScreen({ route, navigation }: Props) {
  const { parkId } = route.params;
  const { parks, trips, trails, animals, plants, userProfile, toggleFavorite, updateParkStatus, isTrailCompleted, isAnimalSpotted, isPlantFound, isTripPending, parkAlerts, alertsSyncedAt, requireAccount } = useApp();
  const insets = useSafeAreaInsets();
  const park = parks.find((p) => p.id === parkId);
  const parkTrips = trips.filter((t) => t.parkId === parkId);
  const [hikers, setHikers] = useState<Record<string, number>>({});
  const [lines, setLines] = useState<Record<string, TrailLine>>({});
  const map = useParkMap(parkId);
  useEffect(() => {
    let cancelled = false;
    setLines({});
    fetchParkLines(parkId).then((found) => !cancelled && found && setLines(found));
    return () => {
      cancelled = true;
    };
  }, [parkId]);
  useEffect(() => {
    let cancelled = false;
    fetchTrailHikers(parkId).then((found) => !cancelled && setHikers(found));
    return () => {
      cancelled = true;
    };
  }, [parkId]);
  const parkTrails = byPopularity(trails.filter((t) => t.parkId === parkId), hikers);
  const parkAnimals = animals.filter((a) => a.parkId === parkId);
  const trailsCompletedCount = parkTrails.filter((t) => isTrailCompleted(t.id)).length;
  const animalsSpottedCount = parkAnimals.filter((a) => isAnimalSpotted(a.id)).length;
  const parkPlants = plants.filter((p) => p.parkId === parkId);
  const plantsFoundCount = parkPlants.filter((p) => isPlantFound(p.id)).length;
  const guide = getParkGuide(parkId);
  const alerts = alertsForPark(parkAlerts, parkId);

  if (!park) return null;

  const units = userProfile.units;
  const go = navigation as any;
  const addTrip = (tripType: 'logged' | 'planned') =>
    requireAccount({ type: 'tripForm', parkId: park.id, tripType }) &&
    go.navigate('LogTripForm', { parkId: park.id, initialTripType: tripType });

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Hero */}
        <View style={styles.hero}>
          <Image source={getParkScene(park.id)} style={styles.heroImage} resizeMode="cover" />
          <TouchableOpacity style={[styles.backBtn, { top: insets.top + 16 }]} onPress={() => navigation.goBack()}>
            <BackArrowIcon />
          </TouchableOpacity>
          <View style={[styles.heroActions, { top: insets.top + 16 }]}>
            <Pressable style={[styles.pill, styles.pillSolid]} onPress={() => addTrip('logged')} accessibilityRole="button" accessibilityLabel="Log a trip">
              <View style={styles.pillInk} />
              <Text style={[styles.pillText, styles.pillTextSolid]}>+ Log trip</Text>
            </Pressable>
            <Pressable style={styles.pill} onPress={() => addTrip('planned')} accessibilityRole="button" accessibilityLabel="Plan a trip">
              <Text style={styles.pillText}>Plan trip</Text>
            </Pressable>
            <StampButton
              active={park.status === 'visited'}
              onPress={() => updateParkStatus(park.id, park.status === 'visited' ? 'notVisited' : 'visited')}
              size={36}
              style={styles.heroActionBtn}
              accessibilityLabel="Visited"
            >
              {park.status === 'visited' && <CheckIcon color={colors.textInverse} />}
            </StampButton>
            <StampButton
              active={!!park.isFavorite}
              onPress={() => toggleFavorite(park.id)}
              size={36}
              variant="ring"
              style={styles.heroActionBtn}
              accessibilityLabel="Favorite"
            >
              <Image
                source={require('@/assets/icons/icon-favorites.png')}
                style={[styles.heartIcon, !park.isFavorite && styles.heartIconInactive]}
                resizeMode="contain"
              />
            </StampButton>
          </View>
        </View>

        {/* Info */}
        <View style={styles.content}>
          <Paper />
          <View style={styles.titleRow}>
            <View style={styles.medal}>
              <ParkIcon parkId={park.id} size={64} />
            </View>
            <View style={styles.titleBlock}>
              <Text style={styles.parkName}>{park.name}</Text>
              <Text style={styles.parkType}>National Park · {park.state}</Text>
            </View>
          </View>

          {(park.darkSkyPark || park.status === 'planned') && (
            <View style={styles.chips}>
              {park.status === 'planned' && <StatusBadge status={park.status} />}
              {park.darkSkyPark && (
                <View style={styles.darkSkyChip}>
                  <MoonStarIcon />
                  <Text style={styles.darkSkyText}>International Dark Sky Park</Text>
                </View>
              )}
            </View>
          )}

          <NpsAlertsCard alerts={alerts} syncedAt={alertsSyncedAt} npsCode={guide?.npsCode} />

          <View style={styles.facts}>
            {[
              { value: String(park.establishedYear), label: 'established' },
              { value: shortAcres(park.acres), label: 'acres' },
              { value: park.region, label: 'region' },
            ].map((fact) => (
              <View key={fact.label} style={styles.fact}>
                <Text style={styles.factValue} numberOfLines={1} adjustsFontSizeToFit>{fact.value}</Text>
                <Text style={styles.factLabel}>{fact.label}</Text>
              </View>
            ))}
          </View>

          <Text style={styles.description}>{park.description}</Text>

          {parkAnimals.length > 0 && (
            <View>
              <SectionHead
                title="Wildlife"
                note={`${animalsSpottedCount} of ${parkAnimals.length} spotted`}
                onPress={() => go.navigate('FieldGuide', { parkId: park.id, tab: 'fauna' })}
              />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.strip} contentContainerStyle={styles.stripContent}>
                {parkAnimals.map((animal) => (
                  <SpeciesCard
                    key={animal.id}
                    icon={<PawIcon size={24} color="#FFFFFF" />}
                    art={ANIMAL_ART[animal.name]}
                    tone={animal.rarity}
                    name={animal.name}
                    tag={animal.rarity}
                    found={isAnimalSpotted(animal.id)}
                    onPress={() => go.navigate('AnimalDetail', { animalId: animal.id })}
                  />
                ))}
              </ScrollView>
            </View>
          )}

          {parkPlants.length > 0 && (
            <View>
              <SectionHead
                title="Plants"
                note={`${plantsFoundCount} of ${parkPlants.length} found`}
                onPress={() => go.navigate('FieldGuide', { parkId: park.id, tab: 'flora' })}
              />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.strip} contentContainerStyle={styles.stripContent}>
                {parkPlants.map((plant) => {
                  const blooms = bloomRange(plant);
                  return (
                    <SpeciesCard
                      key={plant.id}
                      icon={blooms ? <FlowerIcon size={26} color="#FFFFFF" /> : <TrailSignIcon size={24} color="#FFFFFF" />}
                      art={PLANT_ART[plant.name]}
                      tone={plant.rarity}
                      name={plant.name}
                      detail={isInBloom(plant) ? 'In bloom now' : blooms ? `Blooms ${blooms}` : undefined}
                      tag={plant.rarity}
                      found={isPlantFound(plant.id)}
                      onPress={() => go.navigate('PlantDetail', { plantId: plant.id })}
                    />
                  );
                })}
              </ScrollView>
            </View>
          )}

          {(parkTrails.length > 0 || parkId in PARK_NOTES) && (
            <View>
              <SectionHead
                title="Popular trails"
                note={`${trailsCompletedCount} of ${parkTrails.length} done`}
                onPress={() => go.navigate('ParkTrails', { parkId: park.id })}
              />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.strip} contentContainerStyle={styles.stripContent}>
                {parkTrails.slice(0, TRAIL_CARDS).map((trail) => {
                  const figures = trailFigures(trail.miles, trail.elevationGainFt, units);
                  const done = isTrailCompleted(trail.id);
                  return (
                    <SpeciesCard
                      key={trail.id}
                      icon={<TrailSignIcon size={24} color="#FFFFFF" />}
                      picture={
                        lines[trail.id] && (
                          <ParkMap lines={{ [trail.id]: lines[trail.id] }} selectedId={trail.id} height={100} map={map} small />
                        )
                      }
                      tone={DIFFICULTY_TONE[trail.difficulty]}
                      name={trail.name}
                      detail={figures}
                      tag={trail.difficulty}
                      found={done}
                      accessibilityLabel={`${trail.name}, ${figures}, ${trail.difficulty}${done ? ', done' : ''}`}
                      onPress={() => go.navigate('TrailDetail', { trailId: trail.id })}
                    />
                  );
                })}
                {(parkTrails.length > 0 || parkId in PARK_NOTES) && (
                  <PressableScale
                    onPress={() => go.navigate('ParkTrails', { parkId: park.id })}
                    style={styles.moreCard}
                    accessibilityLabel="Trail map and all trails"
                  >
                    <View style={styles.moreIcon}>
                      <Text style={styles.moreArrow}>›</Text>
                    </View>
                    <Text style={styles.moreText}>{parkTrails.length ? `Map and all ${parkTrails.length} trails` : 'About hiking here'}</Text>
                  </PressableScale>
                )}
              </ScrollView>
            </View>
          )}

          {guide && <DayPlan stops={guide.oneDay} />}

          {parkTrips.length > 0 && (
            <View style={styles.visits}>
              <SectionHead title="Your visits" note={`${parkTrips.length} ${parkTrips.length === 1 ? 'trip' : 'trips'}`} />
              {parkTrips.map((trip) => (
                <PaintedCard
                  key={trip.id}
                  image={getParkScene(park.id)}
                  onPress={() => go.navigate('TripDetail', { tripId: trip.id })}
                  accessibilityLabel={formatDateRange(trip.startDate, trip.endDate)}
                >
                  <View style={styles.visitText}>
                    <Text style={styles.trailName}>{formatDateRange(trip.startDate, trip.endDate)}</Text>
                    <Text style={styles.trailMeta} numberOfLines={2}>
                      {isTripPending(trip.id) ? 'Not synced yet' : trip.notes || (trip.tripType === 'planned' ? 'Planned' : 'Visited')}
                    </Text>
                  </View>
                </PaintedCard>
              ))}
            </View>
          )}

          <SourceNote npsCode={guide?.npsCode} />
        </View>
      </ScrollView>

    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { paddingBottom: spacing['5xl'] },

  hero: { height: 320, position: 'relative', backgroundColor: colors.surfaceWarm },
  heroImage: { width: '100%', height: '100%' },
  backBtn: { position: 'absolute', top: 16, left: 16, width: 36, height: 36, borderRadius: 18, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center', ...shadows.md },
  heroActions: { position: 'absolute', top: 16, right: 16, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  pill: { height: 36, justifyContent: 'center', paddingHorizontal: 13, borderRadius: 11, borderWidth: 2, borderColor: colors.primary, backgroundColor: colors.background, ...shadows.md },
  pillSolid: { backgroundColor: colors.primary },
  pillInk: { position: 'absolute', top: 2, left: 2, right: 2, bottom: 2, borderRadius: 7, borderWidth: 1.5, borderColor: colors.onPrimary, opacity: 0.8 },
  pillText: { fontFamily: fontFamilies.heading, fontSize: 14, color: colors.primary },
  pillTextSolid: { color: colors.onPrimary },
  heroActionBtn: { backgroundColor: colors.background, ...shadows.md },
  heartIcon: { width: 18, height: 18 },
  heartIconInactive: { opacity: activeTheme().dark ? 0.6 : 0.3 },

  content: {
    padding: spacing.lg,
    gap: spacing.xl,
    marginTop: -28,
    backgroundColor: colors.background,
    borderTopLeftRadius: radius['2xl'],
    borderTopRightRadius: radius['2xl'],
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  medal: {
    width: 68,
    height: 68,
    borderRadius: 34,
    marginTop: -36,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.tan,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.md,
  },

  titleBlock: { flex: 1 },
  parkName: { ...typography.h2, color: colors.textPrimary },
  parkType: { ...typography.bodySmall, color: colors.textSecondary },
  chips: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm },
  darkSkyChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.skyTint,
    borderRadius: radius.full,
    paddingVertical: 4,
    paddingHorizontal: spacing.md,
  },
  darkSkyText: { ...typography.labelBold, fontSize: 12, color: colors.skyDark },

  facts: { flexDirection: 'row', gap: spacing.sm },
  fact: { flex: 1, alignItems: 'center', backgroundColor: colors.surface, borderRadius: radius.lg, paddingVertical: spacing.sm, paddingHorizontal: spacing.xs, ...shadows.md },
  factValue: { ...typography.h4, color: colors.textPrimary },
  factLabel: { ...typography.caption, color: colors.textSecondary },
  description: { ...typography.body, fontSize: 16, color: colors.textPrimary, lineHeight: 24 },

  sectionHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: spacing.sm },
  sectionTitle: { ...typography.h4, color: colors.textPrimary },
  sectionNote: { ...typography.labelSmall, color: colors.textSecondary },
  // Runs to the screen edges so cards scroll out of view, not into a margin.
  strip: { marginHorizontal: -spacing.lg },
  stripContent: { paddingHorizontal: spacing.lg, paddingVertical: spacing.xs, gap: spacing.sm },

  // Same footprint as the species cards beside it.
  moreCard: { width: 132, height: 220, alignItems: 'center', justifyContent: 'center', gap: spacing.sm, backgroundColor: colors.surfaceWarm, borderRadius: 18, padding: 10, ...shadows.md },
  moreIcon: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary },
  moreArrow: { fontFamily: fontFamilies.heading, fontSize: 28, lineHeight: 32, color: colors.onPrimary },
  moreText: { ...typography.h5, fontSize: 15, lineHeight: 18, color: colors.textPrimary, textAlign: 'center' },
  trailName: { ...typography.h5, fontSize: 16, color: colors.textPrimary },
  trailMeta: { ...typography.bodySmall, color: colors.textSecondary },

  dayPlanHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.xs },
  dayPlanMascot: { width: 40, height: 40 },
  dayPlanStop: { width: STOP_WIDTH, backgroundColor: colors.surfaceWarm, borderRadius: radius.lg, padding: spacing.md, gap: 4, ...shadows.sm },
  dayPlanWhen: { ...typography.h5, fontSize: 15, color: colors.primary },
  dayPlanText: { ...typography.bodySmall, color: colors.textSecondary, lineHeight: 20 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: spacing.xs },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.border },
  dotOn: { backgroundColor: colors.primary },

  visits: { gap: spacing.sm },
  visitText: { flex: 1, maxWidth: '68%' },

  sourceNote: { alignItems: 'center', gap: spacing.xs },
  sourceText: { ...typography.caption, color: colors.textSecondary, lineHeight: 18, textAlign: 'center' },
  sourceLink: { ...typography.labelSemiBold, color: colors.primary },
});
