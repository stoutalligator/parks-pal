import React, { useEffect, useRef } from 'react';
import { View, Text, Image, StyleSheet, Animated, Easing, useWindowDimensions } from 'react-native';
import { spacing, radius, typography } from '@/theme';
import { themes } from '@/theme/themes';

// `foot` is the loading line's color: dark where the bottom of the scene is light grass.
// Fixed felt artwork, so it keeps the Classic Forest colors whatever theme is chosen.
const art = themes[0].colors;

const SCENES = [
  { source: require('@/assets/loading/scene-1.jpg'), main: art.cream, sub: art.orange, foot: art.cream },
  { source: require('@/assets/loading/scene-2.jpg'), main: art.cream, sub: art.orange, foot: art.textPrimary },
  { source: require('@/assets/loading/scene-3.jpg'), main: art.textPrimary, sub: art.primary, foot: art.textPrimary },
  { source: require('@/assets/loading/scene-5.jpg'), main: art.cream, sub: art.orange, foot: art.cream },
];

// One scene per launch.
const scene = SCENES[Math.floor(Math.random() * SCENES.length)];

/** Long enough to be seen rather than to flash past. */
export const LOADING_MIN_MS = 1500;

export default function LoadingScreen({ onShown }: { onShown: () => void }) {
  const { width, height } = useWindowDimensions();
  const fill = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Stops short of full: a slow load sits here until the app is ready.
    const animation = Animated.timing(fill, { toValue: 0.9, duration: LOADING_MIN_MS, easing: Easing.out(Easing.quad), useNativeDriver: false });
    animation.start();
    return () => animation.stop();
  }, [fill]);

  return (
    <View style={styles.container}>
      <Image source={scene.source} style={{ position: 'absolute', width, height }} resizeMode="cover" onLoadEnd={onShown} fadeDuration={0} />
      <View style={[styles.words, { top: height * 0.1 }]}>
        <Text style={[styles.wordmark, { color: scene.main }]}>PARKS PAL</Text>
        <Text style={[styles.eyebrow, { color: scene.sub }]}>NATIONAL PARK TRACKER</Text>
        <Text style={[styles.motto, { color: scene.main }]}>Collect memories. Explore more.</Text>
      </View>
      <View style={[styles.loading, { bottom: height * 0.08 }]}>
        <View style={styles.track}>
          <Animated.View style={[styles.fill, { width: fill.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]} />
        </View>
        <Text style={[styles.loadingText, { color: scene.foot }]}>Preparing your adventure...</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: art.primary },
  words: { position: 'absolute', left: spacing.xl, right: spacing.xl, alignItems: 'center', gap: spacing.sm },
  wordmark: { ...typography.h1, fontSize: 48 },
  eyebrow: { ...typography.labelBold },
  motto: { ...typography.labelSemiBold },
  loading: { position: 'absolute', alignSelf: 'center', alignItems: 'center', gap: spacing.sm },
  track: { width: 180, height: 7, borderRadius: radius.full, backgroundColor: art.cream, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: radius.full, backgroundColor: art.orange },
  loadingText: { ...typography.labelSemiBold },
});
