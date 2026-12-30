import React from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import Svg, { Polyline } from 'react-native-svg';
import { colors, fontFamilies, shadows, typography } from '@/theme';
import { Park } from '@/types';
import { getParkScene } from '@/data/parkImages';
import ParkIcon from '@/screens/Scrapbook/ParkIcon';
import { activeTheme } from '@/theme/themeStore';
import StampButton from '@/components/StampButton';
import PaintedCard from './PaintedCard';

interface Props {
  park: Park;
  onPress: () => void;
  onFavorite: () => void;
  onToggleVisited: () => void;
}

export default function ParkRow({ park, onPress, onFavorite, onToggleVisited }: Props) {
  const visited = park.status === 'visited';
  const planned = park.status === 'planned';
  return (
    <PaintedCard
      image={getParkScene(park.id)}
      onPress={onPress}
      accessibilityLabel={`${park.name}, ${park.state}${visited ? ', visited' : planned ? ', trip planned' : ''}`}
      style={styles.spacing}
    >
      <View style={styles.medal}>
        <ParkIcon parkId={park.id} size={54} />
      </View>
      <View style={styles.words}>
        <Text style={styles.name} numberOfLines={2}>{park.name}</Text>
        <Text style={styles.state} numberOfLines={1}>{park.state}</Text>
        {planned && <Text style={styles.planned}>Trip planned</Text>}
      </View>
      <View style={styles.stamps}>
        <StampButton active={!!park.isFavorite} onPress={onFavorite} size={30} variant="ring" style={styles.stamp} accessibilityLabel="Bucket list">
          <Image
            source={require('@/assets/icons/icon-favorites.png')}
            style={[styles.heart, !park.isFavorite && styles.heartOff]}
            resizeMode="contain"
          />
        </StampButton>
        <StampButton active={visited} onPress={onToggleVisited} size={30} style={[styles.stamp, !visited && styles.unvisited]} accessibilityLabel="Visited">
          {visited && (
            <Svg width={14} height={14} viewBox="0 0 12 12">
              <Polyline
                points="2,6 5,9 10,3"
                fill="none"
                stroke={colors.textInverse}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
          )}
        </StampButton>
      </View>
    </PaintedCard>
  );
}

const styles = StyleSheet.create({
  spacing: { marginBottom: 12 },
  medal: {
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 2,
    borderColor: colors.tan,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.sm,
  },
  // Stops short of the painting's busy side, so long names wrap.
  words: { flex: 1, minWidth: 0, paddingRight: 44 },
  name: { ...typography.h5, color: colors.textPrimary },
  state: { fontFamily: fontFamilies.bodySemiBold, fontSize: 12.5, color: colors.textSecondary },
  planned: { fontFamily: fontFamilies.bodyBold, fontSize: 12, color: colors.skyDark },
  stamps: { gap: 8 },
  stamp: { backgroundColor: colors.surface, ...shadows.sm },
  unvisited: { borderWidth: 2, borderColor: colors.border },
  heart: { width: 16, height: 16 },
  heartOff: { opacity: activeTheme().dark ? 0.6 : 0.3 },
});
