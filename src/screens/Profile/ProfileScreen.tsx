import React, { useMemo, useRef, useState } from 'react';
import { View, Text, Image, StyleSheet, ScrollView, TouchableOpacity, Animated } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Rect, Circle } from 'react-native-svg';
import { useNavigation } from '@react-navigation/native';
import { useApp } from '@/context/AppContext';
import { colors, spacing, radius, shadows, typography } from '@/theme';
import { showToast } from '@/components/Toast';
import { ProfileBackground, ProfileAvatar } from '@/types';
import { getParkScene } from '@/data/parkImages';
import { usePullToRefresh } from '@/components/PullToRefresh';
import Paper from '@/components/Paper';
import { BadgeSash, BucketRow, FieldNotesCard, NextUp, ProfileHeader, Shelf } from '@/screens/Profile/ProfileSections';

function LockIcon() {
  return (
    <Svg width={14} height={14} viewBox="0 0 24 24">
      <Rect x={5} y={11} width={14} height={10} rx={2} fill={colors.surface} stroke={colors.brown} strokeWidth={1.8} />
      <Path d="M8 11V7a4 4 0 0 1 8 0v4" fill="none" stroke={colors.brown} strokeWidth={1.8} strokeLinecap="round" />
      <Circle cx={12} cy={15.5} r={1.3} fill={colors.brown} />
    </Svg>
  );
}

const BACKGROUND_OPTIONS: { key: ProfileBackground; label: string; source: number; unlockedByBadgeId?: string }[] = [
  { key: 'mountain-lake', label: 'Mountain Lake', source: require('@/assets/scenes/scene-mountain-lake.png') },
  { key: 'forest', label: 'Redwood Forest', source: require('@/assets/scenes/scene-forest.png') },
  { key: 'arches', label: 'Desert Arch', source: require('@/assets/scenes/scene-arches.png') },
  { key: 'mountain-gate', label: 'Trailhead', source: require('@/assets/scenes/scene-mountain-gate.png') },
  { key: 'night-camping', label: 'Starry Camp', source: require('@/assets/scenes/scene-night-camping.png') },
  // Trail-unlocked backgrounds — locked in the picker until the linked badge is earned.
  {
    key: 'angels-landing',
    label: 'Angels Landing',
    source: require('@/assets/scenes/scene-angels-landing.png'),
    unlockedByBadgeId: 'near-death',
  },
  {
    key: 'half-dome',
    label: 'Half Dome',
    source: require('@/assets/scenes/scene-half-dome.png'),
    unlockedByBadgeId: 'half-dome',
  },
];

const BACKGROUND_BY_KEY: Partial<Record<ProfileBackground, number>> = Object.fromEntries(
  BACKGROUND_OPTIONS.map((o) => [o.key, o.source])
);

function coverSource(key: ProfileBackground): number {
  if (key.startsWith('park:')) return getParkScene(key.slice('park:'.length));
  return BACKGROUND_BY_KEY[key] ?? BACKGROUND_OPTIONS[0].source;
}

const AVATAR_OPTIONS: { key: ProfileAvatar; label: string; source: number; unlockedByBadgeId?: string }[] = [
  { key: 'hiking', label: 'Hiking', source: require('@/assets/activities/pal-hiking.png') },
  { key: 'camping', label: 'Camping', source: require('@/assets/activities/pal-camping.png') },
  { key: 'wildlife-viewing', label: 'Wildlife', source: require('@/assets/activities/pal-wildlife-viewing.png') },
  { key: 'kayaking', label: 'Kayaking', source: require('@/assets/activities/pal-kayaking.png') },
  { key: 'scenic-drive', label: 'Scenic Drive', source: require('@/assets/activities/pal-scenic-drive.png') },
  { key: 'photography', label: 'Photography', source: require('@/assets/activities/pal-photography.png') },
  { key: 'backpacking', label: 'Backpacking', source: require('@/assets/activities/pal-backpacking.png') },
  { key: 'stargazing', label: 'Stargazing', source: require('@/assets/activities/pal-stargazing.png') },
  { key: 'fishing', label: 'Fishing', source: require('@/assets/activities/pal-fishing.png') },
  { key: 'horseback-riding', label: 'Horseback', source: require('@/assets/activities/pal-horseback-riding.png') },
  { key: 'nature-walk', label: 'Nature Walk', source: require('@/assets/activities/pal-nature-walk.png') },
  { key: 'waterfall-hike', label: 'Waterfall Hike', source: require('@/assets/activities/pal-waterfall-hike.png') },
  { key: 'picnic', label: 'Picnic', source: require('@/assets/activities/pal-picnic.png') },
  { key: 'rock-climbing', label: 'Rock Climbing', source: require('@/assets/activities/pal-rock-climbing.png') },
  { key: 'winter-activity', label: 'Winter', source: require('@/assets/activities/pal-winter-activity.png') },
  // Badge-unlocked bonus pals — visually distinct from the default roster,
  // hidden behind a lock overlay in the picker until the linked badge is earned.
  {
    key: 'channel-islands-fox',
    label: 'Island Fox',
    source: require('@/assets/activities/pal-channel-islands-fox.png'),
    unlockedByBadgeId: 'channel-islands-fox',
  },
  {
    key: 'acadia-puffin',
    label: 'Puffin Pal',
    source: require('@/assets/activities/pal-acadia-puffin.png'),
    unlockedByBadgeId: 'acadia-puffin',
  },
  {
    key: 'yellowstone-wolf',
    label: 'Wolf Watcher',
    source: require('@/assets/activities/pal-yellowstone-wolf.png'),
    unlockedByBadgeId: 'yellowstone-wolf',
  },
  {
    key: 'pinnacles-condor',
    label: 'Condor Pal',
    source: require('@/assets/activities/pal-pinnacles-condor.png'),
    unlockedByBadgeId: 'pinnacles-condor',
  },
  {
    key: 'everglades-manatee',
    label: 'Sea Cow',
    source: require('@/assets/activities/pal-everglades-manatee.png'),
    unlockedByBadgeId: 'everglades-manatee',
  },
  {
    key: 'capitol-reef-apples',
    label: 'Mule Deer',
    source: require('@/assets/activities/pal-capitol-reef-apples.png'),
    unlockedByBadgeId: 'capitol-reef-apples',
  },
];

export const AVATAR_BY_KEY = Object.fromEntries(AVATAR_OPTIONS.map((o) => [o.key, o.source])) as Record<
  ProfileAvatar,
  number
>;

export default function ProfileScreen() {
  const { stats, parks, trips, badges, userProfile, updateProfileBackground, updateProfileAvatar } = useApp();
  const refreshControl = usePullToRefresh();
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const scrollY = useRef(new Animated.Value(0)).current;
  const [pickerVisible, setPickerVisible] = useState(false);
  const [avatarPickerVisible, setAvatarPickerVisible] = useState(false);

  const earnedBadgeIds = useMemo(
    () => new Set(badges.filter((b) => b.earned).map((b) => b.id)),
    [badges]
  );

  // Paintings of the parks they've been to, plus the current one so it stays selectable.
  const coverOptions = useMemo(() => {
    const ids = new Set(parks.filter((p) => p.status === 'visited').map((p) => p.id));
    if (userProfile.profileBackground.startsWith('park:')) ids.add(userProfile.profileBackground.slice('park:'.length));
    const paintings: typeof BACKGROUND_OPTIONS = parks
      .filter((p) => ids.has(p.id))
      .map((p) => ({ key: `park:${p.id}`, label: p.name, source: getParkScene(p.id) }));
    return [...paintings, ...BACKGROUND_OPTIONS];
  }, [parks, userProfile.profileBackground]);

  const avatarSource = AVATAR_BY_KEY[userProfile.avatar] ?? AVATAR_BY_KEY['hiking'];

  return (
    <View style={styles.container}>
      <Paper />
      <Animated.ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={refreshControl}
        scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true })}
      >
        <ProfileHeader
          topInset={insets.top}
          onSettings={() => navigation.navigate('Settings')}
          name={userProfile.name}
          cover={coverSource(userProfile.profileBackground)}
          avatar={avatarSource}
          trips={trips}
          parks={parks}
          explorerStyle={userProfile.explorerStyle}
          goal={userProfile.goal}
          onStyle={() => navigation.navigate('EditProfile')}
          onGoal={() => navigation.navigate('EditGoal')}
          onCover={() => setPickerVisible(true)}
          onAvatar={() => setAvatarPickerVisible(true)}
        />
        <View style={styles.body}>
        <NextUp
          trips={trips}
          onOpen={(tripId) => navigation.navigate('TripDetail', { tripId })}
          onPlan={() => navigation.navigate('LogTrip', { screen: 'LogTripForm', params: { initialTripType: 'planned' } })}
        />
        <Shelf
          trips={trips}
          onAll={() => navigation.navigate('Scrapbook')}
          onBook={(tripId) => navigation.navigate('ScrapbookBook', { tripId })}
          onLog={() => navigation.navigate('LogTrip', { screen: 'LogTripForm', params: { initialTripType: 'logged' } })}
        />
        <BadgeSash badges={badges} trips={trips} onPress={() => navigation.navigate('Collection')} />
        <FieldNotesCard trips={trips} stats={stats} units={userProfile.units} onPress={() => navigation.navigate('Stats')} />
        <BucketRow parks={parks} onPress={() => navigation.navigate('Wishlist')} />
        </View>
      </Animated.ScrollView>

      {/* Keeps the clock readable once the painting has scrolled away. */}
      <Animated.View
        pointerEvents="none"
        style={[styles.statusBack, { height: insets.top, opacity: scrollY.interpolate({ inputRange: [130, 190], outputRange: [0, 1], extrapolate: 'clamp' }) }]}
      />

      {avatarPickerVisible && (
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={() => setAvatarPickerVisible(false)}
          />
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>Choose Your Pal</Text>
            <ScrollView contentContainerStyle={styles.avatarGrid} showsVerticalScrollIndicator={false}>
              {AVATAR_OPTIONS.map((option) => {
                const selected = option.key === userProfile.avatar;
                const requiredBadgeId = option.unlockedByBadgeId;
                const locked = !!requiredBadgeId && !earnedBadgeIds.has(requiredBadgeId);
                return (
                  <TouchableOpacity
                    key={option.key}
                    style={styles.avatarOptionCard}
                    activeOpacity={0.85}
                    onPress={() => {
                      if (locked) {
                        const requiredBadge = badges.find((b) => b.id === requiredBadgeId);
                        showToast(
                          requiredBadge && !requiredBadge.secret
                            ? `Earn "${requiredBadge.name}" to unlock this pal`
                            : 'Earn a secret badge to unlock this pal'
                        );
                        return;
                      }
                      updateProfileAvatar(option.key);
                      setAvatarPickerVisible(false);
                    }}
                  >
                    <View style={[styles.avatarOptionThumb, selected && styles.avatarOptionThumbSelected]}>
                      <Image
                        source={option.source}
                        style={[styles.avatarOptionImage, locked && styles.avatarOptionImageLocked]}
                        resizeMode="contain"
                      />
                      {locked && (
                        <View style={styles.lockBadge}>
                          <LockIcon />
                        </View>
                      )}
                    </View>
                    <Text style={styles.optionLabel} numberOfLines={1}>
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      )}

      {pickerVisible && (
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={() => setPickerVisible(false)}
          />
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>Choose a Cover</Text>
            <ScrollView contentContainerStyle={styles.modalGrid} showsVerticalScrollIndicator={false}>
              {coverOptions.map((option) => {
                const selected = option.key === userProfile.profileBackground;
                const requiredBadgeId = option.unlockedByBadgeId;
                const locked = !!requiredBadgeId && !earnedBadgeIds.has(requiredBadgeId);
                return (
                  <TouchableOpacity
                    key={option.key}
                    style={styles.optionCard}
                    activeOpacity={0.85}
                    onPress={() => {
                      if (locked) {
                        const badgeName = badges.find((b) => b.id === requiredBadgeId)?.name ?? 'a hidden badge';
                        showToast(`Earn "${badgeName}" to unlock this cover`);
                        return;
                      }
                      updateProfileBackground(option.key);
                      setPickerVisible(false);
                    }}
                  >
                    <View style={styles.optionThumbWrap}>
                      <Image
                        source={option.source}
                        style={[styles.optionThumb, selected && styles.optionThumbSelected, locked && styles.optionThumbLocked]}
                      />
                      {locked && (
                        <View style={styles.lockBadge}>
                          <LockIcon />
                        </View>
                      )}
                    </View>
                    <Text style={styles.optionLabel} numberOfLines={1}>
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { paddingBottom: spacing['5xl'], gap: spacing.xl },
  body: { paddingHorizontal: spacing.xl, gap: spacing.xl },
  statusBack: { position: 'absolute', top: 0, left: 0, right: 0, backgroundColor: colors.background },

  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
    zIndex: 10,
  },
  modalSheet: {
    backgroundColor: colors.background,
    borderTopLeftRadius: radius['2xl'],
    borderTopRightRadius: radius['2xl'],
    paddingVertical: spacing.xl,
    paddingLeft: spacing.xl,
    maxHeight: '75%',
  },
  modalTitle: { ...typography.h5, color: colors.textPrimary, marginBottom: spacing.lg, paddingRight: spacing.xl },
  modalGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    paddingRight: spacing.xl,
    paddingBottom: spacing.sm,
  },
  optionCard: { alignItems: 'center', gap: spacing.xs, width: 96 },
  optionThumb: {
    width: 96,
    height: 96,
    borderRadius: radius.lg,
    borderWidth: 3,
    borderColor: 'transparent',
  },
  optionThumbWrap: { width: 96, height: 96, position: 'relative' },
  optionThumbSelected: { borderColor: colors.primary },
  optionThumbLocked: { opacity: 0.35 },
  optionLabel: { ...typography.caption, color: colors.textSecondary, textAlign: 'center' },

  avatarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    paddingRight: spacing.xl,
    paddingBottom: spacing.sm,
  },
  avatarOptionCard: { alignItems: 'center', gap: spacing.xs, width: 76 },
  avatarOptionThumb: {
    width: 76,
    height: 76,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceWarm,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: 'transparent',
    position: 'relative',
  },
  avatarOptionThumbSelected: { borderColor: colors.primary },
  avatarOptionImage: { width: 54, height: 54 },
  avatarOptionImageLocked: { opacity: 0.3 },
  lockBadge: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.tan,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.surface,
  },
});
