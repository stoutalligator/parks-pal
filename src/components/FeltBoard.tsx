import React from 'react';
import { View, Image, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import { colors, spacing, shadows } from '@/theme';

/** Speckled felt with a wooden edge, for earned patches to sit on. */
export default function FeltBoard({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.board, style]}>
      {/* A repeated tile, not one drawn layer: it stays sharp while the board grows. */}
      <View style={StyleSheet.absoluteFill}>
        <Image source={require('@/assets/textures/felt-speckle.png')} style={styles.speckle} resizeMode="repeat" />
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  board: { backgroundColor: colors.sage, borderWidth: 6, borderColor: colors.brown, borderRadius: 18, padding: spacing.md, gap: spacing.sm, overflow: 'hidden', ...shadows.md },
  speckle: { width: '100%', height: '100%' },
});
