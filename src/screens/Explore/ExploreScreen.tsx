import React, { useState, useMemo } from 'react';
import { View, Text, Image, StyleSheet, FlatList, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useApp } from '@/context/AppContext';
import { colors, spacing, shadows, typography } from '@/theme';
import FilterTray from '@/components/park/FilterTray';
import ParkRow from '@/components/park/ParkRow';
import { ParkStatus } from '@/types';
import { usePullToRefresh } from '@/components/PullToRefresh';
import Paper from '@/components/Paper';

type Filter = 'All Parks' | 'Visited' | 'Bucket List' | 'Planned' | 'Not Visited';

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'All Parks', label: 'All' },
  { value: 'Visited', label: 'Visited' },
  { value: 'Bucket List', label: 'Bucket' },
  { value: 'Planned', label: 'Planned' },
  { value: 'Not Visited', label: 'To visit' },
];

// Bucket List filters on the independent `isFavorite` flag, not `status` —
// every other filter maps straight to a ParkStatus value.
const STATUS_MAP: Partial<Record<Filter, ParkStatus>> = {
  'Visited': 'visited',
  'Planned': 'planned',
  'Not Visited': 'notVisited',
};

export default function ExploreScreen() {
  const { parks, stats, toggleFavorite, updateParkStatus } = useApp();
  const refreshControl = usePullToRefresh();
  const navigation = useNavigation<any>();
  const [filter, setFilter] = useState<Filter>('All Parks');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    let list = parks;
    if (filter === 'Bucket List') {
      list = list.filter((p) => p.isFavorite);
    } else {
      const status = STATUS_MAP[filter];
      if (status) list = list.filter((p) => p.status === status);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((p) => p.name.toLowerCase().includes(q) || p.state.toLowerCase().includes(q));
    }
    return [...list].sort((a, b) => a.name.localeCompare(b.name));
  }, [parks, filter, search]);

  return (
    <SafeAreaView edges={['top']} style={styles.container}>
      <Paper />
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Parks</Text>
        <Text style={styles.subtitle}>{stats.totalVisited} / {stats.totalParks} visited</Text>
      </View>

      {/* Search */}
      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <TextInput
            style={styles.searchInput}
            placeholder="Search parks..."
            placeholderTextColor={colors.textMuted}
            value={search}
            onChangeText={setSearch}
          />
        </View>
      </View>

      <View style={styles.tray}>
        <FilterTray options={FILTERS} value={filter} onChange={setFilter} />
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(park) => park.id}
        style={styles.list}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={refreshControl}
        renderItem={({ item: park }) => (
          <ParkRow
            park={park}
            onPress={() => navigation.navigate('ParkDetail', { parkId: park.id })}
            onFavorite={() => toggleFavorite(park.id)}
            onToggleVisited={() => updateParkStatus(park.id, park.status === 'visited' ? 'notVisited' : 'visited')}
          />
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Image source={require('@/assets/mascot/mascot-thinking.png')} style={styles.emptyIcon} resizeMode="contain" />
            <Text style={styles.emptyText}>No parks found. Try a different filter!</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing['2xl'],
  },
  title: { ...typography.h2, color: colors.textPrimary },
  subtitle: { ...typography.labelBold, fontSize: 13, color: colors.textSecondary },
  searchRow: { paddingHorizontal: spacing.lg, paddingTop: spacing.md },
  searchBox: { backgroundColor: colors.surface, borderRadius: 14, paddingHorizontal: spacing.md, ...shadows.sm },
  searchInput: { ...typography.body, color: colors.textPrimary, paddingVertical: spacing.sm + 2 },
  tray: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xs },
  list: { flex: 1 },
  listContent: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing['5xl'] },
  empty: { alignItems: 'center', gap: spacing.md, paddingTop: spacing['4xl'] },
  emptyIcon: { width: 72, height: 72 },
  emptyText: { ...typography.body, color: colors.textSecondary, textAlign: 'center' },
});
