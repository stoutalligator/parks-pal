import React, { useRef } from 'react';
import { Animated, Pressable, StyleProp, StyleSheet, ViewStyle } from 'react-native';
import { colors, shadows } from '@/theme';
import { successHaptic, tapHaptic } from '@/utils/haptics';
import Stitching from './Stitching';

interface Props {
  active: boolean;
  /** Leave out for a badge that only shows state. */
  onPress?: () => void;
  size: number;
  /** `fill` colors the whole stamp; `ring` only stitches around the icon. */
  variant?: 'fill' | 'ring';
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  children?: React.ReactNode;
}

// A round check or favorite that lands like a rubber stamp when switched on.
export default function StampButton({ active, onPress, size, variant = 'fill', style, accessibilityLabel, children }: Props) {
  const scale = useRef(new Animated.Value(1)).current;
  const filled = active && variant === 'fill';

  const press = () => {
    if (active) {
      tapHaptic();
    } else {
      successHaptic();
      scale.setValue(1.45);
      Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 18, bounciness: 12 }).start();
    }
    onPress?.();
  };

  const stamp = (
    <Animated.View
      style={[
        styles.stamp,
        { width: size, height: size, borderRadius: size / 2 },
        style,
        filled && styles.filled,
        { transform: [{ scale }] },
      ]}
    >
      {children}
      {active && <Stitching color={filled ? colors.textInverse : colors.accent} inset={size < 30 ? 1.5 : 2.5} />}
    </Animated.View>
  );

  if (!onPress) return stamp;

  return (
    <Pressable
      onPress={press}
      hitSlop={10}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: active }}
      accessibilityLabel={accessibilityLabel}
    >
      {stamp}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  stamp: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  filled: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
    ...shadows.sm,
  },
});
