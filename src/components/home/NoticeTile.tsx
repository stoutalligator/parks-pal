import React from 'react';
import { View, Text, Image, Pressable, StyleSheet, Alert } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors, fontFamilies, shadows } from '@/theme';
import { EventNotice } from '@/types';
import { getParkScene } from '@/data/parkImages';
import PressableScale from '@/components/PressableScale';
import ArtCard from './ArtCard';

interface Props {
  notice: EventNotice;
  onOpenPark: (parkId: string) => void;
  onDismiss: () => void;
}

// The event notice as a Home tile: the park's painting when the notice points
// at a park, a plain card with the mascot when it doesn't.
export default function NoticeTile({ notice, onOpenPark, onDismiss }: Props) {
  const open = () => {
    if (notice.parkId) onOpenPark(notice.parkId);
    else if (notice.body) Alert.alert(notice.title, notice.body);
  };

  return (
    <View style={styles.wrap}>
      {notice.parkId ? (
        <ArtCard image={getParkScene(notice.parkId)} eyebrow={notice.eyebrow} title={notice.title} onPress={open} style={styles.fill} small />
      ) : (
        <PressableScale onPress={open} containerStyle={styles.fill} style={[styles.fill, styles.plain]} accessibilityLabel={`${notice.eyebrow}. ${notice.title}`}>
          <Image source={require('@/assets/mascot/mascot-tip.png')} style={styles.mascot} resizeMode="contain" />
          <View style={styles.words}>
            {!!notice.eyebrow && <Text style={styles.eyebrow} numberOfLines={1}>{notice.eyebrow}</Text>}
            <Text style={styles.title} numberOfLines={3}>{notice.title}</Text>
          </View>
        </PressableScale>
      )}
      <Pressable style={styles.close} onPress={onDismiss} hitSlop={10} accessibilityRole="button" accessibilityLabel="Dismiss notice">
        <Svg width={10} height={10} viewBox="0 0 14 14">
          <Path d="M3 3l8 8M11 3l-8 8" stroke={colors.textSecondary} strokeWidth={2.4} strokeLinecap="round" />
        </Svg>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, height: 84 },
  fill: { height: 84 },
  plain: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    borderRadius: 18,
    backgroundColor: colors.surface,
    ...shadows.md,
  },
  mascot: { width: 40, height: 40 },
  words: { flex: 1 },
  eyebrow: { fontFamily: fontFamilies.bodyBold, fontSize: 10, letterSpacing: 0.6, color: colors.orangeDark },
  title: { fontFamily: fontFamilies.bodyBold, fontSize: 12.5, color: colors.textPrimary },
  close: {
    position: 'absolute',
    top: -6,
    right: -4,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.sm,
  },
});
