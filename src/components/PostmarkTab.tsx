import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Text, TouchableOpacity, View, StyleSheet } from 'react-native';
import Svg, { Path, Circle, Rect } from 'react-native-svg';
import { colors, fontFamilies, typography } from '@/theme';
import { activeTheme } from '@/theme/themeStore';
import { selectHaptic } from '@/utils/haptics';

export type PostmarkName = 'home' | 'parks' | 'trips' | 'profile';

// Each tab has its own ink, the angle its postmark lands at, and the way it arrives.
const MARKS: Record<PostmarkName, { light?: string; dark: string; tilt: number; from: { x?: number; y?: number; turn?: number; scale?: number } }> = {
  home: { dark: '#F2B441', tilt: -10, from: { y: -16, scale: 1.6 } }, // thunks down
  parks: { light: '#1F6F8B', dark: '#6CC7E0', tilt: 9, from: { turn: -55, scale: 1.2 } }, // swings in
  trips: { light: '#C05A26', dark: '#FF9A66', tilt: -6, from: { x: -22, turn: 30 } }, // slides in
  profile: { light: '#7B4A93', dark: '#C79BE8', tilt: 12, from: { turn: -212, scale: 0.5 } }, // spins
};

function Icon({ name, color }: { name: PostmarkName; color: string }) {
  const line = { stroke: color, strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24">
      {name === 'home' && <Path d="M3 11l9-7 9 7M5 10v10h5v-6h4v6h5V10" {...line} />}
      {name === 'parks' && (
        <>
          <Path d="M3 20l6-11 4 6 3-4 5 9z" {...line} />
          <Circle cx="16.5" cy="6" r="1.7" {...line} />
        </>
      )}
      {name === 'trips' && (
        <>
          <Rect x="4" y="8" width="16" height="12" rx="2.5" {...line} />
          <Path d="M9 8V5h6v3M4 13h16" {...line} />
        </>
      )}
      {name === 'profile' && (
        <>
          <Circle cx="12" cy="8" r="4" {...line} />
          <Path d="M4 21c1-5 4-7 8-7s7 2 8 7" {...line} />
        </>
      )}
    </Svg>
  );
}

interface Props {
  name: PostmarkName;
  label: string;
  focused: boolean;
  onPress: () => void;
}

export default function PostmarkTab({ name, label, focused, onPress }: Props) {
  const mark = MARKS[name];
  const ink = activeTheme().dark ? mark.dark : mark.light ?? colors.primary;
  // 0 is the start of the arrival, 1 is landed.
  const landed = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!focused) return;
    landed.setValue(0);
    Animated.timing(landed, {
      toValue: 1,
      duration: 480,
      easing: Easing.out(Easing.back(1.7)),
      useNativeDriver: true,
    }).start();
  }, [focused, landed]);

  const between = (from: number, to: number) => landed.interpolate({ inputRange: [0, 1], outputRange: [from, to] });
  const arriving = {
    opacity: landed.interpolate({ inputRange: [0, 0.4], outputRange: [0, 1], extrapolate: 'clamp' }),
    transform: [
      { translateX: between(mark.from.x ?? 0, 0) },
      { translateY: between(mark.from.y ?? 0, 0) },
      { rotate: landed.interpolate({ inputRange: [0, 1], outputRange: [`${mark.tilt + (mark.from.turn ?? 0)}deg`, `${mark.tilt}deg`] }) },
      { scale: between(mark.from.scale ?? 1, 1) },
    ],
  };
  const color = focused ? ink : colors.textSecondary;

  return (
    <TouchableOpacity
      onPress={() => {
        if (!focused) selectHaptic();
        onPress();
      }}
      style={styles.tab}
      activeOpacity={0.7}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={label}
    >
      <View style={styles.slot}>
        {focused ? (
          <Animated.View style={[styles.slot, arriving]}>
            <Svg width={42} height={42} viewBox="0 0 42 42" style={StyleSheet.absoluteFill}>
              {/* The broken outer ring reads as an uneven, inked edge. */}
              <Circle cx="21" cy="21" r="19.5" stroke={ink} strokeWidth={2.4} fill="none" strokeDasharray="23 1.5 11 1 31 2 17 1.5 24 1" />
              <Circle cx="21" cy="21" r="15.5" stroke={ink} strokeWidth={1.2} fill="none" />
            </Svg>
            <Icon name={name} color={ink} />
          </Animated.View>
        ) : (
          <Icon name={name} color={color} />
        )}
      </View>
      <Text style={[styles.label, { color }, focused && styles.labelActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  tab: { flex: 1, alignItems: 'center' },
  slot: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center' },
  label: { ...typography.caption },
  labelActive: { fontFamily: fontFamilies.bodyBold },
});
