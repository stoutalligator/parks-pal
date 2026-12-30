import React from 'react';
import { StyleProp, StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';
import { colors, fontFamilies, shadows, typography } from '@/theme';
import { selectHaptic } from '@/utils/haptics';

/** Ink colors by meaning. Each reads on paper in light and dark themes. */
export const rarityInk = () => ({ Common: colors.sage, Uncommon: colors.orangeDark, Rare: colors.roseDark });
export const difficultyInk = () => ({ Easy: colors.sage, Moderate: colors.orangeDark, Hard: colors.roseDark });

const WORDS: [RegExp, 'sage' | 'orangeDark' | 'roseDark' | 'skyDark' | 'brown'][] = [
  [/hazard|bear country|closure|permit|danger|caution|strenuous|exposed|steep/i, 'orangeDark'],
  [/bloom|flower|orchid|pollinator|hummingbird|fragrant/i, 'roseDark'],
  [/kayak|boat|swim|snorkel|div|fish|raft|water|lake|river|creek|falls|shore|wet|tide|coast|winter|snow|stargaz|night/i, 'skyDark'],
  [/sunrise|sunset|fall color|summer|desert|dune|thermal/i, 'orangeDark'],
  [/wildlife|drive|photo|den|nest|rut|bird|apple/i, 'brown'],
  [/hik|camp|trail|forest|meadow|alpine|tundra|grove|old growth|evergreen|spring|viewpoint|boardwalk/i, 'sage'],
];

/** The ink for an activity or tag, picked from the words in it. */
export function tagInk(label: string): string {
  const match = WORDS.find(([pattern]) => pattern.test(label));
  return colors[match ? match[1] : 'brown'];
}

interface InkPillProps {
  label: string;
  color: string;
  /** Capitals, for status labels such as rarity and difficulty. */
  upper?: boolean;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}

// A paper label with an ink edge. Read only.
export function InkPill({ label, color, upper, style, children }: InkPillProps) {
  return (
    <View style={[styles.paper, styles.label, { borderColor: color }, style]}>
      <Text style={[styles.labelText, upper && styles.upper, { color }]}>{label}</Text>
      {children}
    </View>
  );
}

interface PickChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
  icon?: React.ReactNode;
  accessibilityLabel?: string;
}

// The same paper, tappable: the ink edge appears when it is picked.
export function PickChip({ label, selected, onPress, icon, accessibilityLabel }: PickChipProps) {
  return (
    <TouchableOpacity
      style={[styles.paper, styles.pick, selected && styles.pickOn]}
      onPress={() => {
        selectHaptic();
        onPress();
      }}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={accessibilityLabel}
    >
      {icon}
      <Text style={[styles.pickText, selected && styles.pickTextOn]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  paper: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.surface, borderWidth: 2, ...shadows.sm },
  label: { alignSelf: 'flex-start', flexWrap: 'wrap', flexShrink: 1, borderRadius: 8, paddingHorizontal: 9, paddingVertical: 2 },
  labelText: { fontFamily: fontFamilies.heading, fontSize: 12, flexShrink: 1 },
  upper: { fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.6 },
  pick: { borderColor: colors.divider, borderRadius: 11, paddingHorizontal: 12, paddingVertical: 6 },
  pickOn: { borderColor: colors.primary },
  pickText: { ...typography.labelSmall, fontFamily: fontFamilies.heading, color: colors.textSecondary },
  pickTextOn: { color: colors.primary },
});
