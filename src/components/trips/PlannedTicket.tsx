import React from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, fontFamilies, shadows } from '@/theme';
import { Trip } from '@/types';
import { getParkById } from '@/data/parks';
import { getParkScene } from '@/data/parkImages';
import ParkIcon from '@/screens/Scrapbook/ParkIcon';
import { dayCountBetween, daysUntil, formatDateRange, todayDateString } from '@/utils/dates';
import { useApp } from '@/context/AppContext';
import { tripHeadsUpAlerts } from '@/data/npsAlerts';
import PressableScale from '@/components/PressableScale';
import Stitching from '@/components/Stitching';

// What the torn-off stub counts: days to go, the day you're on, or days since
// a plan's date went by without it being logged.
function countdown(trip: Trip): { big: string; small: string } {
  const away = daysUntil(trip.startDate);
  if (away > 0) return { big: String(away), small: away === 1 ? 'day' : 'days' };
  const today = todayDateString();
  if (today <= trip.endDate) return { big: String(1 - away), small: 'day of trip' };
  return { big: String(-away), small: 'days ago' };
}

export default function PlannedTicket({ trip, onPress }: { trip: Trip; onPress: () => void }) {
  const { isTripPending, parkAlerts } = useApp();
  const park = getParkById(trip.parkId);
  const name = park?.name ?? 'Unknown Park';
  const days = dayCountBetween(trip.startDate, trip.endDate);
  const dates = `${formatDateRange(trip.startDate, trip.endDate)} · ${days} ${days === 1 ? 'day' : 'days'}`;
  const alerts = tripHeadsUpAlerts(parkAlerts, trip);
  const note = isTripPending(trip.id)
    ? 'Not synced yet'
    : alerts.length === 1
      ? `NPS alert: ${alerts[0].title}`
      : alerts.length > 1
        ? `${alerts.length} NPS alerts for this park`
        : '';
  const { big, small } = countdown(trip);

  return (
    <PressableScale onPress={onPress} style={styles.ticket} accessibilityLabel={`${name}. ${dates}. ${big} ${small}. ${note}`}>
      <View style={styles.tear}>
        <View style={styles.art}>
          <Image source={getParkScene(trip.parkId)} style={styles.image} resizeMode="cover" />
          <LinearGradient colors={['rgba(0,0,0,0.75)', 'rgba(0,0,0,0.1)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
          <View style={styles.words}>
            <ParkIcon parkId={trip.parkId} size={40} ring={2} style={styles.icon} />
            <Text style={styles.name} numberOfLines={1}>{name}</Text>
            <Text style={styles.dates} numberOfLines={1}>{dates}</Text>
            {!!note && <Text style={styles.note} numberOfLines={1}>{note}</Text>}
          </View>
          <Stitching color="rgba(255,255,255,0.85)" inset={5} corner={12} />
        </View>
        <View style={styles.stub}>
          <Text style={styles.big}>{big}</Text>
          <Text style={styles.small}>{small}</Text>
        </View>
        {/* The punched notches where the stub tears off. */}
        <View style={[styles.notch, styles.notchTop]} />
        <View style={[styles.notch, styles.notchBottom]} />
      </View>
    </PressableScale>
  );
}

const STUB = 80;

const styles = StyleSheet.create({
  ticket: { marginBottom: 14, borderRadius: 16, ...shadows.md },
  // Clips the notches to the ticket, so only their inner halves show.
  tear: { flexDirection: 'row', gap: 2, borderRadius: 16, overflow: 'hidden' },
  art: { flex: 1, minHeight: 100, borderTopLeftRadius: 16, borderBottomLeftRadius: 16, overflow: 'hidden', justifyContent: 'flex-end', backgroundColor: '#000000' },
  image: { position: 'absolute', width: '100%', height: '100%' },
  words: { paddingHorizontal: 14, paddingTop: 10, paddingBottom: 11 },
  icon: { borderColor: '#FFFFFF', marginBottom: 3 },
  name: { fontFamily: fontFamilies.heading, fontSize: 20, color: '#FFFFFF' },
  dates: { fontFamily: fontFamilies.bodyBold, fontSize: 12, color: '#FFFFFF' },
  note: { fontFamily: fontFamilies.bodyBold, fontSize: 12, color: '#FFD9B8' },
  stub: {
    width: STUB,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderTopRightRadius: 16,
    borderBottomRightRadius: 16,
  },
  big: { fontFamily: fontFamilies.heading, fontSize: 30, color: colors.onPrimary },
  small: { fontFamily: fontFamilies.bodyBold, fontSize: 12, color: colors.onPrimary, textAlign: 'center', paddingHorizontal: 6 },
  notch: { position: 'absolute', right: STUB - 7, width: 16, height: 16, borderRadius: 8, backgroundColor: colors.background },
  notchTop: { top: -8 },
  notchBottom: { bottom: -8 },
});
