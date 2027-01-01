import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, LayoutChangeEvent } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ProfileStackParamList } from '@/navigation/types';
import { useApp } from '@/context/AppContext';
import { colors, spacing, radius, shadows, typography } from '@/theme';
import { getParkById } from '@/data/parks';
import { tripSpreads, tripSummary } from '@/data/scrapbookPages';
import { tripRating } from '@/data/tripRules';
import { addDays, dayCountBetween, formatDateRange, parseLocalDate } from '@/utils/dates';
import { convertMiles, distanceLabel } from '@/utils/units';
import ScreenHeader from '@/components/ScreenHeader';
import Paper from '@/components/Paper';
import PageTurner from '@/screens/Scrapbook/PageTurner';
import { SpreadPage, TripCover, PAGE_FOOTER, PAGE_HEADER, PAGE_PADDING } from '@/screens/Scrapbook/BookPages';
import { AllCover, ContentsPage, MapPage, RollupPage, PostcardsPage, contentsPlan } from '@/screens/Scrapbook/AllParksPages';
import { usePhotoShapes } from '@/screens/Scrapbook/photoShapes';
import { Trip } from '@/types';

type Props = NativeStackScreenProps<ProfileStackParamList, 'ScrapbookBook'>;

const dayCount = (trip: Trip) => dayCountBetween(trip.startDate, trip.endDate || trip.startDate);
const daysText = (n: number) => (n === 1 ? '1 day' : `${n} days`);
const monthYear = (trip: Trip) => parseLocalDate(trip.startDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
const parkName = (trip: Trip) => getParkById(trip.parkId)?.name ?? 'Trip';

const NO_PHOTOS: string[] = [];

export default function ScrapbookBookScreen({ route, navigation }: Props) {
  const { tripId } = route.params;
  const { trips, badges, userProfile } = useApp();
  const units = userProfile.units;
  const [area, setArea] = useState({ width: 0, height: 0 });
  const [index, setIndex] = useState(0);

  const logged = useMemo(() => trips.filter((t) => t.tripType === 'logged').sort((a, b) => b.startDate.localeCompare(a.startDate)), [trips]);
  const trip = tripId ? logged.find((t) => t.id === tripId) : undefined;

  const shapes = usePhotoShapes(trip?.photos ?? NO_PHOTOS);

  const open = (screen: string, params: object) => (navigation as any).navigate(screen, params);

  const pages = useMemo(() => {
    if (!area.width) return [];
    const size = { width: area.width - PAGE_PADDING * 2, height: area.height - PAGE_HEADER - PAGE_FOOTER };

    if (tripId) {
      if (!trip) return [];
      const name = parkName(trip);
      const count = dayCount(trip);
      const spreads = tripSpreads(trip, badges.filter((b) => b.earnedTripId === trip.id).map((b) => b.id), size, shapes);
      const dates = formatDateRange(trip.startDate, trip.endDate || trip.startDate);
      const rating = tripRating(trip) ?? 0;
      const byDay = spreads.some((s) => s.day > 0);
      return [
        <TripCover
          parkId={trip.parkId}
          name={name}
          place={getParkById(trip.parkId)?.state ?? ''}
          rating={rating}
          patches={tripSummary(trip).patches}
          height={area.height}
          dates={dates}
          detail={[daysText(count), trip.milesHiked ? `${convertMiles(trip.milesHiked, units).toFixed(1)} ${distanceLabel(units)}` : ''].filter(Boolean).join(' · ')}
        />,
        ...spreads.map((spread, i) => {
          const summary = spread.preset === 'field-notes';
          const dayDate = (n: number) => addDays(trip.startDate, n - 1);
          const first = spread.days[0];
          const last = spread.days[spread.days.length - 1];
          let title = summary ? 'Field notes' : byDay || name.length > 18 ? 'The whole trip' : name;
          let subtitle = dates;
          if (spread.days.length === 1) {
            title = `Day ${first}`;
            subtitle = parseLocalDate(dayDate(first)).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
          } else if (spread.days.length > 1) {
            title = spread.days.length === 2 ? `Days ${first} & ${last}` : `Days ${first} to ${last}`;
            subtitle = formatDateRange(dayDate(first), dayDate(last));
          }
          return (
            <SpreadPage
              spread={spread}
              parkId={trip.parkId}
              title={spread.part ? `${title}, continued` : title}
              subtitle={subtitle}
              pageLabel={`${name} · ${i + 1}`}
              seed={i}
              units={units}
              dates={dates}
              totals={{ days: count, miles: trip.milesHiked ?? 0, climbFt: trip.elevationGainFt ?? 0, rating }}
              onTrail={(t) => open('TrailDetail', { trailId: t.trailId })}
            />
          );
        }),
      ];
    }

    const parkIds = [...new Set(logged.map((t) => t.parkId))];
    const plan = contentsPlan(parkIds, logged.length, area);
    const earned = badges.filter((b) => b.earned).length;
    const miles = logged.reduce((sum, t) => sum + (t.milesHiked ?? 0), 0);
    const totals = [
      { value: String(parkIds.length), label: parkIds.length === 1 ? 'park' : 'parks' },
      { value: String(logged.reduce((sum, t) => sum + dayCount(t), 0)), label: 'days' },
      { value: String(Math.round(convertMiles(miles, units))), label: distanceLabel(units) === 'mi' ? 'miles' : 'km' },
      { value: String(earned), label: earned === 1 ? 'badge' : 'badges' },
    ];
    // Trips with photos get a page each; neighbours without any share one.
    const sheets: Trip[][] = [];
    for (const t of logged) {
      const last = sheets[sheets.length - 1];
      if (!t.photos.length && last?.length === 1 && !last[0].photos.length) last.push(t);
      else sheets.push([t]);
    }
    const rollupPage = (i: number) => 1 + plan.pages + i;
    const pageOf = (t: Trip) => rollupPage(sheets.findIndex((s) => s.includes(t)));
    const statsOf = (t: Trip) => {
      const rating = tripRating(t);
      return [
        daysText(dayCount(t)),
        t.milesHiked ? `${convertMiles(t.milesHiked, units).toFixed(1)} ${distanceLabel(units)}` : '',
        rating ? `★ ${rating}` : '',
      ].filter(Boolean).join(' · ');
    };
    const since = logged.length ? logged[logged.length - 1].startDate.slice(0, 4) : '';
    const listed = logged.map((t) => ({ key: t.id, parkId: t.parkId, name: parkName(t), when: monthYear(t), page: pageOf(t) }));
    return [
      <AllCover
        title={userProfile.name ? `${userProfile.name}’s Parks` : 'Our Parks'}
        detail={`${logged.length === 1 ? '1 trip' : `${logged.length} trips`} · since ${since}`}
        parkIds={parkIds}
        height={area.height}
      />,
      <MapPage
        totals={totals}
        parkIds={[...new Set([...logged].reverse().map((t) => t.parkId))]}
        parks={listed.slice(0, plan.under)}
        map={plan.map}
        pageLabel="1"
        onPark={setIndex}
      />,
      ...Array.from({ length: plan.pages - 1 }, (_, c) => (
        <ContentsPage parks={listed.slice(c * plan.perPage, (c + 1) * plan.perPage)} rows={plan.perPage / 4} room={plan.room} pageLabel={String(c + 2)} onPark={setIndex} />
      )),
      ...sheets.map((sheet, i) => {
        const [t] = sheet;
        const openBook = (trip: Trip) => () => open('ScrapbookBook', { tripId: trip.id });
        return t.photos.length ? (
          <RollupPage trip={t} name={parkName(t)} when={monthYear(t)} stats={statsOf(t)} seed={i} pageLabel={String(rollupPage(i))} page={area} onOpen={openBook(t)} />
        ) : (
          <PostcardsPage
            halves={sheet.map((trip) => ({ trip, name: parkName(trip), when: monthYear(trip), stats: statsOf(trip), onOpen: openBook(trip) }))}
            seed={i}
            pageLabel={String(rollupPage(i))}
            page={area}
          />
        );
      }),
    ];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [area, logged, trip, tripId, units, badges, userProfile.name, shapes]);

  const at = Math.min(index, Math.max(0, pages.length - 1));
  const measure = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width !== area.width || height !== area.height) setArea({ width, height });
  };

  const arrow = (step: number, label: string, glyph: string) => {
    const off = at + step < 0 || at + step >= pages.length;
    return (
      <TouchableOpacity style={[styles.arrow, off && styles.arrowOff]} onPress={() => setIndex(at + step)} disabled={off} accessibilityLabel={label}>
        <Text style={styles.arrowText}>{glyph}</Text>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView edges={['top']} style={styles.container}>
      <Paper />
      <ScreenHeader title={tripId ? (trip ? parkName(trip) : 'Scrapbook') : 'All our parks'} onBack={() => navigation.goBack()} />
      <View style={styles.desk}>
        <View style={styles.measure} onLayout={measure}>
          {pages.length > 0 && (
            <PageTurner count={pages.length} index={at} onIndexChange={setIndex} width={area.width} height={area.height} renderPage={(n) => pages[n]} />
          )}
        </View>
      </View>
      <View style={styles.nav}>
        {arrow(-1, 'Previous page', '‹')}
        <Text style={styles.position}>{at === 0 ? 'Cover' : `Page ${at} of ${pages.length - 1}`}</Text>
        {arrow(1, 'Next page', '›')}
      </View>
      {trip ? (
        <TouchableOpacity style={styles.viewTrip} onPress={() => open('TripDetail', { tripId: trip.id })}>
          <Text style={styles.viewTripText}>View trip details</Text>
        </TouchableOpacity>
      ) : (
        <View style={styles.viewTrip} />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  desk: { flex: 1, paddingHorizontal: spacing.lg },
  measure: { flex: 1 },
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xl, paddingTop: spacing.md },
  arrow: { width: 40, height: 40, borderRadius: radius.full, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', ...shadows.md },
  arrowOff: { opacity: 0.3 },
  arrowText: { ...typography.h4, color: colors.textPrimary },
  position: { ...typography.labelSemiBold, color: colors.textSecondary, minWidth: 100, textAlign: 'center' },
  viewTrip: { alignItems: 'center', justifyContent: 'center', minHeight: 40 },
  viewTripText: { ...typography.labelSemiBold, color: colors.primary },
});
