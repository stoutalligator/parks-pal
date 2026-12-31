import React from 'react';
import { View, Text, StyleSheet, Image, ImageSourcePropType } from 'react-native';
import { colors, fontFamilies, shadows, typography } from '@/theme';
import PressableScale from '@/components/PressableScale';
import StampButton from '@/components/StampButton';
import { InkPill, rarityInk } from '@/components/Pills';

interface Props {
  icon: React.ReactElement;
  /** Drawing shown in place of the icon. */
  art?: ImageSourcePropType;
  /** A drawn view, such as a trail's map, shown in place of both. */
  picture?: React.ReactElement;
  /** How hard it is to come across; sets the color. */
  tone: string;
  name: string;
  /** A short line under the name, such as when it blooms. */
  detail?: string;
  tag: string;
  found: boolean;
  /** Read out in place of the name and tag. */
  accessibilityLabel?: string;
  onPress: () => void;
}

function toneColor(tone: string): string {
  if (tone === 'Rare') return colors.rose;
  if (tone === 'Uncommon') return colors.orange;
  return colors.sage;
}

const toneInk = (tone: string) => rarityInk()[tone as keyof ReturnType<typeof rarityInk>] ?? colors.sage;

export default function SpeciesCard({ icon, art, picture, tone, name, detail, tag, found, accessibilityLabel, onPress }: Props) {
  const color = toneColor(tone);
  return (
    <PressableScale onPress={onPress} style={styles.card} accessibilityLabel={accessibilityLabel ?? `${name}, ${tag}${found ? ', found' : ''}`}>
      {picture ? (
        <View style={styles.picture} pointerEvents="none">{picture}</View>
      ) : art ? (
        <Image source={art} style={styles.art} />
      ) : (
        <View style={styles.iconSlot}>
          <View style={[styles.icon, { backgroundColor: color }]}>{icon}</View>
        </View>
      )}
      {found && (
        <StampButton active size={24} style={styles.found}>
          <Text style={styles.check}>✓</Text>
        </StampButton>
      )}
      <Text style={styles.name} numberOfLines={3}>{name}</Text>
      {!!detail && <Text style={styles.detail} numberOfLines={1}>{detail}</Text>}
      <InkPill label={tag} color={toneInk(tone)} upper style={styles.tag} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: { width: 132, height: 220, alignItems: 'center', backgroundColor: colors.surface, borderRadius: 18, padding: 10, ...shadows.md },
  art: { width: 100, height: 100 },
  picture: { alignSelf: 'stretch', height: 100, borderRadius: 12, overflow: 'hidden' },
  iconSlot: { height: 100, justifyContent: 'center' },
  icon: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  found: { position: 'absolute', top: 8, right: 8 },
  check: { fontSize: 12, color: colors.textInverse, fontFamily: fontFamilies.bodyBold },
  name: { ...typography.h5, fontSize: 15, lineHeight: 18, color: colors.textPrimary, textAlign: 'center', marginTop: 6 },
  detail: { fontFamily: fontFamilies.bodyRegular, fontSize: 11.5, lineHeight: 15, color: colors.textSecondary, textAlign: 'center' },
  tag: { marginTop: 'auto', alignSelf: 'center' },
});
