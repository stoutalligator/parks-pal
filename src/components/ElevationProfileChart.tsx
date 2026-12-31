import React, { useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, LayoutChangeEvent, PanResponder } from 'react-native';
import Svg, { Polygon, Polyline, Circle, Line } from 'react-native-svg';
import { colors, spacing, radius, typography } from '@/theme';
import { ElevationPoint, Units } from '@/types';
import { formatDistance, formatElevation } from '@/utils/units';

interface Props {
  profile: ElevationPoint[];
  units: Units;
  /** Called with the mile under the finger, e.g. to move a marker on a map. */
  onScrub?: (mile: number) => void;
  /** Sets the handle from outside, e.g. when the trail is tapped on a map. */
  mile?: number;
  /** Just the line, shaded as far as the handle, for a parent that shows the numbers itself. */
  bare?: boolean;
  /** Shorter and without the hint, for a card over a map. */
  compact?: boolean;
}

const CHART_HEIGHT = 140;
const BARE_HEIGHT = 108;
const COMPACT_HEIGHT = 84;
const TOP_PAD = 16;
const BOTTOM_PAD = 8;

export function interpolateElevation(profile: ElevationPoint[], mile: number): { elevationFt: number; label?: string } {
  if (mile <= profile[0].mile) return profile[0];
  const last = profile[profile.length - 1];
  if (mile >= last.mile) return last;
  for (let i = 0; i < profile.length - 1; i++) {
    const a = profile[i];
    const b = profile[i + 1];
    if (mile >= a.mile && mile <= b.mile) {
      const t = b.mile === a.mile ? 0 : (mile - a.mile) / (b.mile - a.mile);
      const elevationFt = a.elevationFt + (b.elevationFt - a.elevationFt) * t;
      const nearest = t < 0.5 ? a : b;
      const label = Math.abs(mile - nearest.mile) < (b.mile - a.mile) * 0.15 ? nearest.label : undefined;
      return { elevationFt, label };
    }
  }
  return last;
}

export default function ElevationProfileChart({ profile, units, onScrub, mile, bare, compact }: Props) {
  const height = compact ? COMPACT_HEIGHT : bare ? BARE_HEIGHT : CHART_HEIGHT;
  // Room at both ends so the handle isn't cut off.
  const side = spacing.sm;
  const [width, setWidth] = useState(0);
  const [dragMile, setDragMile] = useState<number | null>(null);
  const widthRef = useRef(0);
  // The pan responder is created once, so it reads these through refs.
  const onScrubRef = useRef(onScrub);
  onScrubRef.current = onScrub;
  const maxMileRef = useRef(0);

  const maxMile = profile[profile.length - 1].mile;
  maxMileRef.current = maxMile;
  const elevations = profile.map((p) => p.elevationFt);
  const maxElevation = Math.max(...elevations);
  const lowest = Math.min(...elevations);
  // From the trail's own low point, not sea level; a near-level trail still looks level.
  const elevationRange = Math.max((maxElevation - lowest) * 1.15, 120);
  const minElevation = lowest - elevationRange * 0.1;

  const toX = (mile: number) => (width <= 0 ? 0 : side + (mile / maxMile) * (width - side * 2));
  const toY = (elevationFt: number) =>
    TOP_PAD + (1 - (elevationFt - minElevation) / elevationRange) * (height - TOP_PAD - BOTTOM_PAD);
  const baselineY = toY(minElevation);

  const linePoints = useMemo(
    () => profile.map((p) => `${toX(p.mile)},${toY(p.elevationFt)}`).join(' '),
    [profile, width, maxMile, minElevation, elevationRange]
  );
  const fillPoints = `${toX(0)},${baselineY} ${linePoints} ${toX(maxMile)},${baselineY}`;

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      // A scrolling screen around the chart doesn't take the finger back mid-scrub.
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => updateFromTouch(e.nativeEvent.locationX),
      onPanResponderMove: (e) => updateFromTouch(e.nativeEvent.locationX),
      onPanResponderRelease: () => {},
    })
  ).current;

  function updateFromTouch(x: number) {
    if (widthRef.current <= 0) return;
    const span = widthRef.current - side * 2;
    const clampedX = Math.max(0, Math.min(span, x - side));
    const mile = (clampedX / span) * maxMileRef.current;
    setDragMile(mile);
    onScrubRef.current?.(mile);
  }

  function onLayout(e: LayoutChangeEvent) {
    const w = e.nativeEvent.layout.width;
    widthRef.current = w;
    setWidth(w);
  }

  const activeMile = mile ?? dragMile ?? profile[0].mile;
  const activePoint = interpolateElevation(profile, activeMile);
  const handleX = toX(activeMile);
  const handleY = toY(activePoint.elevationFt);

  const donePoints = [
    `${toX(0)},${baselineY}`,
    ...profile.filter((p) => p.mile < activeMile).map((p) => `${toX(p.mile)},${toY(p.elevationFt)}`),
    `${handleX},${handleY} ${handleX},${baselineY}`,
  ].join(' ');

  return (
    <View style={bare ? null : styles.wrap}>
      {bare ? null : <View style={styles.readoutRow}>
        <Text style={styles.readoutValue}>{formatDistance(activeMile, units)}</Text>
        <Text style={styles.readoutDivider}>·</Text>
        <Text style={styles.readoutValue}>{formatElevation(activePoint.elevationFt, units)}</Text>
        {activePoint.label ? <Text style={styles.readoutLabel} numberOfLines={1}>{activePoint.label}</Text> : null}
      </View>}
      <View style={[styles.chartArea, { height }]} onLayout={onLayout} {...panResponder.panHandlers}>
        {width > 0 && (
          <Svg width={width} height={height}>
            <Polygon points={fillPoints} fill={colors.sage} fillOpacity={0.18} />
            {bare ? <Polygon points={donePoints} fill={colors.mapRoute} fillOpacity={0.22} /> : null}
            <Polyline points={linePoints} fill="none" stroke={colors.primary} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
            {profile
              .filter((p) => p.label)
              .map((p) => (
                <Circle key={p.mile} cx={toX(p.mile)} cy={toY(p.elevationFt)} r={3} fill={colors.brown} />
              ))}
            <Line x1={handleX} y1={TOP_PAD - 4} x2={handleX} y2={height - BOTTOM_PAD} stroke={colors.orange} strokeWidth={1.5} strokeDasharray="3,3" />
            <Circle cx={handleX} cy={handleY} r={7} fill={colors.orange} stroke={colors.surface} strokeWidth={2} />
          </Svg>
        )}
      </View>
      {bare || compact ? null : <Text style={styles.dragHint}>Drag along the trail to explore elevation</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { backgroundColor: colors.surfaceWarm, borderRadius: radius.lg, padding: spacing.md, gap: spacing.xs },
  readoutRow: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.xs },
  readoutValue: { ...typography.labelBold, color: colors.textPrimary, fontSize: 16 },
  readoutDivider: { color: colors.textMuted },
  readoutLabel: { ...typography.bodySmall, color: colors.textSecondary, flexShrink: 1, marginLeft: spacing.xs },
  chartArea: { width: '100%' },
  dragHint: { ...typography.caption, color: colors.textMuted, textAlign: 'center' },
});
