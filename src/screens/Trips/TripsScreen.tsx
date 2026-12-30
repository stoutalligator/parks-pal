import React from 'react';
import { View, Text, StyleSheet, SectionList, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useApp } from '@/context/AppContext';
import { Trip } from '@/types';
import { colors, spacing, radius, shadows, typography } from '@/theme';
import { getParkScene } from '@/data/parkImages';
import ArtCard from '@/components/home/ArtCard';
import Paper from '@/components/Paper';
import PlannedTicket from '@/components/trips/PlannedTicket';
import TrailStop from '@/components/trips/TrailStop';
import PrimaryButton from '@/components/PrimaryButton';
import SecondaryButton from '@/components/SecondaryButton';
import { usePullToRefresh } from '@/components/PullToRefresh';

interface Section {
  title: string;
  planned: boolean;
  data: Trip[];
}

function Header({ onAdd }: { onAdd: () => void }) {
  return (
    <View style={styles.header}>
      <Text style={styles.title}>Trips</Text>
      <TouchableOpacity style={styles.addBtn} onPress={onAdd} hitSlop={10} activeOpacity={0.8} accessibilityLabel="Add a trip">
        <Text style={styles.addBtnIcon}>+</Text>
      </TouchableOpacity>
    </View>
  );
}

// Planned trips soonest first, then what's been done, newest first, by year.
function buildSections(trips: Trip[]): Section[] {
  const planned = trips.filter((t) => t.tripType === 'planned').sort((a, b) => a.startDate.localeCompare(b.startDate));
  const logged = trips.filter((t) => t.tripType === 'logged').sort((a, b) => b.startDate.localeCompare(a.startDate));
  const years = new Map<string, Trip[]>();
  logged.forEach((t) => {
    const year = t.startDate.slice(0, 4);
    years.set(year, [...(years.get(year) ?? []), t]);
  });
  return [
    ...(planned.length ? [{ title: 'Planned', planned: true, data: planned }] : []),
    ...Array.from(years, ([title, data]) => ({ title, planned: false, data })),
  ];
}

export default function TripsScreen() {
  const { trips } = useApp();
  const refreshControl = usePullToRefresh();
  const navigation = useNavigation<any>();
  const openForm = (initialTripType?: 'planned' | 'logged') =>
    navigation.navigate('LogTrip', { screen: 'LogTripForm', params: initialTripType && { initialTripType } });

  if (trips.length === 0) {
    return (
      <SafeAreaView edges={['top']} style={styles.container}>
        <Paper />
        <Header onAdd={() => openForm()} />
        <View style={styles.empty}>
          <ArtCard
            image={getParkScene('zion')}
            eyebrow="NO TRIPS YET"
            title="Your first park is waiting"
            subtitle="Log a past visit or plan the next one."
            onPress={() => openForm()}
            style={styles.emptyArt}
          />
          <PrimaryButton label="Log your first trip" onPress={() => openForm('logged')} />
          <SecondaryButton label="Plan a trip" onPress={() => openForm('planned')} />
        </View>
      </SafeAreaView>
    );
  }

  const open = (trip: Trip) => navigation.navigate('TripDetail', { tripId: trip.id });

  return (
    <SafeAreaView edges={['top']} style={styles.container}>
      <Paper />
      <Header onAdd={() => openForm()} />
      <SectionList
        refreshControl={refreshControl}
        sections={buildSections(trips)}
        keyExtractor={(trip) => trip.id}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        stickySectionHeadersEnabled={false}
        renderSectionHeader={({ section }) => (
          <View style={styles.tag}>
            <Text style={styles.tagText}>{section.title}</Text>
          </View>
        )}
        renderItem={({ item, index, section }) =>
          section.planned ? (
            <PlannedTicket trip={item} onPress={() => open(item)} />
          ) : (
            <TrailStop trip={item} first={index === 0} last={index === section.data.length - 1} onPress={() => open(item)} />
          )
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing['2xl'],
    paddingBottom: spacing.sm,
  },
  title: { ...typography.h2, color: colors.textPrimary },
  addBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.md,
  },
  addBtnIcon: { fontSize: 20, lineHeight: 22, color: colors.onPrimary },
  scroll: { paddingHorizontal: spacing.lg, paddingTop: spacing.xs, paddingBottom: spacing['5xl'] },
  tag: {
    alignSelf: 'flex-start',
    backgroundColor: colors.primary,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 2,
    marginTop: spacing.sm,
    marginBottom: spacing.md,
    ...shadows.sm,
  },
  tagText: { ...typography.h5, color: colors.onPrimary },
  empty: { paddingHorizontal: spacing.xl, paddingTop: spacing.md, gap: spacing.md },
  emptyArt: { height: 300 },
});
