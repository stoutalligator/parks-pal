import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, SectionList, ScrollView, TouchableOpacity, TextInput, Linking } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Polyline } from 'react-native-svg';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ParksStackParamList } from '@/navigation/types';
import { useApp } from '@/context/AppContext';
import { colors, spacing, radius, shadows, typography } from '@/theme';
import { Trail, TrailDifficulty, TrailLine, TrailShape, Units } from '@/types';
import { InkPill, PickChip, difficultyInk } from '@/components/Pills';
import SegmentedToggle from '@/components/SegmentedToggle';
import StampButton from '@/components/StampButton';
import Paper from '@/components/Paper';
import ParkMap from '@/components/ParkMap';
import ParkMapFull from '@/components/ParkMapFull';
import { useParkDownload, useParkMap } from '@/data/parkMaps';
import { alertsForTrail } from '@/data/npsAlerts';
import { SHAPE_LABEL, byPopularity, fetchParkLines, fetchTrailHikers, formatMinutes } from '@/data/parkTrails';
import PARK_NOTES from '@/data/parkTrailNotes.json';
import { formatDistance, formatElevation } from '@/utils/units';

type Props = NativeStackScreenProps<ParksStackParamList, 'ParkTrails'>;

const DIFFICULTY_FILTERS: ('All' | TrailDifficulty)[] = ['All', 'Easy', 'Moderate', 'Hard'];
const DIFFICULTIES: TrailDifficulty[] = ['Easy', 'Moderate', 'Hard'];
const SHAPES: TrailShape[] = ['loop', 'outAndBack', 'oneWay', 'network'];
// Below the status bar.
const MAP_HEIGHT = 390;
const notes: Record<string, { note: string; url: string }> = PARK_NOTES;

function CompletionToggle({ completed, onToggle }: { completed: boolean; onToggle: () => void }) {
  return (
    <StampButton active={completed} onPress={onToggle} size={22} style={styles.checkBadge} accessibilityLabel="Hiked">
      {completed && (
        <Svg width={10} height={10} viewBox="0 0 12 12">
          <Polyline points="2,6 5,9 10,3" fill="none" stroke={colors.textInverse} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      )}
    </StampButton>
  );
}

interface CardProps {
  trail: Trail;
  completed: boolean;
  units: Units;
  hasAlert: boolean;
  onToggleCompleted: () => void;
  onPress: () => void;
}

function TrailListCard({ trail, completed, units, hasAlert, onToggleCompleted, onPress }: CardProps) {
  return (
    <TouchableOpacity style={styles.itemCard} onPress={onPress} activeOpacity={0.8} accessibilityRole="button">
      <View style={styles.itemTitleRow}>
        <Text style={[styles.itemName, styles.flex]}>{trail.name}</Text>
        <CompletionToggle completed={completed} onToggle={onToggleCompleted} />
      </View>
      <View style={styles.itemMetaRow}>
        {!!trail.miles && <Text style={styles.itemMeta}>{formatDistance(trail.miles, units)}</Text>}
        {!!trail.elevationGainFt && <Text style={styles.itemMeta}>{formatElevation(trail.elevationGainFt, units)} gain</Text>}
        {trail.shape && <Text style={styles.itemMeta}>{SHAPE_LABEL[trail.shape]}</Text>}
        <InkPill label={trail.difficulty} color={difficultyInk()[trail.difficulty]} upper />
        {hasAlert && <InkPill label="NPS alert" color={colors.orangeDark} upper />}
      </View>
    </TouchableOpacity>
  );
}

export default function ParkTrailsScreen({ route, navigation }: Props) {
  const { parkId } = route.params;
  const { parks, trails, trailDetails, isTrailCompleted, markTrailCompleted, unmarkTrailCompleted, userProfile, parkAlerts } = useApp();
  const units = userProfile.units;
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState<'All' | TrailDifficulty>('All');
  const [shape, setShape] = useState<TrailShape | null>(null);
  const [area, setArea] = useState<string | null>(null);
  const [full, setFull] = useState(false);
  const [selectedId, setSelectedId] = useState<string | undefined>();
  const [lines, setLines] = useState<Record<string, TrailLine>>({});
  const [hikers, setHikers] = useState<Record<string, number>>({});
  const map = useParkMap(parkId);
  const offline = useParkDownload(map);

  useEffect(() => {
    let cancelled = false;
    fetchParkLines(parkId).then((found) => !cancelled && found && setLines(found));
    fetchTrailHikers(parkId).then((found) => !cancelled && setHikers(found));
    return () => {
      cancelled = true;
    };
  }, [parkId]);

  const park = parks.find((p) => p.id === parkId);
  const note = notes[parkId];
  const allTrails = useMemo(() => trails.filter((t) => t.parkId === parkId), [trails, parkId]);
  const completedCount = allTrails.filter((t) => isTrailCompleted(t.id)).length;
  // Biggest area first.
  const areas = useMemo(() => {
    const counts = new Map<string, number>();
    for (const t of allTrails) if (t.area) counts.set(t.area, (counts.get(t.area) ?? 0) + 1);
    return [...counts].sort((a, b) => b[1] - a[1]).map(([name, count]) => ({ name, count }));
  }, [allTrails]);
  const shapes = SHAPES.filter((s) => allTrails.some((t) => t.shape === s));

  // Easy, then moderate, then hard; most logged first inside each.
  const filtered = useMemo(
    () =>
      byPopularity(
        allTrails.filter(
          (t) =>
            t.name.toLowerCase().includes(search.trim().toLowerCase()) &&
            (difficulty === 'All' || t.difficulty === difficulty) &&
            (!shape || t.shape === shape) &&
            (!area || t.area === area)
        ),
        hikers
      ),
    [allTrails, search, difficulty, shape, area, hikers]
  );
  const sections = DIFFICULTIES.map((title) => ({ title, data: filtered.filter((t) => t.difficulty === title) })).filter((s) => s.data.length);
  const fitIds = useMemo(() => filtered.map((t) => t.id), [filtered]);
  const shownLines = useMemo(() => Object.fromEntries(fitIds.filter((id) => lines[id]).map((id) => [id, lines[id]])), [fitIds, lines]);
  const hasMap = Object.keys(lines).length > 0 || !!map;

  const pickArea = (next: string | null) => {
    setSelectedId(undefined);
    setArea(next);
  };
  // On the whole-park view, each area is named above its trails.
  const labels =
    areas.length > 1 && !area
      ? areas.flatMap(({ name }) => {
          const points = allTrails.filter((t) => t.area === name).flatMap((t) => lines[t.id]?.flat() ?? []);
          if (!points.length) return [];
          const lon = points.reduce((sum, p) => sum + p[0], 0) / points.length;
          return [{ text: name, lon, lat: Math.max(...points.map((p) => p[1])), onPress: () => pickArea(name) }];
        })
      : undefined;
  const picked = selectedId ? allTrails.find((t) => t.id === selectedId) : undefined;
  const open = (trailId: string) => {
    setFull(false);
    navigation.navigate('TrailDetail', { trailId });
  };

  const areaChoices = [{ value: null as string | null, label: 'All areas', count: allTrails.length }, ...areas.map((a) => ({ value: a.name as string | null, label: a.name, count: a.count }))];

  return (
    <View style={styles.container}>
      <Paper />
      <SectionList
        sections={sections}
        keyExtractor={(t) => t.id}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        stickySectionHeadersEnabled={false}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={styles.filters}>
            {/* Runs to the top and both sides of the screen. */}
            <View style={[styles.mapWrap, { height: hasMap ? insets.top + MAP_HEIGHT : insets.top + 64 }]}>
              {hasMap && (
                <ParkMap
                  lines={shownLines}
                  fitIds={fitIds}
                  map={map}
                  labels={labels}
                  inset={{ top: insets.top + 56 }}
                  onSelect={(id) => {
                    setSelectedId(id);
                    setFull(true);
                  }}
                />
              )}
              <Text style={[styles.title, { top: insets.top + spacing.md }]} numberOfLines={1}>
                {park ? `${park.name} trails` : 'Trails'}
              </Text>
              {hasMap && (
                <TouchableOpacity style={[styles.round, styles.expand]} onPress={() => setFull(true)} accessibilityRole="button" accessibilityLabel="Full screen map">
                  <Svg width={20} height={20} viewBox="0 0 24 24">
                    <Path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7" fill="none" stroke={colors.textPrimary} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
                  </Svg>
                </TouchableOpacity>
              )}
            </View>
            {areas.length > 1 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.areaRow}>
                {areaChoices.map((a) => {
                  const on = area === a.value;
                  return (
                    <TouchableOpacity key={a.label} style={[styles.areaCard, areaChoices.length <= 4 ? styles.areaShare : styles.areaFixed, on && styles.areaCardOn]} onPress={() => pickArea(a.value)} accessibilityRole="button" accessibilityState={{ selected: on }}>
                      <Text style={[styles.areaCount, on && styles.areaTextOn]}>{a.count}</Text>
                      <Text style={[styles.areaName, on && styles.areaTextOn]} numberOfLines={2}>{a.label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            )}
            {offline.available && (
              <TouchableOpacity
                style={[styles.download, styles.inRow]}
                onPress={offline.saved ? offline.remove : offline.start}
                disabled={offline.progress !== null}
                accessibilityRole="button"
              >
                <Text style={styles.open}>
                  {offline.progress !== null
                    ? `Downloading park map… ${Math.round(offline.progress * 100)}%`
                    : offline.saved
                      ? 'Map saved for offline · Remove'
                      : offline.failed
                        ? 'Download failed · Try again'
                        : `Download park map (${Math.max(1, Math.round((map?.bytes ?? 0) / 1e6))} MB)`}
                </Text>
              </TouchableOpacity>
            )}
            {allTrails.length > 0 && (
              <View style={styles.controls}>
                <TextInput style={styles.searchInput} placeholder="Search trails..." placeholderTextColor={colors.textMuted} value={search} onChangeText={setSearch} />
                <SegmentedToggle compact options={DIFFICULTY_FILTERS} value={difficulty} onChange={setDifficulty} />
                {shapes.length > 1 && (
                  <View style={styles.chips}>
                    {shapes.map((s) => (
                      <PickChip key={s} label={SHAPE_LABEL[s]} selected={shape === s} onPress={() => setShape(shape === s ? null : s)} />
                    ))}
                  </View>
                )}
                <Text style={styles.progressText}>
                  {completedCount} of {allTrails.length} completed
                </Text>
              </View>
            )}
            {note && (
              <View style={[styles.noteCard, styles.inRow]}>
                <Text style={styles.noteText}>{note.note}</Text>
                <TouchableOpacity onPress={() => Linking.openURL(note.url)} hitSlop={8}>
                  <Text style={styles.open}>From the National Park Service ›</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        }
        renderSectionHeader={({ section }) => (
          <Text style={[styles.section, styles.inRow]}>
            {section.title} <Text style={styles.sectionCount}>{section.data.length}</Text>
          </Text>
        )}
        renderItem={({ item: trail }) => (
          <View style={styles.inRow}>
            <TrailListCard
              trail={trail}
              completed={isTrailCompleted(trail.id)}
              units={units}
              hasAlert={alertsForTrail(parkAlerts, trail, trailDetails[trail.id]?.alertKeywords).length > 0}
              onToggleCompleted={() => {
                if (isTrailCompleted(trail.id)) unmarkTrailCompleted(trail.id);
                else markTrailCompleted(trail.id, trail.parkId, trail.name);
              }}
              onPress={() => open(trail.id)}
            />
          </View>
        )}
      />
      {/* Stays put while the map and list scroll under it. */}
      <TouchableOpacity style={[styles.round, styles.back, { top: insets.top + spacing.sm }]} onPress={() => navigation.goBack()} accessibilityRole="button" accessibilityLabel="Go back">
        <Svg width={20} height={20} viewBox="0 0 24 24">
          <Path d="M15 5l-7 7 7 7" fill="none" stroke={colors.textPrimary} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      </TouchableOpacity>
      <ParkMapFull
        visible={full}
        parkId={parkId}
        units={units}
        onClose={() => {
          setFull(false);
          setSelectedId(undefined);
        }}
        lines={shownLines}
        fitIds={fitIds}
        selectedId={selectedId && shownLines[selectedId] ? selectedId : undefined}
        onSelect={setSelectedId}
        map={map}
        area={area}
        areas={areas.length > 1 ? areaChoices.map((a) => ({ value: a.value, label: a.value ?? 'All' })) : undefined}
        onArea={pickArea}
        trail={
          picked && {
            name: picked.name,
            meta: [
              picked.miles ? formatDistance(picked.miles, units) : '',
              picked.elevationGainFt ? formatElevation(picked.elevationGainFt, units) : '',
              picked.difficulty,
              picked.shape ? SHAPE_LABEL[picked.shape] : '',
              picked.minutes ? formatMinutes(picked.minutes) : '',
            ].filter(Boolean).join(' · '),
            onOpen: () => open(picked.id),
          }
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  scroll: { paddingBottom: spacing['5xl'] },
  inRow: { marginHorizontal: spacing.xl },

  mapWrap: { backgroundColor: colors.background },
  title: { ...typography.h4, position: 'absolute', left: 68, right: spacing.lg, color: colors.textPrimary, textShadowColor: colors.surface, textShadowRadius: 8 },
  round: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', ...shadows.md },
  back: { position: 'absolute', left: spacing.lg },
  expand: { position: 'absolute', right: spacing.lg, bottom: spacing.lg },

  areaRow: { minWidth: '100%', paddingHorizontal: spacing.md, paddingVertical: spacing.xs, gap: spacing.sm },
  areaCard: { justifyContent: 'center', alignItems: 'center', backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1.5, borderColor: colors.border, paddingVertical: spacing.sm, paddingHorizontal: spacing.xs, ...shadows.sm },
  // Up to four share the width; more than that scroll.
  areaShare: { flex: 1 },
  areaFixed: { width: 92 },
  areaCardOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  areaCount: { ...typography.h4, color: colors.textPrimary },
  areaName: { ...typography.labelSmall, color: colors.textSecondary, textAlign: 'center' },
  areaTextOn: { color: colors.onPrimary },

  filters: { gap: spacing.md, marginBottom: spacing.sm },
  download: { alignItems: 'center', borderRadius: radius.full, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.surface, paddingVertical: spacing.sm },
  controls: { gap: spacing.md, paddingHorizontal: spacing.xl },
  searchInput: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md, ...typography.body, color: colors.textPrimary, ...shadows.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  noteCard: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md, gap: spacing.sm, ...shadows.sm },
  noteText: { ...typography.bodySmall, color: colors.textPrimary },
  progressText: { ...typography.labelSemiBold, color: colors.textSecondary },
  section: { ...typography.h5, color: colors.textPrimary, marginTop: spacing.sm, marginBottom: spacing.sm },
  sectionCount: { ...typography.labelSmall, color: colors.textMuted },

  itemCard: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md, marginBottom: spacing.md, gap: 4, borderWidth: 2, borderColor: colors.surface, ...shadows.sm },
  itemTitleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  itemName: { ...typography.labelBold, color: colors.textPrimary },
  itemMetaRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.md, marginTop: 2 },
  itemMeta: { ...typography.caption, color: colors.textMuted },
  open: { ...typography.labelSemiBold, color: colors.primary },
  checkBadge: { backgroundColor: colors.surfaceWarm, borderWidth: 2, borderColor: colors.border },
});
