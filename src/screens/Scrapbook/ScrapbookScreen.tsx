import React from 'react';
import { View, Text, Image, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ProfileStackParamList } from '@/navigation/types';
import { useApp } from '@/context/AppContext';
import { colors, spacing, radius, shadows, typography } from '@/theme';
import { getParkById } from '@/data/parks';
import { getParkScene } from '@/data/parkImages';
import { parseLocalDate } from '@/utils/dates';
import ScreenHeader from '@/components/ScreenHeader';
import EmptyState from '@/components/EmptyState';
import PressableScale from '@/components/PressableScale';
import Paper from '@/components/Paper';
import ParkIcon from '@/screens/Scrapbook/ParkIcon';
import { Leather, Binding } from '@/screens/Scrapbook/Leather';

type Props = NativeStackScreenProps<ProfileStackParamList, 'Scrapbook'>;

export default function ScrapbookScreen({ navigation }: Props) {
  const { trips } = useApp();
  // A book is a memory, so planned trips get one once they're marked completed.
  const books = trips.filter((t) => t.tripType === 'logged').sort((a, b) => b.startDate.localeCompare(a.startDate));
  const pinnedParks = [...new Set(books.map((t) => t.parkId))].slice(0, 3);

  return (
    <SafeAreaView edges={['top']} style={styles.container}>
      <Paper />
      <ScreenHeader title="Scrapbooks" onBack={() => navigation.goBack()} />
      {books.length === 0 ? (
        <EmptyState
          title="No Scrapbooks Yet"
          subtitle="Log a trip and it gets a book of its own, with your photos, patches and notes."
          actionLabel="Log a Trip"
          onAction={() => (navigation as any).navigate('LogTrip')}
        />
      ) : (
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <PressableScale onPress={() => navigation.navigate('ScrapbookBook', {})} style={styles.pinned} accessibilityLabel="All our parks scrapbook">
            <Leather round={radius.xl} />
            <Binding spine={14} />
            <View style={styles.pinnedTag}>
              <Text style={styles.pinnedTagText}>Pinned</Text>
            </View>
            <View style={styles.pinnedText}>
              <Text style={styles.pinnedTitle}>All our parks</Text>
              <Text style={styles.pinnedDetail}>{books.length === 1 ? '1 trip' : `${books.length} trips in one book`}</Text>
            </View>
            {pinnedParks.map((id) => (
              <ParkIcon key={id} parkId={id} size={56} ring={3} style={styles.pinnedIcon} />
            ))}
          </PressableScale>

          <Text style={styles.sectionTitle}>Trips</Text>
          <View style={styles.shelf}>
            {books.map((trip) => {
              const name = getParkById(trip.parkId)?.name ?? 'Trip';
              const when = parseLocalDate(trip.startDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
              return (
                <PressableScale key={trip.id} onPress={() => navigation.navigate('ScrapbookBook', { tripId: trip.id })} containerStyle={styles.bookSlot} style={styles.book} accessibilityLabel={`${name} scrapbook, ${when}`}>
                  <View style={styles.bookClip}>
                    <Image source={getParkScene(trip.parkId)} style={styles.bookArt} resizeMode="cover" />
                    <Leather art />
                    <Binding />
                    <ParkIcon parkId={trip.parkId} size={52} ring={3} style={styles.bookIcon} />
                    <View style={styles.bookLabel}>
                      <Text style={styles.bookName} numberOfLines={1}>{name}</Text>
                      <Text style={styles.bookWhen}>{when}</Text>
                    </View>
                  </View>
                </PressableScale>
              );
            })}
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { paddingHorizontal: spacing.xl, paddingBottom: spacing['5xl'], gap: spacing.md },
  pinned: { height: 132, flexDirection: 'row', alignItems: 'center', backgroundColor: colors.primary, borderTopLeftRadius: radius.sm, borderBottomLeftRadius: radius.sm, borderTopRightRadius: radius.xl, borderBottomRightRadius: radius.xl, paddingLeft: spacing['3xl'], paddingRight: spacing.lg, marginTop: spacing.sm, ...shadows.lg },
  pinnedTag: { position: 'absolute', top: -6, left: spacing['3xl'], backgroundColor: colors.orange, borderBottomLeftRadius: radius.sm, borderBottomRightRadius: radius.sm, paddingHorizontal: spacing.md, paddingTop: spacing.sm, paddingBottom: spacing.xs },
  pinnedTagText: { ...typography.labelSmall, color: colors.textInverse },
  pinnedText: { flex: 1 },
  pinnedTitle: { ...typography.h3, color: colors.onPrimary },
  pinnedDetail: { ...typography.labelSemiBold, color: colors.onPrimary },
  pinnedIcon: { marginLeft: -spacing.md },
  sectionTitle: { ...typography.h5, color: colors.textPrimary },
  shelf: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: spacing.lg },
  bookSlot: { width: '47%' },
  book: { height: 196, backgroundColor: colors.surface, borderTopLeftRadius: radius.sm, borderBottomLeftRadius: radius.sm, borderTopRightRadius: radius.lg, borderBottomRightRadius: radius.lg, ...shadows.lg },
  bookClip: { flex: 1, overflow: 'hidden', borderTopLeftRadius: radius.sm, borderBottomLeftRadius: radius.sm, borderTopRightRadius: radius.lg, borderBottomRightRadius: radius.lg },
  bookArt: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  bookIcon: { position: 'absolute', top: spacing.sm, right: spacing.sm },
  bookLabel: { position: 'absolute', left: 12, right: 0, bottom: 0, backgroundColor: colors.surface, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs },
  bookName: { ...typography.h5, color: colors.textPrimary },
  bookWhen: { ...typography.caption, color: colors.textSecondary },
});
