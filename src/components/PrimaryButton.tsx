import React from 'react';
import { Animated, Pressable, Text, Image, ImageSourcePropType, StyleSheet, ViewStyle, ActivityIndicator } from 'react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { mediumHaptic } from '@/utils/haptics';
import { usePressScale } from '@/utils/usePressScale';
import Stitching from './Stitching';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface Props {
  label: string;
  onPress: () => void;
  icon?: string | ImageSourcePropType | React.ReactElement;
  style?: ViewStyle;
  disabled?: boolean;
  loading?: boolean;
}

export default function PrimaryButton({ label, onPress, icon, style, disabled, loading }: Props) {
  const inactive = disabled || loading;
  const { scale, onPressIn, onPressOut } = usePressScale();
  return (
    <AnimatedPressable
      onPress={() => {
        mediumHaptic();
        onPress();
      }}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      disabled={inactive}
      accessibilityRole="button"
      style={[styles.button, disabled && styles.disabled, loading && styles.loading, style, { transform: [{ scale }] }]}
    >
      <Stitching color={colors.onPrimary} />
      {loading ? (
        <ActivityIndicator size="small" color={colors.onPrimary} />
      ) : typeof icon === 'string' ? (
        <Text style={styles.icon}>{icon}</Text>
      ) : React.isValidElement(icon) ? (
        icon
      ) : icon ? (
        <Image source={icon as ImageSourcePropType} style={styles.iconImage} resizeMode="contain" />
      ) : null}
      <Text style={styles.label}>{label}</Text>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderRadius: radius.full,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing['3xl'],
    gap: spacing.sm,
  },
  disabled: {
    opacity: 0.5,
  },
  loading: {
    opacity: 0.85,
  },
  icon: {
    fontSize: 16,
  },
  iconImage: {
    width: 18,
    height: 18,
  },
  label: {
    ...typography.labelBold,
    color: colors.onPrimary,
    letterSpacing: 0.3,
  },
});
