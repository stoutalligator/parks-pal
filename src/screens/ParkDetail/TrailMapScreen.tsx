import React, { useMemo, useRef, useState } from 'react';
import { Animated, PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ParksStackParamList } from '@/navigation/types';
import { useApp } from '@/context/AppContext';
import { colors, radius, shadows, spacing, typography } from '@/theme';
import { TRAIL_ROUTES } from '@/data/trailRoutes';
import { formatDistance, formatElevation } from '@/utils/units';
import { selectHaptic } from '@/utils/haptics';
import TrailMap, { withTrailMiles } from '@/components/TrailMap';
import ElevationProfileChart, { interpolateElevation } from '@/components/ElevationProfileChart';
import PressableScale from '@/components/PressableScale';
import { InkPill, difficultyInk } from '@/components/Pills';

type Props = NativeStackScreenProps<ParksStackParamList, 'TrailMap'>;

// The map fills the screen; a sheet over it holds the climb and shares one marker with it.
export default function TrailMapScreen({ route, navigation }: Props) {
  const { trails, userProfile } = useApp();
  const insets = useSafeAreaInsets();
  const [mile, setMile] = useState(0);
  const [sheetHeight, setSheetHeight] = useState(0);
  const trail = trails.find((t) => t.id === route.params.trailId);
  const bundled = TRAIL_ROUTES[route.params.trailId];
  const miles = trail?.miles ?? 0;
  const trailRoute = useMemo(() => bundled && withTrailMiles(bundled, miles), [bundled, miles]);

  // How far the sheet can slide down: everything below the numbers.
  const travel = useRef(0);
  const slide = useRef(new Animated.Value(0)).current;
  const down = useRef(false);
  const settle = (toDown: boolean) => {
    if (toDown !== down.current) selectHaptic();
    down.current = toDown;
    Animated.spring(slide, { toValue: toDown ? travel.current : 0, bounciness: 4, useNativeDriver: true }).start();
  };
  const drag = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderMove: (_, g) =>
        slide.setValue(Math.max(0, Math.min(travel.current, (down.current ? travel.current : 0) + g.dy))),
      // A tap flips it; a drag goes the way it was pulled.
      onPanResponderRelease: (_, g) => settle(Math.abs(g.dy) < 6 ? !down.current : g.dy > 0),
      onPanResponderTerminate: () => settle(down.current),
    })
  ).current;

  const back = (
    <Pressable
      onPress={() => navigation.goBack()}
      style={[styles.back, { top: insets.top + spacing.sm }]}
      accessibilityRole="button"
      accessibilityLabel="Go back"
    >
      <Svg width={20} height={20} viewBox="0 0 24 24">
        <Path d="M15 5l-7 7 7 7" fill="none" stroke={colors.textPrimary} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    </Pressable>
  );

  if (!trail || !trailRoute) {
    return (
      <View style={styles.container}>
        <Text style={[styles.missing, { marginTop: insets.top + 80 }]}>This trail doesn't have a map yet.</Text>
        {back}
      </View>
    );
  }

  const { profile } = trailRoute;
  // With no line there is nothing to walk along, so the sheet just gives the trail's own figures.
  const lined = profile.length > 0;
  const climbed = lined ? interpolateElevation(profile, mile).elevationFt : 0;
  const stats = lined
    ? [
        { label: 'Walked', value: formatDistance(mile, userProfile.units) },
        { label: climbed < 0 ? 'Below start' : 'Above start', value: formatElevation(Math.abs(climbed), userProfile.units) },
        { label: 'To go', value: formatDistance(Math.max(0, miles - mile), userProfile.units) },
      ]
    : [
        ...(miles ? [{ label: 'Distance', value: formatDistance(miles, userProfile.units) }] : []),
        ...(trail.elevationGainFt ? [{ label: 'Climb', value: formatElevation(trail.elevationGainFt, userProfile.units) }] : []),
      ];

  return (
    <View style={styles.container}>
      <TrailMap
        route={trailRoute}
        mile={mile}
        onPick={setMile}
        frame={{ top: insets.top + 56, bottom: sheetHeight }}
      />
      {back}
      <Animated.View
        style={[styles.sheet, { transform: [{ translateY: slide }] }]}
        onLayout={(e) => setSheetHeight(e.nativeEvent.layout.height)}
      >
        <View
          {...(lined ? drag.panHandlers : {})}
          style={styles.handle}
          accessibilityRole={lined ? 'button' : undefined}
          accessibilityLabel={lined ? 'Show more map' : undefined}
        >
          {lined && <View style={styles.grabber} />}
          <View style={styles.titleRow}>
            <Text style={styles.name} numberOfLines={2}>{trail.name}</Text>
            <InkPill label={trail.difficulty} color={difficultyInk()[trail.difficulty]} upper style={styles.pill} />
          </View>
        </View>
        <View style={styles.stats}>
          {stats.map((s, i) => (
            <View key={i} style={[styles.stat, i > 0 && styles.statRule]}>
              <Text style={styles.statValue} numberOfLines={1}>{s.value}</Text>
              <Text style={styles.label}>{s.label}</Text>
            </View>
          ))}
        </View>
        <View style={styles.more} onLayout={(e) => (travel.current = e.nativeEvent.layout.height)}>
          {lined && <ElevationProfileChart profile={profile} units={userProfile.units} mile={mile} onScrub={setMile} bare />}
          <View style={[styles.trailhead, !lined && styles.unruled]}>
            {/* The same dot as the start of the line on the map. */}
            <View style={styles.dot} />
            <View style={styles.flex}>
              <Text style={styles.label}>{lined ? 'Trailhead' : 'Where it is'}</Text>
              <Text style={styles.place}>{trailRoute.trailhead.name}</Text>
            </View>
          </View>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, overflow: 'hidden' },
  missing: { ...typography.body, color: colors.textSecondary, textAlign: 'center', paddingHorizontal: spacing.xl },
  back: { position: 'absolute', left: spacing.lg, width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', ...shadows.md },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: colors.surface, borderTopLeftRadius: radius['2xl'], borderTopRightRadius: radius['2xl'], paddingHorizontal: spacing.xl, paddingBottom: spacing.md, ...shadows.lg },
  handle: { paddingTop: spacing.sm, paddingBottom: spacing.sm, gap: spacing.sm },
  grabber: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: colors.divider },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  name: { ...typography.h4, color: colors.textPrimary, flex: 1 },
  pill: { alignSelf: 'center', flexShrink: 0 },
  stats: { flexDirection: 'row', paddingVertical: spacing.sm, borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.divider },
  stat: { flex: 1, alignItems: 'center' },
  statRule: { borderLeftWidth: 1, borderLeftColor: colors.divider },
  statValue: { ...typography.h5, color: colors.primary },
  label: { ...typography.labelSmall, color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.5, fontSize: 10 },
  more: { gap: spacing.sm, paddingTop: spacing.sm },
  trailhead: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderTopWidth: 1, borderTopColor: colors.divider, paddingTop: spacing.md },
  dot: { width: 14, height: 14, borderRadius: 7, backgroundColor: colors.primary, borderWidth: 2, borderColor: colors.mapCasing, ...shadows.sm },
  unruled: { borderTopWidth: 0, paddingTop: 0 },
  flex: { flex: 1 },
  place: { ...typography.bodySmall, color: colors.textPrimary },
});
