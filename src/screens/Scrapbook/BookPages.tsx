import React from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity, ImageSourcePropType } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors, spacing, radius, shadows, typography, fontSizes } from '@/theme';
import { activeTheme } from '@/theme/themeStore';
import { getParkScene } from '@/data/parkImages';
import { getParkById } from '@/data/parks';
import { getBadgeImage } from '@/data/badgeImages';
import { ACTIVITY_PATCHES, WEATHER_PATCHES } from '@/data/patches';
import { ANIMAL_ART } from '@/data/animalArt';
import { PLANT_ART } from '@/data/plantArt';
import { ALL_ANIMALS } from '@/data/animals';
import { ALL_PLANTS } from '@/data/plants';
import { ALL_BADGES } from '@/data/badges';
import {
  CAPTION_LINE, DAY_LABEL, FIELD_PADDING, FIELD_ROW, NOTE_LINE, NOTE_SIDE, NOTE_TOP, PHOTO_BORDER, POSTMARK,
  BookPatch, BookPhoto, Doodle, FieldRow, Piece, Spread, captionHeight, doodleFor, listedName, textWidth, wrapNote,
} from '@/data/scrapbookPages';
import { convertMiles, convertFeet, distanceLabel, elevationLabel, formatDistance, formatElevation } from '@/utils/units';
import { Stars } from '@/components/trips/TapedPage';
import TrailThumb from '@/components/trips/TrailThumb';
import { TripTrailEntry, Units, WeatherType } from '@/types';
import { Leather, Binding } from '@/screens/Scrapbook/Leather';
import ParkIcon from '@/screens/Scrapbook/ParkIcon';

export const PAGE_PADDING = 16;
export const PAGE_HEADER = 68;
export const PAGE_FOOTER = 28;

// Pages are laid out to the point, so text on them doesn't follow the phone's text size.
const fixed = { allowFontScaling: false } as const;

const ANIMAL_NAMES = Object.keys(ANIMAL_ART);
const PLANT_NAMES = Object.keys(PLANT_ART);

function patchArt({ kind, name }: BookPatch, parkId: string): ImageSourcePropType | undefined {
  if (kind === 'activity') return ACTIVITY_PATCHES[name as keyof typeof ACTIVITY_PATCHES];
  if (kind === 'weather') return WEATHER_PATCHES[name as WeatherType];
  // People can type in a sighting of their own, so "bison" still finds the American Bison.
  const [art, listed, all] = kind === 'animal' ? [ANIMAL_ART, ANIMAL_NAMES, ALL_ANIMALS] : [PLANT_ART, PLANT_NAMES, ALL_PLANTS];
  const found = listedName(name, listed, all.filter((a) => a.parkId === parkId).map((a) => a.name));
  return found ? art[found] : undefined;
}

const WEATHER_NAMES: Partial<Record<WeatherType, string>> = {
  PartlyCloudy: 'Partly cloudy',
  FlashFlood: 'Flash flood',
  ExtremeHeat: 'Extreme heat',
  Foggy: 'Foggy',
};

const patchName = (p: BookPatch) => p.label ?? (p.kind === 'weather' ? WEATHER_NAMES[p.name as WeatherType] ?? p.name : p.name);

/** A felt patch. Something they added themselves has no art, so it gets a stitched one with a drawing and its name. */
export function PatchArt({ patch, parkId, size, named = true }: { patch: BookPatch; parkId: string; size: number; named?: boolean }) {
  const art = patchArt(patch, parkId);
  const round = { width: size, height: size, borderRadius: size / 2 };
  if (art) return <Image source={art} style={round} />;
  const name = patch.label ?? (patch.name === 'Other' ? '' : patch.name);
  return (
    <View style={[round, styles.homemade]}>
      <View style={[styles.homemadeStitch, { borderRadius: size / 2 }]} />
      <Image source={DOODLE_ART[doodleFor(patch) ?? 'compass']} style={{ width: size * 0.68, height: size * 0.52, marginBottom: named && name ? size * 0.14 : 0 }} resizeMode="contain" />
      {named && name ? (
        <View style={styles.homemadeTag}>
          <Text {...fixed} style={styles.homemadeName} numberOfLines={2}>{name}</Text>
        </View>
      ) : null}
    </View>
  );
}

export const DOODLE_ART: Record<Doodle, number> = {
  pines: require('@/assets/scrapbook/doodle-pines.png'),
  mountains: require('@/assets/scrapbook/doodle-mountains.png'),
  compass: require('@/assets/scrapbook/doodle-compass.png'),
  tent: require('@/assets/scrapbook/doodle-tent.png'),
  signpost: require('@/assets/scrapbook/doodle-signpost.png'),
  flowers: require('@/assets/scrapbook/doodle-flowers.png'),
  trail: require('@/assets/scrapbook/doodle-trail.png'),
  sunrise: require('@/assets/scrapbook/doodle-sunrise.png'),
  sunset: require('@/assets/scrapbook/doodle-sunset.png'),
  camera: require('@/assets/scrapbook/doodle-camera.png'),
  binoculars: require('@/assets/scrapbook/doodle-binoculars.png'),
  kayak: require('@/assets/scrapbook/doodle-kayak.png'),
  road: require('@/assets/scrapbook/doodle-road.png'),
  night: require('@/assets/scrapbook/doodle-night.png'),
  viewpoint: require('@/assets/scrapbook/doodle-viewpoint.png'),
  apples: require('@/assets/scrapbook/doodle-apples.png'),
  tracks: require('@/assets/scrapbook/doodle-tracks.png'),
  feathers: require('@/assets/scrapbook/doodle-feathers.png'),
  waves: require('@/assets/scrapbook/doodle-waves.png'),
  cactus: require('@/assets/scrapbook/doodle-cactus.png'),
};

const TAPES = [
  require('@/assets/scrapbook/tape-sage.png'),
  require('@/assets/scrapbook/tape-sky.png'),
  require('@/assets/scrapbook/tape-clay.png'),
  require('@/assets/scrapbook/tape-kraft.png'),
];

/** The grain of the page. Goes first inside a sheet. */
export function PagePaper() {
  return <Image source={require('@/assets/scrapbook/paper.png')} style={styles.paper} resizeMode="repeat" />;
}

const TILTS = [-2.5, 2, -1.5, 3];
const turn = (degrees: number) => ({ transform: [{ rotate: `${degrees}deg` }] });
const tilt = (n: number) => turn(TILTS[n % TILTS.length]);

export function Snapshot({ photo, n, width, captioned = true, style }: { photo: BookPhoto; n: number; width: number; captioned?: boolean; style?: object }) {
  const caption = captionHeight(photo, width);
  return (
    <View style={[styles.snapshot, style]}>
      <Image source={{ uri: photo.uri }} style={styles.snapshotImage} resizeMode="cover" />
      {captioned && photo.caption ? <Text {...fixed} style={[styles.caption, { height: caption }]} numberOfLines={caption / CAPTION_LINE}>{photo.caption}</Text> : null}
      {n % 3 === 1 ? (
        // Across two opposite corners.
        <>
          <Image source={TAPES[n % 4]} style={[styles.tape, styles.tapeTopLeft]} />
          <Image source={TAPES[n % 4]} style={[styles.tape, styles.tapeBottomRight]} />
        </>
      ) : n % 3 === 2 ? (
        <Image source={TAPES[n % 4]} style={[styles.tape, styles.tapeTopRight]} />
      ) : (
        <Image source={TAPES[n % 4]} style={[styles.tape, styles.tapeTop, tilt(n + 1)]} />
      )}
    </View>
  );
}

const distance = (t: TripTrailEntry, units: Units) => (t.miles ? formatDistance(t.miles, units) : '');

export interface Totals {
  days: number;
  miles: number;
  climbFt: number;
  rating?: number;
}

const WAVES = [14, 32, 50, 68, 86, 104].map((y) => `M2 ${y} q 9 -9 18 0 t 18 0 t 18 0 t 18 0`).join(' ');

/** Cancelled like a letter: the park, the date, and the wavy lines that run off beside it. */
function Postmark({ parkId, date, scale }: { parkId: string; date: string; scale: number }) {
  const name = getParkById(parkId)?.name ?? '';
  // Sized so its longest word fits across the ring, and all of it on three lines.
  const widest = Math.max(...name.split(/[\s-]+/).map((word) => textWidth(word, 1)));
  let fontSize = Math.min(fontSizes.lg, 84 / (widest * 1.1));
  while (fontSize > 9 && wrapNote(name, (84 * 15) / (fontSize * 1.1)).length > 3) fontSize -= 1;
  return (
    <View style={[styles.postmark, { transform: [{ scale }] }]}>
      <Svg width={78} height={118} style={styles.postmarkWaves}>
        <Path d={WAVES} stroke={colors.brown} strokeWidth={2} fill="none" strokeLinecap="round" />
      </Svg>
      <View style={styles.postmarkRing}>
        <View style={styles.postmarkInner}>
          <Text {...fixed} style={styles.postmarkSmall}>VISITED</Text>
          <Text {...fixed} style={[styles.postmarkName, { fontSize, lineHeight: fontSize * 1.1 }]} numberOfLines={3}>{name}</Text>
          <Text {...fixed} style={styles.postmarkSmall} numberOfLines={2}>{date.toUpperCase()}</Text>
        </View>
      </View>
    </View>
  );
}

function FieldNotes({ rows, parkId, totals, units, onTrail }: { rows: FieldRow[]; parkId: string; totals?: Totals; units: Units; onTrail: (trail: TripTrailEntry) => void }) {
  const stats = totals
    ? [
        { value: String(totals.days), label: totals.days === 1 ? 'day' : 'days' },
        ...(totals.miles ? [{ value: convertMiles(totals.miles, units).toFixed(1), label: distanceLabel(units) === 'mi' ? 'miles' : 'km' }] : []),
        ...(totals.climbFt ? [{ value: Math.round(convertFeet(totals.climbFt, units)).toLocaleString(), label: `${elevationLabel(units)} climb` }] : []),
        ...(totals.rating ? [{ value: `${totals.rating} ★`, label: 'rating' }] : []),
      ]
    : [];
  return (
    <View style={styles.field}>
      <Image source={TAPES[3]} style={styles.fieldTape} />
      {rows.map((row, i) => (
        <View key={i} style={[{ height: FIELD_ROW[row.kind] }, row.kind === 'trail' || row.kind === 'text' ? styles.fieldLine : null]}>
          {row.kind === 'stats' ? (
            <View style={styles.fieldStats}>
              {stats.map((s) => (
                <View key={s.label} style={styles.fieldStat}>
                  <Text {...fixed} style={styles.fieldValue} numberOfLines={1}>{s.value}</Text>
                  <Text {...fixed} style={styles.meta}>{s.label}</Text>
                </View>
              ))}
            </View>
          ) : row.kind === 'heading' ? (
            <Text {...fixed} style={styles.fieldHeading}>{row.text}</Text>
          ) : row.kind === 'trail' ? (
            <TouchableOpacity style={styles.fieldTrail} onPress={() => onTrail(row.trail)} disabled={!row.trail.trailId} activeOpacity={0.7}>
              <Text {...fixed} style={styles.fieldText} numberOfLines={1}>{row.trail.name}</Text>
              <Text {...fixed} style={[styles.meta, styles.rigid]}>{distance(row.trail, units)}</Text>
            </TouchableOpacity>
          ) : row.kind === 'text' ? (
            <Text {...fixed} style={styles.fieldText} numberOfLines={1}>{row.text}</Text>
          ) : (
            <View style={styles.fieldBadges}>
              {row.kind === 'badges'
                ? row.badgeIds.map((id, n) => (
                    <View key={id} style={styles.fieldItem}>
                      <Image source={getBadgeImage(id, 'small')} style={[styles.fieldBadge, tilt(n + 1)]} resizeMode="contain" />
                      <Text {...fixed} style={styles.fieldName} numberOfLines={2}>{ALL_BADGES.find((b) => b.id === id)?.name}</Text>
                    </View>
                  ))
                : row.patches.map((patch) => (
                    <View key={`${patch.kind}-${patch.name}`} style={styles.fieldItem}>
                      <PatchArt patch={patch} parkId={parkId} size={46} named={false} />
                      <Text {...fixed} style={styles.fieldName} numberOfLines={2}>{patch.name}</Text>
                    </View>
                  ))}
            </View>
          )}
        </View>
      ))}
    </View>
  );
}

const SKETCHES: Doodle[] = ['trail', 'mountains', 'signpost', 'pines', 'viewpoint', 'flowers'];
const SKETCH_PAPER = [colors.primaryTint, colors.skyTint, colors.roseTint];

/** For a trail with no mapped line: trails next to each other get different drawings. */
function TrailSketch({ n }: { n: number }) {
  return (
    <View style={[styles.sketch, { backgroundColor: SKETCH_PAPER[n % SKETCH_PAPER.length] }]}>
      <Image source={DOODLE_ART[SKETCHES[n % SKETCHES.length]]} style={styles.sketchArt} resizeMode="contain" />
    </View>
  );
}

interface PieceProps {
  totals?: Totals;
  /** The trip's dates, for the postmark. */
  dates: string;
  piece: Piece;
  parkId: string;
  seed: number;
  units: Units;
  onTrail: (trail: TripTrailEntry) => void;
}

function PieceContent({ piece, parkId, seed, units, totals, dates, onTrail }: PieceProps): React.ReactElement {
  switch (piece.type) {
    case 'stamp':
      return (
        <View style={[styles.stampRing, { borderRadius: piece.width / 2 }]}>
          <ParkIcon parkId={parkId} size={piece.width - 12} />
        </View>
      );
    case 'postmark':
      return <Postmark parkId={parkId} date={dates} scale={piece.width / POSTMARK.width} />;
    case 'doodle':
      return <Image source={DOODLE_ART[piece.art]} style={styles.doodle} resizeMode="contain" />;
    case 'photo':
      return <Snapshot photo={piece.photo} n={seed} width={piece.width} style={styles.grow} />;
    case 'patch':
      return (
        <View style={styles.sticker} accessibilityLabel={patchName(piece.patch)}>
          <PatchArt patch={piece.patch} parkId={parkId} size={piece.width} />
        </View>
      );
    case 'trail': {
      const t = piece.trail;
      return (
        <TouchableOpacity style={styles.tile} onPress={() => onTrail(t)} disabled={!t.trailId} activeOpacity={0.7}>
          <TrailThumb trailId={t.trailId} size={84} fallback={<TrailSketch n={seed} />} />
          <Text {...fixed} style={styles.tileName} numberOfLines={piece.stats ? 2 : 3}>{t.name}</Text>
          {piece.stats ? <Text {...fixed} style={styles.tileStats} numberOfLines={1}>{distance(t, units)}</Text> : null}
        </TouchableOpacity>
      );
    }
    case 'scrawl':
      return (
        <View style={styles.scrawlWrap}>
          <Text {...fixed} style={styles.scrawl} numberOfLines={2}>
            {[distance(piece.trail, units), piece.trail.elevationGainFt ? `${formatElevation(piece.trail.elevationGainFt, units)} up` : ''].filter(Boolean).join(', ') || 'We hiked it'}!
          </Text>
        </View>
      );
    case 'note':
      return (
        <View style={styles.note}>
          {Array.from({ length: piece.lines }, (_, i) => (
            <View key={i} style={[styles.rule, { top: NOTE_TOP + (i + 1) * NOTE_LINE - 2 }]} />
          ))}
          <Text {...fixed} style={styles.noteText} numberOfLines={piece.lines}>
            {piece.text.split('\n').map((line, i) => {
              const day = line.match(DAY_LABEL)?.[0] ?? '';
              return (
                <React.Fragment key={i}>
                  {i ? '\n' : ''}
                  {day ? <Text style={styles.noteDay}>{day}</Text> : null}
                  {line.slice(day.length)}
                </React.Fragment>
              );
            })}
          </Text>
        </View>
      );
    case 'field-notes':
      return <FieldNotes rows={piece.rows} parkId={parkId} totals={totals} units={units} onTrail={onTrail} />;
  }
}

export function PageNumber({ label }: { label: string }) {
  return <Text {...fixed} style={styles.pageNumber}>{label}</Text>;
}

export function TripCover({ parkId, name, place, dates, detail, rating, patches, height }: {
  parkId: string;
  name: string;
  place: string;
  dates: string;
  detail: string;
  rating: number;
  /** The best of the trip, sewn on. */
  patches: BookPatch[];
  height: number;
}) {
  const roomy = height > 540;
  return (
    <View style={styles.cover}>
      <View style={styles.coverWindow}>
        <Image source={getParkScene(parkId)} style={styles.coverArt} resizeMode="cover" />
        <Leather art />
      </View>
      <View style={styles.coverCloth}>
        <Leather />
        <ParkIcon parkId={parkId} size={roomy ? 96 : 72} ring={4} style={[styles.coverIcon, { marginTop: roomy ? -50 : -40 }]} />
        <Text {...fixed} style={styles.coverName} numberOfLines={2}>{name}</Text>
        {roomy ? <Text {...fixed} style={styles.coverPlace} numberOfLines={1}>{place}</Text> : null}
        <CoverRule />
        <Text {...fixed} style={styles.coverDates}>{dates}</Text>
        <Text {...fixed} style={styles.coverDetail}>{detail}</Text>
        {patches.length ? (
          <View style={[styles.coverPatches, !(rating && roomy) && styles.coverFoot]}>
            {patches.map((patch, i) => (
              <View key={`${patch.kind}-${patch.name}-${patch.label ?? ''}`} style={[styles.coverPatch, tilt(i), { marginTop: i % 2 ? 8 : 0 }]}>
                <PatchArt patch={patch} parkId={parkId} size={50} named={false} />
              </View>
            ))}
          </View>
        ) : rating || !roomy ? null : <Image source={DOODLE_ART.mountains} style={styles.coverDoodle} resizeMode="contain" />}
        {rating && (roomy || !patches.length) ? <Text {...fixed} style={styles.coverStars} accessibilityLabel={`${rating} of 5 stars`}>{'★'.repeat(Math.round(rating))}</Text> : null}
      </View>
      <Binding spine={18} />
    </View>
  );
}

/** A pressed line with a small diamond in the middle. */
export function CoverRule() {
  return (
    <View style={styles.coverRule}>
      <View style={styles.coverLine} />
      <View style={styles.coverDiamond} />
      <View style={styles.coverLine} />
    </View>
  );
}

export function SpreadPage({ spread, parkId, title, subtitle, pageLabel, seed, units, totals, dates, onTrail }: {
  totals?: Totals;
  dates: string;
  spread: Spread;
  parkId: string;
  title: string;
  subtitle: string;
  pageLabel: string;
  seed: number;
  units: Units;
  onTrail: (trail: TripTrailEntry) => void;
}) {
  return (
    <View style={styles.sheet}>
      <PagePaper />
      {spread.painting ? (
        <Image source={getParkScene(parkId)} style={[styles.painting, { height: PAGE_HEADER + spread.painting }]} resizeMode="cover" />
      ) : null}
      <View style={styles.header}>
        <View style={[styles.headerRow, spread.painting ? styles.headerPill : null]}>
          <ParkIcon parkId={parkId} size={44} />
          <View style={styles.grow}>
            <Text {...fixed} style={styles.headerTitle} numberOfLines={1}>{title}</Text>
            <Text {...fixed} style={styles.meta} numberOfLines={1}>{subtitle}</Text>
          </View>
          {spread.rating && !spread.part ? <Stars rating={spread.rating} /> : null}
        </View>
      </View>
      <View style={styles.body}>
        {spread.pieces.map((piece, i) => (
          <View
            key={i}
            style={[
              styles.piece,
              { left: PAGE_PADDING + piece.x, top: piece.y, width: piece.width, height: piece.height, zIndex: piece.layer },
              turn(piece.tilt),
            ]}
          >
            <PieceContent piece={piece} parkId={parkId} seed={seed + i} units={units} totals={totals} dates={dates} onTrail={onTrail} />
          </View>
        ))}
      </View>
      <PageNumber label={pageLabel} />
    </View>
  );
}

// Shadows don't show on the dark theme's pages, so things stuck to them are a lighter paper.
export const CARD = activeTheme().dark ? colors.skyTint : colors.surface;

const styles = StyleSheet.create({
  sheet: { flex: 1, backgroundColor: colors.surface },
  grow: { flex: 1 },
  paper: { ...StyleSheet.absoluteFillObject, width: '100%', height: '100%' },
  doodle: { width: '100%', height: '100%', opacity: 0.9 },
  meta: { ...typography.caption, color: colors.textSecondary },
  header: { height: PAGE_HEADER, justifyContent: 'center', paddingHorizontal: PAGE_PADDING },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  headerPill: { backgroundColor: colors.surface, borderRadius: radius.full, paddingVertical: spacing.xs, paddingLeft: spacing.xs, paddingRight: spacing.lg, ...shadows.md },
  painting: { position: 'absolute', top: 0, left: 0, width: '100%' },
  headerTitle: { ...typography.h4, color: colors.textPrimary },
  body: { flex: 1 },
  piece: { position: 'absolute' },
  pageNumber: { ...typography.caption, color: colors.textMuted, height: PAGE_FOOTER, textAlign: 'right', paddingRight: PAGE_PADDING, paddingTop: spacing.xs },

  snapshot: { backgroundColor: CARD, padding: PHOTO_BORDER, ...shadows.md },
  snapshotImage: { flex: 1, width: '100%', backgroundColor: colors.surfaceWarm },
  caption: { ...typography.labelSmall, lineHeight: CAPTION_LINE, color: colors.textPrimary, textAlign: 'center' },
  tape: { position: 'absolute', width: 62, height: 18 },
  tapeTop: { top: -9, alignSelf: 'center' },
  tapeTopLeft: { top: 1, left: -18, transform: [{ rotate: '-42deg' }] },
  tapeTopRight: { top: 1, right: -18, transform: [{ rotate: '42deg' }] },
  tapeBottomRight: { bottom: 1, right: -18, transform: [{ rotate: '-42deg' }] },

  stampRing: { flex: 1, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.orange, alignItems: 'center', justifyContent: 'center' },
  sticker: { ...shadows.md, borderRadius: radius.full },
  homemade: { backgroundColor: colors.cream, borderWidth: 3, borderColor: colors.brown, alignItems: 'center', justifyContent: 'center' },
  homemadeStitch: { position: 'absolute', top: 2, left: 2, right: 2, bottom: 2, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.brown },
  homemadeTag: { position: 'absolute', bottom: 0, left: -16, right: -16, alignItems: 'center' },
  homemadeName: { ...typography.caption, fontFamily: typography.labelBold.fontFamily, color: colors.textPrimary, backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.brown, borderRadius: radius.sm, overflow: 'hidden', paddingHorizontal: 5, lineHeight: 13, textAlign: 'center' },

  tile: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: CARD, borderRadius: radius.md, ...shadows.md },
  tileName: { ...typography.labelSmall, color: colors.textPrimary, paddingHorizontal: 6, lineHeight: 15, marginTop: 3, textAlign: 'center' },
  sketch: { width: 84, height: 84, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  sketchArt: { width: 74, height: 58 },
  tileStats: { ...typography.caption, color: colors.textSecondary, lineHeight: 13 },
  scrawlWrap: { flex: 1, justifyContent: 'flex-end', alignItems: 'flex-start' },
  scrawl: { ...typography.h5, color: colors.primary, borderBottomWidth: 3, borderBottomColor: colors.orange },
  note: { flex: 1, backgroundColor: CARD, paddingHorizontal: NOTE_SIDE, paddingTop: NOTE_TOP, ...shadows.md },
  noteText: { ...typography.body, color: colors.textPrimary, lineHeight: NOTE_LINE },
  noteDay: { fontFamily: typography.h5.fontFamily, color: colors.primary },
  rule: { position: 'absolute', left: NOTE_SIDE, right: NOTE_SIDE, height: 1, backgroundColor: colors.divider },


  field: { flex: 1, backgroundColor: CARD, paddingHorizontal: spacing.lg, paddingVertical: FIELD_PADDING, ...shadows.md },
  fieldTape: { position: 'absolute', top: -10, alignSelf: 'center', width: 90, height: 26 },
  fieldStats: { flexDirection: 'row' },
  fieldStat: { flex: 1, alignItems: 'center' },
  fieldValue: { ...typography.h4, color: colors.textPrimary },
  fieldHeading: { ...typography.h5, color: colors.primary, paddingTop: spacing.sm },
  fieldLine: { borderBottomWidth: 1, borderBottomColor: colors.divider, justifyContent: 'center' },
  fieldTrail: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  fieldText: { ...typography.body, color: colors.textPrimary, flexShrink: 1 },
  rigid: { flexShrink: 0 },
  fieldBadges: { flex: 1, flexDirection: 'row', paddingTop: spacing.xs },
  fieldItem: { width: '25%', alignItems: 'center', gap: 2 },
  fieldBadge: { width: 52, height: 60 },
  fieldName: { ...typography.caption, lineHeight: 13, color: colors.textSecondary, textAlign: 'center' },

  postmark: { ...POSTMARK, transformOrigin: 'top left', flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', opacity: 0.75 },
  postmarkWaves: { marginRight: -6 },
  postmarkRing: { width: 118, height: 118, borderRadius: 59, borderWidth: 3, borderColor: colors.brown, padding: 4 },
  postmarkInner: { flex: 1, borderRadius: 52, borderWidth: 1, borderColor: colors.brown, alignItems: 'center', justifyContent: 'center', gap: 3, paddingHorizontal: 9 },
  postmarkName: { ...typography.h5, color: colors.brown, textAlign: 'center' },
  postmarkSmall: { ...typography.caption, fontFamily: typography.labelBold.fontFamily, fontSize: fontSizes.xs - 2, letterSpacing: 0.6, color: colors.brown, textAlign: 'center' },

  cover: { flex: 1, backgroundColor: colors.primary },
  // The paintings are 3:2, so a window no taller than this keeps them close to their own size.
  coverWindow: { width: '100%', height: '50%', borderBottomWidth: 5, borderBottomColor: colors.surface },
  coverArt: { width: '100%', height: '100%' },
  coverCloth: { flex: 1, alignItems: 'center', paddingHorizontal: PAGE_PADDING },
  coverIcon: { marginBottom: spacing.xs },
  coverName: { ...typography.h2, color: colors.onPrimary, textAlign: 'center' },
  coverPlace: { ...typography.labelSmall, color: colors.onPrimary, opacity: 0.85 },
  coverRule: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginVertical: spacing.sm },
  coverLine: { width: 56, height: 1.5, backgroundColor: colors.onPrimary, opacity: 0.55 },
  coverDiamond: { width: 7, height: 7, backgroundColor: colors.onPrimary, opacity: 0.75, transform: [{ rotate: '45deg' }] },
  coverDates: { ...typography.labelBold, color: colors.onPrimary },
  coverDetail: { ...typography.caption, color: colors.onPrimary, opacity: 0.85 },
  coverPatches: { flexDirection: 'row', gap: spacing.xs, marginTop: 'auto', marginBottom: spacing.sm },
  coverFoot: { marginBottom: spacing.xl },
  coverPatch: { borderRadius: radius.full, ...shadows.md },
  coverDoodle: { width: 120, height: 84, marginTop: 'auto', marginBottom: spacing.xl },
  coverStars: { ...typography.h5, color: colors.onPrimary, letterSpacing: 4, marginBottom: spacing.lg },
});
