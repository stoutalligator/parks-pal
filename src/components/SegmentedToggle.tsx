import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { colors, spacing, fontFamilies } from '@/theme';
import { selectHaptic } from '@/utils/haptics';

interface Props<T extends string> {
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
  labelFor?: (option: T) => string;
  countFor?: (option: T) => string;
  iconFor?: (option: T, color: string) => React.ReactNode;
  /** A short row of filters; otherwise the choices share the full width. */
  compact?: boolean;
}

// Words with an ink underline under the chosen one.
export default function SegmentedToggle<T extends string>({ options, value, onChange, labelFor, countFor, iconFor, compact }: Props<T>) {
  return (
    <View style={[styles.row, compact ? styles.rowCompact : styles.rowFull]}>
      {options.map((option) => {
        const active = option === value;
        const count = countFor?.(option);
        return (
          <TouchableOpacity
            key={option}
            style={[styles.tab, !compact && styles.tabFull, active && styles.tabActive]}
            activeOpacity={0.8}
            onPress={() => {
              if (!active) selectHaptic();
              onChange(option);
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
          >
            {iconFor?.(option, active ? colors.primary : colors.textMuted)}
            <Text style={[styles.label, active && styles.labelActive]} numberOfLines={1}>
              {labelFor ? labelFor(option) : option}
            </Text>
            {count ? <Text style={styles.count}>{count}</Text> : null}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  rowCompact: { gap: spacing.lg },
  rowFull: { borderBottomWidth: 2, borderBottomColor: colors.divider },
  tab: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingHorizontal: 2, paddingTop: spacing.xs, paddingBottom: spacing.sm, borderBottomWidth: 4, borderBottomColor: 'transparent' },
  tabFull: { flex: 1, marginBottom: -2 },
  tabActive: { borderBottomColor: colors.accent },
  label: { fontFamily: fontFamilies.heading, fontSize: 15, color: colors.textMuted },
  labelActive: { color: colors.primary },
  count: { fontFamily: fontFamilies.bodyRegular, fontSize: 11, color: colors.textMuted },
});
