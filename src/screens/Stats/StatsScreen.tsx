import React, { useState } from 'react';
import { View, Text, Image, ImageBackground, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { useApp } from '@/context/AppContext';
import { colors, spacing, radius, shadows, typography } from '@/theme';
import { ANIMAL_ART } from '@/data/animalArt';
import { getBadgeImage } from '@/data/badgeImages';
import { getParkScene } from '@/data/parkImages';
import ParkIcon from '@/screens/Scrapbook/ParkIcon';
import { Trip, Units } from '@/types';
import { formatDistance, formatElevation } from '@/utils/units';
import { dayCountBetween, parseLocalDate, todayDateString } from '@/utils/dates';
import ScreenHeader from '@/components/ScreenHeader';
import SegmentedToggle from '@/components/SegmentedToggle';
import PressableScale from '@/components/PressableScale';
import Paper from '@/components/Paper';

const ALL = 'all';
/** Yardsticks for feet climbed: height in feet, then how to say one or several. */
const LANDMARKS: [number, string, (n: number) => string][] = [
  [305, 'the Statue of Liberty', (n) => `${n} Statues of Liberty stacked up`],
  [555, 'the Washington Monument', (n) => `${n} Washington Monuments stacked up`],
  [630, 'the Gateway Arch', (n) => `${n} Gateway Arches stacked up`],
  [1083, 'the Eiffel Tower', (n) => `${n} Eiffel Towers stacked up`],
  [1454, 'the Empire State Building', (n) => `${n} Empire State Buildings stacked up`],
  [1488, 'one climb up Angels Landing', (n) => `${n} climbs up Angels Landing`],
  [3000, 'the face of El Capitan', (n) => `${n} times up the face of El Capitan`],
  [29032, 'Mount Everest, from sea level', (n) => `${n} Mount Everests`],
];

/** A different landmark for each tab, and the same one every time you come back. */
function climbLine(feet: number, seed: number): string | null {
  // Start at a different place in the list each time, then take the first that reads well.
  const pick = LANDMARKS.map((_, i) => LANDMARKS[(seed + i) % LANDMARKS.length]).find(
    ([height]) => feet >= height && feet / height <= 40
  );
  if (!pick) return null;
  const [height, one, many] = pick;
  const count = feet / height;
  const rounded = count < 10 ? Math.round(count * 2) / 2 : Math.round(count);
  return `That’s about as high as ${rounded === 1 ? one : many(rounded)}.`;
}
const PATCHES_SHOWN = 8;

const yearOf = (date: string) => String(parseLocalDate(date).getFullYear());
const daysIn = (trips: Trip[]) => trips.reduce((sum, t) => sum + dayCountBetween(t.startDate, t.endDate), 0);
const milesIn = (trips: Trip[]) => trips.reduce((sum, t) => sum + (t.milesHiked ?? 0), 0);
const feetIn = (trips: Trip[]) => trips.reduce((sum, t) => sum + (t.elevationGainFt ?? 0), 0);
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** Trips worth retelling: ones with notes first, then by rating, then newest. */
const bestFirst = (trips: Trip[]) =>
  [...trips].sort(
    (a, b) =>
      Number(!!b.notes.trim()) - Number(!!a.notes.trim()) ||
      (b.rating ?? 0) - (a.rating ?? 0) ||
      b.startDate.localeCompare(a.startDate)
  );

// A painting with words along the bottom.
function Painting({ parkId, height, children }: { parkId: string; height: number; children: React.ReactNode }) {
  return (
    <ImageBackground source={getParkScene(parkId)} style={[styles.painting, { height }]} imageStyle={styles.paintingImage}>
      <LinearGradient colors={['transparent', colors.overlay, colors.overlay]} style={styles.shade}>
        {children}
      </LinearGradient>
    </ImageBackground>
  );
}

function Patch({ source, label }: { source?: React.ComponentProps<typeof Image>['source']; label: string }) {
  return (
    <View style={styles.patch}>
      {source ? <Image source={source} style={styles.patchImage} resizeMode="contain" /> : <View style={styles.patchBlank} />}
      <Text style={styles.patchLabel} numberOfLines={2}>{label}</Text>
    </View>
  );
}

export default function StatsScreen() {
  const { stats, userProfile, trips, parks, badges, animals, sightingDate } = useApp();
  const navigation = useNavigation<any>();
  const units: Units = userProfile.units;

  const logged = trips.filter((t) => t.tripType === 'logged').sort((a, b) => a.startDate.localeCompare(b.startDate));
  const years = [...new Set(logged.map((t) => yearOf(t.startDate)))].sort().reverse();
  const [picked, setPicked] = useState<string | null>(null);
  const thisYear = yearOf(todayDateString());
  const tab = picked ?? (years.includes(thisYear) ? thisYear : years[0] ?? ALL);
  const isAll = tab === ALL;

  const shown = isAll ? logged : logged.filter((t) => yearOf(t.startDate) === tab);
  const parkName = (id: string) => parks.find((p) => p.id === id)?.name ?? '';
  const visited = parks.filter((p) => p.status === 'visited');
  const yearParks = new Set(shown.map((t) => t.parkId)).size;
  const miles = milesIn(shown);
  const feet = feetIn(shown);
  const climb = climbLine(feet, isAll ? logged.length : Number(tab));
  const moments = bestFirst(shown).slice(0, isAll ? 1 : 2);
  // A year's cover is its lowest-ranked trip, so it doesn't repeat the first moment below it.
  const cover = isAll ? logged[0] : bestFirst(shown)[shown.length - 1];

  const inTab = (date?: string | null) => isAll || (!!date && yearOf(date.slice(0, 10)) === tab);
  const met = animals
    .map((a) => ({ animal: a, date: sightingDate('animal', a.id) }))
    .filter((m) => m.date && inTab(m.date))
    .sort((a, b) => b.date!.localeCompare(a.date!))
    .map((m) => m.animal);
  const earned = badges.filter((b) => b.earned);
  const patches = earned
    .filter((b) => inTab(b.earnedDate))
    .sort((a, b) => (b.earnedDate ?? '').localeCompare(a.earnedDate ?? ''));

  const next = trips
    .filter((t) => t.tripType === 'planned' && t.startDate >= todayDateString())
    .sort((a, b) => a.startDate.localeCompare(b.startDate))[0];

  // Non-breaking, so a number never wraps away from its unit.
  const em = (text: string) => <Text style={styles.em}>{text.replace(/ /g, '\u00a0')}</Text>;

  // Each one sits a little askew, like a photo pressed into a journal.
  const moment = (trip: Trip, i: number) => {
    const trail = [...(trip.trailsHiked ?? [])].sort((a, b) => b.elevationGainFt - a.elevationGainFt)[0];
    const when = parseLocalDate(trip.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    const title = trail?.name ?? parkName(trip.parkId);
    return (
      <View key={trip.id} style={{ transform: [{ rotate: i % 2 ? '1.2deg' : '-1.2deg' }] }}>
      <PressableScale style={styles.photo} onPress={() => navigation.navigate('TripDetail', { tripId: trip.id })} accessibilityLabel={`${title}, open trip`}>
        <Image source={getParkScene(trip.parkId)} style={styles.photoArt} resizeMode="cover" />
        <Text style={styles.photoTitle}>{title}</Text>
        {trip.notes.trim() ? <Text style={styles.quote} numberOfLines={3}>“{trip.notes.trim()}”</Text> : null}
        <Text style={styles.small}>{parkName(trip.parkId)} · {when}</Text>
      </PressableScale>
      </View>
    );
  };

  return (
    <SafeAreaView edges={['top']} style={styles.container}>
      <Paper />
      <ScreenHeader title="My Stats" onBack={() => navigation.goBack()} />

      {years.length > 0 && (
        <ScrollView horizontal style={styles.tabs} contentContainerStyle={styles.tabsContent} showsHorizontalScrollIndicator={false}>
          <SegmentedToggle options={[ALL, ...years]} value={tab} onChange={setPicked} labelFor={(o) => (o === ALL ? 'All time' : o)} compact />
        </ScrollView>
      )}

      <ScrollView key={tab} contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {cover ? (
          <Painting parkId={cover.parkId} height={220}>
            <Text style={styles.coverSmall}>{isAll ? 'Your story so far' : 'Your year outside'}</Text>
            <Text style={styles.coverBig}>{isAll ? `Since ${yearOf(cover.startDate)}` : tab}</Text>
          </Painting>
        ) : (
          <View style={styles.empty}>
            <Image source={require('@/assets/mascot/mascot-tip.png')} style={styles.mascot} resizeMode="contain" />
            <Text style={styles.story}>Log a trip and your story starts here.</Text>
          </View>
        )}

        {isAll ? (
          <Text style={styles.story}>
            {shown.length > 0 && <>You have spent {em(plural(daysIn(shown), 'day'))} outside. </>}
            You have seen {em(`${visited.length} of ${parks.length} parks`)} in {em(plural(stats.statesVisited, 'state'))}.
            {miles > 0 && <> You walked {em(formatDistance(miles, units))}</>}
            {miles > 0 && feet > 0 && <> and climbed {em(formatElevation(feet, units))}</>}
            {miles > 0 && '.'}
            {climb && ` ${climb}`}
          </Text>
        ) : (
          <Text style={styles.story}>
            You spent {em(plural(daysIn(shown), 'day'))} in {em(plural(yearParks, 'park'))}.
            {miles > 0 && <> You walked {em(formatDistance(miles, units))}</>}
            {miles > 0 && feet > 0 && <> and climbed {em(formatElevation(feet, units))}</>}
            {miles > 0 && '.'}
            {climb && ` ${climb}`}
          </Text>
        )}

        {isAll && visited.length > 0 && (
          <>
            <Text style={styles.heading}>Every park so far</Text>
            <View style={styles.parks}>
              {visited.map((p) => (
                <View key={p.id} accessibilityLabel={p.name}><ParkIcon parkId={p.id} size={58} /></View>
              ))}
              {parks.length > visited.length && (
                <View style={styles.toGo}>
                  <Text style={styles.toGoText}>{parks.length - visited.length} to go</Text>
                </View>
              )}
            </View>
          </>
        )}

        {isAll && years.length > 0 && (
          <>
            <Text style={styles.heading}>Chapters</Text>
            {years.map((year) => {
              const its = logged.filter((t) => yearOf(t.startDate) === year);
              return (
                <PressableScale key={year} onPress={() => setPicked(year)} accessibilityLabel={`Open ${year}`}>
                  <Painting parkId={its[its.length - 1].parkId} height={96}>
                    <Text style={styles.chapterYear}>{year} ›</Text>
                    <Text style={styles.coverSmall}>
                      {plural(new Set(its.map((t) => t.parkId)).size, 'park')} · {plural(daysIn(its), 'day')} · {formatDistance(milesIn(its), units)}
                    </Text>
                  </Painting>
                </PressableScale>
              );
            })}
          </>
        )}

        {moments.length > 0 && (
          <>
            <Text style={styles.heading}>{isAll ? 'Best moment' : 'Moments'}</Text>
            {moments.map(moment)}
          </>
        )}

        {met.length > 0 && (
          <>
            <Text style={styles.heading}>{isAll ? 'Who you’ve met' : 'Who you met'}</Text>
            <View style={styles.patches}>
              {met.slice(0, PATCHES_SHOWN).map((a) => (
                <Patch key={a.id} source={ANIMAL_ART[a.name]} label={a.name} />
              ))}
            </View>
            {met.length > PATCHES_SHOWN && <Text style={styles.more}>and {met.length - PATCHES_SHOWN} more</Text>}
          </>
        )}

        {patches.length > 0 && (
          <>
            <Text style={styles.heading}>{isAll ? 'Latest patches' : 'Patches you earned'}</Text>
            <View style={styles.patches}>
              {patches.slice(0, isAll ? 4 : PATCHES_SHOWN).map((b) => (
                <Patch key={b.id} source={getBadgeImage(b.id)} label={b.name} />
              ))}
            </View>
            <PressableScale onPress={() => navigation.navigate('Collection')} accessibilityLabel="See all badges">
              <Text style={styles.more}>{earned.length} of {badges.length} earned · See all ›</Text>
            </PressableScale>
          </>
        )}

        {next && (isAll || tab === thisYear) && (
          <Text style={[styles.story, styles.center]}>
            Next up: {em(parkName(next.parkId))} in {parseLocalDate(next.startDate).toLocaleDateString('en-US', { month: 'long' })}.
          </Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  tabs: { flexGrow: 0, flexShrink: 0, borderBottomWidth: 1, borderBottomColor: colors.divider },
  tabsContent: { paddingHorizontal: spacing.xl },
  scroll: { paddingHorizontal: spacing.xl, paddingTop: spacing.md, paddingBottom: spacing['5xl'], gap: spacing.md },

  painting: { borderRadius: radius.xl, overflow: 'hidden', justifyContent: 'flex-end' },
  paintingImage: { width: '100%', height: '100%', borderRadius: radius.xl },
  shade: { paddingHorizontal: spacing.lg, paddingTop: spacing['2xl'], paddingBottom: spacing.sm },
  coverSmall: { ...typography.labelSmall, color: colors.textInverse },
  coverBig: { ...typography.h1, fontSize: 52, lineHeight: 60, color: colors.textInverse },
  chapterYear: { ...typography.h3, color: colors.textInverse },
  empty: { alignItems: 'center', gap: spacing.sm },
  mascot: { width: 96, height: 96 },

  story: { ...typography.body, fontSize: 18, lineHeight: 29, color: colors.textPrimary },
  em: { ...typography.h4, fontSize: 20, color: colors.primary },
  center: { textAlign: 'center', marginTop: spacing.sm },
  heading: { ...typography.h5, color: colors.textPrimary, marginTop: spacing.sm },
  small: { ...typography.caption, color: colors.textMuted },

  parks: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  toGo: { height: 58, paddingHorizontal: spacing.lg, borderRadius: 29, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.border, justifyContent: 'center' },
  toGoText: { ...typography.h5, fontSize: 13, color: colors.textMuted },

  photo: { backgroundColor: colors.surface, borderRadius: radius.sm, padding: spacing.sm, paddingBottom: spacing.md, gap: 3, ...shadows.md },
  photoArt: { width: '100%', height: 150, borderRadius: 4, marginBottom: spacing.xs },
  photoTitle: { ...typography.h5, color: colors.textPrimary },
  quote: { ...typography.bodySmall, color: colors.textSecondary },

  patches: { flexDirection: 'row', flexWrap: 'wrap', rowGap: spacing.md },
  patch: { width: '25%', alignItems: 'center', gap: 2 },
  patchImage: { width: 72, height: 72 },
  patchBlank: { width: 66, height: 66, margin: 3, borderRadius: 33, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.border },
  patchLabel: { ...typography.caption, color: colors.textSecondary, textAlign: 'center' },
  more: { ...typography.labelSmall, color: colors.textMuted, textAlign: 'center' },
});
