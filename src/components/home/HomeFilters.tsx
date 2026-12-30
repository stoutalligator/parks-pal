import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { colors, fontFamilies, shadows } from '@/theme';
import { selectHaptic } from '@/utils/haptics';
import Stitching from '@/components/Stitching';

export type HomeFilter = 'All' | 'Visited' | 'Bucket' | 'Planned';
const FILTERS: HomeFilter[] = ['All', 'Visited', 'Bucket', 'Planned'];
// The icons double as the key to the status badges on the map's pins.
const STATUS_COLORS = { All: colors.textSecondary, Visited: colors.visited, Bucket: colors.bucketList, Planned: colors.planned };

/** `bold` is for the map's pin badges, where the symbol is only a few points wide. */
export function FilterIcon({ name, color, size = 19, bold = false }: { name: HomeFilter; color: string; size?: number; bold?: boolean }) {
  const line = { stroke: color, strokeWidth: bold ? 3 : 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === 'All' && <Path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14" {...line} />}
      {name === 'Visited' && <Path d="M4 12.5l5 5L20 6.5" {...line} strokeWidth={bold ? 4.4 : 2.6} />}
      {name === 'Bucket' && <Path d="M12 20s-8-4.8-8-10.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8 2.5C20 15.2 12 20 12 20z" {...line} fill={bold ? color : 'none'} />}
      {name === 'Planned' && (
        <>
          <Rect x="3.5" y="5" width="17" height="15" rx="2.5" {...line} />
          <Path d="M3.5 10h17M8 3v4M16 3v4" {...line} />
        </>
      )}
    </Svg>
  );
}

export default function HomeFilters({ value, onChange }: { value: HomeFilter; onChange: (v: HomeFilter) => void }) {
  return (
    <View style={styles.tray}>
      {FILTERS.map((filter) => {
        const active = filter === value;
        const color = active ? colors.onPrimary : colors.textSecondary;
        return (
          <Pressable
            key={filter}
            style={[styles.item, active && styles.itemActive]}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => {
              if (!active) selectHaptic();
              onChange(filter);
            }}
          >
            {active && <Stitching color={colors.onPrimary} inset={3} corner={14} />}
            <FilterIcon name={filter} color={active ? colors.onPrimary : STATUS_COLORS[filter]} />
            <Text style={[styles.label, { color }]}>{filter}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  tray: {
    flexDirection: 'row',
    gap: 3,
    padding: 5,
    borderRadius: 22,
    backgroundColor: colors.surface,
    ...shadows.md,
  },
  item: { flex: 1, alignItems: 'center', gap: 1, paddingTop: 7, paddingBottom: 5, borderRadius: 17 },
  itemActive: { backgroundColor: colors.primary },
  label: { fontFamily: fontFamilies.bodyBold, fontSize: 11 },
});
