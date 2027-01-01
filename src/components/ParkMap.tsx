import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { cancelAnimation, runOnJS, useAnimatedReaction, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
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
  /** A dot at a place along the trail: longitude, latitude. */
  marker?: [number, number];
}

// Room left around what the view fits, as a share of its size.
const MARGIN = 0.1;
// The closest the map zooms, in flat map units (about 400 m).
const MIN_SPAN = 0.005;
// A square is laid out this big, then scaled into place.
const TILE = 256;
// How long a new square takes to appear over what was there, and the map to glide to a new view.
const FADE = 180;
const GLIDE = 320;

/** The view, in flat map units: the web map's projection in degrees, north up. */
interface View2 {
  x: number;
  y: number;
  h: number;
}

/** Where the drawing sits on screen: screen = drawing * s + (tx, ty). */
interface Camera {
  s: number;
  tx: number;
  ty: number;
}

const flatY = (lat: number) => (-Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) * 180) / Math.PI;

/** The squares covering the view: the ones at its own zoom, and wider ones to show until those arrive. */
function squares(map: ParkTiles, view: View2, w: number, px: number) {
  // At least two and a half picture pixels to a screen point, for sharp phone screens.
  const zoom = Math.min(Math.max(Math.ceil(Math.log2(360 / (px * 200))), map.minZoom), map.maxZoom);
  const sharp = new Set<string>();
  const wider = new Set<string>();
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
      sharp.add(`${z}/${x >> (zoom - z)}/${y >> (zoom - z)}`);
      const under = Math.max(z - 3, map.minZoom);
      const name = `${under}/${x >> (zoom - under)}/${y >> (zoom - under)}`;
      if (map.have.has(name)) wider.add(name);
    }
  }
  const byZoom = (a: string, b: string) => parseInt(a, 10) - parseInt(b, 10);
  return { wider: [...wider].filter((n) => !sharp.has(n)).sort(byZoom), sharp: [...sharp].sort(byZoom) };
}

/** A square's place in flat map units. */
function corner(name: string) {
  const [z, x, y] = name.split('/').map(Number);
  const span = 360 / 2 ** z;
  return { left: x * span - 180, top: y * span - 180, span };
}

/** One square, fading in once its picture has arrived. */
const Tile = React.memo(function Tile({ name, uri, x, y, size, onShown }: { name: string; uri: string; x: number; y: number; size: number; onShown: (name: string) => void }) {
  const opacity = useSharedValue(0);
  const faded = useAnimatedStyle(() => ({ opacity: opacity.value }));
  const source = useMemo(() => ({ uri }), [uri]);
  const show = () => {
    opacity.value = withTiming(1, { duration: FADE }, (finished) => {
      if (finished) runOnJS(onShown)(name);
    });
  };
  return (
    <Animated.View style={[styles.tile, { transform: [{ translateX: x }, { translateY: y }, { scale: size / TILE }] }, faded]}>
      <Image source={source} style={styles.picture} fadeDuration={0} onLoad={show} onError={() => onShown(name)} />
    </Animated.View>
  );
});

export default function ParkMap({ lines, selectedId, fitIds, onSelect, height: fixed, map, labels, zoomable, inset, controlsBottom = 0, small, marker }: Props) {
  const [size, setSize] = useState({ width: 0, height: fixed ?? 0 });
  const { width, height } = size;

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

  // The camera is measured from the first view. Everything is laid out at its on-screen size for the last camera it
  // settled on, and only the movement since then is applied to the whole layer: iOS blurs a magnified layer.
  const [base, setBase] = useState<{ x: number; y: number; px: number } | null>(null);
  const s = useSharedValue(1);
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const fingers = useSharedValue(0);
  // The camera the lines and names were last drawn for, and the one squares are picked for.
  const [drawn, setDrawn] = useState<Camera>({ s: 1, tx: 0, ty: 0 });
  const [seen, setSeen] = useState<Camera>({ s: 1, tx: 0, ty: 0 });
  const byHand = useRef(false);
  const lastKey = useRef(fitKey);

  const settle = (scale: number, x: number, y: number) => {
    setDrawn({ s: scale, tx: x, ty: y });
    setSeen({ s: scale, tx: x, ty: y });
  };
  const look = (scale: number, x: number, y: number) => setSeen({ s: scale, tx: x, ty: y });
  const glide = (to: Camera) => {
    const timing = { duration: GLIDE };
    tx.value = withTiming(to.tx, timing);
    ty.value = withTiming(to.ty, timing);
    s.value = withTiming(to.s, timing, (finished) => {
      if (finished) runOnJS(settle)(to.s, to.tx, to.ty);
    });
  };
  const cameraFor = (v: View2, from: { x: number; y: number; px: number }): Camera => {
    const px = v.h / height;
    return { s: from.px / px, tx: (from.x - v.x) / px, ty: (from.y - v.y) / px };
  };

  useEffect(() => {
    // A new choice of trail or area drops whatever the finger had moved the map to.
    if (lastKey.current !== fitKey) {
      lastKey.current = fitKey;
      byHand.current = false;
    }
    if (!fitted) return;
    if (!base) setBase({ x: fitted.x, y: fitted.y, px: fitted.h / height });
    else if (!byHand.current) glide(cameraFor(fitted, base));
    // Followed by its numbers: callers may hand over new objects on every render.
  }, [fitted?.x, fitted?.y, fitted?.h, fitKey]);

  // Squares are picked again as a pinch or drag goes, not only when the fingers lift.
  useAnimatedReaction(
    () => `${Math.round(Math.log2(s.value) * 2)}|${Math.round(tx.value / 120)}|${Math.round(ty.value / 120)}`,
    (now, before) => {
      if (before !== null && now !== before) runOnJS(look)(s.value, tx.value, ty.value);
    }
  );

  const viewAt = (camera: Camera): View2 => {
    const px = base!.px / camera.s;
    return { x: base!.x - camera.tx * px, y: base!.y - camera.ty * px, h: height * px };
  };
  const ready = !!base && !!fitted && width > 0;
  const view = ready ? viewAt(drawn) : null;
  // One screen point in map units, so strokes keep their weight at every zoom.
  const px = view ? view.h / height : 0;

  // No closer than the squares have detail for: parks with no trails are only drawn from far off.
  let minScale = 1;
  let maxScale = 1;
  if (ready) {
    const closest = Math.max(MIN_SPAN, map ? (height * 360) / (2 ** map.maxZoom * 640) : 0);
    const fit = cameraFor(fitted!, base!).s;
    maxScale = Math.max((base!.px * height) / closest, fit);
    minScale = Math.min((base!.px * height) / Math.max(fitted!.h * 4, closest), fit);
  }

  // Squares reach a little past the screen, so a drag doesn't run onto bare paper.
  let shown: { wider: string[]; stale: string[]; sharp: string[] } = { wider: [], stale: [], sharp: [] };
  const arrived = useRef(new Set<string>());
  const mounted = useRef<string[]>([]);
  const [, setArrivals] = useState(0);
  if (ready && map) {
    const at = viewAt(seen);
    const each = at.h / height;
    const wide = width * each;
    const around = { x: at.x - wide * 0.2, y: at.y - at.h * 0.2, h: at.h * 1.4 };
    const { wider, sharp } = squares(map, around, wide * 1.4, each);
    // What was on screen stays under the new squares until every one of them has appeared.
    const waiting = [...wider, ...sharp].some((n) => !arrived.current.has(n));
    const stale = waiting
      ? mounted.current.filter((n) => {
          if (wider.includes(n) || sharp.includes(n) || !arrived.current.has(n) || !map.have.has(n)) return false;
          const c = corner(n);
          return c.left < at.x + wide && c.left + c.span > at.x && c.top < at.y + at.h && c.top + c.span > at.y;
        })
      : [];
    shown = { wider, stale: stale.slice(-48), sharp };
  }
  mounted.current = [...shown.wider, ...shown.stale, ...shown.sharp];
  arrived.current = new Set(mounted.current.filter((n) => arrived.current.has(n)));
  const onShown = useRef((name: string) => {
    if (arrived.current.has(name)) return;
    arrived.current.add(name);
    setArrivals((n) => n + 1);
  }).current;

  const camera = useAnimatedStyle(() => {
    const since = s.value / drawn.s;
    return { transform: [{ translateX: tx.value - drawn.tx * since }, { translateY: ty.value - drawn.ty * since }, { scale: since }] };
  }, [drawn]);

  const zoomBy = (factor: number) => {
    if (!ready) return;
    byHand.current = true;
    const scale = Math.min(Math.max(s.value * factor, minScale), maxScale);
    const by = scale / s.value;
    glide({ s: scale, tx: width / 2 - (width / 2 - tx.value) * by, ty: height / 2 - (height / 2 - ty.value) * by });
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
    if (!ready) return;
    const now = viewAt({ s: s.value, tx: tx.value, ty: ty.value });
    const each = now.h / height;
    const label = names.find((l) => Math.abs(l.at[0] - x) < 70 && Math.abs(l.at[1] - y) < 20);
    if (label) return label.onPress();
    if (!onSelect) return;
    const at = [now.x + x * each, now.y + y * each];
    let best: string | undefined;
    let reach = 18 * each;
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
  const touched = () => {
    byHand.current = true;
  };
  const start = () => {
    'worklet';
    cancelAnimation(s);
    cancelAnimation(tx);
    cancelAnimation(ty);
    fingers.value += 1;
    runOnJS(touched)();
  };
  // Both gestures end separately; the lines are redrawn once, after the last.
  const end = () => {
    'worklet';
    fingers.value -= 1;
    if (fingers.value === 0) runOnJS(settle)(s.value, tx.value, ty.value);
  };
  const pan = Gesture.Pan()
    .minDistance(6)
    .onStart(start)
    .onChange((e) => {
      tx.value += e.changeX;
      ty.value += e.changeY;
    })
    .onEnd(end);
  const pinch = Gesture.Pinch()
    .onStart(start)
    .onChange((e) => {
      // Zooms about the fingers.
      const next = Math.min(Math.max(s.value * e.scaleChange, minScale), maxScale);
      const by = next / s.value;
      tx.value = e.focalX - (e.focalX - tx.value) * by;
      ty.value = e.focalY - (e.focalY - ty.value) * by;
      s.value = next;
    })
    .onEnd(end);
  const gesture = zoomable ? Gesture.Race(Gesture.Simultaneous(pan, pinch), tap) : tap;

  const d = (points: (readonly [number, number])[][]) =>
    points.map((piece) => `M${piece.map(([x, y]) => toScreen(x, y).map((v) => v.toFixed(1)).join(' ')).join('L')}`).join('');
  const selected = flat.find((t) => t.id === selectedId);
  const background = map?.background ?? colors.surfaceWarm;

  // The lines reach past the screen too, on maps that can be dragged.
  const mx = zoomable ? width * 0.3 : 0;
  const my = zoomable ? height * 0.3 : 0;
  const drawing = useMemo(
    () =>
      view && (
      <Svg width={width + mx * 2} height={height + my * 2} viewBox={`${-mx} ${-my} ${width + mx * 2} ${height + my * 2}`} style={{ position: 'absolute', left: -mx, top: -my }}>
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
      ),
    [view?.x, view?.y, view?.h, flat, selectedId, width, height, mx, my, small]
  );
  const tile = (name: string) => {
    const c = corner(name);
    const each = base!.px;
    return (
      <Tile
        key={name}
        name={name}
        uri={tileUri(map!, name)}
        x={((c.left - base!.x) / each) * drawn.s + drawn.tx}
        y={((c.top - base!.y) / each) * drawn.s + drawn.ty}
        // A hair larger than its slot, so no seam shows between neighbours.
        size={(c.span / each) * drawn.s + 0.5}
        onShown={onShown}
      />
    );
  };

  return (
    <View
      style={[styles.wrap, fixed ? { height: fixed } : styles.fill, { backgroundColor: background }]}
      onLayout={(e) => setSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
    >
      <GestureDetector gesture={gesture}>
        <View style={styles.fill} collapsable={false}>
          <Animated.View style={[styles.layer, camera]} pointerEvents="none">
            {ready && map && [...shown.wider, ...shown.stale, ...shown.sharp].map(tile)}
            {view && (
              <View style={[styles.layer, { width, height }]}>
                {drawing}
                {marker && <View style={[styles.marker, { left: toScreen(marker[0], flatY(marker[1]))[0] - 9, top: toScreen(marker[0], flatY(marker[1]))[1] - 9 }]} />}
                {names.map((l) => (
                  <View key={l.text} pointerEvents="none" style={[styles.labelSpot, { left: l.at[0] - 80, top: l.at[1] - 14 }]}>
                    <Text style={styles.label}>{l.text}</Text>
                  </View>
                ))}
              </View>
            )}
          </Animated.View>
        </View>
      </GestureDetector>
      {zoomable && (
        <View style={[styles.zoom, { bottom: spacing.lg + controlsBottom }]}>
          <TouchableOpacity style={styles.zoomButton} onPress={() => zoomBy(1.8)} accessibilityRole="button" accessibilityLabel="Zoom in">
            <Text style={styles.zoomText}>+</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.zoomButton, styles.zoomRule]} onPress={() => zoomBy(1 / 1.8)} accessibilityRole="button" accessibilityLabel="Zoom out">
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
  marker: { position: 'absolute', width: 18, height: 18, borderRadius: 9, backgroundColor: colors.orange, borderWidth: 3, borderColor: colors.mapCasing },
  layer: { position: 'absolute', left: 0, top: 0, transformOrigin: 'top left' },
  tile: { position: 'absolute', left: 0, top: 0, width: TILE, height: TILE, transformOrigin: 'top left' },
  picture: { width: TILE, height: TILE },
  labelSpot: { position: 'absolute', width: 160, alignItems: 'center' },
  label: { ...typography.labelSemiBold, color: colors.textPrimary, backgroundColor: colors.surface, borderRadius: radius.full, paddingHorizontal: spacing.md, paddingVertical: 4, overflow: 'hidden' },
  zoom: { position: 'absolute', right: spacing.md, backgroundColor: colors.surface, borderRadius: radius.full, ...shadows.md },
  zoomButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  zoomRule: { borderTopWidth: 1, borderTopColor: colors.divider },
  zoomText: { ...typography.h4, color: colors.textPrimary },
});
