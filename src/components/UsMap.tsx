import React, { useCallback, useMemo, useState } from 'react';
import { View, Text, Image, StyleSheet, LayoutChangeEvent, PixelRatio } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming, cancelAnimation, useAnimatedReaction, interpolate, SharedValue } from 'react-native-reanimated';
import { colors, fontFamilies, shadows } from '@/theme';
import { activeTheme } from '@/theme/themeStore';
import { Park } from '@/types';
import { MAP_WIDTH, MAP_HEIGHT, MARGIN_X, MARGIN_Y, projectPark, spreadPins, placeNames, nameOffset, BADGE, NAME_SPOTS, NameBox, Placement } from '@/utils/mapProjection';
import { getParkImage } from '@/data/parkImages';
import { MAP_SECRETS, MapSecretId } from '@/data/mapSecrets';
import { tapHaptic } from '@/utils/haptics';
import { FilterIcon, HomeFilter } from '@/components/home/HomeFilters';
import { DAY_TILES, NIGHT_TILES, TILE_COLS, TILE_ROWS, TILE_PX } from '@/data/mapTiles';

/** Every park's pin is this size; visited, planned and hearted ones also get a badge. */
const PIN = 21;
/** How much pins grow with the map: 0 not at all, 1 as much as the map itself. */
const PIN_GROWTH = 0.55;
/** Zoom levels the pins are laid out for; between two they slide from one to the next. */
const LEVELS = [1, 1.4, 2, 3];
/** Extra room left around each pin at each of those levels, so names fit between them up close. */
const ELBOW = [0.3, 0.3, 1.5, 4];
/** More room still, at the last two levels, for parks so hemmed in that their names had none. */
const CRAMPED: Record<string, number> = { canyonlands: 8, 'death-valley': 4, pinnacles: 6, yosemite: 7, arches: 2 };
const MAX_ZOOM = 3;
/**
 * iOS draws text, borders and pictures at the size they're laid out, so stretching them blurs them.
 * Everything on the map is laid out at this many times its resting size and only ever scaled down.
 */
const SHARP = MAX_ZOOM;
/**
 * Park names stay one size on screen. Where they go is worked out per step, each used from that zoom
 * up to the next: the first is where names appear, and from the last one on every park has one.
 */
const NAME_STEPS = [1.7, 2, 2.15, 2.3, 2.45, 2.6, 2.75, 2.9, 2.98];
const NAME_FONT = 10.5;
/** One line of a name tag; the tag adds a point above and below. */
const NAME_LINE = 13;
/** Names are laid out this many times their size and scaled down, so they stay sharp. */
const NAME_SHARP = 1.5;
/** Names too long for the map. */
const SHORT_NAMES: Record<string, string> = {
  'great-smoky': 'Great Smoky',
  'black-canyon': 'Black Canyon',
  'national-park-samoa': 'American Samoa',
  'guadalupe-mountains': 'Guadalupe Mtns',
  'gates-arctic': 'Gates of Arctic',
  'theodore-roosevelt': 'T. Roosevelt',
  'wrangell-st-elias': 'Wrangell',
  'hawaii-volcanoes': 'Volcanoes',
};
/** Past this the single picture starts to soften, so the detailed tiles go over it. */
const TILE_ZOOM = 1.15;
const WORLD_WIDTH = MAP_WIDTH + 2 * MARGIN_X;
const WORLD_HEIGHT = MAP_HEIGHT + 2 * MARGIN_Y;
/** How much of the bottom of the screen Home's trip and event cards cover. */
const CARDS_HEIGHT = 222;
const SPRING = { damping: 16, stiffness: 160, mass: 0.7 };
const SECRETS = MAP_SECRETS.map(({ x, y }) => ({ x, y }));

/** Where the map may rest along one axis; content smaller than the view is centered. */
function limits(zoom: number, view: number, size: number): [number, number] {
  'worklet';
  const content = size * zoom;
  if (content < view) return [(view - content) / 2, (view - content) / 2];
  return [view - content, 0];
}

/** Rubber band: the further past an edge, the less the map follows, never past `max`. */
function resist(value: number, [low, high]: [number, number], max: number) {
  'worklet';
  const give = (over: number) => (1 - 1 / ((over * 1.1) / max + 1)) * max;
  if (value < low) return low - give(low - value);
  if (value > high) return high + give(value - high);
  return value;
}

function clamp(v: number, low: number, high: number) {
  'worklet';
  return Math.min(high, Math.max(low, v));
}

const BADGE_COLORS = { Visited: 'visited', Bucket: 'bucketList', Planned: 'planned' } as const;
/** A badge's size at rest, rim included. */
const BADGE_SIZE = PIN * BADGE.radius;

/** The badge a park wears, named for the filter that shows the same symbol. */
function statusOf(park: Park): Exclude<HomeFilter, 'All'> | undefined {
  if (park.status === 'visited') return 'Visited';
  if (park.status === 'planned') return 'Planned';
  return park.isFavorite ? 'Bucket' : undefined;
}

/** A generous estimate of a name tag's size, so placing it needs no measuring. */
function nameBox(name: string): NameBox {
  const lines = name.split('\n').map((line) => {
    let ems = 0;
    for (const c of line) ems += " .'ʻijlI-".includes(c) ? 0.28 : 'frt'.includes(c) ? 0.37 : 'mwMW'.includes(c) ? 0.8 : c === c.toUpperCase() ? 0.6 : 0.5;
    return Math.ceil(ems * NAME_FONT) + 13;
  });
  return { width: Math.max(...lines), height: NAME_LINE * lines.length + 2 };
}

/** The ways a park's name can be set: on one line and, if it has two words or more, on two. */
function nameShapes(park: Park): string[] {
  const name = SHORT_NAMES[park.id] ?? park.name;
  const words = name.split(' ');
  if (words.length < 2) return [name];
  // Break where the two lines come out closest in length.
  const breaks = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')]);
  breaks.sort((a, b) => Math.max(a[0].length, a[1].length) - Math.max(b[0].length, b[1].length));
  return [name, breaks[0].join('\n')];
}

interface Props {
  parks: Park[];
  /** When a filter is on, the ids it matches; the other parks fade back. */
  highlight?: Set<string>;
  onPressPark: (parkId: string) => void;
  /** True while the map is being dragged, so Home can get its cards out of the way. */
  onMovingChange: (moving: boolean) => void;
  /** Secrets that came into view during a drag. */
  onSecretsSeen: (ids: MapSecretId[]) => void;
  /** Pushes the map down below the status bar. */
  topInset: number;
}

/** One park's marker. It slides toward its true spot, and grows slowly, as the map is zoomed in. */
function Pin({ zoom, xs, ys, base, offsetY, size, label, faded, onPress, children }: {
  zoom: SharedValue<number>;
  xs: number[];
  ys: number[];
  base: number;
  offsetY: number;
  size: number;
  /** Left out, along with `onPress`, by layers that only decorate a pin. */
  label?: string;
  faded: boolean;
  onPress?: () => void;
  children: React.ReactNode;
}) {
  const style = useAnimatedStyle(() => {
    const z = Math.min(MAX_ZOOM, Math.max(1, zoom.value));
    return {
      transform: [
        { translateX: (interpolate(z, LEVELS, xs) * base - size / 2) * SHARP },
        { translateY: (interpolate(z, LEVELS, ys) * base + offsetY - size / 2) * SHARP },
        { scale: Math.pow(zoom.value, PIN_GROWTH - 1) },
      ],
    };
  });
  return (
    <Animated.View
      pointerEvents={onPress ? 'auto' : 'none'}
      accessible={!!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={label}
      onAccessibilityTap={onPress}
      style={[{ position: 'absolute', left: 0, top: 0, width: size * SHARP, height: size * SHARP }, style, faded && styles.faded]}
    >
      {children}
    </Animated.View>
  );
}

/** A park's name, beside its pin. It follows the pin but keeps one size on screen. */
function NameTag({ zoom, xs, ys, base, offsetY, spot, box, name, badged }: {
  zoom: SharedValue<number>;
  xs: number[];
  ys: number[];
  base: number;
  offsetY: number;
  spot: number;
  box: NameBox;
  name: string;
  badged: boolean;
}) {
  const width = box.width * NAME_SHARP;
  const height = box.height * NAME_SHARP;
  const style = useAnimatedStyle(() => {
    const z = Math.min(MAX_ZOOM, Math.max(1, zoom.value));
    const offset = nameOffset(spot, (PIN / 2) * Math.pow(zoom.value, PIN_GROWTH), box, badged);
    // Screen points to points in the world, which is itself scaled by zoom / SHARP.
    const unit = SHARP / zoom.value;
    return {
      transform: [
        { translateX: interpolate(z, LEVELS, xs) * base * SHARP + offset.x * unit - width / 2 },
        { translateY: (interpolate(z, LEVELS, ys) * base + offsetY) * SHARP + offset.y * unit - height / 2 },
        { scale: unit / NAME_SHARP },
      ],
    };
  });
  // The tag hugs the side of its box that faces the pin, however wide the name really is.
  const [dx] = NAME_SPOTS[spot];
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.nameWrap, { width, height, alignItems: dx > 0 ? 'flex-start' : dx < 0 ? 'flex-end' : 'center' }, style]}
    >
      <View style={styles.nameTag}>
        <Text style={styles.name} allowFontScaling={false}>{name}</Text>
      </View>
    </Animated.View>
  );
}

export default function UsMap({ parks, highlight, onPressPark, onMovingChange, onSecretsSeen, topInset }: Props) {
  const [view, setView] = useState({ width: 0, height: 0 });
  // Which of NAME_STEPS the map has reached; -1 while there are no names.
  const [nameStep, setNameStep] = useState(-1);
  const [zoomed, setZoomed] = useState(false);
  // The block of detail tiles on screen, as "firstColumn,lastColumn,firstRow,lastRow".
  const [tileBlock, setTileBlock] = useState('');
  const night = activeTheme().dark;

  // Screen points per map unit at rest.
  const base = view.width / MAP_WIDTH;
  const offsetY = Math.max(0, topInset - 28);
  const width = view.width;
  const height = view.height;
  const contentHeight = MAP_HEIGHT * base + offsetY;

  const zoom = useSharedValue(1);
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  // The finger's position before rubber-banding, and pinch bookkeeping.
  const rawX = useSharedValue(0);
  const rawY = useSharedValue(0);
  const startZoom = useSharedValue(1);
  const seen = useSharedValue(0);

  const pins = useMemo(() => {
    const raw = parks.map((park) => {
      const marked = !!statusOf(park);
      return { park, marked, ...projectPark(park.lat, park.lng, park.state) };
    });
    const unit = base || 1;
    // A pin's size on the map shrinks as it zooms, so there is room to sit nearer the true spot.
    // Zoomed out, no pin may hide under the cards along the bottom.
    const clear = height ? Math.min(MAP_HEIGHT - 1, Math.max(470, (height - CARDS_HEIGHT - offsetY) / unit)) : MAP_HEIGHT - 1;
    const layouts = LEVELS.map((z, level) =>
      spreadPins(
        raw.map((p) => ({ x: p.x, y: p.y, r: (PIN / 2 + ELBOW[level] + (CRAMPED[p.park.id] ?? 0) * [0, 0, 0.5, 1][level]) / unit / Math.pow(z, 1 - PIN_GROWTH) })),
        { minX: 1, maxX: MAP_WIDTH - 1, minY: 1, maxY: z === 1 ? clear : MAP_HEIGHT - 1 }
      )
    );
    // Marked parks are drawn last so they sit on top.
    return raw
      .map((p, i) => ({ ...p, xs: layouts.map((l) => l[i].x), ys: layouts.map((l) => l[i].y) }))
      .sort((a, b) => Number(a.marked) - Number(b.marked));
  }, [parks, base, height, offsetY]);

  // Where each park's name goes, and on one line or two, worked out a step at a time as the map gets there.
  const namesAt = useMemo(() => {
    // Marked parks come last in `pins`, so they get first pick.
    const order = [...pins].reverse();
    const steps = new Map<number, Map<number, Placement>>();
    return (step: number) => {
      if (step < 0 || !base) return undefined;
      let found = steps.get(step);
      if (!found) {
        const z = NAME_STEPS[step];
        found = placeNames(
          order.map((pin) => ({
            x: interpolate(z, LEVELS, pin.xs) * base * z,
            y: (interpolate(z, LEVELS, pin.ys) * base + offsetY) * z,
            shapes: highlight && !highlight.has(pin.park.id) ? [] : nameShapes(pin.park).map(nameBox),
            badged: pin.marked,
          })),
          (PIN / 2) * Math.pow(z, PIN_GROWTH),
          { width: MAP_WIDTH * base * z, height: contentHeight * z },
          // A name tends to stay on the side it had a step away. The last step starts fresh, so
          // that it names every park however the map got there.
          step === NAME_STEPS.length - 1 ? undefined : steps.get(step - 1) ?? steps.get(step + 1)
        );
        steps.set(step, found);
      }
      return new Map([...found].map(([i, placement]) => [order[i].park.id, placement]));
    };
  }, [pins, base, offsetY, contentHeight, highlight]);
  const names = useMemo(() => namesAt(nameStep), [namesAt, nameStep]);

  const onLayout = (e: LayoutChangeEvent) => {
    const { width: w, height: h } = e.nativeEvent.layout;
    setView({ width: w, height: h });
  };

  const reportSeen = useCallback(
    (mask: number) => {
      onSecretsSeen(MAP_SECRETS.filter((_, i) => mask & (1 << i)).map((s) => s.id));
    },
    [onSecretsSeen]
  );

  const tapAt = useCallback(
    (x: number, y: number, z: number) => {
      // x/y arrive in map units. The reach shrinks as the map is zoomed in.
      const reach = 18 / Math.pow(z, 1 - PIN_GROWTH) / Math.max(1, base);
      const level = Math.min(MAX_ZOOM, Math.max(1, z));
      let best: { id: string; d: number } | undefined;
      for (const pin of pins) {
        if (highlight && !highlight.has(pin.park.id)) continue;
        const d = Math.hypot(interpolate(level, LEVELS, pin.xs) - x, interpolate(level, LEVELS, pin.ys) - y);
        if (d <= reach && (!best || d < best.d)) best = { id: pin.park.id, d };
      }
      if (best) {
        tapHaptic();
        onPressPark(best.id);
      }
    },
    [pins, highlight, base, onPressPark]
  );

  const settle = (vx: number, vy: number) => {
    'worklet';
    const z = clamp(zoom.value, 1, MAX_ZOOM);
    // Zooming back into range keeps the middle of the screen where it is.
    const s = z / zoom.value;
    const x = width / 2 - (width / 2 - tx.value) * s;
    const y = height / 2 - (height / 2 - ty.value) * s;
    const [lx, hx] = limits(z, width, MAP_WIDTH * base);
    const [ly, hy] = limits(z, height, contentHeight);
    const inside = x >= lx && x <= hx && y >= ly && y <= hy;
    zoom.value = withSpring(z, SPRING);
    tx.value = withSpring(clamp(x + (inside ? vx * 0.12 : 0), lx, hx), SPRING);
    ty.value = withSpring(clamp(y + (inside ? vy * 0.12 : 0), ly, hy), SPRING);
  };

  const look = () => {
    'worklet';
    for (let i = 0; i < SECRETS.length; i++) {
      const x = SECRETS[i].x * base * zoom.value + tx.value;
      const y = (SECRETS[i].y * base + offsetY) * zoom.value + ty.value;
      // Counted only once it's clear of the edges and the status bar.
      if (x > 14 && x < width - 14 && y > topInset + 24 && y < height - 8) seen.value |= 1 << i;
    }
  };

  const hold = () => {
    'worklet';
    cancelAnimation(zoom);
    cancelAnimation(tx);
    cancelAnimation(ty);
    rawX.value = tx.value;
    rawY.value = ty.value;
  };

  const move = () => {
    'worklet';
    tx.value = resist(rawX.value, limits(zoom.value, width, MAP_WIDTH * base), MARGIN_X * base);
    ty.value = resist(rawY.value, limits(zoom.value, height, contentHeight), MARGIN_Y * base);
    look();
  };

  const finish = () => {
    'worklet';
    runOnJS(onMovingChange)(false);
    if (seen.value) runOnJS(reportSeen)(seen.value);
    seen.value = 0;
  };

  const pan = Gesture.Pan()
    .minDistance(6)
    .averageTouches(true)
    .onStart(() => {
      hold();
      runOnJS(onMovingChange)(true);
    })
    .onChange((e) => {
      rawX.value += e.changeX;
      rawY.value += e.changeY;
      move();
    })
    .onEnd((e) => {
      settle(e.velocityX, e.velocityY);
    })
    .onFinalize((_, success) => {
      if (success) finish();
    });

  const pinch = Gesture.Pinch()
    .onStart(() => {
      hold();
      startZoom.value = zoom.value;
      runOnJS(onMovingChange)(true);
    })
    .onUpdate((e) => {
      const wanted = startZoom.value * e.scale;
      const next = wanted < 1 ? 1 - (1 - wanted) * 0.4 : wanted > MAX_ZOOM ? MAX_ZOOM + (wanted - MAX_ZOOM) * 0.25 : wanted;
      // Keep the spot between the fingers under the fingers.
      const s = next / zoom.value;
      rawX.value = e.focalX - (e.focalX - rawX.value) * s;
      rawY.value = e.focalY - (e.focalY - rawY.value) * s;
      zoom.value = next;
      tx.value = rawX.value;
      ty.value = rawY.value;
      look();
    })
    .onEnd(() => {
      settle(0, 0);
    })
    .onFinalize((_, success) => {
      if (success) finish();
    });

  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd((e) => {
      const z = zoom.value > 1.6 ? 1 : 2.3;
      const s = z / zoom.value;
      const [lx, hx] = limits(z, width, MAP_WIDTH * base);
      const [ly, hy] = limits(z, height, contentHeight);
      zoom.value = withTiming(z);
      tx.value = withTiming(clamp(e.x - (e.x - tx.value) * s, lx, hx));
      ty.value = withTiming(clamp(e.y - (e.y - ty.value) * s, ly, hy));
    });

  const tap = Gesture.Tap().onEnd((e) => {
    const x = (e.x - tx.value) / zoom.value / base;
    const y = ((e.y - ty.value) / zoom.value - offsetY) / base;
    runOnJS(tapAt)(x, y, zoom.value);
  });

  const gesture = Gesture.Race(Gesture.Simultaneous(pan, pinch), Gesture.Exclusive(doubleTap, tap));

  useAnimatedReaction(
    () => zoom.value > 1.15,
    (now, before) => {
      if (now !== before) runOnJS(setZoomed)(now);
    }
  );

  useAnimatedReaction(
    () => {
      let step = -1;
      while (step + 1 < NAME_STEPS.length && zoom.value >= NAME_STEPS[step + 1]) step++;
      return step;
    },
    (step, before) => {
      if (step !== before) runOnJS(setNameStep)(step);
    }
  );

  useAnimatedReaction(
    () => {
      if (zoom.value <= TILE_ZOOM || !base) return '';
      const range = (from: number, to: number, margin: number, world: number, count: number) => {
        const index = (screen: number) => Math.min(count - 1, Math.max(0, Math.floor(((screen / zoom.value / base + margin) / world) * count)));
        return `${index(from)},${index(to)}`;
      };
      const columns = range(-tx.value, width - tx.value, MARGIN_X, WORLD_WIDTH, TILE_COLS);
      const lift = offsetY * zoom.value;
      const rows = range(-ty.value - lift, height - ty.value - lift, MARGIN_Y, WORLD_HEIGHT, TILE_ROWS);
      return `${columns},${rows}`;
    },
    (block, before) => {
      if (block !== before) runOnJS(setTileBlock)(block);
    },
    [base, width, height, offsetY]
  );

  const tiles = useMemo(() => {
    if (!tileBlock || !base) return [];
    const [c0, c1, r0, r1] = tileBlock.split(',').map(Number);
    // iOS decodes a picture at the size it's laid out, so each tile is laid out at its full
    // resolution and then scaled down into its slot. Laid out small, zooming would only blur it.
    const slotWidth = (WORLD_WIDTH * base) / TILE_COLS;
    const slotHeight = (WORLD_HEIGHT * base) / TILE_ROWS;
    const full = Math.max(1, TILE_PX.width / (slotWidth * SHARP * PixelRatio.get()));
    const found = [];
    for (let r = r0; r <= r1; r++) {
      for (let col = c0; col <= c1; col++) {
        const wide = slotWidth * (col === TILE_COLS - 1 ? 1 : 1 + TILE_PX.bleed / TILE_PX.width);
        const tall = slotHeight * (r === TILE_ROWS - 1 ? 1 : 1 + TILE_PX.bleed / TILE_PX.height);
        found.push({
          key: `${r}-${col}`,
          source: (night ? NIGHT_TILES : DAY_TILES)[r * TILE_COLS + col],
          style: {
            position: 'absolute' as const,
            left: (-MARGIN_X * base + col * slotWidth) * SHARP,
            top: (-MARGIN_Y * base + offsetY + r * slotHeight) * SHARP,
            width: wide * SHARP * full,
            height: tall * SHARP * full,
            transformOrigin: 'top left' as const,
            transform: [{ scale: 1 / full }],
          },
        });
      }
    }
    return found;
  }, [tileBlock, base, offsetY, night]);

  // The world is scaled about its top-left corner, so tx/ty are screen points.
  const worldStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.value }, { translateY: ty.value }, { scale: zoom.value / SHARP }],
  }));

  return (
    <View style={styles.viewport} onLayout={onLayout}>
      {base > 0 && (
        <GestureDetector gesture={gesture}>
          <View style={[styles.touch, { backgroundColor: night ? '#3E4865' : '#A9CBD0' }]} collapsable={false}>
            <Animated.View style={[styles.world, { width: width * SHARP, height: height * SHARP }, worldStyle]}>
              <Image
                source={night ? require('@/assets/maps/us-map-wide-night.webp') : require('@/assets/maps/us-map-wide.webp')}
                style={{
                  position: 'absolute',
                  left: -MARGIN_X * base * SHARP,
                  top: (-MARGIN_Y * base + offsetY) * SHARP,
                  width: WORLD_WIDTH * base * SHARP,
                  height: WORLD_HEIGHT * base * SHARP,
                }}
                resizeMode="stretch"
                fadeDuration={0}
              />
              {tiles.map((t) => (
                <Image key={t.key} source={t.source} style={t.style} resizeMode="stretch" resizeMethod="scale" fadeDuration={0} />
              ))}
              {pins.map(({ park, xs, ys }) => {
                const faded = !!highlight && !highlight.has(park.id);
                return (
                  <Pin key={park.id} zoom={zoom} xs={xs} ys={ys} base={base} offsetY={offsetY} size={PIN} label={park.name} faded={faded} onPress={() => onPressPark(park.id)}>
                    <View style={styles.pin}>
                      <View style={styles.face}>
                        <Image source={getParkImage(park.id)} style={styles.pinImage} />
                      </View>
                    </View>
                  </Pin>
                );
              })}
              {/* Badges are their own layer, so a neighbouring pin never covers one. */}
              {pins.map(({ park, xs, ys }) => {
                const status = statusOf(park);
                return status ? (
                  <Pin key={park.id} zoom={zoom} xs={xs} ys={ys} base={base} offsetY={offsetY} size={PIN} faded={!!highlight && !highlight.has(park.id)}>
                    <View style={[styles.badge, { backgroundColor: colors[BADGE_COLORS[status]] }]}>
                      <FilterIcon name={status} color={colors.pinIcon} size={BADGE_SIZE * 0.7 * SHARP} bold />
                    </View>
                  </Pin>
                ) : null;
              })}
              {/* Over every pin, so no name is ever tucked under one. */}
              {pins.map(({ park, xs, ys }) => {
                const placement = names?.get(park.id);
                if (!placement) return null;
                const name = nameShapes(park)[placement.shape];
                return (
                  <NameTag key={park.id} zoom={zoom} xs={xs} ys={ys} base={base} offsetY={offsetY} spot={placement.spot} box={nameBox(name)} name={name} badged={!!statusOf(park)} />
                );
              })}
            </Animated.View>
          </View>
        </GestureDetector>
      )}
      {zoomed && (
        <Text
          style={styles.reset}
          accessibilityRole="button"
          accessibilityLabel="Show the whole map"
          onPress={() => {
            zoom.value = withTiming(1);
            tx.value = withTiming(0);
            ty.value = withTiming(0);
          }}
        >
          Whole map
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  viewport: { flex: 1, overflow: 'hidden' },
  touch: { flex: 1, overflow: 'hidden' },
  world: {
    position: 'absolute',
    left: 0,
    top: 0,
    transformOrigin: 'top left',
  },
  pin: {
    width: PIN * SHARP,
    height: PIN * SHARP,
    borderRadius: (PIN / 2) * SHARP,
    borderWidth: SHARP,
    borderColor: colors.pinEdge,
    backgroundColor: colors.surface,
    ...shadows.sm,
  },
  face: {
    flex: 1,
    borderRadius: (PIN / 2 - 1) * SHARP,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  // The park icon art only fills about two thirds of its square canvas.
  pinImage: { width: (PIN - 2) * SHARP, height: (PIN - 2) * SHARP, transform: [{ scale: 1.55 }] },
  badge: {
    position: 'absolute',
    left: ((PIN / 2) * (1 + BADGE.offset) - BADGE_SIZE / 2) * SHARP,
    top: ((PIN / 2) * (1 + BADGE.offset) - BADGE_SIZE / 2) * SHARP,
    width: BADGE_SIZE * SHARP,
    height: BADGE_SIZE * SHARP,
    borderRadius: (BADGE_SIZE / 2) * SHARP,
    borderWidth: SHARP,
    borderColor: colors.pinRim,
    alignItems: 'center',
    justifyContent: 'center',
  },
  faded: { opacity: 0.18 },
  nameWrap: { position: 'absolute', left: 0, top: 0, justifyContent: 'center' },
  nameTag: {
    backgroundColor: colors.surfaceWarm,
    borderRadius: (NAME_LINE / 2 + 1) * NAME_SHARP,
    paddingHorizontal: 4 * NAME_SHARP,
    paddingVertical: NAME_SHARP,
  },
  name: {
    fontFamily: fontFamilies.bodyBold,
    fontSize: NAME_FONT * NAME_SHARP,
    lineHeight: NAME_LINE * NAME_SHARP,
    textAlign: 'center',
    color: colors.textPrimary,
  },
  reset: {
    position: 'absolute',
    right: 12,
    top: '22%',
    fontFamily: fontFamilies.bodyBold,
    fontSize: 12,
    color: colors.textPrimary,
    backgroundColor: colors.surfaceWarm,
    borderRadius: 16,
    overflow: 'hidden',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
});
