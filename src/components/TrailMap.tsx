import React, { useState } from 'react';
import { View, Image, Text, StyleSheet, GestureResponderEvent } from 'react-native';
import Svg, { Path, Circle } from 'react-native-svg';
import { colors, spacing, radius, typography } from '@/theme';
import { TrailRoute } from '@/types';

interface Props {
  route: TrailRoute;
  /** Mile from the trailhead to mark on the route. */
  mile: number;
  /** Lets a finger on the trail move the marker; gets the mile under it. */
  onPick?: (mile: number) => void;
  /** Fills the parent instead, fitting the route into the part these leave uncovered. */
  frame?: { top: number; bottom: number };
}

// How near a touch must land, in map units (the card is 720 wide).
const REACH = 45;
const CARD_W = 720;
const CARD_H = 600;
// scripts/trail-maps/maps.py sizes the art from these two, so change them there as well.
const ROOM = 70;
const MAX_ZOOM = 1.2;
// A map with no line: the stretch of country to frame, and the spot in the middle of it.
const AREA = [{ x: 160, y: 100 }, { x: 560, y: 500 }];
const SPOT = { x: CARD_W / 2, y: CARD_H / 2 };
const CREDIT = { usgs: 'Map data: USGS', nps: 'Trail: NPS · Map: USGS', osm: 'Trail: © OpenStreetMap contributors · Map: USGS' };

/** The route with its profile stretched to the miles the trail is listed at. */
export function withTrailMiles(route: TrailRoute, miles: number): TrailRoute {
  const measured = route.profile[route.profile.length - 1]?.mile;
  if (!measured) return route;
  return { ...route, profile: route.profile.map((p) => ({ ...p, mile: (p.mile / measured) * miles })) };
}

/** Where the 720x600 card sits (and how big it is) inside a box of any shape. */
function place(route: TrailRoute, box: { w: number; h: number }, frame?: { top: number; bottom: number }) {
  if (!frame) return { s: box.w / CARD_W, x: 0, y: 0 };
  const points = route.profile.length ? route.profile : AREA;
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const open = Math.max(box.h - frame.top - frame.bottom, 1);
  const [artX, artY, artW, artH] = route.art;
  // The art is made to cover any phone; a bigger screen zooms in rather than showing a bare edge.
  const fit = Math.min(box.w / (right - left + ROOM), open / (bottom - top + ROOM), MAX_ZOOM);
  const s = Math.max(fit, box.w / artW, (box.h - frame.bottom) / artH);
  // Centre the route in the open area, without sliding the art off the screen's top or sides.
  const within = (value: number, size: number, from: number, length: number) =>
    Math.min(-from * s, Math.max(size - (from + length) * s, value));
  return {
    s,
    x: within(box.w / 2 - ((left + right) / 2) * s, box.w, artX, artW),
    y: within(frame.top + open / 2 - ((top + bottom) / 2) * s, box.h - frame.bottom, artY, artH),
  };
}

export default function TrailMap({ route, mile, onPick, frame }: Props) {
  const [box, setBox] = useState({ w: 0, h: 0 });
  const { profile } = route;
  const start = profile[0];
  const end = profile.find((p) => p.label === 'Turnaround') ?? profile[profile.length - 1];
  const marker = start && profile.reduce((best, p) => (Math.abs(p.mile - mile) < Math.abs(best.mile - mile) ? p : best), start);

  // Full screen waits for the sheet's height, so the map doesn't jump.
  const spot = box.w && (!frame || frame.bottom) ? place(route, box, frame) : null;

  const pick = (e: GestureResponderEvent) => {
    if (!onPick || !spot || !start) return;
    const x = (e.nativeEvent.locationX - spot.x) / spot.s;
    const y = (e.nativeEvent.locationY - spot.y) / spot.s;
    const gap = (p: TrailRoute['profile'][number]) => Math.hypot(p.x - x, p.y - y);
    const closest = Math.min(...profile.map(gap));
    if (closest > REACH) return;
    // Out-and-back trails pass each spot twice, so stay near where the marker already is.
    const near = profile.filter((p) => gap(p) <= closest + 6);
    onPick(near.reduce((best, p) => (Math.abs(p.mile - mile) < Math.abs(best.mile - mile) ? p : best)).mile);
  };

  const [artX, artY, artW, artH] = route.art;

  return (
    <View
      style={frame ? styles.filled : styles.wrap}
      onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
      onStartShouldSetResponder={() => !!onPick}
      onMoveShouldSetResponder={() => !!onPick}
      onResponderGrant={pick}
      onResponderMove={pick}
      accessible accessibilityLabel={start ? `Map of the trail from ${route.trailhead.name}` : `Map of the area around ${route.trailhead.name}`}>
      {/* Touches land on the wrapper, so their position is measured from the map's corner. */}
      <View style={styles.fill} pointerEvents="none">
        {spot ? (
          <>
            <Image
              source={route.map}
              style={[styles.art, { left: spot.x + artX * spot.s, top: spot.y + artY * spot.s, width: artW * spot.s, height: artH * spot.s }]}
              resizeMode="stretch"
            />
            <Svg style={styles.fill} viewBox={`${-spot.x / spot.s} ${-spot.y / spot.s} ${box.w / spot.s} ${box.h / spot.s}`}>
              <Path d={route.rivers} fill="none" stroke={colors.mapRiver} strokeWidth={4} strokeLinejoin="round" />
              <Path d={route.otherTrails} fill="none" stroke={colors.mapTrail} strokeWidth={2} strokeDasharray="5,7" opacity={0.6} />
              {start ? (
                <>
                  <Path d={route.path} fill="none" stroke={colors.mapCasing} strokeWidth={11} strokeLinecap="round" strokeLinejoin="round" />
                  <Path d={route.path} fill="none" stroke={colors.mapRoute} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
                  <Circle cx={start.x} cy={start.y} r={12} fill={colors.primary} stroke={colors.mapCasing} strokeWidth={4} />
                  {route.type === 'loop' ? null : (
                    <Circle cx={end.x} cy={end.y} r={11} fill={colors.tan} stroke={colors.textPrimary} strokeWidth={3} />
                  )}
                  <Circle cx={marker.x} cy={marker.y} r={11} fill={colors.mapPosition} stroke={colors.mapCasing} strokeWidth={5} />
                </>
              ) : (
                <Circle cx={SPOT.x} cy={SPOT.y} r={13} fill={colors.primary} stroke={colors.mapCasing} strokeWidth={5} />
              )}
            </Svg>
          </>
        ) : null}
        <Text style={[styles.credit, frame && { bottom: undefined, top: frame.top - spacing['3xl'] }]}>
          {CREDIT[route.source ?? 'usgs']}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '100%', aspectRatio: 720 / 600, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.surfaceWarm },
  filled: { flex: 1, overflow: 'hidden', backgroundColor: colors.surfaceWarm },
  fill: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  art: { position: 'absolute' },
  credit: { ...typography.caption, position: 'absolute', right: spacing.sm, bottom: spacing.xs, color: colors.textPrimary, fontSize: 9 },
});
