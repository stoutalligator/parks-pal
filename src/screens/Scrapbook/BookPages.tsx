import React from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity, ImageSourcePropType } from 'react-native';
import { colors, spacing, radius, shadows, typography } from '@/theme';
import { getParkScene } from '@/data/parkImages';
import { getBadgeImage } from '@/data/badgeImages';
import { ACTIVITY_PATCHES, WEATHER_PATCHES } from '@/data/patches';
import { ANIMAL_ART } from '@/data/animalArt';
import { PLANT_ART } from '@/data/plantArt';
import { NOTE_LINE, NOTE_TOP, CAPTION_HEIGHT, FIELD_PADDING, FIELD_ROW, FieldRow, BookPatch, BookPhoto, Piece, Spread, Doodle } from '@/data/scrapbookPages';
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

function patchArt({ kind, name }: BookPatch): ImageSourcePropType | undefined {
  if (kind === 'activity') return ACTIVITY_PATCHES[name as keyof typeof ACTIVITY_PATCHES];
  if (kind === 'weather') return WEATHER_PATCHES[name as WeatherType];
  return kind === 'animal' ? ANIMAL_ART[name] : PLANT_ART[name];
}

const WEATHER_NAMES: Partial<Record<WeatherType, string>> = {
  PartlyCloudy: 'Partly cloudy',
  FlashFlood: 'Flash flood',
  ExtremeHeat: 'Extreme heat',
  Foggy: 'Foggy',
};

const patchName = (p: BookPatch) => (p.kind === 'weather' ? WEATHER_NAMES[p.name as WeatherType] ?? p.name : p.name);

export function PatchArt({ patch, size }: { patch: BookPatch; size: number }) {
  const art = patchArt(patch);
  const round = { width: size, height: size, borderRadius: size / 2 };
  return art ? (
    <Image source={art} style={round} />
  ) : (
    <View style={[round, styles.plain]}>
      <Text {...fixed} style={styles.plainLetter}>{patch.name.slice(0, 1).toUpperCase()}</Text>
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

export function hasArt(patch: BookPatch): boolean {
  return !!patchArt(patch);
}

const TILTS = [-2.5, 2, -1.5, 3];
const turn = (degrees: number) => ({ transform: [{ rotate: `${degrees}deg` }] });
const tilt = (n: number) => turn(TILTS[n % TILTS.length]);

export function Snapshot({ photo, n, captioned = true, style }: { photo: BookPhoto; n: number; captioned?: boolean; style?: object }) {
  return (
    <View style={[styles.snapshot, style]}>
      <Image source={{ uri: photo.uri }} style={styles.snapshotImage} resizeMode="cover" />
      {captioned && photo.caption ? <Text {...fixed} style={styles.caption} numberOfLines={1}>{photo.caption}</Text> : null}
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

function FieldNotes({ rows, totals, units, onTrail }: { rows: FieldRow[]; totals?: Totals; units: Units; onTrail: (trail: TripTrailEntry) => void }) {
  const stats = totals
    ? [
        { value: String(totals.days), label: totals.days === 1 ? 'day' : 'days' },
        { value: convertMiles(totals.miles, units).toFixed(1), label: distanceLabel(units) === 'mi' ? 'miles' : 'km' },
        { value: Math.round(convertFeet(totals.climbFt, units)).toLocaleString(), label: `${elevationLabel(units)} climb` },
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
              {row.badgeIds.map((id, n) => (
                <Image key={id} source={getBadgeImage(id, 'small')} style={[styles.fieldBadge, tilt(n + 1)]} resizeMode="contain" />
              ))}
            </View>
          )}
        </View>
      ))}
    </View>
  );
}

interface PieceProps {
  totals?: Totals;
  piece: Piece;
  parkId: string;
  seed: number;
  units: Units;
  onTrail: (trail: TripTrailEntry) => void;
}

function PieceContent({ piece, parkId, seed, units, totals, onTrail }: PieceProps): React.ReactElement {
  switch (piece.type) {
    case 'stamp':
      return (
        <View style={[styles.stampRing, { borderRadius: piece.width / 2 }]}>
          <ParkIcon parkId={parkId} size={piece.width - 12} />
        </View>
      );
    case 'doodle':
      return <Image source={DOODLE_ART[piece.art]} style={styles.doodle} resizeMode="contain" />;
    case 'photo':
      return <Snapshot photo={piece.photo} n={seed} style={styles.grow} />;
    case 'patch':
      return patchArt(piece.patch) ? (
        <View style={styles.sticker} accessibilityLabel={patchName(piece.patch)}>
          <PatchArt patch={piece.patch} size={piece.width} />
        </View>
      ) : (
        // Something they added themselves has no art, so it gets a written label.
        <View style={styles.label}>
          <Text {...fixed} style={styles.plainName} numberOfLines={3}>{piece.patch.name}</Text>
        </View>
      );
    case 'trail': {
      const t = piece.trail;
      return (
        <TouchableOpacity style={styles.tile} onPress={() => onTrail(t)} disabled={!t.trailId} activeOpacity={0.7}>
          <TrailThumb trailId={t.trailId} size={piece.width - 40} />
          <Text {...fixed} style={styles.tileName} numberOfLines={piece.stats ? 1 : 2}>{t.name}</Text>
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
          <Text {...fixed} style={styles.noteText} numberOfLines={piece.lines}>{piece.text}</Text>
        </View>
      );
    case 'field-notes':
      return <FieldNotes rows={piece.rows} totals={totals} units={units} onTrail={onTrail} />;
  }
}

export function PageNumber({ label }: { label: string }) {
  return <Text {...fixed} style={styles.pageNumber}>{label}</Text>;
}

export function TripCover({ parkId, name, dates, detail }: { parkId: string; name: string; dates: string; detail: string }) {
  return (
    <View style={styles.cover}>
      <View style={styles.coverWindow}>
        <Image source={getParkScene(parkId)} style={styles.coverArt} resizeMode="cover" />
        <Leather art />
      </View>
      <View style={styles.coverCloth}>
        <Leather />
        <ParkIcon parkId={parkId} size={96} ring={4} style={styles.coverIcon} />
        <Text {...fixed} style={styles.coverName} numberOfLines={2}>{name}</Text>
        <Text {...fixed} style={styles.coverDates}>{dates}</Text>
        <Text {...fixed} style={styles.coverDetail}>{detail}</Text>
      </View>
      <Binding spine={18} />
    </View>
  );
}

export function SpreadPage({ spread, parkId, title, subtitle, pageLabel, seed, units, totals, onTrail }: {
  totals?: Totals;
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
            <PieceContent piece={piece} parkId={parkId} seed={seed + i} units={units} totals={totals} onTrail={onTrail} />
          </View>
        ))}
      </View>
      <PageNumber label={pageLabel} />
    </View>
  );
}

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

  snapshot: { backgroundColor: colors.surface, padding: 6, ...shadows.md },
  snapshotImage: { flex: 1, width: '100%', backgroundColor: colors.surfaceWarm },
  caption: { ...typography.labelBold, color: colors.textPrimary, textAlign: 'center', height: CAPTION_HEIGHT - 6 },
  tape: { position: 'absolute', width: 62, height: 18 },
  tapeTop: { top: -9, alignSelf: 'center' },
  tapeTopLeft: { top: 1, left: -18, transform: [{ rotate: '-42deg' }] },
  tapeTopRight: { top: 1, right: -18, transform: [{ rotate: '42deg' }] },
  tapeBottomRight: { bottom: 1, right: -18, transform: [{ rotate: '-42deg' }] },

  stampRing: { flex: 1, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.orange, alignItems: 'center', justifyContent: 'center' },
  sticker: { ...shadows.md, borderRadius: radius.full },
  plain: { backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  plainLetter: { ...typography.h5, color: colors.brown },
  label: { alignSelf: 'center', marginTop: '22%', minWidth: '100%', backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.tan, borderRadius: radius.sm, paddingVertical: 4, ...shadows.sm },
  plainName: { ...typography.caption, color: colors.brown, textAlign: 'center', lineHeight: 13, paddingHorizontal: 3 },

  tile: { flex: 1, alignItems: 'center', backgroundColor: colors.surface, borderRadius: radius.md, paddingTop: 6, ...shadows.md },
  tileName: { ...typography.caption, color: colors.textPrimary, paddingHorizontal: 4, lineHeight: 14 },
  tileStats: { ...typography.caption, color: colors.textSecondary, lineHeight: 13 },
  scrawlWrap: { flex: 1, justifyContent: 'flex-end', alignItems: 'flex-start' },
  scrawl: { ...typography.h5, color: colors.primary, borderBottomWidth: 3, borderBottomColor: colors.orange },
  note: { flex: 1, backgroundColor: colors.surface, paddingHorizontal: spacing.md, paddingTop: NOTE_TOP, ...shadows.md },
  noteText: { ...typography.body, color: colors.textPrimary, lineHeight: NOTE_LINE },
  rule: { position: 'absolute', left: spacing.md, right: spacing.md, height: 1, backgroundColor: colors.divider },


  field: { flex: 1, backgroundColor: colors.surface, paddingHorizontal: spacing.lg, paddingVertical: FIELD_PADDING, ...shadows.md },
  fieldTape: { position: 'absolute', top: -10, alignSelf: 'center', width: 90, height: 26 },
  fieldStats: { flexDirection: 'row' },
  fieldStat: { flex: 1, alignItems: 'center' },
  fieldValue: { ...typography.h4, color: colors.textPrimary },
  fieldHeading: { ...typography.h5, color: colors.primary, paddingTop: spacing.sm },
  fieldLine: { borderBottomWidth: 1, borderBottomColor: colors.divider, justifyContent: 'center' },
  fieldTrail: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  fieldText: { ...typography.body, color: colors.textPrimary, flexShrink: 1 },
  rigid: { flexShrink: 0 },
  fieldBadges: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs },
  fieldBadge: { width: 52, height: 62 },

  cover: { flex: 1, backgroundColor: colors.primary },
  // The paintings are 3:2, so a window no taller than this keeps them close to their own size.
  coverWindow: { width: '100%', height: '56%', borderBottomWidth: 5, borderBottomColor: colors.surface },
  coverArt: { width: '100%', height: '100%' },
  coverCloth: { flex: 1, alignItems: 'center', paddingHorizontal: PAGE_PADDING },
  coverIcon: { marginTop: -50, marginBottom: spacing.sm },
  coverName: { ...typography.h2, color: colors.onPrimary, textAlign: 'center' },
  coverDates: { ...typography.labelBold, color: colors.onPrimary, marginTop: spacing.xs },
  coverDetail: { ...typography.caption, color: colors.onPrimary, opacity: 0.8 },
});
