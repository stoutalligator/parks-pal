import React from 'react';
import { Animated, Pressable, View, StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { colors, spacing, shadows } from '@/theme';
import { useApp } from '@/context/AppContext';
import PostmarkTab, { PostmarkName } from '@/components/PostmarkTab';
import { mediumHaptic } from '@/utils/haptics';
import { usePressScale } from '@/utils/usePressScale';

// The raised "log a trip" patch in the middle of the tab bar.
function AddTripButton({ onPress }: { onPress: () => void }) {
  const { scale, onPressIn, onPressOut } = usePressScale(0.9);
  return (
    <Pressable
      onPress={() => {
        mediumHaptic();
        onPress();
      }}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={styles.fabWrapper}
      accessibilityRole="button"
      accessibilityLabel="Log a trip"
    >
      <Animated.View style={[styles.fab, { transform: [{ scale }] }]}>
        <PlusIcon />
      </Animated.View>
    </Pressable>
  );
}

function PlusIcon() {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24">
      <Path d="M12 5v14M5 12h14" stroke={colors.onPrimary} strokeWidth={2.6} strokeLinecap="round" />
    </Svg>
  );
}
import { MainTabParamList, HomeStackParamList, ParksStackParamList, LogTripStackParamList, TripsStackParamList, ProfileStackParamList } from './types';

// Screens
import HomeScreen from '@/screens/Home/HomeScreen';
import ExploreScreen from '@/screens/Explore/ExploreScreen';
import ParkDetailScreen from '@/screens/ParkDetail/ParkDetailScreen';
import ParkTrailsScreen from '@/screens/ParkDetail/ParkTrailsScreen';
import FieldGuideScreen from '@/screens/ParkDetail/FieldGuideScreen';
import TrailDetailScreen from '@/screens/ParkDetail/TrailDetailScreen';
import TrailMapScreen from '@/screens/ParkDetail/TrailMapScreen';
import AnimalDetailScreen from '@/screens/ParkDetail/AnimalDetailScreen';
import PlantDetailScreen from '@/screens/ParkDetail/PlantDetailScreen';
import LogTripScreen from '@/screens/LogTrip/LogTripScreen';
import TripsScreen from '@/screens/Trips/TripsScreen';
import TripDetailScreen from '@/screens/Trips/TripDetailScreen';
import ProfileScreen from '@/screens/Profile/ProfileScreen';
import CollectionScreen from '@/screens/Collection/CollectionScreen';
import StatsScreen from '@/screens/Stats/StatsScreen';
import WishlistScreen from '@/screens/Wishlist/WishlistScreen';
import ScrapbookScreen from '@/screens/Scrapbook/ScrapbookScreen';
import ScrapbookBookScreen from '@/screens/Scrapbook/ScrapbookBookScreen';
import TripPhotoAlbumScreen from '@/screens/PhotoAlbum/TripPhotoAlbumScreen';
import SettingsScreen from '@/screens/Settings/SettingsScreen';
import EditProfileScreen from '@/screens/Settings/EditProfileScreen';
import EditGoalScreen from '@/screens/Settings/EditGoalScreen';
import UnitsScreen from '@/screens/Settings/UnitsScreen';
import AppearanceScreen from '@/screens/Settings/AppearanceScreen';
import AboutScreen from '@/screens/Settings/AboutScreen';

const Tab = createBottomTabNavigator<MainTabParamList>();
const HomeStack = createNativeStackNavigator<HomeStackParamList>();
const ParksStack = createNativeStackNavigator<ParksStackParamList>();
const LogTripStack = createNativeStackNavigator<LogTripStackParamList>();
const TripsStack = createNativeStackNavigator<TripsStackParamList>();
const ProfileStack = createNativeStackNavigator<ProfileStackParamList>();

function HomeStackNav() {
  return (
    <HomeStack.Navigator screenOptions={{ headerShown: false }}>
      <HomeStack.Screen name="Home" component={HomeScreen} />
      <HomeStack.Screen name="ParkDetail" component={ParkDetailScreen} />
      <HomeStack.Screen name="ParkTrails" component={ParkTrailsScreen} />
      <HomeStack.Screen name="FieldGuide" component={FieldGuideScreen} />
      <HomeStack.Screen name="TrailDetail" component={TrailDetailScreen} />
      <HomeStack.Screen name="TrailMap" component={TrailMapScreen} />
      <HomeStack.Screen name="AnimalDetail" component={AnimalDetailScreen} />
      <HomeStack.Screen name="PlantDetail" component={PlantDetailScreen} />
      <HomeStack.Screen name="TripDetail" component={TripDetailScreen} />
      <HomeStack.Screen name="LogTripForm" component={LogTripScreen} />
    </HomeStack.Navigator>
  );
}

function ParksStackNav() {
  return (
    <ParksStack.Navigator screenOptions={{ headerShown: false }}>
      <ParksStack.Screen name="Explore" component={ExploreScreen} />
      <ParksStack.Screen name="ParkDetail" component={ParkDetailScreen} />
      <ParksStack.Screen name="ParkTrails" component={ParkTrailsScreen} />
      <ParksStack.Screen name="FieldGuide" component={FieldGuideScreen} />
      <ParksStack.Screen name="TrailDetail" component={TrailDetailScreen} />
      <ParksStack.Screen name="TrailMap" component={TrailMapScreen} />
      <ParksStack.Screen name="AnimalDetail" component={AnimalDetailScreen} />
      <ParksStack.Screen name="PlantDetail" component={PlantDetailScreen} />
      <ParksStack.Screen name="TripDetail" component={TripDetailScreen} />
      <ParksStack.Screen name="LogTripForm" component={LogTripScreen} />
    </ParksStack.Navigator>
  );
}

function LogTripStackNav() {
  return (
    <LogTripStack.Navigator screenOptions={{ headerShown: false }}>
      <LogTripStack.Screen name="LogTripForm" component={LogTripScreen} />
    </LogTripStack.Navigator>
  );
}

function TripsStackNav() {
  return (
    <TripsStack.Navigator screenOptions={{ headerShown: false }}>
      <TripsStack.Screen name="Trips" component={TripsScreen} />
      <TripsStack.Screen name="TripDetail" component={TripDetailScreen} />
      <TripsStack.Screen name="TrailDetail" component={TrailDetailScreen} />
      <TripsStack.Screen name="TrailMap" component={TrailMapScreen} />
      <TripsStack.Screen name="AnimalDetail" component={AnimalDetailScreen} />
      <TripsStack.Screen name="TripPhotoAlbum" component={TripPhotoAlbumScreen} />
      <TripsStack.Screen name="LogTripForm" component={LogTripScreen} />
    </TripsStack.Navigator>
  );
}

function ProfileStackNav() {
  return (
    <ProfileStack.Navigator screenOptions={{ headerShown: false }}>
      <ProfileStack.Screen name="Profile" component={ProfileScreen} />
      <ProfileStack.Screen name="Scrapbook" component={ScrapbookScreen} />
      {/* A sideways drag turns the page here, so it must not also go back. */}
      <ProfileStack.Screen name="ScrapbookBook" component={ScrapbookBookScreen} options={{ gestureEnabled: false }} />
      <ProfileStack.Screen name="Collection" component={CollectionScreen} />
      <ProfileStack.Screen name="Stats" component={StatsScreen} />
      <ProfileStack.Screen name="Wishlist" component={WishlistScreen} />
      <ProfileStack.Screen name="TripPhotoAlbum" component={TripPhotoAlbumScreen} />
      <ProfileStack.Screen name="TripDetail" component={TripDetailScreen} />
      <ProfileStack.Screen name="ParkDetail" component={ParkDetailScreen} />
      <ProfileStack.Screen name="ParkTrails" component={ParkTrailsScreen} />
      <ProfileStack.Screen name="FieldGuide" component={FieldGuideScreen} />
      <ProfileStack.Screen name="TrailDetail" component={TrailDetailScreen} />
      <ProfileStack.Screen name="TrailMap" component={TrailMapScreen} />
      <ProfileStack.Screen name="AnimalDetail" component={AnimalDetailScreen} />
      <ProfileStack.Screen name="PlantDetail" component={PlantDetailScreen} />
      <ProfileStack.Screen name="Settings" component={SettingsScreen} />
      <ProfileStack.Screen name="EditProfile" component={EditProfileScreen} />
      <ProfileStack.Screen name="EditGoal" component={EditGoalScreen} />
      <ProfileStack.Screen name="Units" component={UnitsScreen} />
      <ProfileStack.Screen name="Appearance" component={AppearanceScreen} />
      <ProfileStack.Screen name="About" component={AboutScreen} />
    </ProfileStack.Navigator>
  );
}

// Tabs that only hold the user's own data — guests get a sign-up prompt instead.
const ACCOUNT_TABS = ['TripsTab', 'ProfileTab'] as const;
type AccountTab = (typeof ACCOUNT_TABS)[number];
const isAccountTab = (key: string): key is AccountTab => (ACCOUNT_TABS as readonly string[]).includes(key);

function CustomTabBar({ state, descriptors, navigation }: any) {
  const insets = useSafeAreaInsets();
  const { requireAccount } = useApp();

  const tabConfig: { key: string; label: string; mark?: PostmarkName }[] = [
    { key: 'HomeTab', label: 'Home', mark: 'home' },
    { key: 'ParksTab', label: 'Parks', mark: 'parks' },
    { key: 'LogTrip', label: '' },
    { key: 'TripsTab', label: 'Trips', mark: 'trips' },
    { key: 'ProfileTab', label: 'Profile', mark: 'profile' },
  ];

  return (
    <View style={[styles.tabBar, { paddingBottom: insets.bottom + spacing.md }]}>
      {state.routes.map((route: any, index: number) => {
        const config = tabConfig[index];
        const isFocused = state.index === index;
        const isCenter = config.key === 'LogTrip';

        const onPress = () => {
          if (isAccountTab(config.key) && !requireAccount({ type: 'tab', tab: config.key })) return;
          const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name);
          }
        };

        if (isCenter) {
          // Always jump straight to the chooser, even if LogTrip is already
          // the focused tab with a half-filled form sitting in it — the "+"
          // means "start something new," not "resume where I left off."
          const onFabPress = () => {
            if (requireAccount({ type: 'tab', tab: 'LogTrip' })) navigation.navigate('LogTrip', { screen: 'LogTripForm' });
          };
          return (
            <AddTripButton key={route.key} onPress={onFabPress} />
          );
        }

        return <PostmarkTab key={route.key} name={config.mark!} label={config.label} focused={isFocused} onPress={onPress} />;
      })}
    </View>
  );
}

export default function TabNavigator() {
  return (
    <Tab.Navigator
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tab.Screen name="HomeTab" component={HomeStackNav} />
      <Tab.Screen name="ParksTab" component={ParksStackNav} />
      <Tab.Screen name="LogTrip" component={LogTripStackNav} />
      <Tab.Screen name="TripsTab" component={TripsStackNav} />
      <Tab.Screen name="ProfileTab" component={ProfileStackNav} />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
    alignItems: 'center',
    ...shadows.sm,
  },
  fabWrapper: {
    flex: 1,
    alignItems: 'center',
    marginTop: -20,
  },
  fab: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 4,
    borderColor: colors.surface,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.lg,
  },
});
