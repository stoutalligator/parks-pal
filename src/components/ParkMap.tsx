import React, { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import { colors, radius, shadows, spacing, typography } from '@/theme';
import { ParkTiles, tileUri } from '@/data/parkMaps';
import { TrailLine } from '@/types';

interface Props {
  lines: Record<string, TrailLine>;
  /** Drawn solid and zoomed to. */
  selectedId?: string;
  /** What the view fits when nothing is selected; all lines if left out. */
  fitIds?: string[];
  onSelect?: (id: string) => void;
  /** Left out, the map fills its parent. */
  height?: number;
  /** The park's map squares, drawn under the lines. */
  map?: ParkTiles;
  /** Names on the map that can be tapped, each sitting just above its point. */
  labels?: { text: string; lon: number; lat: number; onPress: () => void }[];
  /** Drag and pinch to look around, with +/- buttons. */
  zoomable?: boolean;
  /** Screen points at each edge that something else covers; the fit keeps clear of them. */
  inset?: { top?: number; bottom?: number };
  /** Extra room for the zoom buttons above the bottom edge. */
  controlsBottom?: number;
  /** A thumbnail: thinner route and start dot. */
  small?: boolean;
}

// Room left around what the view fits, as a share of its size.
const MARGIN = 0.1;
// The closest the map zooms, in flat map units (about 400 m).
const MIN_SPAN = 0.005;
// A square is laid out this big, then scaled into place.
const TILE = 256;

/** The view, in flat map units: the web map's projection in degrees, north up. */
interface View2 {
  x: number;
  y: number;
  h: number;
}

const flatY = (lat: number) => (-Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) * 180) / Math.PI;

/** The squares covering the view, coarsest first, so finer ones load on top of something. */
function squares(map: ParkTiles, view: View2, w: number, px: number) {
  // About one picture pixel to every one and a half screen points or finer.
  const zoom = Math.min(Math.max(Math.ceil(Math.log2(360 / (px * 320))), map.minZoom), map.maxZoom);
  const found = new Set<string>();
  const range = (z: number, from: number, length: number) => {
    const span = 360 / 2 ** z;
    return [Math.floor((from + 180) / span), Math.floor((from + length + 180) / span)];
  };
  const [left, right] = range(zoom, view.x, w);
  const [top, bottom] = range(zoom, view.y, view.h);
  for (let x = left; x <= right; x++) {
    for (let y = top; y <= bottom; y++) {
      // This level's square, or the nearest wider one that was drawn; and one wider still to show while it loads.
      let z = zoom;
      while (z >= map.minZoom && !map.have.has(`${z}/${x >> (zoom - z)}/${y >> (zoom - z)}`)) z--;
      if (z < map.minZoom) continue;
      found.add(`${z}/${x >> (zoom - z)}/${y >> (zoom - z)}`);
      const under = Math.max(z - 3, map.minZoom);
      const name = `${under}/${x >> (zoom - under)}/${y >> (zoom - under)}`;
      if (map.have.has(name)) found.add(name);
    }
  }
  return [...found]
    .map((name) => {
      const [z, x, y] = name.split('/').map(Number);
      const span = 360 / 2 ** z;
      return { name, z, left: (x * span - 180 - view.x) / px, top: (y * span - 180 - view.y) / px, size: span / px };
    })
    .sort((a, b) => a.z - b.z);
}

export default function ParkMap({ lines, selectedId, fitIds, onSelect, height: fixed, map, labels, zoomable, inset, controlsBottom = 0, small }: Props) {
  const [size, setSize] = useState({ width: 0, height: fixed ?? 0 });
  const { width, height } = size;
  const [moved, setMoved] = useState<View2 | null>(null);

  const flat = useMemo(
    () =>
      Object.entries(lines).map(([id, pieces]) => {
        const points = pieces.map((piece) => piece.map(([lon, lat]) => [lon, flatY(lat)] as const));
        return { id, points, start: points[0]?.[0] };
      }),
    [lines]
  );

  const top = inset?.top ?? 0;
  const bottom = inset?.bottom ?? 0;
  const fitKey = `${selectedId ?? ''}|${fitIds?.join() ?? ''}`;
  // A new choice of trail or area drops whatever the finger had moved the map to.
  useEffect(() => setMoved(null), [fitKey]);

  const fitted = useMemo((): View2 | null => {
    if (!width || !height) return null;
    const ids = selectedId ? [selectedId] : fitIds;
    const all = flat.filter((t) => !ids || ids.includes(t.id)).flatMap((t) => t.points.flat());
    let [left, right, up, down] = [Infinity, -Infinity, Infinity, -Infinity];
    for (const [x, y] of all) {
      left = Math.min(left, x);
      right = Math.max(right, x);
      up = Math.min(up, y);
      down = Math.max(down, y);
    }
    if (!all.length) {
      if (!map?.box) return null;
      const [west, south, east, north] = map.box;
      [left, right, up, down] = [west, east, flatY(north), flatY(south)];
    }
    const clear = Math.max(height - top - bottom, height / 2);
    const px = Math.max((down - up) / clear, (right - left) / width, MIN_SPAN / height) * (1 + MARGIN * 2);
    return { x: (left + right) / 2 - (width * px) / 2, y: (up + down) / 2 - (top + clear / 2) * px, h: height * px };
  }, [flat, selectedId, fitIds, map, width, height, top, bottom]);

  const view = moved ?? fitted;
  // One screen point in map units, so strokes keep their weight at every zoom.
  const px = view ? view.h / height : 0;
  const w = width * px;

  // While fingers are down the drawn map is just slid and scaled; it is redrawn when they lift.
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const scale = useSharedValue(1);
  const fingers = useSharedValue(0);
  useLayoutEffect(() => {
    tx.value = 0;
    ty.value = 0;
    scale.value = 1;
  }, [view, tx, ty, scale]);
  const dragged = useAnimatedStyle(() => ({ transform: [{ translateX: tx.value }, { translateY: ty.value }, { scale: scale.value }] }));

  const move = (dx: number, dy: number, factor: number) => {
    if (!view || !fitted) return;
    // No closer than the squares have detail for: parks with no trails are only drawn from far off.
    const closest = Math.max(MIN_SPAN, map ? (height * 360) / (2 ** map.maxZoom * 1024) : 0);
    const h = Math.min(Math.max(view.h / factor, closest), Math.max(fitted.h * 4, closest));
    const zoom = h / height;
    const centerX = view.x + w / 2 - dx * px;
    const centerY = view.y + view.h / 2 - dy * px;
    if (dx === 0 && dy === 0 && h === view.h) {
      tx.value = 0;
      ty.value = 0;
      scale.value = 1;
      return;
    }
    setMoved({ x: centerX - (width * zoom) / 2, y: centerY - h / 2, h });
  };

  const toScreen = (x: number, y: number) => [(x - view!.x) / px, (y - view!.y) / px] as const;
  const names: { text: string; onPress: () => void; at: [number, number] }[] = [];
  if (view && labels) {
    // Kept on screen and off each other: a name that would cover an earlier one drops below it.
    for (const l of [...labels].sort((a, b) => b.lat - a.lat)) {
      const [x, y] = toScreen(l.lon, flatY(l.lat));
      const at: [number, number] = [Math.min(Math.max(x, 84), width - 84), Math.max(y - 18, top + 14)];
      while (names.some((n) => Math.abs(n.at[0] - at[0]) < 156 && Math.abs(n.at[1] - at[1]) < 30)) at[1] += 30;
      names.push({ text: l.text, onPress: l.onPress, at });
    }
  }

  // The nearest line within a finger's reach of a tap.
  const tapped = (x: number, y: number) => {
    if (!view) return;
    const label = names.find((l) => Math.abs(l.at[0] - x) < 70 && Math.abs(l.at[1] - y) < 20);
    if (label) return label.onPress();
    if (!onSelect) return;
    const at = [view.x + x * px, view.y + y * px];
    let best: string | undefined;
    let reach = 18 * px;
    for (const t of flat) {
      for (const piece of t.points) {
        for (let i = 1; i < piece.length; i++) {
          const [ax, ay] = piece[i - 1];
          const [bx, by] = piece[i];
          const along = Math.min(Math.max(((at[0] - ax) * (bx - ax) + (at[1] - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 || 1), 0), 1);
          const off = Math.hypot(at[0] - ax - along * (bx - ax), at[1] - ay - along * (by - ay));
          if (off < reach) {
            reach = off;
            best = t.id;
          }
        }
      }
    }
    if (best) onSelect(best);
  };

  const tap = Gesture.Tap().runOnJS(true).onEnd((e) => tapped(e.x, e.y));
  const settle = () => {
    // Both gestures end separately; the map is redrawn once, after the last.
    if (fingers.value === 0) move(tx.value, ty.value, scale.value);
  };
  const pan = Gesture.Pan()
    .minDistance(6)
    .onStart(() => {
      fingers.value += 1;
    })
    .onChange((e) => {
      tx.value += e.changeX;
      ty.value += e.changeY;
    })
    .onEnd(() => {
      fingers.value -= 1;
      runOnJS(settle)();
    });
  const pinch = Gesture.Pinch()
    .onStart(() => {
      fingers.value += 1;
    })
    .onChange((e) => {
      // Zooms about the fingers, not the middle of the map.
      const next = Math.min(Math.max(scale.value * e.scaleChange, 0.3), 8);
      const by = next / scale.value;
      tx.value = e.focalX - width / 2 - (e.focalX - width / 2 - tx.value) * by;
      ty.value = e.focalY - height / 2 - (e.focalY - height / 2 - ty.value) * by;
      scale.value = next;
    })
    .onEnd(() => {
      fingers.value -= 1;
      runOnJS(settle)();
    });
  const gesture = zoomable ? Gesture.Race(Gesture.Simultaneous(pan, pinch), tap) : tap;

  const d = (points: (readonly [number, number])[][]) =>
    points.map((piece) => `M${piece.map(([x, y]) => toScreen(x, y).map((v) => v.toFixed(1)).join(' ')).join('L')}`).join('');
  const selected = flat.find((t) => t.id === selectedId);
  const background = map?.background ?? colors.surfaceWarm;

  return (
    <View
      style={[styles.wrap, fixed ? { height: fixed } : styles.fill, { backgroundColor: background }]}
      onLayout={(e) => setSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
    >
      <GestureDetector gesture={gesture}>
        <Animated.View style={[styles.fill, dragged]} collapsable={false}>
          {view &&
            width > 0 &&
            map &&
            squares(map, view, w, px).map((tile) => (
              <Image
                key={tile.name}
                source={{ uri: tileUri(map, tile.name) }}
                // A hair larger than its slot, so no seam shows between neighbours.
                style={[styles.tile, { left: tile.left, top: tile.top, transform: [{ scale: (tile.size + 0.5) / TILE }] }]}
                fadeDuration={0}
              />
            ))}
          {view && width > 0 && (
            <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
              {flat.map((t) =>
                t.id === selectedId ? null : (
                  <React.Fragment key={t.id}>
                    <Path d={d(t.points)} fill="none" stroke={colors.mapCasing} strokeOpacity={0.85} strokeWidth={3.8} strokeLinejoin="round" />
                    <Path d={d(t.points)} fill="none" stroke={colors.mapTrail} strokeWidth={1.8} strokeDasharray="5,3" strokeLinejoin="round" />
                  </React.Fragment>
                )
              )}
              {selected && selected.start && (
                <>
                  <Path d={d(selected.points)} fill="none" stroke={colors.mapCasing} strokeWidth={small ? 5 : 8} strokeLinecap="round" strokeLinejoin="round" />
                  <Path d={d(selected.points)} fill="none" stroke={colors.mapRoute} strokeWidth={small ? 2.6 : 4.5} strokeLinecap="round" strokeLinejoin="round" />
                  <Circle cx={toScreen(...selected.start)[0]} cy={toScreen(...selected.start)[1]} r={small ? 4 : 6.5} fill={colors.primary} stroke={colors.mapCasing} strokeWidth={small ? 1.5 : 2.5} />
                </>
              )}
            </Svg>
          )}
          {names.map((l) => (
            <View key={l.text} pointerEvents="none" style={[styles.labelSpot, { left: l.at[0] - 80, top: l.at[1] - 14 }]}>
              <Text style={styles.label}>{l.text}</Text>
            </View>
          ))}
        </Animated.View>
      </GestureDetector>
      {zoomable && (
        <View style={[styles.zoom, { bottom: spacing.lg + controlsBottom }]}>
          <TouchableOpacity style={styles.zoomButton} onPress={() => move(0, 0, 1.6)} accessibilityRole="button" accessibilityLabel="Zoom in">
            <Text style={styles.zoomText}>+</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.zoomButton, styles.zoomRule]} onPress={() => move(0, 0, 1 / 1.6)} accessibilityRole="button" accessibilityLabel="Zoom out">
            <Text style={styles.zoomText}>−</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '100%', overflow: 'hidden' },
  fill: { flex: 1 },
  tile: { position: 'absolute', width: TILE, height: TILE, transformOrigin: 'top left' },
  labelSpot: { position: 'absolute', width: 160, alignItems: 'center' },
  label: { ...typography.labelSemiBold, color: colors.textPrimary, backgroundColor: colors.surface, borderRadius: radius.full, paddingHorizontal: spacing.md, paddingVertical: 4, overflow: 'hidden' },
  zoom: { position: 'absolute', right: spacing.md, backgroundColor: colors.surface, borderRadius: radius.full, ...shadows.md },
  zoomButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  zoomRule: { borderTopWidth: 1, borderTopColor: colors.divider },
  zoomText: { ...typography.h4, color: colors.textPrimary },
});
