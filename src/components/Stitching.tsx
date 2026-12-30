import React from 'react';
import { StyleSheet, View } from 'react-native';
import { radius } from '@/theme';

// The dashed thread line just inside a patch's edge. Parent must be the shape
// being stitched; this follows its rounded corners.
export default function Stitching({ color, inset = 4, corner = radius.full }: { color: string; inset?: number; corner?: number }) {
  return (
    <View
      pointerEvents="none"
      style={[styles.thread, { top: inset, right: inset, bottom: inset, left: inset, borderColor: color, borderRadius: corner }]}
    />
  );
}

const styles = StyleSheet.create({
  thread: {
    position: 'absolute',
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: radius.full,
    opacity: 0.7,
  },
});
