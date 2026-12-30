import React, { useRef, useState } from 'react';
import { View, Text, Image, StyleSheet, ScrollView, Modal, Pressable, Animated, Easing } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useApp } from '@/context/AppContext';
import { colors, spacing, radius, shadows, typography } from '@/theme';
import { getBadgeImage } from '@/data/badgeImages';
import { Badge, Trip, Units } from '@/types';
import { formatDistance, formatElevation } from '@/utils/units';
import { formatDateRange } from '@/utils/dates';
import { selectHaptic } from '@/utils/haptics';
import ScreenHeader from '@/components/ScreenHeader';
import SegmentedToggle from '@/components/SegmentedToggle';
import PressableScale from '@/components/PressableScale';
import Paper from '@/components/Paper';
import FeltBoard from '@/components/FeltBoard';

type Side = 'earned' | 'todo';

const TILT = [-6, 3, -2, 5, -4, 2, 6, -3, 4, -5];
const PER_ROW = 4;
const ROWS_SHOWN = 3;
const ROW_HEIGHT = 80;

const GROUPS: { title: string; has: (b: Badge) => boolean }[] = [
  { title: 'Parks visited', has: (b) => b.category === 'parks' },
  { title: 'Miles hiked', has: (b) => b.id.startsWith('miles-') },
  { title: 'Feet climbed', has: (b) => b.id.startsWith('elevation-') },
  { title: 'Regions', has: (b) => b.category === 'region' },
  { title: 'On your trips', has: (b) => b.category === 'activity' || b.category === 'memory' || b.id === 'adventure-awaits' },
  { title: 'Wildlife and trails', has: (b) => b.category === 'special' && b.id !== 'adventure-awaits' },
  { title: 'Secrets', has: (b) => b.category === 'secret' },
];

// The trail or animal behind a badge, to find the trip it came from.
const SOURCE: Record<string, { parkId: string; trail?: string; animal?: string }> = {
  'near-death': { parkId: 'zion', trail: 'Angels Landing' },
  'half-dome': { parkId: 'yosemite', trail: 'Half Dome' },
  'delicate-arch': { parkId: 'arches', trail: 'Delicate Arch' },
  'hoodoo-queen': { parkId: 'bryce-canyon', trail: 'Queen' },
  'yellowstone-wolf': { parkId: 'yellowstone', animal: 'Gray Wolf' },
  'channel-islands-fox': { parkId: 'channel-islands', animal: 'Island Fox' },
  'acadia-puffin': { parkId: 'acadia', animal: 'Atlantic Puffin' },
  'pinnacles-condor': { parkId: 'pinnacles', animal: 'California Condor' },
  'everglades-manatee': { parkId: 'everglades', animal: 'Manatee' },
};

// Matches the rewards on the Profile screen.
const UNLOCKS: Record<string, string> = {
  'near-death': 'Unlocked a new profile background',
  'half-dome': 'Unlocked a new profile background',
  'channel-islands-fox': 'Unlocked a new pal',
  'acadia-puffin': 'Unlocked a new pal',
  'yellowstone-wolf': 'Unlocked a new pal',
  'pinnacles-condor': 'Unlocked a new pal',
  'everglades-manatee': 'Unlocked a new pal',
  'capitol-reef-apples': 'Unlocked a new pal',
};

function sourceTrip(badgeId: string, trips: Trip[]): Trip | undefined {
  const source = SOURCE[badgeId];
  if (!source) return undefined;
  return trips.find(
    (t) =>
      t.tripType === 'logged' &&
      t.parkId === source.parkId &&
      (source.trail
        ? t.trailsHiked?.some((h) => h.name.includes(source.trail!))
        : t.wildlifeSightings?.includes(source.animal!))
  );
}

const hidden = (b: Badge) => !!b.secret && !b.earned;
const share = (b: Badge) => Math.min((b.progress ?? 0) / (b.goal ?? 1), 1);

function toGo(b: Badge, units: Units): string {
  const left = Math.max((b.goal ?? 1) - (b.progress ?? 0), 0);
  if (b.id.startsWith('miles-')) return `${formatDistance(left, units)} to go`;
  if (b.id.startsWith('elevation-')) return `${formatElevation(left, units)} to go`;
  return `${Math.ceil(left)} to go`;
}

function Art({ badge, size }: { badge: Badge; size: number }) {
  if (hidden(badge)) {
    return (
      <View style={[styles.mystery, { width: size * 0.78, height: size * 0.78, margin: size * 0.11 }]}>
        <Text style={styles.mysteryMark}>?</Text>
      </View>
    );
  }
  return (
    <Image
      source={getBadgeImage(badge.id, badge.earned ? undefined : 'locked')}
      style={{ width: size, height: size }}
      resizeMode="contain"
    />
  );
}

function Progress({ badge, wide }: { badge: Badge; wide?: boolean }) {
  return (
    <View style={[styles.bar, wide && styles.barWide]}>
      <View style={[styles.barFill, { width: `${share(badge) * 100}%` }]} />
    </View>
  );
}

/** Earned patches, newest first. Past three rows the rest stay folded until asked for. */
function Patches({ earned, moreToEarn, onPick }: { earned: Badge[]; moreToEarn: boolean; onPick: (id: string) => void }) {
  const slots = PER_ROW * ROWS_SHOWN;
  const capped = earned.length > slots;
  const [open, setOpen] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const height = useRef(new Animated.Value(ROWS_SHOWN * ROW_HEIGHT)).current;
  const folds = useRef<Animated.Value[]>([]).current;

  const sorted = [...earned].sort((a, b) => (b.earnedDate ?? '').localeCompare(a.earnedDate ?? ''));
  const full = !capped || showAll;
  const items: (Badge | 'more' | 'empty')[] = full ? [...sorted] : [...sorted.slice(0, slots - 1), 'more'];
  if (moreToEarn && full && (showAll || items.length < slots)) items.push('empty');

  const totalRows = Math.ceil((earned.length + (moreToEarn ? 1 : 0)) / PER_ROW);
  while (folds.length < totalRows - ROWS_SHOWN) folds.push(new Animated.Value(0));
  const extra = folds.slice(0, Math.max(totalRows - ROWS_SHOWN, 0));

  const toggle = () => {
    selectHaptic();
    const next = !open;
    setOpen(next);
    if (next) setShowAll(true);
    const turns = extra.map((v) =>
      Animated.timing(v, { toValue: next ? 1 : 0, duration: 320, easing: Easing.out(Easing.back(1.2)), useNativeDriver: true })
    );
    Animated.parallel([
      Animated.timing(height, {
        toValue: (next ? totalRows : ROWS_SHOWN) * ROW_HEIGHT,
        duration: 320 + 70 * extra.length,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: false,
      }),
      Animated.stagger(70, next ? turns : [...turns].reverse()),
    ]).start(({ finished }) => {
      if (finished && !next) setShowAll(false);
    });
  };

  const rows = Array.from({ length: Math.ceil(items.length / PER_ROW) }, (_, r) => items.slice(r * PER_ROW, (r + 1) * PER_ROW));

  return (
    <>
      {capped && open && (
        <Pressable onPress={toggle} style={styles.fold} accessibilityRole="button">
          <Text style={styles.foldText}>Fold up</Text>
        </Pressable>
      )}
      <Animated.View style={capped ? { height, overflow: 'hidden' } : null}>
        {rows.map((row, r) => {
          const fold = capped && r >= ROWS_SHOWN ? extra[r - ROWS_SHOWN] : undefined;
          return (
            // Each extra row swings down from its top edge, like a folded map opening.
            <Animated.View
              key={r}
              style={[
                styles.pins,
                fold && {
                  transformOrigin: 'top',
                  opacity: fold.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1], extrapolate: 'clamp' }),
                  transform: [{ perspective: 600 }, { rotateX: fold.interpolate({ inputRange: [0, 1], outputRange: ['-90deg', '0deg'] }) }],
                },
              ]}
            >
              {row.map((item, c) => {
                if (item === 'empty') {
                  return (
                    <View key="empty" style={[styles.pin, styles.pinInner]}>
                      <View style={styles.emptyPin} />
                    </View>
                  );
                }
                if (item === 'more') {
                  const hiddenCount = earned.length - (slots - 1);
                  return (
                    <PressableScale key="more" containerStyle={styles.pin} style={styles.pinInner} onPress={toggle} accessibilityLabel={`Show ${hiddenCount} more patches`}>
                      <View style={styles.morePin}>
                        <Text style={styles.boardTitle}>+{hiddenCount}</Text>
                        <Text style={styles.boardText}>more</Text>
                      </View>
                    </PressableScale>
                  );
                }
                return (
                  <PressableScale key={item.id} containerStyle={styles.pin} style={styles.pinInner} onPress={() => onPick(item.id)} accessibilityLabel={item.name}>
                    <View style={[styles.pinned, { transform: [{ rotate: `${TILT[(r * PER_ROW + c) % TILT.length]}deg` }] }]}>
                      <Art badge={item} size={72} />
                    </View>
                  </PressableScale>
                );
              })}
            </Animated.View>
          );
        })}
      </Animated.View>
    </>
  );
}

export default function CollectionScreen() {
  const { badges, trips, userProfile } = useApp();
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const [side, setSide] = useState<Side>('earned');
  const [openId, setOpenId] = useState<string | null>(null);

  const earned = badges.filter((b) => b.earned);
  const todo = badges.filter((b) => !b.earned);
  const almost = todo
    .filter((b) => !hidden(b) && share(b) > 0)
    .sort((a, b) => share(b) - share(a))
    .slice(0, 3);

  const open = badges.find((b) => b.id === openId);
  const trip = open?.earned ? sourceTrip(open.id, trips) : undefined;
  const close = () => setOpenId(null);
  const earnedOn = open?.earnedDate
    ? new Date(open.earnedDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : null;

  return (
    <SafeAreaView edges={['top']} style={styles.container}>
      <Paper />
      <ScreenHeader title="Badges" onBack={() => navigation.goBack()} />

      <View style={styles.tabs}>
        <SegmentedToggle
          options={['earned', 'todo'] as const}
          value={side}
          onChange={setSide}
          labelFor={(s) => (s === 'earned' ? 'Earned' : 'To earn')}
          countFor={(s) => String(s === 'earned' ? earned.length : todo.length)}
          compact
        />
      </View>

      <ScrollView key={side} contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {side === 'earned' ? (
          <>
            <FeltBoard>
              <View style={styles.boardHead}>
                <Text style={styles.boardTitle}>Your patch board</Text>
                <Text style={styles.boardText}>{earned.length} of {badges.length}</Text>
              </View>
              <Patches earned={earned} moreToEarn={todo.length > 0} onPick={setOpenId} />
              <Text style={[styles.boardText, styles.center]}>
                {earned.length ? 'Tap a patch to see when you earned it' : 'Your first patch goes here'}
              </Text>
            </FeltBoard>

            {almost.length > 0 && (
              <>
                <Text style={styles.heading}>Almost there</Text>
                <View style={styles.row}>
                  {almost.map((b) => (
                    <PressableScale key={b.id} containerStyle={styles.next} onPress={() => setOpenId(b.id)} accessibilityLabel={b.name}>
                      <View style={styles.nextCard}>
                        <Art badge={b} size={66} />
                        <Text style={styles.nextName} numberOfLines={2}>{b.name}</Text>
                        <Progress badge={b} />
                        <Text style={styles.small}>{toGo(b, userProfile.units)}</Text>
                      </View>
                    </PressableScale>
                  ))}
                </View>
              </>
            )}
          </>
        ) : (
          GROUPS.map(({ title, has }) => {
            const group = todo.filter(has);
            if (!group.length) return null;
            return (
              <View key={title} style={styles.group}>
                <Text style={styles.heading}>{title}</Text>
                <View style={styles.grid}>
                  {group.map((b) => (
                    <PressableScale key={b.id} containerStyle={styles.cell} onPress={() => setOpenId(b.id)} accessibilityLabel={hidden(b) ? 'Secret badge' : b.name}>
                      <View style={styles.cellInner}>
                        <Art badge={b} size={96} />
                        <Text style={styles.cellName} numberOfLines={2}>{hidden(b) ? '???' : b.name}</Text>
                        {!hidden(b) && <Progress badge={b} />}
                      </View>
                    </PressableScale>
                  ))}
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      <Modal visible={!!open} transparent animationType="fade" onRequestClose={close}>
        <Pressable style={styles.dim} onPress={close} accessibilityLabel="Close" />
        {open && (
          <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.xl }]}>
            <View style={styles.grabber} />
            <Art badge={open} size={190} />
            <Text style={styles.name}>{hidden(open) ? '???' : open.name}</Text>
            <Text style={styles.description}>
              {hidden(open) ? 'A secret badge. Keep exploring to discover it.' : open.description}
            </Text>
            {open.earned ? (
              <>
                {earnedOn && <Text style={styles.stamp}>Earned {earnedOn}</Text>}
                {trip && (
                  <PressableScale
                    containerStyle={styles.stretch}
                    accessibilityLabel="View trip"
                    onPress={() => {
                      close();
                      navigation.navigate('TripDetail', { tripId: trip.id });
                    }}
                  >
                    <View style={styles.tripRow}>
                      <Text style={styles.tripDates}>{formatDateRange(trip.startDate, trip.endDate)}</Text>
                      <Text style={styles.link}>View trip ›</Text>
                    </View>
                  </PressableScale>
                )}
                {UNLOCKS[open.id] && <Text style={styles.unlock}>{UNLOCKS[open.id]}</Text>}
              </>
            ) : hidden(open) ? null : (
              <>
                <Progress badge={open} wide />
                <Text style={styles.small}>{toGo(open, userProfile.units)}</Text>
              </>
            )}
          </View>
        )}
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  tabs: { paddingHorizontal: spacing.xl, borderBottomWidth: 1, borderBottomColor: colors.divider },
  scroll: { padding: spacing.xl, paddingTop: spacing.md, paddingBottom: spacing['5xl'], gap: spacing.md },

  boardHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  boardTitle: { ...typography.h5, color: colors.textInverse },
  boardText: { ...typography.caption, color: colors.textInverse },
  center: { textAlign: 'center' },
  pins: { flexDirection: 'row', flexWrap: 'wrap' },
  pin: { width: '25%' },
  pinInner: { height: ROW_HEIGHT, alignItems: 'center', justifyContent: 'center' },
  pinned: { ...shadows.sm },
  morePin: { width: 64, height: 64, margin: 4, borderRadius: 32, borderWidth: 2, borderColor: colors.textInverse, alignItems: 'center', justifyContent: 'center' },
  fold: { alignSelf: 'center', borderWidth: 2, borderColor: colors.textInverse, borderRadius: 11, paddingHorizontal: spacing.md, paddingVertical: 4 },
  foldText: { ...typography.h5, fontSize: 13, color: colors.textInverse },
  emptyPin: { width: 62, height: 62, margin: 5, borderRadius: 31, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.textInverse, opacity: 0.55 },

  heading: { ...typography.h5, color: colors.textPrimary },
  row: { flexDirection: 'row', gap: spacing.sm },
  next: { width: '31.5%' },
  nextCard: { alignSelf: 'stretch', backgroundColor: colors.surface, borderRadius: radius.lg, paddingVertical: spacing.sm, paddingHorizontal: 6, alignItems: 'center', gap: 4, ...shadows.md },
  nextName: { ...typography.h5, fontSize: 12, lineHeight: 15, minHeight: 30, textAlign: 'center', color: colors.textPrimary },
  small: { ...typography.caption, color: colors.textMuted },

  group: { gap: spacing.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: spacing.md },
  cell: { width: '33.33%' },
  cellInner: { alignItems: 'center', gap: 4 },
  cellName: { ...typography.h5, fontSize: 12.5, lineHeight: 15, textAlign: 'center', color: colors.textSecondary, paddingHorizontal: 4 },
  mystery: { borderRadius: 999, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  mysteryMark: { ...typography.h3, color: colors.textMuted },

  bar: { width: '70%', height: 4, borderRadius: 2, backgroundColor: colors.divider, overflow: 'hidden' },
  barWide: { height: 8, borderRadius: 4 },
  barFill: { height: '100%', backgroundColor: colors.primary },

  dim: { flex: 1, backgroundColor: colors.overlay },
  sheet: { backgroundColor: colors.surface, borderTopLeftRadius: radius['2xl'], borderTopRightRadius: radius['2xl'], paddingHorizontal: spacing['2xl'], paddingTop: spacing.sm, alignItems: 'center', gap: spacing.sm, ...shadows.lg },
  grabber: { width: 40, height: 5, borderRadius: 3, backgroundColor: colors.divider },
  name: { ...typography.h3, color: colors.textPrimary, textAlign: 'center' },
  description: { ...typography.bodySmall, color: colors.textSecondary, textAlign: 'center' },
  stamp: { ...typography.h5, fontSize: 12, color: colors.primary, borderWidth: 2, borderColor: colors.primary, borderRadius: 8, paddingHorizontal: 9, paddingVertical: 2 },
  stretch: { alignSelf: 'stretch' },
  tripRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md, ...shadows.md },
  tripDates: { ...typography.bodySmall, color: colors.textPrimary },
  link: { ...typography.h5, fontSize: 13, color: colors.primary },
  unlock: { ...typography.labelSmall, color: colors.roseDark },
});
