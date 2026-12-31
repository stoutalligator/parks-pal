import React, { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import ParkMap from '@/components/ParkMap';
import ElevationProfileChart from '@/components/ElevationProfileChart';
import { placeAt, useTrailProfile } from '@/data/parkTrails';
import { Units } from '@/types';
import { colors, radius, shadows, spacing, typography } from '@/theme';

type MapProps = Omit<React.ComponentProps<typeof ParkMap>, 'height' | 'zoomable' | 'inset' | 'controlsBottom' | 'labels' | 'marker'>;

interface Props extends MapProps {
  visible: boolean;
  parkId: string;
  units: Units;
  /** Which area button is lit. */
  area?: string | null;
  onClose: () => void;
  /** Buttons across the top to switch areas; left out for a park with one. */
  areas?: { value: string | null; label: string }[];
  onArea?: (area: string | null) => void;
  /** The card for the tapped trail. */
  trail?: { name: string; meta: string; onOpen: () => void };
}

export default function ParkMapFull({ visible, parkId, units, onClose, area, areas, onArea, trail, ...map }: Props) {
  const insets = useSafeAreaInsets();
  const profile = useTrailProfile(parkId, trail ? map.selectedId : undefined);
  // Where the finger is on the chart; forgotten when another trail is picked.
  const [mile, setMile] = useState<number>();
  useEffect(() => setMile(undefined), [map.selectedId, visible]);
  const sheet = trail ? (profile ? 214 : 84) + insets.bottom : insets.bottom;
  return (
    <Modal visible={visible} animationType="fade" onRequestClose={onClose}>
      <GestureHandlerRootView style={styles.flex}>
        <ParkMap {...map} marker={profile && mile !== undefined ? placeAt(profile, mile) : undefined} zoomable inset={{ top: insets.top + 100, bottom: sheet }} controlsBottom={sheet} />
        <Pressable style={[styles.close, { top: insets.top + spacing.sm }]} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close map">
          <Svg width={18} height={18} viewBox="0 0 24 24">
            <Path d="M5 5l14 14M19 5L5 19" stroke={colors.textPrimary} strokeWidth={2.6} strokeLinecap="round" />
          </Svg>
        </Pressable>
        {areas && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={[styles.areaBar, { top: insets.top + 56 }]} contentContainerStyle={styles.areas}>
            {areas.map((a) => {
              const on = (area ?? null) === a.value;
              return (
                <Pressable key={a.label} style={[styles.area, on && styles.areaOn]} onPress={() => onArea?.(a.value)} accessibilityRole="button" accessibilityState={{ selected: on }}>
                  <Text style={[styles.areaText, on && styles.areaTextOn]}>{a.label}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        )}
        {trail && (
          <View style={[styles.sheet, { bottom: insets.bottom + spacing.sm }]}>
            <View style={styles.head}>
            <View style={styles.flex}>
              <Text style={styles.name} numberOfLines={1}>{trail.name}</Text>
              <Text style={styles.meta} numberOfLines={1}>{trail.meta}</Text>
            </View>
            <Pressable style={styles.open} onPress={trail.onOpen} accessibilityRole="button">
              <Text style={styles.openText}>Details</Text>
            </Pressable>
            </View>
            {profile && <ElevationProfileChart key={map.selectedId} profile={profile} units={units} mile={mile} onScrub={setMile} compact />}
          </View>
        )}
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  close: { position: 'absolute', left: spacing.lg, width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', ...shadows.md },
  areaBar: { position: 'absolute', left: 0, right: 0, flexGrow: 0 },
  areas: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: spacing.md, paddingVertical: spacing.xs, gap: spacing.sm },
  area: { backgroundColor: colors.surface, borderRadius: radius.full, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, ...shadows.sm },
  areaOn: { backgroundColor: colors.primary },
  areaText: { ...typography.labelSemiBold, color: colors.textPrimary },
  areaTextOn: { color: colors.onPrimary },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  sheet: { position: 'absolute', left: spacing.md, right: spacing.md, gap: spacing.sm, backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md, ...shadows.md },
  name: { ...typography.labelBold, color: colors.textPrimary },
  meta: { ...typography.caption, color: colors.textSecondary },
  open: { backgroundColor: colors.primary, borderRadius: radius.full, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  openText: { ...typography.labelBold, color: colors.onPrimary },
});
