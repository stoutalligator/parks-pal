import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity, Animated } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Circle } from 'react-native-svg';
import { useApp } from '@/context/AppContext';
import { colors, spacing, radius, shadows, typography } from '@/theme';
import UsMap from '@/components/UsMap';
import HomeCustomizeSheet, { HomeCardOption } from '@/components/HomeCustomizeSheet';
import HomeFilters, { HomeFilter } from '@/components/home/HomeFilters';
import TripTicket from '@/components/home/TripTicket';
import NoticeTile from '@/components/home/NoticeTile';
import Passport from '@/components/home/Passport';
import { getParkScene } from '@/data/parkImages';
import { daysUntil, dayCountBetween, formatDateRange } from '@/utils/dates';
import { Park } from '@/types';

// Which parks each filter keeps. Bucket list is the independent `isFavorite` flag, not a status.
const MATCHES: Record<Exclude<HomeFilter, 'All'>, (p: Park) => boolean> = {
  Visited: (p) => p.status === 'visited',
  Bucket: (p) => p.isFavorite,
  Planned: (p) => p.status === 'planned',
};

const EMPTY_FILTER_COPY: Record<HomeFilter, { title: string; text: string }> = {
  All: { title: 'No parks to show', text: 'Check your connection and try again.' },
  Visited: { title: 'No visited parks yet', text: 'Tap a pin and check it off, or log a trip to stamp your first park.' },
  Bucket: { title: 'Your bucket list is empty', text: 'Tap the heart on any park to save it for later.' },
  Planned: { title: 'No trips planned', text: 'Plan a trip from any park and it shows up here.' },
};

// Which Home cards this device has hidden (the event notice is tracked per
// notice in AppContext instead, so a new notice still shows).
const HIDDEN_CARDS_KEY = 'parkpal.homeHiddenCards';
type HideableCard = 'trip' | 'progress';

function SlidersIcon() {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24">
      <Path d="M4 7h10M18 7h2M4 17h4M12 17h8" stroke={colors.textPrimary} strokeWidth={2} strokeLinecap="round" />
      <Circle cx="16" cy="7" r="2.2" fill="none" stroke={colors.textPrimary} strokeWidth={2} />
      <Circle cx="10" cy="17" r="2.2" fill="none" stroke={colors.textPrimary} strokeWidth={2} />
    </Svg>
  );
}

export default function HomeScreen() {
  const { parks, stats, trips, isGuest, eventNotice, liveEventNotice, setEventNoticeHidden, requireAccount, findMapSecrets } = useApp();
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<HomeFilter>('All');
  const [customizing, setCustomizing] = useState(false);
  const [hiddenCards, setHiddenCards] = useState<HideableCard[]>([]);
  const [moving, setMoving] = useState(false);
  const chrome = useRef(new Animated.Value(1)).current;

  // The cards step aside while the map is being dragged.
  useEffect(() => {
    Animated.timing(chrome, { toValue: moving ? 0 : 1, duration: 200, useNativeDriver: true }).start();
  }, [moving, chrome]);

  useEffect(() => {
    AsyncStorage.getItem(HIDDEN_CARDS_KEY)
      .then((raw) => {
        const parsed: unknown = raw ? JSON.parse(raw) : [];
        if (Array.isArray(parsed)) setHiddenCards(parsed.filter((c): c is HideableCard => c === 'trip' || c === 'progress'));
      })
      .catch(() => {});
  }, []);

  const setCardShown = (card: HideableCard, shown: boolean) => {
    setHiddenCards((prev) => {
      const next = shown ? prev.filter((c) => c !== card) : [...prev.filter((c) => c !== card), card];
      AsyncStorage.setItem(HIDDEN_CARDS_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  };
  const showTrip = !hiddenCards.includes('trip');
  const showProgress = !hiddenCards.includes('progress');

  // The soonest planned trip that isn't over yet, including one under way.
  const nextTrip = useMemo(
    () =>
      trips
        .filter((t) => t.tripType === 'planned' && daysUntil(t.endDate || t.startDate) >= 0)
        .sort((a, b) => a.startDate.localeCompare(b.startDate))[0],
    [trips]
  );
  const nextTripPark = nextTrip && parks.find((p) => p.id === nextTrip.parkId);
  const suggestion = parks.find((p) => p.isFavorite && p.status === 'notVisited');

  const highlight = useMemo(
    () => (filter === 'All' ? undefined : new Set(parks.filter(MATCHES[filter]).map((p) => p.id))),
    [parks, filter]
  );
  const nothingToShow = highlight ? highlight.size === 0 : parks.length === 0;

  const goToPark = useCallback((parkId: string) => navigation.navigate('ParkDetail', { parkId }), [navigation]);
  const planTrip = (parkId: string) => {
    if (requireAccount({ type: 'tripForm', parkId, tripType: 'planned' })) {
      navigation.navigate('LogTripForm', { parkId, initialTripType: 'planned' });
    }
  };

  const renderTicket = () => {
    if (isGuest) {
      if (!showProgress) return null;
      const signUp = () => navigation.navigate('Auth', { mode: 'Sign Up' });
      return (
        <TripTicket
          image={getParkScene('yosemite')}
          eyebrow="WELCOME"
          title="Start your passport"
          subtitle="Track parks, plan trips, earn badges"
          stub={{ big: '+', below: 'Sign up free', accent: true }}
          onPress={signUp}
        />
      );
    }
    if (!showTrip) return null;
    if (nextTrip && nextTripPark) {
      const away = daysUntil(nextTrip.startDate);
      const length = dayCountBetween(nextTrip.startDate, nextTrip.endDate);
      const underWay = away <= 0;
      return (
        <TripTicket
          image={getParkScene(nextTripPark.id)}
          eyebrow={underWay ? 'HAPPENING NOW' : 'NEXT TRIP'}
          title={nextTripPark.name}
          subtitle={`${formatDateRange(nextTrip.startDate, nextTrip.endDate)} · ${length} ${length === 1 ? 'day' : 'days'}`}
          stub={
            underWay
              ? { above: 'Day', big: String(1 - away), below: `of ${length}` }
              : { big: String(away), below: away === 1 ? 'day to go' : 'days to go' }
          }
          onPress={() => navigation.navigate('TripDetail', { tripId: nextTrip.id })}
        />
      );
    }
    const open = () => (suggestion ? goToPark(suggestion.id) : navigation.navigate('ParksTab'));
    return (
      <TripTicket
        image={getParkScene(suggestion?.id ?? 'yosemite')}
        eyebrow="WHERE NEXT?"
        title={suggestion?.name ?? 'Pick a park'}
        subtitle={suggestion ? 'On your bucket list' : 'Browse all the parks'}
        stub={{
          big: '+',
          below: 'Plan a trip',
          accent: true,
          onPress: suggestion ? () => planTrip(suggestion.id) : open,
        }}
        onPress={open}
      />
    );
  };

  const cardOptions: HomeCardOption[] = [
    ...(liveEventNotice
      ? [{
          key: 'notice',
          label: 'Event notice',
          description: liveEventNotice.title,
          shown: !!eventNotice,
          onChange: (shown: boolean) => setEventNoticeHidden(liveEventNotice.id, !shown),
        }]
      : []),
    ...(isGuest
      ? []
      : [{
          key: 'trip',
          label: 'Upcoming trip',
          description: 'Countdown to your next planned trip',
          shown: showTrip,
          onChange: (shown: boolean) => setCardShown('trip', shown),
        }]),
    {
      key: 'progress',
      label: isGuest ? 'Sign-up card' : 'Your progress',
      description: isGuest ? 'Create a free account to start tracking' : 'Parks visited so far',
      shown: showProgress,
      onChange: (shown: boolean) => setCardShown('progress', shown),
    },
  ];

  const passport = !isGuest && showProgress;
  const fade = { opacity: chrome };

  return (
    <View style={styles.container}>
      <UsMap
        parks={parks}
        highlight={highlight}
        onPressPark={goToPark}
        onMovingChange={setMoving}
        onSecretsSeen={findMapSecrets}
        topInset={insets.top}
      />

      {/* Thins out during a drag so it doesn't hide what's past the top edge. */}
      <Animated.View
        pointerEvents="none"
        style={[styles.fade, { height: insets.top + 170, opacity: chrome.interpolate({ inputRange: [0, 1], outputRange: [0.2, 1] }) }]}
      >
        <LinearGradient
          colors={[colors.background, `${colors.background}D0`, `${colors.background}00`]}
          locations={[0.15, 0.5, 1]}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>

      <Animated.View style={[styles.top, { paddingTop: insets.top + spacing.md }, fade]} pointerEvents={moving ? 'none' : 'box-none'}>
        <View style={styles.header}>
          <Text style={styles.title}>Explore</Text>
          <TouchableOpacity
            style={styles.customizeBtn}
            onPress={() => setCustomizing(true)}
            hitSlop={8}
            accessibilityLabel="Customize Home"
          >
            <SlidersIcon />
          </TouchableOpacity>
        </View>
        <HomeFilters value={filter} onChange={setFilter} />
      </Animated.View>

      {nothingToShow && (
        <View style={styles.mapEmpty} pointerEvents="none">
          <Image source={require('@/assets/mascot/mascot-thinking.png')} style={styles.mapEmptyMascot} resizeMode="contain" />
          <Text style={styles.mapEmptyTitle}>{EMPTY_FILTER_COPY[filter].title}</Text>
          <Text style={styles.mapEmptyText}>{EMPTY_FILTER_COPY[filter].text}</Text>
        </View>
      )}

      <Animated.View style={[styles.bottom, fade]} pointerEvents={moving ? 'none' : 'box-none'}>
        {renderTicket()}
        {eventNotice ? (
          <View style={styles.tiles}>
            <NoticeTile notice={eventNotice} onOpenPark={goToPark} onDismiss={() => setEventNoticeHidden(eventNotice.id, true)} />
            {passport && (
              <Passport compact visited={stats.totalVisited} total={stats.totalParks} onPress={() => navigation.navigate('ProfileTab')} />
            )}
          </View>
        ) : (
          passport && (
            <Passport compact={false} visited={stats.totalVisited} total={stats.totalParks} onPress={() => navigation.navigate('ProfileTab')} />
          )
        )}
        {isGuest && showProgress && (
          <TouchableOpacity style={styles.login} onPress={() => navigation.navigate('Auth', { mode: 'Log In' })} hitSlop={8}>
            <Text style={styles.loginText}>Already have an account? Log in</Text>
          </TouchableOpacity>
        )}
      </Animated.View>

      <HomeCustomizeSheet visible={customizing} options={cardOptions} onClose={() => setCustomizing(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },

  fade: { position: 'absolute', top: 0, left: 0, right: 0 },
  top: { position: 'absolute', top: 0, left: 0, right: 0, paddingHorizontal: spacing.lg, gap: spacing.md },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xs,
  },
  customizeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surfaceWarm,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.sm,
  },
  title: { ...typography.h3, color: colors.textPrimary },

  bottom: { position: 'absolute', left: spacing.md, right: spacing.md, bottom: spacing.md, gap: spacing.sm },
  tiles: { flexDirection: 'row', gap: spacing.sm },
  login: {
    alignSelf: 'center',
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.full,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xs,
  },
  loginText: { ...typography.labelBold, fontSize: 13, color: colors.primary },

  mapEmpty: {
    position: 'absolute',
    left: spacing['3xl'],
    right: spacing['3xl'],
    top: '34%',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    ...shadows.sm,
  },
  mapEmptyMascot: { width: 52, height: 52 },
  mapEmptyTitle: { ...typography.h5, color: colors.textPrimary, textAlign: 'center' },
  mapEmptyText: { ...typography.bodySmall, color: colors.textSecondary, textAlign: 'center' },
});
