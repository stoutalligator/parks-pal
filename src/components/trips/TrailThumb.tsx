import React, { useMemo } from 'react';
import { View, Image, StyleSheet } from 'react-native';
import Svg, { Path, Circle } from 'react-native-svg';
import { colors, radius } from '@/theme';
import { TRAIL_ROUTES } from '@/data/trailRoutes';

/** A square of the trail's terrain cropped around its line. */
export default function TrailThumb({ trailId, size = 52 }: { trailId?: string; size?: number }) {
  const route = trailId ? TRAIL_ROUTES[trailId] : undefined;
  const frame = useMemo(() => {
    if (!route) return null;
    const numbers = (route.path.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
    const xs = numbers.filter((_, i) => i % 2 === 0);
    const ys = numbers.filter((_, i) => i % 2 === 1);
    // Where the terrain sits in map space; older map data covers just the 720x600 card.
    const [artX, artY, artW, artH] = route.art ?? [0, 0, 720, 600];
    const [minX, maxX] = xs.length ? [Math.min(...xs), Math.max(...xs)] : [260, 460];
    const [minY, maxY] = ys.length ? [Math.min(...ys), Math.max(...ys)] : [200, 400];
    const side = Math.min(Math.max(maxX - minX, maxY - minY) * 1.3 + 40, artW, artH);
    const clamp = (centre: number, from: number, length: number) => Math.min(Math.max(centre - side / 2, from), from + length - side);
    return { x: clamp((minX + maxX) / 2, artX, artW), y: clamp((minY + maxY) / 2, artY, artH), side, artX, artY, artW, artH, start: xs.length ? { x: xs[0], y: ys[0] } : null };
  }, [route]);

  const box = { width: size, height: size };
  if (!route || !frame) {
    // No map for this one yet.
    return <Image source={require('@/assets/scrapbook/trail-felt.png')} style={[styles.thumb, box]} />;
  }
  const s = size / frame.side;
  const line = frame.side / 24;
  return (
    <View style={[styles.thumb, box]}>
      <Image
        source={route.map}
        style={{ position: 'absolute', left: (frame.artX - frame.x) * s, top: (frame.artY - frame.y) * s, width: frame.artW * s, height: frame.artH * s }}
        resizeMode="stretch"
      />
      <Svg style={StyleSheet.absoluteFill} width={size} height={size} viewBox={`${frame.x} ${frame.y} ${frame.side} ${frame.side}`}>
        {route.path ? <Path d={route.path} fill="none" stroke={colors.mapCasing} strokeWidth={line * 2} strokeLinecap="round" strokeLinejoin="round" /> : null}
        {route.path ? <Path d={route.path} fill="none" stroke={colors.mapRoute} strokeWidth={line} strokeLinecap="round" strokeLinejoin="round" /> : null}
        {frame.start ? <Circle cx={frame.start.x} cy={frame.start.y} r={line * 1.4} fill={colors.primary} stroke={colors.mapCasing} strokeWidth={line / 2} /> : null}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  thumb: { borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.surfaceWarm },
});
