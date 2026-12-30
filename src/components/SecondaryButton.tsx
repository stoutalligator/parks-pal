import React from 'react';
import { Animated, Pressable, Text, StyleSheet, ViewStyle } from 'react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { tapHaptic } from '@/utils/haptics';
import { usePressScale } from '@/utils/usePressScale';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface Props {
  label: string;
  onPress: () => void;
  style?: ViewStyle;
}

export default function SecondaryButton({ label, onPress, style }: Props) {
  const { scale, onPressIn, onPressOut } = usePressScale();
  return (
    <AnimatedPressable
      onPress={() => {
        tapHaptic();
        onPress();
      }}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      accessibilityRole="button"
      style={[styles.button, style, { transform: [{ scale }] }]}
    >
      <Text style={styles.label}>{label}</Text>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderRadius: radius.full,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing['3xl'],
  },
  label: {
    ...typography.labelBold,
    color: colors.primary,
    letterSpacing: 0.3,
  },
});
