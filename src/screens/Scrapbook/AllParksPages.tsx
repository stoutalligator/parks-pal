import React from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity } from 'react-native';
import { colors, spacing, radius, shadows, typography } from '@/theme';
import Svg, { Path } from 'react-native-svg';
import { activeTheme } from '@/theme/themeStore';
import { getParkScene } from '@/data/parkImages';
import { getParkById } from '@/data/parks';
import { BookPhoto, DOODLES, NOTE_LINE, NOTE_SIDE, doodleFor, excerpt, photoGrid, random, tripSummary, wrapNote } from '@/data/scrapbookPages';
import { MAP_WIDTH, MAP_HEIGHT, MARGIN_X, MARGIN_Y, projectPark, spreadPins } from '@/utils/mapProjection';
import { Leather, Binding } from '@/screens/Scrapbook/Leather';
import ParkIcon from '@/screens/Scrapbook/ParkIcon';
import { CARD, PageNumber, PagePaper, PatchArt, Snapshot, CoverRule, DOODLE_ART, PAGE_PADDING, PAGE_FOOTER } from '@/screens/Scrapbook/BookPages';
import { usePhotoShapes } from '@/screens/Scrapbook/photoShapes';
import { Trip } from '@/types';

const fixed = { allowFontScaling: false } as const;

interface Area {
  width: number;
  height: number;
}

const CELLS_PER_ROW = 4;
const CELL_HEIGHT = 112;
const HEADING = 40;
const TOTALS = 58;
const GAP = 12;

// The stretch of the felt map with the lower 48, and the one that goes on down to Alaska and the islands.
const MAP_TOP = 170;
const MAINLAND_FOOT = 440;
const ISLANDS_FOOT = 548;

const onMainland = (parkId: string) => {
  const park = getParkById(parkId);
  return !park || projectPark(park.lat, park.lng, park.state).y < MAINLAND_FOOT - 14;
};

/** The map's size on the contents page, and how many parks each contents page lists. */
export function contentsPlan(parkIds: string[], count: number, page: Area) {
  const foot = parkIds.every(onMainland) ? MAINLAND_FOOT : ISLANDS_FOOT;
  const room = page.height - PAGE_FOOTER - PAGE_PADDING - HEADING - TOTALS - GAP * 3;
  const width = page.width - PAGE_PADDING * 2;
  const full = (width - 12) * ((foot - MAP_TOP) / MAP_WIDTH) + 12;
  const rows = Math.ceil(count / CELLS_PER_ROW);
  // The parks go under the map where they all fit, else on pages of their own.
  const under = room - full >= rows * CELL_HEIGHT ? count : 0;
  const most = Math.max(1, Math.floor((page.height - PAGE_FOOTER - PAGE_PADDING * 2 - HEADING) / CELL_HEIGHT));
  // Shared out, so the last page isn't left with a single row.
  const perPage = Math.ceil(rows / Math.ceil(rows / most)) * CELLS_PER_ROW;
  return { map: { foot, width: Math.min(width, ((Math.min(full, room) - 12) * MAP_WIDTH) / (foot - MAP_TOP) + 12) }, under, perPage, room: page.height - PAGE_FOOTER - PAGE_PADDING * 2 - HEADING, pages: under ? 1 : 1 + Math.ceil(count / perPage) };
}

const TAPES = [
  require('@/assets/scrapbook/tape-sage.png'),
  require('@/assets/scrapbook/tape-sky.png'),
  require('@/assets/scrapbook/tape-clay.png'),
];

const SIZES = [56, 46, 52, 42, 50];
const LIFT = [0, 10, -2, 8, 2];
const LEAN = [-9, 6, -3, 11, -7];

// Where the park icons sit on the cover, by how many there are: left, top and size in a box 250 square.
const EMBLEMS: [number, number, number][][] = [
  [[35, 30, 180]],
  [[14, 20, 140], [112, 104, 124]],
  [[55, 0, 140], [6, 122, 112], [132, 122, 112]],
  [[55, 0, 140], [0, 104, 96], [154, 104, 96], [77, 148, 96]],
  [[55, 48, 140], [0, 0, 84], [166, 0, 84], [0, 154, 84], [166, 154, 84]],
];

export function AllCover({ title, detail, parkIds, height }: { title: string; detail: string; parkIds: string[]; height: number }) {
  const roomy = height > 540;
  const shown = parkIds.slice(0, 5);
  return (
    <View style={styles.cover}>
      <Leather />
      <View style={styles.coverWords}>
        <Text {...fixed} style={styles.coverTitle} numberOfLines={3}>{title}</Text>
        <CoverRule />
        <Text {...fixed} style={styles.coverDetail}>{detail}</Text>
      </View>
      <View style={[styles.coverIcons, !roomy && styles.coverIconsSmall]}>
        {shown.map((id, i) => {
          const [left, top, size] = EMBLEMS[shown.length - 1][i];
          return <ParkIcon key={id} parkId={id} size={size} ring={4} style={{ position: 'absolute', left, top, zIndex: i ? 1 : 2 }} />;
        })}
      </View>
      {roomy ? <Image source={DOODLE_ART.mountains} style={styles.coverDoodle} resizeMode="contain" /> : null}
      <Binding spine={18} />
    </View>
  );
}

/** The felt map from Home with a pin for each park, and a stitched line from trip to trip in the order they were made. */
function PinnedMap({ parkIds, width, foot }: { parkIds: string[]; width: number; foot: number }) {
  const scale = width / MAP_WIDTH;
  const size = parkIds.length <= 8 ? 36 : parkIds.length <= 20 ? 28 : 21;
  const parks = parkIds.map(getParkById).filter((p): p is NonNullable<typeof p> => !!p);
  const reach = size / 2 / scale;
  const pins = spreadPins(
    parks.map((p) => ({ ...projectPark(p.lat, p.lng, p.state), r: reach })),
    { minX: 3, maxX: MAP_WIDTH - 3, minY: MAP_TOP + 3, maxY: foot - 3 }
  ).map((p) => ({ x: p.x * scale, y: (p.y - MAP_TOP) * scale }));
  const route = pins.slice(1).map((p, i) => {
    const from = pins[i];
    const lift = Math.min(34, Math.hypot(p.x - from.x, p.y - from.y) * 0.22);
    return `M${from.x} ${from.y} Q${(from.x + p.x) / 2} ${(from.y + p.y) / 2 - lift} ${p.x} ${p.y}`;
  });
  return (
    <View style={{ width, height: (foot - MAP_TOP) * scale, overflow: 'hidden' }}>
      <Image
        source={activeTheme().dark ? require('@/assets/maps/us-map-wide-night.webp') : require('@/assets/maps/us-map-wide.webp')}
        style={{ position: 'absolute', left: -MARGIN_X * scale, top: -(MARGIN_Y + MAP_TOP) * scale, width: (MAP_WIDTH + MARGIN_X * 2) * scale, height: (MAP_HEIGHT + MARGIN_Y * 2) * scale }}
        resizeMode="stretch"
      />
      {pins.length <= 12 ? (
        <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
          <Path d={route.join(' ')} stroke={colors.mapCasing} strokeWidth={4} fill="none" strokeLinecap="round" opacity={0.7} />
          <Path d={route.join(' ')} stroke={colors.mapRoute} strokeWidth={2.2} strokeDasharray="6 4" fill="none" strokeLinecap="round" />
        </Svg>
      ) : null}
      {pins.map((p, i) => (
        <View key={parks[i].id} style={[styles.pin, { left: p.x - size / 2, top: p.y - size / 2 }]}>
          <ParkIcon parkId={parks[i].id} size={size} ring={2} />
        </View>
      ))}
    </View>
  );
}

interface Listed {
  key: string;
  parkId: string;
  name: string;
  when: string;
  page: number;
}

function ParkGrid({ parks, icon = 60, onPark }: { parks: Listed[]; icon?: number; onPark: (page: number) => void }) {
  return (
    <View style={[styles.grid, parks.length < CELLS_PER_ROW && styles.gridFew]}>
      {parks.map((p) => (
        <TouchableOpacity key={p.key} style={[styles.cell, { height: icon + 44 }]} onPress={() => onPark(p.page)} activeOpacity={0.7} accessibilityLabel={`${p.name}, ${p.when}, page ${p.page}`}>
          <ParkIcon parkId={p.parkId} size={icon} />
          <Text {...fixed} style={styles.cellName} numberOfLines={2}>{p.name}</Text>
          <Text {...fixed} style={styles.small}>{p.when}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

export function MapPage({ totals, parkIds, parks, map, pageLabel, onPark }: {
  totals: { value: string; label: string }[];
  /** In the order they were first visited. */
  parkIds: string[];
  /** The trips, when there are few enough to go under the map. */
  parks: Listed[];
  map: { foot: number; width: number };
  pageLabel: string;
  onPark: (page: number) => void;
}) {
  return (
    <View style={styles.sheet}>
      <PagePaper />
      <View style={styles.contents}>
        <Text {...fixed} style={styles.heading}>Where we’ve been</Text>
        <View style={styles.totals}>
          {totals.map((t) => (
            <View key={t.label} style={styles.total}>
              <Text {...fixed} style={styles.totalValue} numberOfLines={1}>{t.value}</Text>
              <Text {...fixed} style={styles.small}>{t.label}</Text>
            </View>
          ))}
        </View>
        <View style={[styles.mapCard, !parks.length && styles.mapAlone]}>
          <PinnedMap parkIds={parkIds} width={map.width - 12} foot={map.foot} />
          <Image source={TAPES[0]} style={[styles.mapTape, styles.mapTapeLeft]} />
          <Image source={TAPES[2]} style={[styles.mapTape, styles.mapTapeRight]} />
        </View>
        {parks.length ? (
          // One row of parks has room to be bigger.
          <View style={styles.underMap}>
            <ParkGrid parks={parks} icon={parks.length <= CELLS_PER_ROW ? 72 : 60} onPark={onPark} />
          </View>
        ) : null}
      </View>
      <PageNumber label={pageLabel} />
    </View>
  );
}

export function ContentsPage({ parks, rows, room, pageLabel, onPark }: { parks: Listed[]; /** On the fullest contents page. */ rows: number; room: number; pageLabel: string; onPark: (page: number) => void }) {
  // Icons grow into the room there is, the same size on every contents page.
  const icon = Math.min(76, Math.max(60, Math.floor(room / rows) - (CELL_HEIGHT - 60)));
  const spare = room - Math.ceil(parks.length / CELLS_PER_ROW) * (icon + CELL_HEIGHT - 60);
  return (
    <View style={styles.sheet}>
      <PagePaper />
      <View style={styles.contents}>
        <Text {...fixed} style={styles.heading}>Our trips</Text>
        <ParkGrid parks={parks} icon={icon} onPark={onPark} />
        {spare > 175 ? <Image source={DOODLE_ART.road} style={styles.foot} resizeMode="contain" /> : null}
      </View>
      <PageNumber label={pageLabel} />
    </View>
  );
}

function Handful({ trip, seed, style }: { trip: Trip; seed: number; style?: object }) {
  const patches = tripSummary(trip).patches;
  if (!patches.length) return null;
  return (
    <View style={[styles.patches, style]}>
      {patches.map((p, i) => {
        const n = (seed + i) % SIZES.length;
        return (
          <View key={`${p.kind}-${p.name}-${p.label ?? ''}`} style={{ marginLeft: i ? 2 : 0, marginTop: LIFT[n], transform: [{ rotate: `${LEAN[n]}deg` }] }}>
            <PatchArt patch={p} parkId={trip.parkId} size={SIZES[n]} named={false} />
            {p.count > 1 ? (
              <View style={styles.count}>
                <Text {...fixed} style={styles.countText}>×{p.count}</Text>
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

interface Half {
  trip: Trip;
  name: string;
  when: string;
  stats: string;
  onOpen: () => void;
}

/** Trips with no photos share a page, two postcards to a sheet, so neither looks empty. */
export function PostcardsPage({ halves, seed, pageLabel, page }: { halves: Half[]; seed: number; pageLabel: string; page: Area }) {
  const alone = halves.length === 1 ? tripSummary(halves[0].trip) : null;
  const slip = page.width - PAGE_PADDING * 2 - 24;
  const lines = alone?.note ? wrapNote(excerpt(alone.note, 230), slip - NOTE_SIDE * 2).slice(0, 7) : [];
  const drawing = alone?.patches.map(doodleFor).find((d) => d) ?? DOODLES[seed % DOODLES.length];
  return (
    <View style={styles.sheet}>
      <PagePaper />
      <View style={styles.cards}>
        {halves.map((h, i) => (
          <TouchableOpacity key={h.trip.id} style={[styles.postcard, alone ? { height: Math.round(page.height * 0.5) } : styles.grow, { transform: [{ rotate: `${(seed + i) % 2 ? 1.2 : -1.2}deg` }] }]} onPress={h.onOpen} activeOpacity={0.85} accessibilityLabel={`Open the ${h.name} book`}>
            <View style={styles.postArt}>
              <Image source={getParkScene(h.trip.parkId)} style={styles.postPicture} resizeMode="cover" />
            </View>
            <View style={styles.postWords}>
              <View style={styles.grow}>
                <Text {...fixed} style={styles.bandName} numberOfLines={1}>{h.name}</Text>
                <Text {...fixed} style={styles.small} numberOfLines={1}>{`${h.when} · ${h.stats}`}</Text>
              </View>
              <ParkIcon parkId={h.trip.parkId} size={46} />
            </View>
            <Handful trip={h.trip} seed={seed + i * 2} style={styles.postPatches} />
          </TouchableOpacity>
        ))}
        {lines.length ? (
          <View style={[styles.slip, { width: slip }]}>
            {lines.map((line, i) => (
              <View key={i} style={styles.slipLine}>
                <Text {...fixed} style={styles.slipText} numberOfLines={1}>{line}</Text>
              </View>
            ))}
          </View>
        ) : null}
        {alone ? <Image source={DOODLE_ART[drawing]} style={styles.filler} resizeMode="contain" /> : null}
      </View>
      <PageNumber label={pageLabel} />
    </View>
  );
}

/** The most photos that fit at a good size. */
function collage(photos: BookPhoto[], width: number, height: number, seed: number) {
  for (let count = photos.length; count > 0; count -= 1) {
    for (const tight of [0, 3, 8]) {
      const places = photoGrid(photos.slice(0, count), width, height, random(seed * 61 + 5), tight);
      if (places) return places;
    }
  }
  return [];
}

const BAND = 0.23;
const PATCH_ROW = 62;
const QUOTE_LINE = 21;
/** Room above the photos for their tape. */
const TAPE = 8;

export function RollupPage({ trip, name, when, stats, seed, pageLabel, page, onOpen }: {
  trip: Trip;
  name: string;
  when: string;
  stats: string;
  seed: number;
  pageLabel: string;
  page: Area;
  onOpen: () => void;
}) {
  const shapes = usePhotoShapes(trip.photos);
  const plain = tripSummary(trip, shapes);
  const { patches, trails, quoteDay } = plain;
  // On a short page the photos need the room more.
  const quote = page.height > 500 ? plain.quote : '';
  // Captions are left for the trip's own book.
  const photos = plain.photos.map((photo) => ({ ...photo, caption: undefined }));
  const width = page.width - PAGE_PADDING * 2;
  const quoteLines = quote ? Math.min(3, wrapNote(`“${quote}”`, width / 1.25).length) : 0;
  const below = (patches.length ? PATCH_ROW : 28) + (quote ? quoteLines * QUOTE_LINE + 23 : 0) + 22 + PAGE_FOOTER;
  const room = page.height * (1 - BAND) - 52 - below - TAPE;
  const places = collage(photos, width, room, seed);
  const used = { width: Math.max(0, ...places.map((p) => p.x + p.width)), height: Math.max(0, ...places.map((p) => p.y + p.height)) };
  // A little spare room goes around the photos; a lot gets a drawing.
  const spare = room - used.height;
  const drawing = spare > 90 ? patches.map(doodleFor).find((d) => d) ?? DOODLES[seed % DOODLES.length] : undefined;
  return (
    <View style={styles.sheet}>
      <PagePaper />
      <View style={[styles.band, { height: page.height * BAND }]}>
        <Image source={getParkScene(trip.parkId)} style={styles.bandArt} resizeMode="cover" />
        <View style={styles.bandPlate}>
          <Text {...fixed} style={styles.bandName} numberOfLines={1}>{name}</Text>
          <Text {...fixed} style={styles.small}>{when}</Text>
        </View>
      </View>
      <ParkIcon parkId={trip.parkId} size={68} ring={4} style={[styles.bandIcon, { top: page.height * BAND - 42 }]} />
      <View style={styles.facts}>
        <Text {...fixed} style={styles.stats} numberOfLines={1}>{stats}</Text>
        {trails.length ? <Text {...fixed} style={styles.small} numberOfLines={1}>{trails.join(', ')}</Text> : null}
      </View>

      <View style={[styles.photos, { height: room + TAPE }]}>
        {drawing ? <Image source={DOODLE_ART[drawing]} style={[styles.spare, { height: Math.min(150, spare - 8) }]} resizeMode="contain" /> : null}
        {places.map((place, i) => (
          <Snapshot
            key={photos[i].uri}
            photo={photos[i]}
            n={seed + i}
            width={place.width}
            style={{
              position: 'absolute',
              left: PAGE_PADDING + place.x + (width - used.width) / 2,
              top: TAPE + place.y + (drawing ? 0 : spare / 2),
              width: place.width,
              height: place.height,
              transform: [{ rotate: `${place.tilt}deg` }],
            }}
          />
        ))}
      </View>

      <Handful trip={trip} seed={seed} style={styles.overPhotos} />

      {quote ? (
        <View style={styles.quoteWrap}>
          <Text {...fixed} style={styles.quote} numberOfLines={3}>“{quote}”</Text>
          <Text {...fixed} style={styles.small}>{quoteDay ? `Day ${quoteDay}` : 'The whole trip'}</Text>
        </View>
      ) : null}

      <TouchableOpacity style={styles.openRow} onPress={onOpen} hitSlop={8}>
        <Text {...fixed} style={styles.open}>Open this trip’s book ›</Text>
      </TouchableOpacity>
      <PageNumber label={pageLabel} />
    </View>
  );
}

const styles = StyleSheet.create({
  cover: { flex: 1, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'space-between', padding: spacing['2xl'] },
  coverWords: { alignItems: 'center', gap: spacing.xs, paddingTop: spacing.lg },
  coverTitle: { ...typography.h1, color: colors.onPrimary, textAlign: 'center' },
  coverIcons: { width: 250, height: 250 },
  coverIconsSmall: { marginVertical: -spacing['2xl'], transform: [{ scale: 0.8 }] },
  coverDoodle: { width: 130, height: 90 },
  coverDetail: { ...typography.labelBold, color: colors.onPrimary },

  sheet: { flex: 1, backgroundColor: colors.surface },
  small: { ...typography.caption, color: colors.textSecondary },
  contents: { flex: 1, padding: PAGE_PADDING, paddingBottom: 0, gap: GAP },
  heading: { ...typography.h3, height: HEADING - GAP, lineHeight: HEADING - GAP, color: colors.textPrimary, textAlign: 'center' },
  totals: { height: TOTALS, flexDirection: 'row', borderTopWidth: 2, borderBottomWidth: 2, borderColor: colors.textPrimary, paddingVertical: spacing.sm },
  total: { flex: 1, alignItems: 'center' },
  totalValue: { ...typography.h4, color: colors.textPrimary },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: spacing.sm },
  gridFew: { justifyContent: 'center' },
  cell: { width: '25%', alignItems: 'center' },
  cellName: { ...typography.caption, fontFamily: typography.labelBold.fontFamily, color: colors.textPrimary, marginTop: spacing.xs, lineHeight: 13, textAlign: 'center' },

  mapCard: { alignSelf: 'center', padding: 6, backgroundColor: CARD, ...shadows.md, transform: [{ rotate: '-0.7deg' }] },
  mapAlone: { marginVertical: 'auto' },
  mapTape: { position: 'absolute', width: 70, height: 20 },
  mapTapeLeft: { top: -2, left: -18, transform: [{ rotate: '-38deg' }] },
  mapTapeRight: { top: -2, right: -18, transform: [{ rotate: '38deg' }] },
  underMap: { flex: 1, justifyContent: 'center' },
  pin: { position: 'absolute', borderRadius: radius.full, ...shadows.sm },

  band: { width: '100%' },
  bandArt: { width: '100%', height: '100%' },
  bandPlate: { position: 'absolute', left: PAGE_PADDING, bottom: spacing.sm, backgroundColor: colors.surface, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: spacing.xs, maxWidth: '68%', ...shadows.md },
  bandName: { ...typography.h4, color: colors.textPrimary },
  bandIcon: { position: 'absolute', right: PAGE_PADDING },
  facts: { height: 52, justifyContent: 'center', paddingLeft: PAGE_PADDING, paddingRight: 92 },
  stats: { ...typography.labelSemiBold, color: colors.textPrimary },
  photos: { width: '100%' },
  spare: { position: 'absolute', bottom: 0, alignSelf: 'center', width: '70%', opacity: 0.9 },
  patches: { flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-start', zIndex: 2 },
  overPhotos: { height: PATCH_ROW, marginTop: -4, marginBottom: 4 },
  grow: { flex: 1 },
  foot: { alignSelf: 'center', width: 220, height: 165, marginTop: 'auto' },
  cards: { flex: 1, padding: PAGE_PADDING, gap: spacing.lg },
  postcard: { backgroundColor: CARD, padding: 8, ...shadows.md },
  postArt: { flex: 1, overflow: 'hidden' },
  postPicture: { width: '100%', height: '100%' },
  postWords: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingTop: spacing.sm },
  postPatches: { position: 'absolute', left: 14, bottom: 52, justifyContent: 'flex-start' },
  filler: { flex: 1, width: '64%', alignSelf: 'center', minHeight: 0 },
  slip: { alignSelf: 'flex-end', backgroundColor: CARD, paddingHorizontal: NOTE_SIDE, paddingVertical: spacing.sm, transform: [{ rotate: '0.9deg' }], ...shadows.md },
  slipLine: { height: NOTE_LINE, justifyContent: 'center', borderBottomWidth: 1, borderBottomColor: colors.divider },
  slipText: { ...typography.body, color: colors.textPrimary },
  count: { position: 'absolute', right: -6, bottom: -2, backgroundColor: colors.primary, borderRadius: radius.full, paddingHorizontal: 5 },
  countText: { ...typography.caption, color: colors.onPrimary },
  quoteWrap: { alignItems: 'center', paddingHorizontal: PAGE_PADDING, marginBottom: spacing.sm },
  quote: { ...typography.h5, lineHeight: QUOTE_LINE, color: colors.textPrimary, textAlign: 'center' },
  openRow: { marginTop: 'auto' },
  open: { ...typography.labelSemiBold, color: colors.primary, textAlign: 'center' },
});
