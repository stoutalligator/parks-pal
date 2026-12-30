import React, { useEffect, useState } from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '@/navigation/types';
import { StatusBar } from 'expo-status-bar';
import { spacing, radius, typography, shadows } from '@/theme';
import { themes } from '@/theme/themes';
import { preloadAssets } from '@/utils/preloadAssets';
import PrimaryButton from '@/components/PrimaryButton';
import { useApp } from '@/context/AppContext';

// This screen sits on light painted art, so it keeps the Classic Forest text
// colors whatever theme is chosen.
const art = themes[0].colors;

type Props = NativeStackScreenProps<RootStackParamList, 'Welcome'>;

export default function WelcomeScreen({ navigation }: Props) {
  const { continueAsGuest } = useApp();
  const [assetsReady, setAssetsReady] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let cancelled = false;
    preloadAssets((fraction) => {
      if (!cancelled) setProgress(fraction);
    }).finally(() => {
      if (!cancelled) setAssetsReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <Image
        source={require('@/assets/mascot/moose-title-scene.png')}
        style={styles.backgroundImage}
        resizeMode="cover"
      />

      <SafeAreaView style={styles.overlay}>
        <View style={styles.topContent}>
          <Text style={styles.wordmark}>PARKS PAL</Text>
          <Text style={styles.eyebrow}>NATIONAL PARK</Text>
          <Text style={styles.title}>TRACKER</Text>
          <Text style={styles.subtitle}>{'Collect memories.\nExplore more.'}</Text>
          <Image
            source={require('@/assets/icons/favorite-heart.png')}
            style={styles.heart}
            resizeMode="contain"
          />
        </View>

        <View style={styles.buttons}>
          {assetsReady ? (
            <>
              <PrimaryButton
                label="Log In / Sign Up"
                icon={require('@/assets/icons/mountain.png')}
                onPress={() => navigation.navigate('Auth')}
                style={styles.primaryBtn}
              />
              <TouchableOpacity onPress={continueAsGuest} activeOpacity={0.85} style={styles.guestLink}>
                <Text style={styles.guestLinkText}>Browse Without an Account</Text>
              </TouchableOpacity>
            </>
          ) : (
            <View style={styles.loadingBlock}>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${Math.round(progress * 100)}%` }]} />
              </View>
              <Text style={styles.loadingText}>Preparing your adventure...</Text>
            </View>
          )}
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: art.background,
  },
  backgroundImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  overlay: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: spacing['3xl'],
    paddingTop: spacing['5xl'] + spacing['5xl'] + spacing['2xl'],
    paddingBottom: spacing['5xl'],
  },
  topContent: {
    alignItems: 'center',
  },
  wordmark: {
    ...typography.labelBold,
    color: art.brownDark,
    letterSpacing: 3,
    marginBottom: spacing.sm,
  },
  eyebrow: {
    ...typography.h5,
    color: art.brownDark,
    letterSpacing: 2,
    marginBottom: 2,
  },
  title: {
    ...typography.h1,
    color: art.brownDark,
    letterSpacing: 1,
    marginBottom: spacing.sm,
  },
  subtitle: {
    ...typography.bodyLarge,
    color: art.brown,
    textAlign: 'center',
    lineHeight: 24,
  },
  heart: {
    width: 22,
    height: 22,
    marginTop: spacing.sm,
  },
  buttons: {
    width: '100%',
    alignItems: 'center',
    gap: spacing.md,
  },
  primaryBtn: {
    width: '85%',
    borderWidth: 2,
    borderColor: art.brownDark,
    ...shadows.lg,
  },
  guestLink: {
    width: '85%',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderRadius: radius.full,
    borderWidth: 2,
    borderColor: art.brownDark,
    backgroundColor: art.surface,
    ...shadows.lg,
  },
  guestLinkText: {
    ...typography.labelBold,
    color: art.brownDark,
  },
  loadingBlock: {
    width: '85%',
    alignItems: 'center',
    gap: spacing.sm,
  },
  progressTrack: {
    width: '100%',
    height: 8,
    borderRadius: 4,
    backgroundColor: art.cream,
    borderWidth: 2,
    borderColor: art.brownDark,
    overflow: 'hidden',
    ...shadows.lg,
  },
  progressFill: {
    height: '100%',
    backgroundColor: art.primary,
    borderRadius: 2,
  },
  loadingText: {
    ...typography.labelSemiBold,
    color: art.brownDark,
  },
});
