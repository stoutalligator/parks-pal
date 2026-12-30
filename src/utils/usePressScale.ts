import { useRef } from 'react';
import { Animated } from 'react-native';

// The springy dip buttons make while a finger is on them.
export function usePressScale(pressed = 0.95) {
  const scale = useRef(new Animated.Value(1)).current;
  const animateTo = (toValue: number) =>
    Animated.spring(scale, { toValue, useNativeDriver: true, speed: 40, bounciness: 8 }).start();
  return { scale, onPressIn: () => animateTo(pressed), onPressOut: () => animateTo(1) };
}
