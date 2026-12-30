import React from 'react';
import { View, Text, Image, StyleSheet, ScrollView, TouchableOpacity, Alert, Platform, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { colors, spacing, radius, shadows, typography } from '@/theme';
import ScreenHeader from '@/components/ScreenHeader';
import { useApp } from '@/context/AppContext';
import Paper from '@/components/Paper';
import PressableScale from '@/components/PressableScale';
import { ACTIVITY_PATCHES } from '@/data/patches';
import { AVATAR_BY_KEY } from '@/screens/Profile/ProfileScreen';
import appConfig from '../../../app.json';

const SETTINGS_ROWS = [
  {
    section: 'Account',
    items: [{ label: 'My Goal', sub: 'Update your park goal', icon: ACTIVITY_PATCHES.Viewpoint!, screen: 'EditGoal' }],
  },
  {
    section: 'App',
    items: [
      { label: 'Appearance', sub: 'App colors', icon: ACTIVITY_PATCHES.Sunset!, screen: 'Appearance' },
      { label: 'Units', sub: 'Miles / Kilometers', icon: ACTIVITY_PATCHES['Scenic Drive']!, screen: 'Units' },
    ],
  },
  {
    section: 'About',
    items: [
      { label: 'About Parks Pal', sub: `v${appConfig.expo.version}`, icon: require('@/assets/icons/icon-parks.png'), screen: 'About' },
      { label: 'Privacy Policy', sub: '', icon: require('@/assets/icons/icon-safety.png'), url: 'https://parks-pal.com/privacy' },
      { label: 'Terms of Service', sub: '', icon: require('@/assets/icons/icon-journal.png'), url: 'https://parks-pal.com/terms' },
    ],
  },
];

export default function SettingsScreen() {
  const navigation = useNavigation<any>();
  const { session, signOut, deleteAccount, userProfile } = useApp();

  const confirmSignOut = () => {
    // Alert.alert is a no-op on react-native-web, so fall back to
    // window.confirm there to keep the confirmation on web too.
    if (Platform.OS === 'web') {
      if (window.confirm('Are you sure you want to sign out?')) signOut();
      return;
    }
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: signOut },
    ]);
  };

  const confirmDeleteAccount = () => {
    const message =
      'This permanently deletes your account, trips, photos, and progress. This cannot be undone.';
    if (Platform.OS === 'web') {
      if (window.confirm(`Delete your account? ${message}`)) deleteAccount();
      return;
    }
    Alert.alert('Delete Account', message, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          Alert.alert('Are you absolutely sure?', 'This is your last chance to back out.', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Delete My Account', style: 'destructive', onPress: deleteAccount },
          ]);
        },
      },
    ]);
  };

  return (
    <SafeAreaView edges={['top']} style={styles.container}>
      <Paper />
      <ScreenHeader title="Settings" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <PressableScale onPress={() => navigation.navigate('EditProfile')} style={styles.me} accessibilityLabel="Edit your name and explorer style">
          <View style={styles.pal}>
            <Image source={AVATAR_BY_KEY[userProfile.avatar] ?? AVATAR_BY_KEY.hiking} style={styles.palArt} resizeMode="contain" />
          </View>
          <View style={styles.rowText}>
            <Text style={styles.myName}>{userProfile.name}</Text>
            <Text style={styles.rowSub}>Name and explorer style</Text>
          </View>
          <Text style={styles.chevron}>{'›'}</Text>
        </PressableScale>

        {SETTINGS_ROWS.map(({ section, items }) => (
          <View key={section} style={styles.section}>
            <Text style={styles.sectionLabel}>{section}</Text>
            <View style={styles.group}>
              {items.map(({ label, sub, icon, screen, url }, i) => (
                <TouchableOpacity
                  key={label}
                  style={[styles.row, i < items.length - 1 && styles.rowBorder]}
                  activeOpacity={0.7}
                  onPress={() => (url ? Linking.openURL(url) : navigation.navigate(screen))}
                >
                  <Image source={icon} style={styles.rowIcon} resizeMode="contain" />
                  <View style={styles.rowText}>
                    <Text style={styles.rowLabel}>{label}</Text>
                    {sub ? <Text style={styles.rowSub}>{sub}</Text> : null}
                  </View>
                  <Text style={styles.chevron}>{'›'}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}

        {session ? (
          <View style={styles.section}>
            <View style={styles.group}>
              <TouchableOpacity
                style={[styles.row, styles.rowBorder]}
                activeOpacity={0.7}
                onPress={confirmSignOut}
              >
                <View style={styles.rowText}>
                  <Text style={styles.signOutLabel}>Sign Out</Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity style={styles.row} activeOpacity={0.7} onPress={confirmDeleteAccount}>
                <View style={styles.rowText}>
                  <Text style={styles.deleteLabel}>Delete Account</Text>
                </View>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { paddingHorizontal: spacing.xl, paddingTop: spacing.sm, paddingBottom: spacing['5xl'], gap: spacing.xl },
  section: { gap: spacing.sm },
  sectionLabel: { ...typography.h5, color: colors.textPrimary },
  me: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, backgroundColor: colors.surface, borderRadius: radius.lg, ...shadows.md },
  pal: { width: 64, height: 64, borderRadius: radius.full, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', ...shadows.md },
  palArt: { width: 48, height: 50 },
  myName: { ...typography.h4, color: colors.textPrimary },
  group: { backgroundColor: colors.surface, borderRadius: radius.lg, ...shadows.md },
  row: { flexDirection: 'row', alignItems: 'center', padding: spacing.lg, gap: spacing.md },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: colors.divider },
  rowIcon: { width: 32, height: 32, borderRadius: radius.full },
  rowText: { flex: 1, gap: 2 },
  rowLabel: { ...typography.labelSemiBold, color: colors.textPrimary },
  rowSub: { ...typography.caption, color: colors.textSecondary },
  chevron: { fontSize: 20, color: colors.textMuted },
  signOutLabel: { ...typography.labelSemiBold, color: colors.rose, textAlign: 'center' },
  deleteLabel: { ...typography.labelSemiBold, color: colors.textMuted, textAlign: 'center' },
});
