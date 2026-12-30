import React from 'react';
import { View, Image, StyleSheet, ImageSourcePropType, StyleProp, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, shadows } from '@/theme';
import PressableScale from '@/components/PressableScale';

interface Props {
  image: ImageSourcePropType;
  onPress: () => void;
  accessibilityLabel: string;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

// A card whose park painting fades in from the right, leaving the left clear
// for words.
export default function PaintedCard({ image, onPress, accessibilityLabel, style, children }: Props) {
  return (
    <PressableScale onPress={onPress} containerStyle={style} style={styles.card} accessibilityLabel={accessibilityLabel}>
      <View style={styles.clip}>
        <View style={styles.side}>
          <Image source={image} style={styles.image} resizeMode="cover" />
          <LinearGradient
            colors={[colors.surface, `${colors.surface}B0`, `${colors.surface}00`]}
            locations={[0, 0.25, 0.65]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
        </View>
        <View style={styles.row}>{children}</View>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 18, backgroundColor: colors.surface, ...shadows.md },
  clip: { minHeight: 88, borderRadius: 18, overflow: 'hidden', justifyContent: 'center' },
  side: { position: 'absolute', top: 0, right: 0, bottom: 0, width: '66%' },
  image: { position: 'absolute', width: '100%', height: '100%' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 10 },
});
