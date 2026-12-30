import React, { useState } from 'react';
import { View, Text, Image, TextInput, StyleSheet, Modal, Pressable, FlatList, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, spacing, radius, shadows, typography } from '@/theme';
import { Park } from '@/types';
import { getParkScene } from '@/data/parkImages';
import { parseLocalDate, formatDateRange, dayCountBetween } from '@/utils/dates';
import { selectHaptic } from '@/utils/haptics';
import DateRangePicker from '@/components/DateRangePicker';
import PressableScale from '@/components/PressableScale';

export function PillSwitch<T extends string>({ options, value, onChange }: { options: readonly (readonly [T, string])[]; value: T; onChange: (value: T) => void }) {
  return (
    <View style={styles.switch}>
      {options.map(([key, label]) => {
        const on = key === value;
        return (
          <TouchableOpacity
            key={key}
            style={[styles.switchTab, on && styles.switchTabOn]}
            activeOpacity={0.8}
            onPress={() => {
              if (on) return;
              selectHaptic();
              onChange(key);
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
          >
            <Text style={[styles.switchText, on && styles.switchTextOn]}>{label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const shortDate = (iso: string) => parseLocalDate(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

interface TicketProps {
  park?: Park;
  startDate: string;
  endDate: string;
  onPark: () => void;
  onDates: () => void;
}

export default function TripTicket({ park, startDate, endDate, onPark, onDates }: TicketProps) {
  return (
    <View style={styles.ticket}>
      <View style={styles.clip}>
        <PressableScale onPress={onPark} containerStyle={styles.flex} style={styles.flex} accessibilityLabel={park ? `${park.name}, change park` : 'Choose a park'}>
          {park ? (
            <View style={styles.art}>
              <Image source={getParkScene(park.id)} style={styles.fill} resizeMode="cover" />
              <LinearGradient colors={['transparent', colors.overlay]} style={styles.words}>
                <Text style={styles.parkName}>{park.name}</Text>
                <Text style={styles.parkState}>{park.state}</Text>
              </LinearGradient>
            </View>
          ) : (
            <View style={styles.unknown}>
              <Text style={styles.question}>?</Text>
              <Text style={styles.choose}>Choose a park</Text>
            </View>
          )}
        </PressableScale>
        <TouchableOpacity style={styles.stub} onPress={onDates} activeOpacity={0.7} accessibilityRole="button" accessibilityLabel="Choose dates">
          <Text style={styles.stubLabel}>FROM</Text>
          <Text style={startDate ? styles.stubDate : styles.stubUnknown}>{startDate ? shortDate(startDate) : '?'}</Text>
          <Text style={styles.stubLabel}>TO</Text>
          <Text style={startDate ? styles.stubDate : styles.stubUnknown}>{startDate ? shortDate(endDate || startDate) : '?'}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

interface SheetsProps {
  sheet: 'park' | 'dates' | null;
  onClose: () => void;
  parks: Park[];
  parkId: string;
  onPickPark: (id: string) => void;
  planning: boolean;
  today: string;
  startDate: string;
  endDate: string;
  onDates: (start: string, end: string) => void;
}

/** One modal for both slide-ups, so picking a park can hand straight over to the dates. */
export function TripSheets({ sheet, onClose, parks, parkId, onPickPark, planning, today, startDate, endDate, onDates }: SheetsProps) {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const found = [...parks]
    .sort((a, b) => a.name.localeCompare(b.name))
    .filter((p) => p.name.toLowerCase().includes(q) || p.state.toLowerCase().includes(q));
  const days = startDate ? dayCountBetween(startDate, endDate || startDate) : 0;

  return (
    <Modal visible={sheet !== null} transparent animationType="fade" onRequestClose={onClose} onDismiss={() => setQuery('')}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.md }]}>
        <View style={styles.grabber} />
        <View style={styles.sheetHead}>
          <Text style={styles.sheetTitle}>{sheet === 'park' ? 'Which park?' : planning ? 'When are you going?' : 'When did you go?'}</Text>
          <TouchableOpacity onPress={onClose} hitSlop={10}>
            <Text style={styles.done}>{sheet === 'park' ? 'Close' : 'Done'}</Text>
          </TouchableOpacity>
        </View>
        {sheet === 'park' ? (
          <>
            <TextInput
              style={styles.search}
              placeholder="Search parks or states"
              placeholderTextColor={colors.textMuted}
              value={query}
              onChangeText={setQuery}
              autoCorrect={false}
            />
            <FlatList
              data={found}
              keyExtractor={(p) => p.id}
              numColumns={2}
              style={styles.grid}
              columnWrapperStyle={styles.gridRow}
              contentContainerStyle={styles.gridContent}
              keyboardShouldPersistTaps="handled"
              ListEmptyComponent={<Text style={styles.empty}>No parks match “{query.trim()}”</Text>}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[styles.tile, item.id === parkId && styles.tileOn]}
                  activeOpacity={0.8}
                  onPress={() => {
                    selectHaptic();
                    setQuery('');
                    onPickPark(item.id);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={item.name}
                >
                  <Image source={getParkScene(item.id)} style={styles.fill} resizeMode="cover" />
                  <LinearGradient colors={['transparent', colors.overlay]} style={styles.tileWords}>
                    <Text style={styles.tileName} numberOfLines={2}>{item.name}</Text>
                  </LinearGradient>
                </TouchableOpacity>
              )}
            />
          </>
        ) : (
          <View style={styles.calendar}>
            <DateRangePicker
              startDate={startDate}
              endDate={endDate}
              minDate={planning ? today : undefined}
              maxDate={planning ? undefined : today}
              onChange={onDates}
            />
            <Text style={styles.empty}>
              {!startDate ? 'Tap the first day' : !endDate ? 'Tap the last day, or Done for one day' : `${formatDateRange(startDate, endDate)} · ${days} ${days === 1 ? 'day' : 'days'}`}
            </Text>
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  fill: { position: 'absolute', width: '100%', height: '100%' },

  switch: { flexDirection: 'row', backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.border, borderRadius: radius.full, padding: 3 },
  switchTab: { flex: 1, alignItems: 'center', paddingVertical: spacing.sm, borderRadius: radius.full },
  switchTabOn: { backgroundColor: colors.primary },
  switchText: { ...typography.labelBold, color: colors.textSecondary },
  switchTextOn: { color: colors.onPrimary },

  ticket: { borderRadius: 18, backgroundColor: colors.surface, ...shadows.lg },
  clip: { flexDirection: 'row', height: 190, borderRadius: 18, overflow: 'hidden' },
  art: { flex: 1, justifyContent: 'flex-end' },
  words: { padding: spacing.md, paddingTop: spacing['3xl'] },
  parkName: { ...typography.h2, color: colors.textInverse },
  parkState: { ...typography.labelSmall, color: colors.textInverse },
  unknown: { flex: 1, margin: spacing.md, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.border, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center' },
  question: { ...typography.h1, fontSize: 56, lineHeight: 64, color: colors.primary },
  choose: { ...typography.labelBold, color: colors.textSecondary },
  stub: { width: 98, alignItems: 'center', justifyContent: 'center', borderLeftWidth: 2, borderStyle: 'dashed', borderColor: colors.border },
  stubLabel: { ...typography.caption, letterSpacing: 1, color: colors.textSecondary },
  stubDate: { ...typography.h4, color: colors.textPrimary, marginBottom: spacing.sm },
  stubUnknown: { ...typography.h2, color: colors.textMuted, marginBottom: spacing.xs },

  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: { marginTop: 'auto', maxHeight: '88%', backgroundColor: colors.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingTop: spacing.sm, ...shadows.lg },
  grabber: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: colors.border, marginBottom: spacing.md },
  sheetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.xl, marginBottom: spacing.md },
  sheetTitle: { ...typography.h4, color: colors.textPrimary },
  done: { ...typography.labelBold, color: colors.primary },
  search: { ...typography.body, color: colors.textPrimary, marginHorizontal: spacing.xl, marginBottom: spacing.md, borderWidth: 2, borderColor: colors.border, borderRadius: radius.full, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  grid: { height: 440, flexGrow: 0, flexShrink: 1 },
  gridRow: { gap: spacing.sm },
  gridContent: { paddingHorizontal: spacing.xl, paddingVertical: spacing.xs, gap: spacing.sm },
  tile: { flex: 1, maxWidth: '49%', height: 104, borderRadius: radius.lg, overflow: 'hidden', justifyContent: 'flex-end', borderWidth: 3, borderColor: 'transparent' },
  tileOn: { borderColor: colors.primary },
  tileWords: { paddingHorizontal: spacing.sm, paddingBottom: spacing.xs, paddingTop: spacing.xl },
  tileName: { ...typography.h5, color: colors.textInverse },
  calendar: { paddingHorizontal: spacing.lg },
  empty: { ...typography.caption, color: colors.textSecondary, textAlign: 'center', paddingVertical: spacing.md },
});
