import React, { useState } from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity } from 'react-native';
import { colors, spacing, radius, shadows, typography } from '@/theme';
import { Badge, ExplorerGoal, ExplorerStyle, Park, Trip, Units, UserStats } from '@/types';
import { getParkById } from '@/data/parks';
import { getParkScene } from '@/data/parkImages';
import { getBadgeImage } from '@/data/badgeImages';
import { ACTIVITY_PATCHES, STYLE_PATCHES } from '@/data/patches';
import { goalProgress } from '@/data/goalProgress';
import { dayCountBetween, daysUntil, formatDateRange, parseLocalDate, todayDateString } from '@/utils/dates';
import { formatDistance, formatElevation } from '@/utils/units';
import PressableScale from '@/components/PressableScale';
import FeltBoard from '@/components/FeltBoard';
import ParkIcon from '@/screens/Scrapbook/ParkIcon';
import { Leather, Binding } from '@/screens/Scrapbook/Leather';

const COVER_HEIGHT = 210;
const logged = (trips: Trip[]) => trips.filter((t) => t.tripType === 'logged').sort((a, b) => b.startDate.localeCompare(a.startDate));
const monthYear = (date: string, month: 'short' | 'long') =>
  parseLocalDate(date).toLocaleDateString('en-US', { month, year: 'numeric' });
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
const turn = (degrees: number) => ({ transform: [{ rotate: `${degrees}deg` }] });

function Heading({ title, link, onPress }: { title: string; link: string; onPress: () => void }) {
  return (
    <TouchableOpacity style={styles.heading} onPress={onPress} accessibilityRole="button" accessibilityLabel={`${title}, ${link}`}>
      <Text style={styles.headingTitle}>{title}</Text>
      <Text style={styles.headingLink}>{link} ›</Text>
    </TouchableOpacity>
  );
}

export function ProfileHeader({ topInset, onSettings, name, cover, avatar, trips, parks, explorerStyle, goal, onCover, onAvatar, onStyle, onGoal }: {
  topInset: number;
  onSettings: () => void;
  name: string;
  cover: number;
  avatar: number;
  trips: Trip[];
  parks: Park[];
  explorerStyle?: ExplorerStyle;
  goal?: ExplorerGoal;
  onCover: () => void;
  onAvatar: () => void;
  onStyle: () => void;
  onGoal: () => void;
}) {
  const first = logged(trips).pop();
  const since = first ? monthYear(first.startDate, 'long') : null;
  const subtitle = explorerStyle
    ? [explorerStyle, since && `since ${since}`].filter(Boolean).join(' · ')
    : since && `Exploring since ${since}`;
  const progress = goalProgress(goal, parks, trips, new Date().getFullYear());
  const percent = progress.total ? Math.min(100, Math.round((progress.value / progress.total) * 100)) : 0;
  const visited = parks.filter((p) => p.status === 'visited').length;
  const allTime = progress.label === 'parks' ? `${percent}%` : `${visited} of ${parks.length} all time`;
  return (
    <View>
        <View style={[styles.cover, { height: COVER_HEIGHT + topInset }]}>
          <Image source={cover} style={styles.coverArt} resizeMode="cover" />
          {explorerStyle ? (
            <TouchableOpacity style={[styles.stylePatch, { top: topInset + spacing.sm }]} onPress={onStyle} hitSlop={10} accessibilityLabel={`${explorerStyle}, change explorer style`}>
              <Image source={STYLE_PATCHES[explorerStyle]} style={styles.stylePatchArt} />
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity style={[styles.gear, { top: topInset + spacing.sm }]} onPress={onSettings} accessibilityLabel="Settings">
            <Image source={require('@/assets/icons/icon-settings.png')} style={styles.gearIcon} resizeMode="contain" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.chip} onPress={onCover} hitSlop={10} accessibilityLabel="Change cover">
            <Image source={require('@/assets/icons/icon-photos.png')} style={styles.chipIcon} />
            <Text style={styles.chipText}>Cover</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.who}>
          <TouchableOpacity style={styles.pal} onPress={onAvatar} activeOpacity={0.85} accessibilityLabel="Change pal">
            <Image source={avatar} style={styles.palArt} resizeMode="contain" />
            <View style={styles.pencil}>
              <Text style={styles.pencilText}>✎</Text>
            </View>
          </TouchableOpacity>
          <View style={styles.grow}>
            <Text style={styles.name} numberOfLines={1}>{name}</Text>
            {subtitle ? <Text style={styles.since}>{subtitle}</Text> : null}
          </View>
        </View>
        <TouchableOpacity style={styles.progress} onPress={onGoal} activeOpacity={0.8} accessibilityLabel={`${progress.value}${progress.total ? ` of ${progress.total}` : ''} ${progress.label}, change goal`}>
          <View style={styles.progressRow}>
            <Text style={styles.progressText}>
              <Text style={styles.progressNumber}>{progress.value}</Text>
              {progress.total ? ` of ${progress.total}` : ''} {progress.label}
            </Text>
            <Text style={styles.progressText}>{allTime}</Text>
          </View>
          {progress.total ? (
            <View style={styles.meter}>
              <View style={[styles.meterFill, { width: `${percent}%` }]} />
            </View>
          ) : null}
        </TouchableOpacity>
    </View>
  );
}

export function NextUp({ trips, onOpen, onPlan }: { trips: Trip[]; onOpen: (tripId: string) => void; onPlan: () => void }) {
  const today = todayDateString();
  const next = trips
    .filter((t) => t.tripType === 'planned' && t.endDate >= today)
    .sort((a, b) => a.startDate.localeCompare(b.startDate))[0];
  if (!next) {
    return (
      <PressableScale onPress={onPlan} style={[styles.card, styles.row]}>
        <Image source={require('@/assets/mascot/mascot-thinking.png')} style={styles.mascot} resizeMode="contain" />
        <View style={styles.grow}>
          <Text style={styles.rowTitle}>Where to next?</Text>
          <Text style={styles.rowDetail}>Plan a trip and count down to it.</Text>
        </View>
        <Text style={styles.headingLink}>›</Text>
      </PressableScale>
    );
  }
  const days = daysUntil(next.startDate);
  return (
    <PressableScale onPress={() => onOpen(next.id)} style={[styles.card, styles.row]}>
      <ParkIcon parkId={next.parkId} size={52} ring={3} />
      <View style={styles.grow}>
        <Text style={styles.eyebrow}>NEXT UP</Text>
        <Text style={styles.rowTitle} numberOfLines={1}>{getParkById(next.parkId)?.name ?? 'Trip'}</Text>
        <Text style={styles.rowDetail}>{formatDateRange(next.startDate, next.endDate)}</Text>
      </View>
      <View style={styles.countdown}>
        {days > 0 ? (
          <>
            <Text style={styles.countdownNumber}>{days}</Text>
            <Text style={styles.rowDetail}>{days === 1 ? 'day' : 'days'}</Text>
          </>
        ) : (
          <Text style={styles.countdownNow}>Now</Text>
        )}
      </View>
    </PressableScale>
  );
}

export function Shelf({ trips, onAll, onBook, onLog }: { trips: Trip[]; onAll: () => void; onBook: (tripId?: string) => void; onLog: () => void }) {
  const books = logged(trips);
  return (
    <View style={styles.section}>
      <Heading title="Scrapbooks" link={books.length ? `All ${books.length + 1}` : 'All'} onPress={onAll} />
      <View>
        <View style={styles.books}>
          {books.length ? (
            <PressableScale onPress={() => onBook()} containerStyle={styles.slot} style={[styles.book, styles.pinned]} accessibilityLabel="All our parks scrapbook">
              <Leather round={radius.md} />
              <Binding spine={9} />
              <View style={styles.ribbon}>
                <Text style={styles.ribbonText}>Pinned</Text>
              </View>
              <View style={styles.pinnedText}>
                <Text style={styles.pinnedTitle}>All our parks</Text>
                <Text style={styles.pinnedDetail}>{plural(books.length, 'trip')}</Text>
              </View>
            </PressableScale>
          ) : (
            <PressableScale onPress={onLog} containerStyle={styles.slot} style={[styles.book, styles.pinned]}>
              <Leather round={radius.md} />
              <Binding spine={9} />
              <View style={styles.pinnedText}>
                <Text style={styles.pinnedTitle}>Your first book</Text>
                <Text style={styles.pinnedDetail}>Log a trip</Text>
              </View>
            </PressableScale>
          )}
          {[0, 1].map((i) => {
            const trip = books[i];
            if (!trip) return <View key={i} style={styles.slot} />;
            const name = getParkById(trip.parkId)?.name ?? 'Trip';
            return (
              <PressableScale
                key={trip.id}
                onPress={() => onBook(trip.id)}
                containerStyle={i ? [styles.slot, turn(4)] : styles.slot}
                style={[styles.book, i ? styles.bookTall : styles.bookShort]}
                accessibilityLabel={`${name} scrapbook`}
              >
                <View style={styles.bookClip}>
                  <Image source={getParkScene(trip.parkId)} style={styles.coverArt} resizeMode="cover" />
                  <Leather art />
              <Binding spine={9} />
                  <ParkIcon parkId={trip.parkId} size={38} ring={2} style={styles.bookIcon} />
                  <View style={styles.bookLabel}>
                    <Text style={styles.bookName} numberOfLines={1}>{name}</Text>
                    <Text style={styles.bookWhen}>{monthYear(trip.startDate, 'short')}</Text>
                  </View>
                </View>
              </PressableScale>
            );
          })}
        </View>
        <View style={styles.plank} />
      </View>
    </View>
  );
}

// Places on the sash, measured on a 354 x 178 cloth and scaled to fit. Newest badge takes the first.
const SASH = { width: 354, height: 178 };
const BADGE_SPOTS = [
  { x: 132, y: 50, size: 100, tilt: 6 },
  { x: 14, y: 16, size: 100, tilt: -10 },
  { x: 250, y: 18, size: 90, tilt: 9 },
  { x: 62, y: 94, size: 76, tilt: 8 },
  { x: 224, y: 90, size: 78, tilt: -6 },
];
const PATCH_SPOTS = [
  { x: 108, y: 10, size: 52, tilt: 9 },
  { x: 208, y: 14, size: 48, tilt: -13 },
  { x: 12, y: 116, size: 52, tilt: -7 },
  { x: 292, y: 124, size: 46, tilt: 12 },
];

export function BadgeSash({ badges, trips, onPress }: { badges: Badge[]; trips: Trip[]; onPress: () => void }) {
  const [width, setWidth] = useState(0);
  const scale = width / SASH.width;
  const earned = badges.filter((b) => b.earned).sort((a, b) => (b.earnedDate ?? '').localeCompare(a.earnedDate ?? ''));
  const patches = [...new Set(logged(trips).flatMap((t) => t.activities))]
    .map((activity) => ACTIVITY_PATCHES[activity])
    .filter((art): art is number => !!art)
    .slice(0, PATCH_SPOTS.length);
  const share = (b: Badge) => (b.progress ?? 0) / (b.goal ?? 1);
  const next = badges.filter((b) => !b.earned && !b.secret).sort((a, b) => share(b) - share(a))[0];

  const spot = ({ x, y, size, tilt }: (typeof BADGE_SPOTS)[number]) => ({
    position: 'absolute' as const,
    left: x * scale,
    top: y * scale,
    width: size * scale,
    height: size * scale,
    ...turn(tilt),
  });

  return (
    <View style={styles.section}>
      <Heading title="Badges" link={`${earned.length} earned`} onPress={onPress} />
      <PressableScale onPress={onPress} accessibilityLabel="Your badges">
        <FeltBoard style={styles.sashBoard}>
          <View style={styles.sashArea} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
          {earned.length === 0 ? <Text style={styles.sashEmpty}>Your first badge goes here</Text> : null}
          {width > 0 && (
            <>
              {earned.slice(0, BADGE_SPOTS.length).map((b, i) => (
                <Image key={b.id} source={getBadgeImage(b.id, 'small')} style={spot(BADGE_SPOTS[i])} resizeMode="contain" />
              ))}
              {patches.map((art, i) => (
                <Image key={i} source={art} style={[spot(PATCH_SPOTS[i]), styles.roundArt]} />
              ))}
            </>
          )}
          </View>
        </FeltBoard>
      </PressableScale>
      {next ? (
        <PressableScale onPress={onPress} style={[styles.card, styles.row]}>
          <Image source={getBadgeImage(next.id, 'locked')} style={styles.nextArt} resizeMode="contain" />
          <View style={styles.grow}>
            <Text style={styles.nextTitle} numberOfLines={1}>Next: {next.name}</Text>
            <View style={styles.meter}>
              <View style={[styles.meterFill, { width: `${Math.round(share(next) * 100)}%` }]} />
            </View>
          </View>
          <Text style={styles.headingLink}>{next.progress ?? 0} of {next.goal ?? 1}</Text>
        </PressableScale>
      ) : null}
    </View>
  );
}

function Line({ value, label }: { value: string | number; label: string }) {
  return (
    <Text style={styles.line}>
      <Text style={styles.lineValue}>{value}</Text> {label}
    </Text>
  );
}

export function FieldNotesCard({ trips, stats, units, onPress }: { trips: Trip[]; stats: UserStats; units: Units; onPress: () => void }) {
  const books = logged(trips);
  const days = books.reduce((sum, t) => sum + dayCountBetween(t.startDate, t.endDate), 0);
  return (
    <View style={styles.section}>
      <PressableScale onPress={onPress} style={styles.note} accessibilityLabel="Field notes, open stats">
        <View style={styles.tape} />
        <View style={styles.heading}>
          <Text style={styles.headingTitle}>Field notes</Text>
          <Text style={styles.headingLink}>Stats ›</Text>
        </View>
        <View style={styles.quad}>
          <View style={styles.cell}><Line value={stats.totalTrips} label={stats.totalTrips === 1 ? 'trip' : 'trips'} /></View>
          <View style={styles.cell}><Line value={days} label={days === 1 ? 'day out' : 'days out'} /></View>
          <View style={styles.cell}><Line value={formatDistance(stats.totalMilesHiked, units)} label="hiked" /></View>
          <View style={styles.cell}><Line value={stats.statesVisited} label={stats.statesVisited === 1 ? 'state' : 'states'} /></View>
        </View>
        <View style={styles.ruled}><Line value={formatElevation(stats.totalElevationGain, units)} label="climbed" /></View>
        {books.some((t) => t.activities.length) ? (
          <View style={styles.ruled}>
            <Text style={styles.line}>
              Mostly out <Text style={styles.lineValue}>{stats.favoriteActivity.toLowerCase()}</Text>
            </Text>
          </View>
        ) : null}
        <Image source={ACTIVITY_PATCHES.Photography!} style={styles.notePatch} />
      </PressableScale>
    </View>
  );
}

export function BucketRow({ parks, onPress }: { parks: Park[]; onPress: () => void }) {
  const wished = parks.filter((p) => p.isFavorite);
  const shown = wished.slice(0, 3);
  return (
    <PressableScale onPress={onPress} style={[styles.card, styles.row]}>
      <View style={styles.grow}>
        <Text style={styles.headingTitle}>Bucket list</Text>
        <Text style={styles.rowDetail} numberOfLines={1}>
          {wished.length ? shown.map((p) => p.name).join(', ') + (wished.length > shown.length ? ` +${wished.length - shown.length}` : '') : 'Heart a park to save it here'}
        </Text>
      </View>
      <View style={styles.stack}>
        {shown.map((p, i) => (
          <ParkIcon key={p.id} parkId={p.id} size={48} ring={3} style={i ? styles.overlap : undefined} />
        ))}
      </View>
      <Text style={styles.headingLink}>›</Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.md },
  grow: { flex: 1 },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, ...shadows.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md },
  rowTitle: { ...typography.h5, color: colors.textPrimary },
  rowDetail: { ...typography.caption, color: colors.textSecondary },
  heading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headingTitle: { ...typography.h5, color: colors.textPrimary },
  headingLink: { ...typography.labelSmall, color: colors.sage },

  cover: { overflow: 'hidden' },
  coverArt: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  chip: { position: 'absolute', bottom: spacing.sm, right: spacing.xl, flexDirection: 'row', alignItems: 'center', gap: spacing.xs, backgroundColor: colors.surface, borderRadius: radius.full, paddingHorizontal: spacing.md, paddingVertical: spacing.xs, ...shadows.sm },
  stylePatch: { position: 'absolute', left: spacing.xl, ...turn(-10) },
  gear: { position: 'absolute', right: spacing.xl, width: 40, height: 40, borderRadius: radius.full, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', ...shadows.md },
  gearIcon: { width: 22, height: 22 },
  stylePatchArt: { width: 56, height: 56, borderRadius: radius.full },
  chipIcon: { width: 14, height: 14 },
  chipText: { ...typography.labelSmall, color: colors.textPrimary },
  who: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.md, paddingHorizontal: spacing.xl, marginTop: -30 },
  pal: { width: 92, height: 92, borderRadius: radius.full, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', ...shadows.md },
  palArt: { width: 68, height: 72 },
  pencil: { position: 'absolute', right: -2, bottom: -2, width: 28, height: 28, borderRadius: radius.full, backgroundColor: colors.primary, borderWidth: 2, borderColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  pencilText: { ...typography.labelSmall, color: colors.onPrimary },
  name: { ...typography.h2, color: colors.textPrimary },
  since: { ...typography.labelSmall, color: colors.textSecondary },
  progress: { paddingHorizontal: spacing.xl, paddingTop: spacing.md },
  progressRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: spacing.xs },
  progressText: { ...typography.labelSemiBold, color: colors.textPrimary },
  progressNumber: { ...typography.h4 },
  meter: { height: 8, borderRadius: radius.full, backgroundColor: colors.divider, overflow: 'hidden' },
  meterFill: { height: '100%', borderRadius: radius.full, backgroundColor: colors.primary },

  mascot: { width: 48, height: 48 },
  eyebrow: { ...typography.labelSmall, color: colors.orangeDark },
  countdown: { alignItems: 'center', minWidth: 52, paddingLeft: spacing.md, borderLeftWidth: 2, borderColor: colors.divider },
  countdownNumber: { ...typography.h2, color: colors.orange },
  countdownNow: { ...typography.h4, color: colors.orange },

  books: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.md, paddingHorizontal: spacing.xs },
  slot: { flex: 1 },
  book: { backgroundColor: colors.surface, borderTopLeftRadius: radius.sm, borderBottomLeftRadius: radius.sm, borderTopRightRadius: radius.md, borderBottomRightRadius: radius.md, ...shadows.lg },
  bookClip: { flex: 1, overflow: 'hidden', borderTopLeftRadius: radius.sm, borderBottomLeftRadius: radius.sm, borderTopRightRadius: radius.md, borderBottomRightRadius: radius.md },
  pinned: { height: 150, backgroundColor: colors.primary, justifyContent: 'flex-end', padding: spacing.md, paddingLeft: spacing.lg },
  bookShort: { height: 138 },
  bookTall: { height: 144 },
  ribbon: { position: 'absolute', top: 0, left: spacing.lg, backgroundColor: colors.orange, borderBottomLeftRadius: radius.sm, borderBottomRightRadius: radius.sm, paddingHorizontal: spacing.sm, paddingTop: spacing.sm, paddingBottom: spacing.xs },
  ribbonText: { ...typography.labelSmall, color: colors.textInverse },
  pinnedText: { gap: spacing.xs },
  pinnedTitle: { ...typography.h4, color: colors.onPrimary },
  pinnedDetail: { ...typography.labelSmall, color: colors.onPrimary },
  bookIcon: { position: 'absolute', top: spacing.xs, right: spacing.xs },
  bookLabel: { position: 'absolute', left: 9, right: 0, bottom: 0, backgroundColor: colors.surface, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs },
  bookName: { ...typography.labelSemiBold, color: colors.textPrimary },
  bookWhen: { ...typography.caption, color: colors.textSecondary },
  plank: { height: 12, borderRadius: radius.sm, backgroundColor: colors.tan, ...shadows.md },

  sashBoard: { padding: 0 },
  sashArea: { width: '100%', aspectRatio: SASH.width / SASH.height },
  sashEmpty: { ...typography.labelSemiBold, color: colors.textInverse, textAlign: 'center', marginTop: 70 },
  roundArt: { borderRadius: radius.full },
  nextArt: { width: 42, height: 42 },
  nextTitle: { ...typography.labelSemiBold, color: colors.textPrimary, marginBottom: spacing.xs },

  note: { backgroundColor: colors.surface, borderRadius: radius.sm, padding: spacing.lg, ...shadows.md, ...turn(0.8) },
  tape: { position: 'absolute', top: -9, alignSelf: 'center', width: 88, height: 20, backgroundColor: colors.orange, opacity: 0.6, ...turn(-4) },
  quad: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: spacing.xs },
  cell: { width: '47%', borderBottomWidth: 1, borderColor: colors.divider },
  ruled: { borderBottomWidth: 1, borderColor: colors.divider },
  line: { ...typography.body, color: colors.textPrimary, lineHeight: 32 },
  lineValue: { ...typography.h4, color: colors.primary },
  notePatch: { position: 'absolute', right: spacing.md, bottom: spacing.sm, width: 56, height: 56, borderRadius: radius.full, ...turn(12) },

  stack: { flexDirection: 'row' },
  overlap: { marginLeft: -spacing.lg },
});
