import React from 'react';
import { View, Text, StyleSheet, ImageSourcePropType } from 'react-native';
import { colors, fontFamilies, shadows } from '@/theme';
import Stitching from '@/components/Stitching';
import PressableScale from '@/components/PressableScale';
import ArtCard from './ArtCard';

interface Props {
  image: ImageSourcePropType;
  eyebrow: string;
  title: string;
  subtitle: string;
  /** The tear-off stub: a big number or "+", with small words above or below. */
  stub: { above?: string; big: string; below: string; accent?: boolean; onPress?: () => void };
  onPress: () => void;
}

export default function TripTicket({ image, eyebrow, title, subtitle, stub, onPress }: Props) {
  const color = stub.accent ? '#FFFFFF' : colors.onPrimary;
  return (
    <View style={styles.ticket}>
      <ArtCard image={image} eyebrow={eyebrow} title={title} subtitle={subtitle} onPress={onPress} style={styles.main} corners={styles.mainCorners} />
      <PressableScale
        onPress={stub.onPress ?? onPress}
        style={[styles.stub, { backgroundColor: stub.accent ? colors.accent : colors.primary }]}
        accessibilityLabel={`${stub.above ?? ''} ${stub.big} ${stub.below}`}
      >
        <Stitching color={color} inset={5} corner={13} />
        {!!stub.above && <Text style={[styles.small, { color }]}>{stub.above}</Text>}
        <Text style={[styles.big, { color }]}>{stub.big}</Text>
        <Text style={[styles.small, { color }]}>{stub.below}</Text>
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  ticket: { flexDirection: 'row', gap: 3, height: 96 },
  main: { flex: 1, height: 96 },
  mainCorners: { borderTopRightRadius: 8, borderBottomRightRadius: 8 },
  stub: {
    width: 96,
    height: 96,
    alignItems: 'center',
    justifyContent: 'center',
    borderTopLeftRadius: 8,
    borderBottomLeftRadius: 8,
    borderTopRightRadius: 18,
    borderBottomRightRadius: 18,
    ...shadows.md,
  },
  big: { fontFamily: fontFamilies.heading, fontSize: 32, lineHeight: 38 },
  small: { fontFamily: fontFamilies.bodyBold, fontSize: 11 },
});
