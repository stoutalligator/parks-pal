import React from 'react';
import { View, Image, StyleProp, ViewStyle } from 'react-native';
import { colors } from '@/theme';
import { getParkImage } from '@/data/parkImages';

// The park icons have a wide margin around the disc, so the picture is zoomed to fill the circle.
const ZOOM = 1.5;

export default function ParkIcon({ parkId, size, ring = 0, style }: { parkId: string; size: number; ring?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ width: size, height: size, borderRadius: size / 2, borderWidth: ring, borderColor: colors.surface, overflow: 'hidden' }, style]}>
      <Image source={getParkImage(parkId)} style={{ width: '100%', height: '100%', transform: [{ scale: ZOOM }] }} />
    </View>
  );
}
