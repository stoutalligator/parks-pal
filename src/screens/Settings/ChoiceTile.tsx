import React from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { colors, spacing, radius, shadows, typography } from '@/theme';
import PressableScale from '@/components/PressableScale';

/** A pick-one card with a felt patch. `wide` lays the patch beside the label. */
export default function ChoiceTile({ label, patch, selected, wide, onPress }: {
  label: string;
  patch: number;
  selected: boolean;
  wide?: boolean;
  onPress: () => void;
}) {
  return (
    <PressableScale
      onPress={onPress}
      containerStyle={wide ? styles.full : styles.half}
      style={[styles.tile, wide && styles.wide, selected && styles.selected]}
      accessibilityLabel={selected ? `${label}, selected` : label}
    >
      <Image source={patch} style={styles.patch} />
      <Text style={[styles.label, wide && styles.labelWide]}>{label}</Text>
      {selected ? (
        <View style={[styles.check, !wide && styles.corner]}>
          <Text style={styles.checkText}>✓</Text>
        </View>
      ) : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  half: { width: '47%' },
  full: { width: '100%' },
  tile: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 2, borderColor: colors.surface, padding: spacing.md, alignItems: 'center', gap: spacing.sm, ...shadows.md },
  wide: { flexDirection: 'row', gap: spacing.md },
  selected: { borderColor: colors.primary },
  patch: { width: 56, height: 56, borderRadius: radius.full },
  label: { ...typography.labelSemiBold, color: colors.textPrimary, textAlign: 'center' },
  labelWide: { flex: 1, textAlign: 'left' },
  check: { width: 24, height: 24, borderRadius: radius.full, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  corner: { position: 'absolute', top: spacing.sm, right: spacing.sm },
  checkText: { ...typography.labelSmall, color: colors.onPrimary },
});
