import React from 'react';
import { View, Text, Image, StyleSheet, StyleProp, ViewStyle, ImageSourcePropType } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { fontFamilies, shadows } from '@/theme';
import Stitching from '@/components/Stitching';
import PressableScale from '@/components/PressableScale';

interface Props {
  image: ImageSourcePropType;
  eyebrow: string;
  title: string;
  subtitle?: string;
  onPress: () => void;
  /** Size and corner overrides. */
  style?: StyleProp<ViewStyle>;
  corners?: ViewStyle;
  small?: boolean;
}

// A park painting with its words over the bottom and a thread line round it.
export default function ArtCard({ image, eyebrow, title, subtitle, onPress, style, corners, small }: Props) {
  return (
    <PressableScale onPress={onPress} containerStyle={style} style={[styles.card, corners]} accessibilityLabel={`${eyebrow}. ${title}. ${subtitle ?? ''}`}>
      <View style={[styles.clip, corners]}>
        <Image source={image} style={styles.image} resizeMode="cover" />
        <LinearGradient colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.8)']} locations={[0.15, 1]} style={StyleSheet.absoluteFill} />
        <View style={styles.words}>
          {!!eyebrow && <Text style={styles.eyebrow} numberOfLines={1}>{eyebrow}</Text>}
          <Text style={[styles.title, small && styles.titleSmall]} numberOfLines={small ? 2 : 1}>{title}</Text>
          {!!subtitle && <Text style={styles.subtitle} numberOfLines={1}>{subtitle}</Text>}
        </View>
        <Stitching color="rgba(255,255,255,0.85)" inset={5} corner={13} />
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, borderRadius: 18, ...shadows.md },
  clip: { flex: 1, borderRadius: 18, overflow: 'hidden' },
  image: { position: 'absolute', width: '100%', height: '100%' },
  words: { position: 'absolute', left: 14, right: 12, bottom: 10 },
  eyebrow: { fontFamily: fontFamilies.bodyBold, fontSize: 10.5, letterSpacing: 0.4, color: '#FFFFFF' },
  title: { fontFamily: fontFamilies.heading, fontSize: 21, color: '#FFFFFF' },
  titleSmall: { fontSize: 15 },
  subtitle: { fontFamily: fontFamilies.bodyBold, fontSize: 11, color: '#FFFFFF' },
});
