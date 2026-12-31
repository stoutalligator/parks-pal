import React, { useEffect, useRef, useState } from 'react';
import { Alert, View, Text, StyleSheet, ScrollView, ImageBackground, Pressable } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ParksStackParamList } from '@/navigation/types';
import { useApp } from '@/context/AppContext';
import { colors, spacing, radius, shadows, typography } from '@/theme';
import { Trip, TrailLine, ContentReportReason } from '@/types';
import ParkMap from '@/components/ParkMap';
import ParkMapFull from '@/components/ParkMapFull';
import { useParkMap } from '@/data/parkMaps';
import { SHAPE_LABEL, fetchParkLines, formatMinutes, placeAt, useTrailProfile } from '@/data/parkTrails';
import { alertsForTrail } from '@/data/npsAlerts';
import { getParkGuide } from '@/data/parkGuides';
import { getParkScene } from '@/data/parkImages';
import { addDays } from '@/utils/dates';
import { tapHaptic } from '@/utils/haptics';
import { formatDistance, formatElevation } from '@/utils/units';
import ScreenHeader from '@/components/ScreenHeader';
import ElevationProfileChart from '@/components/ElevationProfileChart';
import VerifiedNote from '@/components/VerifiedNote';
import NpsAlertsCard from '@/components/NpsAlertsCard';
import ReportSheet, { ReportFlagButton } from '@/components/ReportSheet';
import { InkPill, difficultyInk, tagInk } from '@/components/Pills';
import { Stamp, WhenSheet } from '@/components/park/SpeciesProfile';
import Paper from '@/components/Paper';

type Props = NativeStackScreenProps<ParksStackParamList, 'TrailDetail'>;

export default function TrailDetailScreen({ route, navigation }: Props) {
  const { trailId } = route.params;
  const { parks, trails, trips, trailDetails, isTrailCompleted, markTrailCompleted, unmarkTrailCompleted, updateTrip, trailHikedOn, userProfile, parkAlerts, alertsSyncedAt } = useApp();
  const units = userProfile.units;
  const insets = useSafeAreaInsets();
  const scroll = useRef<ScrollView>(null);
  const [reportVisible, setReportVisible] = useState(false);
  const [reportReason, setReportReason] = useState<ContentReportReason | undefined>();
  const [lines, setLines] = useState<Record<string, TrailLine>>({});
  const [full, setFull] = useState(false);
  // The trail picked on the full screen map, starting with this one.
  const [picked, setPicked] = useState(trailId);
  const [asking, setAsking] = useState(false);

  const trail = trails.find((t) => t.id === trailId);
  const detail = trailDetails[trailId];
  const park = trail ? parks.find((p) => p.id === trail.parkId) : undefined;

  const lineParkId = trail?.parkId;
  useEffect(() => {
    let cancelled = false;
    setLines({});
    if (lineParkId) fetchParkLines(lineParkId).then((found) => !cancelled && found && setLines(found));
    return () => {
      cancelled = true;
    };
  }, [lineParkId]);
  const map = useParkMap(lineParkId);
  const measured = useTrailProfile(lineParkId, trailId);
  // Where the finger is on the chart, shown as a dot on the map above it.
  const [scrub, setScrub] = useState<{ trailId: string; mile: number }>();

  if (!trail) {
    return (
      <SafeAreaView edges={['top']} style={styles.container}>
        <Paper />
        <ScreenHeader title="Trail" onBack={() => navigation.goBack()} />
        <Text style={styles.notFound}>Trail not found.</Text>
      </SafeAreaView>
    );
  }

  const completed = isTrailCompleted(trail.id);
  const hikedOn = completed ? trailHikedOn(trail.id) ?? null : null;
  // The written profile, stretched to the trail's miles.
  const written = detail?.elevationProfile;
  const writtenMiles = written?.[written.length - 1]?.mile;
  const profile = writtenMiles && trail.miles && trail.elevationGainFt ? written?.map((p) => ({ ...p, mile: (p.mile / writtenMiles) * trail.miles })) : undefined;
  const parkTrails = trails.filter((t) => t.parkId === trail.parkId);
  const parkTrips = trips
    .filter((t) => t.parkId === trail.parkId && t.tripType === 'logged' && t.days?.length)
    .sort((a, b) => b.startDate.localeCompare(a.startDate));
  const ink = difficultyInk()[trail.difficulty];
  const line = lines[trail.id];
  const mile = scrub?.trailId === trail.id ? scrub.mile : undefined;
  const openMap = () => {
    setPicked(trail.id);
    setFull(true);
  };
  const onMap = parkTrails.find((t) => t.id === picked) ?? trail;
  const markToday = () => markTrailCompleted(trail.id, trail.parkId, trail.name);

  const stampPress = () => {
    if (completed) {
      tapHaptic();
      unmarkTrailCompleted(trail.id);
      // A hike that came from a trip belongs to that trip's record.
      if (trips.some((t) => t.trailsHiked?.some((h) => h.trailId === trail.id))) {
        Alert.alert('Saved on a trip', 'Edit that trip to remove it.');
      }
    } else if (parkTrips.length) {
      tapHaptic();
      setAsking(true);
    } else {
      markToday();
    }
  };

  // Saved through the trip itself, so its miles and climb include this hike.
  const hikeOnTrip = (trip: Trip, dayNumber: number) => {
    const entry = { trailId: trail.id, name: trail.name, miles: trail.miles, elevationGainFt: trail.elevationGainFt, dayNumber, edited: false };
    const days = trip.days ?? [];
    const full = days.some((d) => d.dayNumber === dayNumber)
      ? days
      : [...days, { dayNumber, date: addDays(trip.startDate, Math.max(0, dayNumber - 1)), activities: [], trailsHiked: [], wildlifeSightings: [], floraSightings: [] }].sort(
          (a, b) => a.dayNumber - b.dayNumber
        );
    updateTrip({ ...trip, days: full.map((d) => (d.dayNumber === dayNumber ? { ...d, trailsHiked: [...d.trailsHiked, entry] } : d)) });
  };

  const stats: [string, string][] = [
    ...(trail.miles ? [[formatDistance(trail.miles, units), trail.shape ? SHAPE_LABEL[trail.shape] : 'Round trip'] as [string, string]] : []),
    ...(trail.elevationGainFt ? [[formatElevation(trail.elevationGainFt, units), 'Climb'] as [string, string]] : []),
    ...(trail.minutes ? [[formatMinutes(trail.minutes), 'Est. time'] as [string, string]] : detail && trail.miles ? [[detail.estimatedTime, 'Time'] as [string, string]] : []),
  ];

  return (
    <View style={styles.container}>
      <Paper />
      <ScrollView ref={scroll} contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <ImageBackground source={getParkScene(trail.parkId)} style={[styles.scene, { height: insets.top + 250 }]} resizeMode="cover">
          <LinearGradient colors={['transparent', colors.background]} style={styles.fade} />
        </ImageBackground>

        <View style={styles.card}>
          <View style={[styles.frame, { borderColor: ink }]}>
            <View style={styles.cardTop}>
              <Text style={styles.number}>
                {park?.name ?? 'National Park'} · Trail {parkTrails.findIndex((t) => t.id === trail.id) + 1} of {parkTrails.length}
              </Text>
              <InkPill label={trail.difficulty} color={ink} upper />
            </View>

            {line && (
              <View style={styles.mapCard}>
                <ParkMap lines={{ [trail.id]: line }} selectedId={trail.id} height={260} map={map} inset={{ bottom: 40 }} marker={measured && mile !== undefined ? placeAt(measured, mile) : undefined} />
                {/* The whole little map opens the big one. */}
                <Pressable style={StyleSheet.absoluteFill} onPress={openMap} accessibilityRole="button" accessibilityLabel="Full screen map" />
                <View style={styles.mapExpand} pointerEvents="none">
                  <Svg width={18} height={18} viewBox="0 0 24 24">
                    <Path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7" fill="none" stroke={colors.textPrimary} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
                  </Svg>
                </View>
              </View>
            )}

            {measured && (
              <View style={styles.stretch}>
                <ElevationProfileChart key={trail.id} profile={measured} units={units} mile={mile} onScrub={(at) => setScrub({ trailId: trail.id, mile: at })} />
                {trail.shape === 'outAndBack' && <Text style={styles.wayOut}>The way out; you come back the same way.</Text>}
              </View>
            )}

            <Text style={styles.name}>{trail.name}</Text>
            {!!trail.description && <Text style={styles.description}>{trail.description}</Text>}
            {trail.shape && (
              <Pressable
                onPress={() => {
                  setReportReason('description');
                  setReportVisible(true);
                }}
                hitSlop={8}
                accessibilityRole="button"
              >
                <Text style={styles.suggest}>{trail.description ? 'Suggest an edit' : 'Add a description'}</Text>
              </Pressable>
            )}

            <View style={styles.stats}>
              {stats.map(([value, key], i) => (
                <View key={key} style={[styles.stat, i > 0 && styles.statRule]}>
                  <Text style={styles.statValue}>{value}</Text>
                  <Text style={styles.label}>{key}</Text>
                </View>
              ))}
            </View>

            <Stamp key={trail.id} date={hikedOn} verb="Hiked" onPress={stampPress} />
          </View>
        </View>

        <View style={styles.below}>
          {!measured && profile && <ElevationProfileChart key={trail.id} profile={profile} units={units} />}

          {!!trail.notice && (
            <View style={[styles.notes, styles.note]}>
              <Text style={styles.label}>Before you go</Text>
              <Text style={styles.noteText}>{trail.notice}</Text>
            </View>
          )}

          <NpsAlertsCard
            alerts={alertsForTrail(parkAlerts, trail, detail?.alertKeywords)}
            syncedAt={alertsSyncedAt}
            npsCode={getParkGuide(trail.parkId)?.npsCode}
            title="NPS alerts mentioning this trail"
          />

          {detail && (
            <View style={styles.notes}>
              <View style={styles.note}>
                <Text style={styles.label}>Trail tip</Text>
                <Text style={styles.noteText}>{detail.trailTip}</Text>
                <View style={styles.tags}>
                  {detail.tags.map((tag) => (
                    <InkPill key={tag} label={tag} color={tagInk(tag)} />
                  ))}
                </View>
              </View>
              <View style={[styles.note, styles.noteRule]}>
                <Text style={styles.label}>Did you know</Text>
                <Text style={styles.noteText}>{detail.didYouKnow}</Text>
              </View>
            </View>
          )}

          {parkTrails.length > 1 && (
            <View>
              <Text style={styles.label}>More {park?.name} trails</Text>
              {/* Runs to the screen edges, with room for the shadows. */}
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.more} contentContainerStyle={styles.moreContent}>
                {parkTrails
                  .filter((t) => t.id !== trail.id)
                  .map((t) => (
                    <Pressable
                      key={t.id}
                      style={styles.mini}
                      onPress={() => {
                        navigation.setParams({ trailId: t.id });
                        scroll.current?.scrollTo({ y: 0 });
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={t.name}
                    >
                      <Text style={styles.miniName} numberOfLines={2}>{t.name}</Text>
                      <Text style={styles.miniMiles}>
                        {[t.miles ? formatDistance(t.miles, units) : '', isTrailCompleted(t.id) ? 'Hiked' : ''].filter(Boolean).join(' · ')}
                      </Text>
                      <InkPill label={t.difficulty} color={difficultyInk()[t.difficulty]} upper style={styles.miniPill} />
                    </Pressable>
                  ))}
              </ScrollView>
            </View>
          )}

          {detail && <VerifiedNote lastVerified={detail.lastVerified} tags={detail.tags} />}
        </View>
      </ScrollView>

      <View style={[styles.topBar, { top: insets.top + spacing.sm }]} pointerEvents="box-none">
        <Pressable onPress={() => navigation.goBack()} style={styles.round} accessibilityRole="button" accessibilityLabel="Go back">
          <Svg width={20} height={20} viewBox="0 0 24 24">
            <Path d="M15 5l-7 7 7 7" fill="none" stroke={colors.textPrimary} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        </Pressable>
        <View style={styles.round}>
          <ReportFlagButton
            onPress={() => {
              setReportReason(undefined);
              setReportVisible(true);
            }}
          />
        </View>
      </View>

      <ParkMapFull
        visible={full}
        parkId={trail.parkId}
        units={units}
        onClose={() => setFull(false)}
        lines={lines}
        selectedId={onMap.id}
        onSelect={setPicked}
        map={map}
        trail={{
          name: onMap.name,
          meta: [onMap.miles ? formatDistance(onMap.miles, units) : '', onMap.difficulty, onMap.shape ? SHAPE_LABEL[onMap.shape] : '', onMap.minutes ? formatMinutes(onMap.minutes) : ''].filter(Boolean).join(' · '),
          onOpen: () => {
            setFull(false);
            navigation.setParams({ trailId: onMap.id });
            scroll.current?.scrollTo({ y: 0 });
          },
        }}
      />

      <WhenSheet
        visible={asking}
        question="When did you hike it?"
        name={trail.name}
        verb="Hiked"
        trips={parkTrips}
        onClose={() => setAsking(false)}
        onToday={() => {
          setAsking(false);
          markToday();
        }}
        onDay={(trip, dayNumber) => {
          setAsking(false);
          hikeOnTrip(trip, dayNumber);
        }}
      />
      <ReportSheet
        visible={reportVisible}
        onClose={() => setReportVisible(false)}
        entryType="trail"
        entryId={trail.id}
        entryName={trail.name}
        parkId={trail.parkId}
        initialReason={reportReason}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  notFound: { ...typography.body, color: colors.textSecondary, textAlign: 'center', marginTop: spacing.xl },
  scroll: { paddingBottom: spacing['5xl'] },
  scene: { width: '100%', justifyContent: 'flex-end' },
  fade: { height: 90 },
  topBar: { position: 'absolute', left: spacing.lg, right: spacing.lg, flexDirection: 'row', justifyContent: 'space-between' },
  round: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', ...shadows.md },
  flex: { flex: 1 },
  stretch: { alignSelf: 'stretch' },
  wayOut: { ...typography.caption, color: colors.textMuted, textAlign: 'center', marginTop: 4 },
  mapCard: { alignSelf: 'stretch', borderRadius: radius.lg, overflow: 'hidden' },
  mapExpand: { position: 'absolute', right: spacing.sm, bottom: spacing.sm, width: 36, height: 36, borderRadius: 18, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', ...shadows.md },

  card: { marginTop: -(250 - 64), marginHorizontal: spacing.xl, padding: spacing.sm, borderRadius: 24, backgroundColor: colors.surfaceWarm, ...shadows.md },
  frame: { borderWidth: 3, borderRadius: 18, backgroundColor: colors.surface, padding: spacing.md, alignItems: 'center', gap: spacing.sm },
  cardTop: { alignSelf: 'stretch', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  number: { ...typography.labelSmall, color: colors.textMuted, flex: 1 },
  name: { ...typography.h3, color: colors.textPrimary, textAlign: 'center' },
  description: { ...typography.bodySmall, color: colors.textSecondary, lineHeight: 20, textAlign: 'center' },
  suggest: { ...typography.labelSemiBold, color: colors.primary },
  stats: { alignSelf: 'stretch', flexDirection: 'row', paddingVertical: spacing.sm, borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.divider },
  stat: { flex: 1, alignItems: 'center', paddingHorizontal: 2 },
  statRule: { borderLeftWidth: 1, borderLeftColor: colors.divider },
  statValue: { ...typography.h5, color: colors.primary, textAlign: 'center' },
  label: { ...typography.labelSmall, color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.5, fontSize: 10 },

  below: { paddingHorizontal: spacing.xl, marginTop: spacing.lg, gap: spacing.lg },
  notes: { backgroundColor: colors.surface, borderRadius: radius.lg, paddingHorizontal: spacing.lg, ...shadows.md },
  note: { paddingVertical: spacing.md, gap: 4 },
  noteRule: { borderTopWidth: 1, borderTopColor: colors.divider },
  noteText: { ...typography.bodySmall, color: colors.textPrimary, lineHeight: 20 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginTop: 4 },

  more: { marginHorizontal: -spacing.xl },
  moreContent: { paddingHorizontal: spacing.xl, paddingVertical: spacing.sm, gap: spacing.sm },
  mini: { width: 150, backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md, gap: 4, ...shadows.md },
  miniName: { ...typography.h5, fontSize: 14, lineHeight: 17, minHeight: 34, color: colors.textPrimary },
  miniMiles: { ...typography.caption, color: colors.textSecondary },
  miniPill: { marginTop: 2 },
});
