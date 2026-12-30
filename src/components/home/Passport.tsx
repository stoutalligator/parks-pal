import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, fontFamilies, shadows } from '@/theme';
import PressableScale from '@/components/PressableScale';

interface Props {
  visited: number;
  total: number;
  onPress: () => void;
  /** Beside an event there is only room for a bar; alone, one dot per park. */
  compact: boolean;
}

export default function Passport({ visited, total, onPress, compact }: Props) {
  const label = `${visited} of ${total} parks visited`;
  if (compact) {
    return (
      <PressableScale onPress={onPress} containerStyle={styles.share} style={[styles.card, styles.tile]} accessibilityLabel={label}>
        <Text style={styles.eyebrow}>PASSPORT</Text>
        <Text style={styles.title}>{visited} of {total} parks</Text>
        <View style={styles.bar}>
          <View style={[styles.fill, { width: `${total ? (visited / total) * 100 : 0}%` }]} />
        </View>
      </PressableScale>
    );
  }
  return (
    <PressableScale onPress={onPress} style={[styles.card, styles.strip]} accessibilityLabel={label}>
      <View style={styles.row}>
        <Text style={styles.title}>Park passport</Text>
        <Text style={styles.count}>{visited} of {total} parks</Text>
      </View>
      <View style={styles.dots}>
        {Array.from({ length: total }, (_, i) => (
          <View key={i} style={styles.dotCell}>
            <View style={[styles.dot, i < visited && styles.dotOn]} />
          </View>
        ))}
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  share: { flex: 1 },
  card: { backgroundColor: colors.surface, borderRadius: 18, ...shadows.md },
  tile: { height: 84, justifyContent: 'center', paddingHorizontal: 14, gap: 3 },
  strip: { paddingHorizontal: 15, paddingVertical: 12, gap: 6 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  eyebrow: { fontFamily: fontFamilies.bodyBold, fontSize: 10, letterSpacing: 1, color: colors.orangeDark },
  title: { fontFamily: fontFamilies.bodyBold, fontSize: 13, color: colors.textPrimary },
  count: { fontFamily: fontFamilies.bodySemiBold, fontSize: 12, color: colors.textSecondary },
  bar: { height: 8, borderRadius: 4, backgroundColor: colors.border, overflow: 'hidden' },
  fill: { height: 8, backgroundColor: colors.primary },
  // 32 to a row, so 64 parks make two rows.
  dots: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 3 },
  dotCell: { width: '3.125%', alignItems: 'center' },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.border },
  dotOn: { backgroundColor: colors.primary },
});
