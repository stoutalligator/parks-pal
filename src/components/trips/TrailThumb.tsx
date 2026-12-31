import React, { useEffect, useState } from 'react';
import { View, Image, StyleSheet } from 'react-native';
import ParkMap from '@/components/ParkMap';
import { useApp } from '@/context/AppContext';
import { fetchParkLines } from '@/data/parkTrails';
import { useParkMap } from '@/data/parkMaps';
import { colors, radius } from '@/theme';
import { TrailLine } from '@/types';

/** A small square map of the trail, or the felt tile for one with no line. */
export default function TrailThumb({ trailId, size = 52 }: { trailId?: string; size?: number }) {
  const { trails } = useApp();
  const trail = trailId ? trails.find((t) => t.id === trailId) : undefined;
  const parkId = trail?.parkId;
  const [lines, setLines] = useState<Record<string, TrailLine>>({});
  const map = useParkMap(parkId);
  useEffect(() => {
    let cancelled = false;
    setLines({});
    if (parkId) fetchParkLines(parkId).then((found) => !cancelled && found && setLines(found));
    return () => {
      cancelled = true;
    };
  }, [parkId]);

  const box = { width: size, height: size };
  const line = trail && lines[trail.id];
  if (!line) return <Image source={require('@/assets/scrapbook/trail-felt.png')} style={[styles.thumb, box]} />;
  return (
    <View style={[styles.thumb, box]} pointerEvents="none">
      <ParkMap lines={{ [trail.id]: line }} selectedId={trail.id} height={size} map={map} small />
    </View>
  );
}

const styles = StyleSheet.create({
  thumb: { borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.surfaceWarm },
});
