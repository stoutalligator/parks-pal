import React from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity } from 'react-native';
import { colors, spacing, radius, shadows, typography } from '@/theme';
import { getParkScene } from '@/data/parkImages';
import { tripSummary, DOODLES } from '@/data/scrapbookPages';
import { Leather, Binding } from '@/screens/Scrapbook/Leather';
import ParkIcon from '@/screens/Scrapbook/ParkIcon';
import { PageNumber, PagePaper, PatchArt, Snapshot, hasArt, DOODLE_ART, PAGE_PADDING } from '@/screens/Scrapbook/BookPages';
import { Trip } from '@/types';

const fixed = { allowFontScaling: false } as const;

export const PARKS_PER_CONTENTS = 16;

const SIZES = [56, 46, 52, 42, 50];
const LIFT = [0, 10, -2, 8, 2];
const LEAN = [-9, 6, -3, 11, -7];

export function AllCover({ title, detail, parkIds }: { title: string; detail: string; parkIds: string[] }) {
  return (
    <View style={styles.cover}>
      <Leather />
      <Text {...fixed} style={styles.coverTitle} numberOfLines={3}>{title}</Text>
      <View style={styles.coverIcons}>
        {parkIds.slice(0, 5).map((id, i) => (
          <ParkIcon key={id} parkId={id} size={i === 0 ? 150 : 80} ring={3} />
        ))}
      </View>
      <Text {...fixed} style={styles.coverDetail}>{detail}</Text>
      <Binding spine={18} />
    </View>
  );
}

export function ContentsPage({ totals, parks, pageLabel, onPark }: {
  totals: { value: string; label: string }[];
  parks: { key: string; parkId: string; name: string; when: string; page: number }[];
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
        <View style={styles.grid}>
          {parks.map((p) => (
            <TouchableOpacity key={p.key} style={styles.cell} onPress={() => onPark(p.page)} activeOpacity={0.7}>
              <ParkIcon parkId={p.parkId} size={66} />
              <Text {...fixed} style={styles.cellName} numberOfLines={1}>{p.name}</Text>
              <Text {...fixed} style={styles.small}>{p.when}</Text>
            </TouchableOpacity>
          ))}
        </View>
        {parks.length <= 12 ? <Image source={DOODLE_ART.mountains} style={styles.foot} resizeMode="contain" /> : null}
      </View>
      <PageNumber label={pageLabel} />
    </View>
  );
}

function Handful({ trip, seed, style }: { trip: Trip; seed: number; style?: object }) {
  const patches = tripSummary(trip).patches.filter(hasArt);
  if (!patches.length) return null;
  return (
    <View style={[styles.patches, style]}>
      {patches.map((p, i) => {
        const n = (seed + i) % SIZES.length;
        return (
          <View key={`${p.kind}-${p.name}`} style={{ marginLeft: i ? 2 : 0, marginTop: LIFT[n], transform: [{ rotate: `${LEAN[n]}deg` }] }}>
            <PatchArt patch={p} size={SIZES[n]} />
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
export function PostcardsPage({ halves, seed, pageLabel }: { halves: Half[]; seed: number; pageLabel: string }) {
  return (
    <View style={styles.sheet}>
      <PagePaper />
      <View style={styles.cards}>
        {halves.map((h, i) => (
          <TouchableOpacity key={h.trip.id} style={[styles.postcard, halves.length === 1 && styles.postcardAlone, { transform: [{ rotate: `${(seed + i) % 2 ? 1.2 : -1.2}deg` }] }]} onPress={h.onOpen} activeOpacity={0.85} accessibilityLabel={`Open the ${h.name} book`}>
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
        {halves.length === 1 ? <Image source={DOODLE_ART[DOODLES[seed % DOODLES.length]]} style={styles.filler} resizeMode="contain" /> : null}
      </View>
      <PageNumber label={pageLabel} />
    </View>
  );
}

export function RollupPage({ trip, name, when, stats, seed, pageLabel, onOpen }: {
  trip: Trip;
  name: string;
  when: string;
  stats: string;
  seed: number;
  pageLabel: string;
  onOpen: () => void;
}) {
  const { photos, quote, quoteDay } = tripSummary(trip);
  return (
    <View style={styles.sheet}>
      <PagePaper />
      <View style={styles.band}>
        <Image source={getParkScene(trip.parkId)} style={styles.bandArt} resizeMode="cover" />
        <View style={styles.bandPlate}>
          <Text {...fixed} style={styles.bandName} numberOfLines={1}>{name}</Text>
          <Text {...fixed} style={styles.small}>{when}</Text>
        </View>
      </View>
      <ParkIcon parkId={trip.parkId} size={68} ring={4} style={styles.bandIcon} />
      <Text {...fixed} style={styles.stats} numberOfLines={1}>{stats}</Text>

      <View style={styles.photos}>
        <View style={styles.collage}>
          {photos.map((photo, i) => (
            <Snapshot
              key={photo.uri}
              photo={photo}
              n={seed + i}
              captioned={false}
              style={[
                photos.length === 1 ? styles.full : styles.half,
                photos.length > 2 && styles.short,
                { transform: [{ rotate: `${(seed + i) % 2 ? 2.5 : -2.5}deg` }] },
              ]}
            />
          ))}
          {photos.length === 3 ? <Image source={DOODLE_ART[DOODLES[seed % DOODLES.length]]} style={[styles.half, styles.short]} resizeMode="contain" /> : null}
        </View>
      </View>

      <Handful trip={trip} seed={seed} style={styles.overPhotos} />

      {quote ? (
        <View style={styles.quoteWrap}>
          <Text {...fixed} style={styles.quote} numberOfLines={2}>“{quote}”</Text>
          <Text {...fixed} style={styles.small}>{quoteDay ? `Day ${quoteDay}` : 'The whole trip'}</Text>
        </View>
      ) : null}

      <TouchableOpacity onPress={onOpen} hitSlop={8}>
        <Text {...fixed} style={styles.open}>Open this trip’s book ›</Text>
      </TouchableOpacity>
      <PageNumber label={pageLabel} />
    </View>
  );
}

const styles = StyleSheet.create({
  cover: { flex: 1, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'space-between', padding: spacing['2xl'] },
  coverTitle: { ...typography.h1, color: colors.onPrimary, textAlign: 'center' },
  coverIcons: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  coverDetail: { ...typography.labelBold, color: colors.onPrimary },

  sheet: { flex: 1, backgroundColor: colors.surface },
  small: { ...typography.caption, color: colors.textSecondary },
  contents: { flex: 1, padding: PAGE_PADDING, gap: spacing.md },
  heading: { ...typography.h3, color: colors.textPrimary, textAlign: 'center' },
  totals: { flexDirection: 'row', borderTopWidth: 2, borderBottomWidth: 2, borderColor: colors.textPrimary, paddingVertical: spacing.sm },
  total: { flex: 1, alignItems: 'center' },
  totalValue: { ...typography.h4, color: colors.textPrimary },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: spacing.md },
  cell: { width: '25%', alignItems: 'center' },
  cellName: { ...typography.caption, fontFamily: typography.labelBold.fontFamily, color: colors.textPrimary, marginTop: spacing.xs },

  band: { height: '22%' },
  bandArt: { width: '100%', height: '100%' },
  bandPlate: { position: 'absolute', left: PAGE_PADDING, bottom: spacing.sm, backgroundColor: colors.surface, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: spacing.xs, maxWidth: '68%', ...shadows.md },
  bandName: { ...typography.h4, color: colors.textPrimary },
  bandIcon: { position: 'absolute', right: PAGE_PADDING, top: '16%' },
  stats: { ...typography.labelSemiBold, color: colors.textSecondary, paddingHorizontal: PAGE_PADDING, paddingTop: spacing.md, paddingRight: 90 },
  photos: { flex: 1, padding: PAGE_PADDING },
  collage: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignContent: 'stretch' },
  full: { width: '100%', height: '100%' },
  half: { width: '52%', height: '100%', marginRight: '-2%' },
  short: { height: '52%', marginBottom: '-2%' },
  patches: { flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-start', zIndex: 2 },
  overPhotos: { marginTop: -38, marginBottom: spacing.sm },
  grow: { flex: 1 },
  foot: { alignSelf: 'center', width: 200, height: 150, marginTop: 'auto' },
  cards: { flex: 1, padding: PAGE_PADDING, gap: spacing.lg },
  postcardAlone: { flexGrow: 1 },
  postcard: { flex: 1, backgroundColor: colors.surface, padding: 8, ...shadows.md },
  postArt: { flex: 1, overflow: 'hidden' },
  postPicture: { width: '100%', height: '100%' },
  postWords: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingTop: spacing.sm },
  postPatches: { position: 'absolute', left: 14, bottom: 52, justifyContent: 'flex-start' },
  filler: { width: '100%', height: '28%' },
  count: { position: 'absolute', right: -6, bottom: -2, backgroundColor: colors.primary, borderRadius: radius.full, paddingHorizontal: 5 },
  countText: { ...typography.caption, color: colors.onPrimary },
  quoteWrap: { alignItems: 'center', paddingHorizontal: PAGE_PADDING, marginBottom: spacing.sm },
  quote: { ...typography.h5, color: colors.textPrimary, textAlign: 'center' },
  open: { ...typography.labelSemiBold, color: colors.primary, textAlign: 'center' },
});
