import React from 'react';
import { View, Image, StyleSheet } from 'react-native';
import { colors, radius, spacing } from '@/theme';

/** Grain for a book cover. Goes above the cover's color or painting and below its words. `art` keeps it faint over a painting. */
export function Leather({ round = 0, art = false }: { round?: number; art?: boolean }) {
  // A pinned book can't clip its own children without losing its shadow, so the grain takes its corners.
  const corners = round ? { borderTopRightRadius: round, borderBottomRightRadius: round, borderTopLeftRadius: radius.sm, borderBottomLeftRadius: radius.sm } : null;
  return (
    <View style={[StyleSheet.absoluteFill, styles.clip, corners, art ? styles.overArt : styles.overColor]} pointerEvents="none">
      <Image source={require('@/assets/textures/leather.png')} resizeMode="repeat" style={styles.tile} />
    </View>
  );
}

/** The pressed spine and the row of stitches round a cover. Goes last. */
export function Binding({ spine = 12 }: { spine?: number }) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <View style={[styles.spine, { width: spine }]} />
      <View style={[styles.crease, { left: spine }]} />
      <View style={[styles.stitch, { left: spine + spacing.sm }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  overColor: { opacity: 0.75 },
  overArt: { opacity: 0.3 },
  tile: { width: '100%', height: '100%' },
  spine: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: colors.overlay, opacity: 0.55 },
  crease: { position: 'absolute', top: 0, bottom: 0, width: 2, backgroundColor: colors.surface, opacity: 0.25 },
  stitch: { position: 'absolute', top: 6, bottom: 6, right: 6, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.cream, borderRadius: radius.sm, opacity: 0.7 },
});
