import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, spacing, shadows, typography } from '@/theme';

export const JOURNAL_LINE = 28;

/** A lined journal page taped down at the top. `tilt` is off where someone types on it. */
export default function TapedPage({ rating, tilt = true, children }: { rating?: number; tilt?: boolean; children?: React.ReactNode }) {
  const [height, setHeight] = useState(0);
  return (
    <View style={[styles.page, tilt && styles.tilt]}>
      <View style={styles.tape} />
      {rating ? <Stars rating={rating} /> : null}
      {children ? (
        <View onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
          {Array.from({ length: Math.floor(height / JOURNAL_LINE) }, (_, i) => (
            <View key={i} style={[styles.rule, { top: (i + 1) * JOURNAL_LINE - 1 }]} />
          ))}
          {children}
        </View>
      ) : null}
    </View>
  );
}

export function Stars({ rating }: { rating: number }) {
  return (
    <Text style={styles.stars} accessibilityLabel={`${rating} of 5 stars`}>
      {'★'.repeat(rating)}
      <Text style={styles.starsOff}>{'★'.repeat(5 - rating)}</Text>
    </Text>
  );
}

const styles = StyleSheet.create({
  page: { backgroundColor: colors.surface, paddingHorizontal: spacing.lg, paddingTop: spacing.xl, paddingBottom: spacing.md, marginTop: spacing.sm, gap: spacing.xs, ...shadows.md },
  tilt: { transform: [{ rotate: '-1deg' }], marginHorizontal: spacing.xs },
  tape: { position: 'absolute', top: -10, alignSelf: 'center', width: 92, height: 22, backgroundColor: colors.sky, opacity: 0.75, transform: [{ rotate: '2deg' }] },
  stars: { ...typography.h5, color: colors.orange, letterSpacing: 2 },
  starsOff: { color: colors.border },
  rule: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: colors.divider },
});
