import React, { useEffect, useRef, useState } from 'react';
import { InkPill, rarityInk, tagInk } from '@/components/Pills';
import { Animated, Image, ImageBackground, ImageSourcePropType, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { useApp } from '@/context/AppContext';
import { colors, spacing, radius, shadows, typography } from '@/theme';
import { AnimalRarity, Trip } from '@/types';
import { MONTH_ABBR, currentMonth } from '@/utils/bloom';
import { addDays, dayCountBetween, formatDateRange, parseLocalDate, todayDateString } from '@/utils/dates';
import { successHaptic, tapHaptic } from '@/utils/haptics';
import { ReportFlagButton } from '@/components/ReportSheet';
import PressableScale from '@/components/PressableScale';
import Paper from '@/components/Paper';
import { isWholeTrip } from '@/data/tripRules';

const RARITY_COLOR: Record<AnimalRarity, string> = {
  Common: colors.sage,
  Uncommon: colors.orange,
  Rare: colors.rose,
};

const shortDate = (date: string, year = false) =>
  parseLocalDate(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(year && { year: 'numeric' }) });

export interface SpeciesNote {
  label: string;
  text: string;
  tags?: string[];
}

export interface SpeciesPeer {
  id: string;
  name: string;
  art?: ImageSourcePropType;
  got: boolean;
}

interface Props {
  kind: 'animal' | 'plant';
  id: string;
  parkId: string;
  parkName: string;
  name: string;
  scientificName?: string;
  description: string;
  rarity: AnimalRarity;
  art?: ImageSourcePropType;
  icon: React.ReactElement;
  scene?: ImageSourcePropType;
  calendar: { title: string; months: number[] | null; rows: [string, string][] };
  notes: SpeciesNote[];
  peers: SpeciesPeer[];
  onPeer: (id: string) => void;
  onBack: () => void;
  onReport: () => void;
  onMark: () => void;
  onUnmark: () => void;
  footer?: React.ReactNode;
}

// The stamp is the button: tap the empty one and the inked one slams down.
export function Stamp({ date, verb, onPress }: { date: string | null; verb: string; onPress: () => void }) {
  const land = useRef(new Animated.Value(1)).current;
  const had = useRef(!!date);

  useEffect(() => {
    if (date && !had.current) {
      successHaptic();
      land.setValue(0);
      Animated.spring(land, { toValue: 1, useNativeDriver: true, speed: 9, bounciness: 14 }).start();
    }
    had.current = !!date;
  }, [date, land]);

  return (
    <PressableScale
      onPress={onPress}
      containerStyle={styles.stampWrap}
      accessibilityLabel={date ? `${verb} ${shortDate(date, true)}` : `Mark as ${verb.toLowerCase()}`}
    >
      {date ? (
        <Animated.View
          style={[
            styles.stamp,
            styles.stampOn,
            {
              opacity: land.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1], extrapolate: 'clamp' }),
              transform: [
                { scale: land.interpolate({ inputRange: [0, 1], outputRange: [2.4, 1] }) },
                { rotate: land.interpolate({ inputRange: [0, 1], outputRange: ['-20deg', '-6deg'] }) },
              ],
            },
          ]}
        >
          <Text style={[styles.stampWord, styles.stampInk]}>{verb}</Text>
          <Text style={[styles.stampSmall, styles.stampInk]}>{shortDate(date, true)}</Text>
        </Animated.View>
      ) : (
        <View style={styles.stamp}>
          <Text style={styles.stampWord}>Not yet</Text>
          <Text style={styles.stampSmall}>Tap to stamp {verb.toLowerCase()}</Text>
        </View>
      )}
    </PressableScale>
  );
}

// "Today", or a day from a trip to this park so the date is the real one.
export function WhenSheet({
  visible,
  question = 'When did you see it?',
  name,
  verb,
  art,
  trips,
  onToday,
  onDay,
  onClose,
}: {
  visible: boolean;
  question?: string;
  name: string;
  verb: string;
  art?: ImageSourcePropType;
  trips: Trip[];
  onToday: () => void;
  onDay: (trip: Trip, dayNumber: number) => void;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const rise = useRef(new Animated.Value(0)).current;

  // The shade fades in place (the Modal's job); only the sheet travels.
  useEffect(() => {
    if (!visible) return;
    rise.setValue(0);
    Animated.spring(rise, { toValue: 1, useNativeDriver: true, speed: 14, bounciness: 4 }).start();
  }, [visible, rise]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
      <Animated.View
        style={[
          styles.sheet,
          { paddingBottom: insets.bottom + spacing.lg },
          { transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [360, 0] }) }] },
        ]}
      >
        <Paper />
        <View style={styles.grabber} />
        <View style={styles.sheetHead}>
          {art && <Image source={art} style={styles.sheetArt} />}
          <View style={styles.sheetWords}>
            <Text style={styles.sheetTitle}>{question}</Text>
            <Text style={styles.sheetSub}>{name}</Text>
          </View>
          <Pressable onPress={onClose} hitSlop={10} style={styles.close} accessibilityRole="button" accessibilityLabel="Close">
            <Text style={styles.closeText}>✕</Text>
          </Pressable>
        </View>

        <ScrollView style={styles.sheetList} contentContainerStyle={styles.sheetContent} showsVerticalScrollIndicator={false}>
          <PressableScale onPress={onToday} style={styles.today} accessibilityLabel={`${verb} today`}>
            <View style={styles.todayWords}>
              <Text style={styles.todayTitle}>Today</Text>
              <Text style={styles.todaySub}>{shortDate(todayDateString(), true)}</Text>
            </View>
            <View style={styles.todayStamp}>
              <Text style={styles.todayStampText}>Stamp it</Text>
            </View>
          </PressableScale>

          {trips.length > 0 && <Text style={styles.label}>Or on a trip</Text>}
          {trips.map((trip) => (
            <View key={trip.id} style={styles.trip}>
              <Text style={styles.tripTitle}>{formatDateRange(trip.startDate, trip.endDate)}</Text>
              <View style={styles.dayRow}>
                {isWholeTrip(trip) ? (
                  <PressableScale onPress={() => onDay(trip, 0)} style={styles.wholeTrip} accessibilityLabel={`${verb} on this trip`}>
                    <Text style={styles.dayMonth}>Whole trip</Text>
                  </PressableScale>
                ) : (
                  Array.from({ length: dayCountBetween(trip.startDate, trip.endDate) }, (_, i) => i + 1).map((day) => {
                    const date = addDays(trip.startDate, day - 1);
                    return (
                      <PressableScale key={day} onPress={() => onDay(trip, day)} style={styles.day} accessibilityLabel={shortDate(date, true)}>
                        <Text style={styles.dayMonth}>{parseLocalDate(date).toLocaleDateString('en-US', { month: 'short' })}</Text>
                        <Text style={styles.dayNumber}>{parseLocalDate(date).getDate()}</Text>
                      </PressableScale>
                    );
                  })
                )}
              </View>
            </View>
          ))}
        </ScrollView>
      </Animated.View>
    </Modal>
  );
}

export default function SpeciesProfile(props: Props) {
  const { kind, id, parkId, name, art, scene, calendar, notes, peers } = props;
  const { trips, sightingDate, spotOnTrip } = useApp();
  const insets = useSafeAreaInsets();
  const [asking, setAsking] = useState(false);
  const scroll = useRef<ScrollView>(null);
  const date = sightingDate(kind, id);
  const verb = kind === 'animal' ? 'Spotted' : 'Found';
  const month = currentMonth();
  const parkTrips = trips
    .filter((t) => t.parkId === parkId && t.tripType === 'logged' && t.days?.length)
    .sort((a, b) => b.startDate.localeCompare(a.startDate));
  const number = peers.findIndex((p) => p.id === id) + 1;

  const press = () => {
    if (date) {
      tapHaptic();
      props.onUnmark();
    } else if (parkTrips.length) {
      tapHaptic();
      setAsking(true);
    } else {
      props.onMark();
    }
  };

  return (
    <View style={styles.container}>
      <Paper />
      <ScrollView ref={scroll} contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <ImageBackground source={scene} style={[styles.scene, { height: insets.top + 250 }]} resizeMode="cover">
          <LinearGradient colors={['transparent', colors.background]} style={styles.fade} />
        </ImageBackground>

        <View style={[styles.card, { marginTop: -(250 - 64) }]}>
          <View style={[styles.frame, { borderColor: RARITY_COLOR[props.rarity] }]}>
            <View style={styles.cardTop}>
              <Text style={styles.number}>No. {number} of {peers.length}</Text>
              <InkPill label={props.rarity} color={rarityInk()[props.rarity]} upper />
            </View>
            {art ? <Image source={art} style={styles.patch} /> : <View style={[styles.patch, styles.patchEmpty]}>{props.icon}</View>}
            <Text style={styles.name}>{name}</Text>
            {props.scientificName ? <Text style={styles.scientific}>{props.scientificName}</Text> : null}
            <Text style={styles.description}>{props.description}</Text>

            <View style={styles.calendar}>
              <View style={styles.calendarHead}>
                <Text style={styles.label}>{calendar.title}</Text>
                {calendar.months && (
                  <Text style={styles.now}>
                    {calendar.months.includes(month) ? `Now, in ${MONTH_ABBR[month - 1]}` : `Not in ${MONTH_ABBR[month - 1]}`}
                  </Text>
                )}
              </View>
              {calendar.months && (
                <View style={styles.months}>
                  {MONTH_ABBR.map((m, i) => (
                    <View key={m} style={styles.monthCell}>
                      <View
                        style={[styles.bar, calendar.months?.includes(i + 1) && styles.barOn, month === i + 1 && styles.barNow]}
                      />
                      <Text style={[styles.letter, month === i + 1 && styles.letterNow]}>{m[0]}</Text>
                    </View>
                  ))}
                </View>
              )}
              {calendar.rows.map(([key, value]) => (
                <View key={key} style={styles.row}>
                  <Text style={styles.rowKey}>{key}</Text>
                  <Text style={styles.rowValue}>{value}</Text>
                </View>
              ))}
            </View>

            <Stamp date={date} verb={verb} onPress={press} />
          </View>
        </View>

        <View style={styles.below}>
          {notes.length > 0 && (
            <View style={styles.notes}>
              {notes.map((note, i) => (
                <View key={note.label} style={[styles.note, i > 0 && styles.noteRule]}>
                  <Text style={styles.label}>{note.label}</Text>
                  <Text style={styles.noteText}>{note.text}</Text>
                  {!!note.tags?.length && (
                    <View style={styles.tags}>
                      {note.tags.map((tag) => (
                        <InkPill key={tag} label={tag} color={tagInk(tag)} />
                      ))}
                    </View>
                  )}
                </View>
              ))}
            </View>
          )}

          <View>
            <Text style={styles.label}>{props.parkName} {kind === 'animal' ? 'wildlife' : 'plants'}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.peers}>
              {peers.map((peer) => (
                <Pressable
                  key={peer.id}
                  onPress={() => {
                    props.onPeer(peer.id);
                    scroll.current?.scrollTo({ y: 0 });
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={peer.name}
                  style={[styles.peer, peer.id === id && styles.peerOn]}
                >
                  {peer.art ? (
                    <Image source={peer.art} style={[styles.peerArt, !peer.got && peer.id !== id && styles.peerFaded]} />
                  ) : (
                    <View style={[styles.peerArt, styles.patchEmpty]} />
                  )}
                </Pressable>
              ))}
            </ScrollView>
          </View>

          {props.footer}
        </View>
      </ScrollView>

      <View style={[styles.topBar, { top: insets.top + spacing.sm }]} pointerEvents="box-none">
        <Pressable onPress={props.onBack} style={styles.round} accessibilityRole="button" accessibilityLabel="Go back">
          <Svg width={20} height={20} viewBox="0 0 24 24">
            <Path d="M15 5l-7 7 7 7" fill="none" stroke={colors.textPrimary} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        </Pressable>
        <View style={styles.round}>
          <ReportFlagButton onPress={props.onReport} />
        </View>
      </View>

      <WhenSheet
        visible={asking}
        name={name}
        verb={verb}
        art={art}
        trips={parkTrips}
        onClose={() => setAsking(false)}
        onToday={() => {
          setAsking(false);
          props.onMark();
        }}
        onDay={(trip, dayNumber) => {
          setAsking(false);
          spotOnTrip(kind, id, name, trip.id, dayNumber);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { paddingBottom: spacing['5xl'] },
  scene: { width: '100%', justifyContent: 'flex-end' },
  fade: { height: 90 },
  topBar: { position: 'absolute', left: spacing.lg, right: spacing.lg, flexDirection: 'row', justifyContent: 'space-between' },
  round: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', ...shadows.md },

  card: { marginHorizontal: spacing.xl, padding: spacing.sm, borderRadius: 24, backgroundColor: colors.surface, ...shadows.md },
  frame: { borderWidth: 3, borderRadius: 18, backgroundColor: colors.surface, padding: spacing.md, alignItems: 'center' },
  cardTop: { alignSelf: 'stretch', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  number: { ...typography.labelSmall, color: colors.textMuted },
  patch: { width: 172, height: 172, marginVertical: spacing.xs },
  patchEmpty: { borderRadius: 999, backgroundColor: colors.surfaceWarm, alignItems: 'center', justifyContent: 'center' },
  name: { ...typography.h3, color: colors.textPrimary, textAlign: 'center' },
  scientific: { ...typography.bodySmall, color: colors.textSecondary, fontStyle: 'italic', textAlign: 'center' },
  description: { ...typography.bodySmall, color: colors.textSecondary, lineHeight: 20, textAlign: 'center', marginTop: spacing.sm },

  calendar: { alignSelf: 'stretch', marginTop: spacing.md, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.divider, gap: spacing.sm },
  calendarHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { ...typography.labelSmall, color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.5, fontSize: 10 },
  now: { ...typography.labelSmall, color: colors.textMuted, fontSize: 10 },
  months: { flexDirection: 'row', gap: 3 },
  monthCell: { flex: 1, alignItems: 'center', gap: 3 },
  bar: { alignSelf: 'stretch', height: 18, borderRadius: 5, backgroundColor: colors.surfaceWarm },
  barOn: { backgroundColor: colors.orange },
  barNow: { borderWidth: 2, borderColor: colors.primary },
  letter: { ...typography.caption, fontSize: 9, color: colors.textMuted },
  letterNow: { color: colors.textPrimary, fontFamily: typography.labelBold.fontFamily },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md },
  rowKey: { ...typography.bodySmall, color: colors.textMuted },
  rowValue: { ...typography.labelBold, color: colors.textPrimary, flex: 1, textAlign: 'right' },

  stampWrap: { marginTop: spacing.md, minHeight: 62, justifyContent: 'center' },
  stamp: { alignItems: 'center', paddingHorizontal: spacing.xl, paddingVertical: 6, borderRadius: 12, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.textMuted, transform: [{ rotate: '-4deg' }] },
  stampOn: { borderStyle: 'solid', borderWidth: 4, borderColor: colors.accent },
  stampWord: { ...typography.h4, color: colors.textMuted, textTransform: 'uppercase' },
  stampSmall: { ...typography.labelSmall, fontSize: 10, color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.8 },
  stampInk: { color: colors.accent },

  below: { paddingHorizontal: spacing.xl, marginTop: spacing.lg, gap: spacing.lg },
  notes: { backgroundColor: colors.surface, borderRadius: radius.lg, paddingHorizontal: spacing.lg, ...shadows.md },
  note: { paddingVertical: spacing.md, gap: 4 },
  noteRule: { borderTopWidth: 1, borderTopColor: colors.divider },
  noteText: { ...typography.bodySmall, color: colors.textPrimary, lineHeight: 20 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginTop: 4 },

  peers: { gap: spacing.xs, paddingVertical: spacing.sm },
  peer: { padding: 2, borderRadius: 999, borderWidth: 2, borderColor: 'transparent' },
  peerOn: { borderColor: colors.primary },
  peerArt: { width: 56, height: 56 },
  peerFaded: { opacity: 0.3 },

  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: { marginTop: 'auto', backgroundColor: colors.background, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: spacing.xl, paddingTop: spacing.sm, overflow: 'hidden', ...shadows.lg },
  grabber: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: colors.border, marginBottom: spacing.md },
  sheetHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.md },
  sheetArt: { width: 60, height: 60 },
  sheetWords: { flex: 1 },
  sheetTitle: { ...typography.h4, color: colors.textPrimary },
  sheetSub: { ...typography.bodySmall, color: colors.textSecondary },
  close: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.surfaceWarm, alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-start' },
  closeText: { ...typography.labelBold, color: colors.textSecondary },
  sheetList: { maxHeight: 360, marginHorizontal: -spacing.xs },
  sheetContent: { gap: spacing.md, paddingHorizontal: spacing.xs, paddingBottom: spacing.sm },
  today: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg, ...shadows.md },
  todayWords: { gap: 2 },
  todayTitle: { ...typography.h4, color: colors.textPrimary },
  todaySub: { ...typography.caption, color: colors.textSecondary },
  todayStamp: { borderWidth: 3, borderColor: colors.accent, borderRadius: 10, paddingHorizontal: spacing.md, paddingVertical: 4, transform: [{ rotate: '-5deg' }] },
  todayStampText: { ...typography.labelBold, color: colors.accent, textTransform: 'uppercase', letterSpacing: 0.6 },
  trip: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm, ...shadows.md },
  tripTitle: { ...typography.labelBold, color: colors.textPrimary },
  dayRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  day: { width: 52, paddingVertical: 6, alignItems: 'center', borderRadius: radius.md, backgroundColor: colors.surfaceWarm, borderWidth: 1.5, borderColor: colors.border },
  wholeTrip: { paddingVertical: 10, paddingHorizontal: spacing.lg, borderRadius: radius.md, backgroundColor: colors.surfaceWarm, borderWidth: 1.5, borderColor: colors.border },
  dayMonth: { ...typography.labelSmall, fontSize: 10, color: colors.textMuted, textTransform: 'uppercase' },
  dayNumber: { ...typography.h4, color: colors.primary },
});
