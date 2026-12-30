import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { colors, fontFamilies, shadows } from '@/theme';
import { selectHaptic } from '@/utils/haptics';
import Stitching from '@/components/Stitching';

interface Props<T extends string> {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

// A row of choices in one tray, the chosen one stitched.
export default function FilterTray<T extends string>({ options, value, onChange }: Props<T>) {
  return (
    <View style={styles.tray}>
      {options.map((option) => {
        const active = option.value === value;
        const color = active ? colors.onPrimary : colors.textSecondary;
        return (
          <Pressable
            key={option.value}
            style={[styles.item, active && styles.itemActive]}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => {
              if (!active) selectHaptic();
              onChange(option.value);
            }}
          >
            {active && <Stitching color={colors.onPrimary} inset={3} corner={11} />}
            <Text style={[styles.label, { color }]} numberOfLines={1}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  tray: { flexDirection: 'row', gap: 3, padding: 5, borderRadius: 19, backgroundColor: colors.surfaceWarm, ...shadows.md },
  item: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 14 },
  itemActive: { backgroundColor: colors.primary },
  label: { fontFamily: fontFamilies.bodyBold, fontSize: 12.5 },
});
