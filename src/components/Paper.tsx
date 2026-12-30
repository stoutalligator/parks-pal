import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { activeTheme } from '@/theme/themeStore';

// The faint contour lines behind every screen. Goes first inside a
// screen's container, so everything else sits on top of it.
export default function Paper() {
  const source = activeTheme().dark
    ? require('@/assets/textures/paper-night.png')
    : require('@/assets/textures/paper.png');
  return (
    <View style={[StyleSheet.absoluteFill, styles.clip]} pointerEvents="none">
      <Image source={source} resizeMode="repeat" style={styles.tile} />
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  tile: { width: '100%', height: '100%' },
});
