import React from 'react';
import { View, Image, Text, StyleSheet } from 'react-native';
import Svg, { Path, Circle } from 'react-native-svg';
import { colors, spacing, radius, typography } from '@/theme';
import { TrailRoute } from '@/types';

interface Props {
  route: TrailRoute;
  /** Mile from the trailhead to mark on the route. */
  mile: number;
}

export default function TrailMap({ route, mile }: Props) {
  const { profile } = route;
  const start = profile[0];
  const end = profile.find((p) => p.label === 'Turnaround') ?? profile[profile.length - 1];
  const at = profile.reduce((best, p) => (Math.abs(p.mile - mile) < Math.abs(best.mile - mile) ? p : best), start);

  return (
    <View style={styles.wrap} accessible accessibilityLabel={`Map of the trail from ${route.trailhead.name}`}>
      <Image source={route.map} style={styles.fill} resizeMode="cover" />
      <Svg style={styles.fill} viewBox="0 0 720 600">
        <Path d={route.rivers} fill="none" stroke={colors.mapRiver} strokeWidth={4} strokeLinejoin="round" />
        <Path d={route.otherTrails} fill="none" stroke={colors.mapTrail} strokeWidth={2} strokeDasharray="5,7" opacity={0.6} />
        <Path d={route.path} fill="none" stroke={colors.mapCasing} strokeWidth={11} strokeLinecap="round" strokeLinejoin="round" />
        <Path d={route.path} fill="none" stroke={colors.mapRoute} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
        <Circle cx={start.x} cy={start.y} r={12} fill={colors.primary} stroke={colors.mapCasing} strokeWidth={4} />
        {route.type === 'loop' ? null : (
          <Circle cx={end.x} cy={end.y} r={11} fill={colors.tan} stroke={colors.textPrimary} strokeWidth={3} />
        )}
        <Circle cx={at.x} cy={at.y} r={11} fill={colors.mapPosition} stroke={colors.mapCasing} strokeWidth={5} />
      </Svg>
      <Text style={styles.credit}>Map data: USGS</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '100%', aspectRatio: 720 / 600, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.surfaceWarm },
  fill: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  credit: { ...typography.caption, position: 'absolute', right: spacing.sm, bottom: spacing.xs, color: colors.textPrimary, fontSize: 9 },
});
