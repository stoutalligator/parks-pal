import React, { useEffect, useMemo, useRef } from 'react';
import { View, StyleSheet, Animated, PanResponder, Easing } from 'react-native';
import { colors, radius, shadows } from '@/theme';

interface Props {
  count: number;
  index: number;
  onIndexChange: (index: number) => void;
  width: number;
  height: number;
  renderPage: (index: number) => React.ReactNode;
}

const TURN_MS = 420;

/**
 * A book you turn: each page hinges on its left edge. A page's value is 0 lying flat and 1 turned
 * over, where it is edge-on and out of sight. Only the pages either side of the open one are drawn.
 */
export default function PageTurner({ count, index, onIndexChange, width, height, renderPage }: Props) {
  const values = useRef<Animated.Value[]>([]);
  while (values.current.length < count) {
    values.current.push(new Animated.Value(values.current.length < index ? 1 : 0));
  }
  const latest = useRef({ index, count, width, onIndexChange });
  latest.current = { index, count, width, onIndexChange };

  // Keeps every page lying the right way after a jump (arrows, or a park on the contents page).
  useEffect(() => {
    values.current.forEach((value, n) => {
      Animated.timing(value, { toValue: n < index ? 1 : 0, duration: TURN_MS, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }).start();
    });
  }, [index]);

  const pan = useMemo(() => {
    const sideways = (dx: number, dy: number) => Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.2;
    const release = (dx: number, vx: number) => {
      const { index: at, count: total, onIndexChange: change } = latest.current;
      const forward = dx < 0;
      const page = forward ? at : at - 1;
      if (page < 0 || (forward && at >= total - 1)) return;
      const far = Math.abs(dx) > latest.current.width * 0.22 || Math.abs(vx) > 0.4;
      if (far) change(forward ? at + 1 : at - 1);
      else Animated.spring(values.current[page], { toValue: forward ? 0 : 1, useNativeDriver: true }).start();
    };
    return PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => sideways(g.dx, g.dy),
      onMoveShouldSetPanResponderCapture: (_, g) => sideways(g.dx, g.dy),
      onPanResponderMove: (_, g) => {
        const { index: at, count: total, width: w } = latest.current;
        const forward = g.dx < 0;
        const page = forward ? at : at - 1;
        if (page < 0 || (forward && at >= total - 1)) return;
        const moved = Math.min(1, Math.abs(g.dx) / w);
        values.current[page].setValue(forward ? moved : 1 - moved);
      },
      onPanResponderRelease: (_, g) => release(g.dx, g.vx),
      onPanResponderTerminate: (_, g) => release(g.dx, g.vx),
      onPanResponderTerminationRequest: () => false,
    });
  }, []);

  const shown = [index - 1, index, index + 1].filter((n) => n >= 0 && n < count);

  return (
    <View style={{ width, height }} {...pan.panHandlers}>
      {[2, 1].filter((n) => index + n < count).map((n) => (
        <View key={`edge-${n}`} style={[styles.edge, { right: -n * 2.5, bottom: -n * 1.5 }]} pointerEvents="none" />
      ))}
      {shown.map((n) => (
        <Animated.View
          key={n}
          pointerEvents={n === index ? 'auto' : 'none'}
          style={[
            styles.page,
            {
              zIndex: count - n,
              opacity: values.current[n].interpolate({ inputRange: [0, 0.98, 1], outputRange: [1, 1, 0] }),
              transform: [{ perspective: 1600 }, { rotateY: values.current[n].interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-90deg'] }) }],
            },
          ]}
        >
          <View style={styles.clip}>
            {renderPage(n)}
            <View style={styles.gutter} pointerEvents="none" />
          </View>
          <Animated.View
            pointerEvents="none"
            style={[styles.shade, { opacity: values.current[n].interpolate({ inputRange: [0, 1], outputRange: [0, 0.3] }) }]}
          />
        </Animated.View>
      ))}
    </View>
  );
}

const corners = { borderTopLeftRadius: radius.sm, borderBottomLeftRadius: radius.sm, borderTopRightRadius: radius.xl, borderBottomRightRadius: radius.xl };

const styles = StyleSheet.create({
  // The pages still to come, showing at the edge.
  edge: { position: 'absolute', left: 0, top: 3, ...corners, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  page: { ...StyleSheet.absoluteFillObject, ...corners, backgroundColor: colors.surface, transformOrigin: 'left', backfaceVisibility: 'hidden', ...shadows.lg },
  clip: { flex: 1, overflow: 'hidden', ...corners },
  gutter: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 10, backgroundColor: colors.textPrimary, opacity: 0.07 },
  shade: { ...StyleSheet.absoluteFillObject, ...corners, backgroundColor: colors.textPrimary },
});
