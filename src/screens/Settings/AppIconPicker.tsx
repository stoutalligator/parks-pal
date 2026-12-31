import React, { useState } from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { getAppIconName, setAlternateAppIcon, supportsAlternateIcons } from 'expo-alternate-app-icons';
import { colors, spacing, radius, shadows, typography } from '@/theme';
import { selectHaptic } from '@/utils/haptics';
import { showToast } from '@/components/Toast';
import PressableScale from '@/components/PressableScale';

// Names match the alternate icons in app.json; null is the app's default icon.
const ICONS: { name: string | null; label: string; source: number }[] = [
  { name: null, label: 'Mountain lake', source: require('@/assets/app-icons/evening-trail.png') },
  { name: 'DayTrail', label: 'Red rock arch', source: require('@/assets/app-icons/day-trail.png') },
  { name: 'Forest', label: 'Lake at night', source: require('@/assets/app-icons/forest.png') },
  { name: 'NightCamp', label: 'Arch at night', source: require('@/assets/app-icons/night-camp.png') },
];

export default function AppIconPicker() {
  const [selected, setSelected] = useState<string | null>(() => (supportsAlternateIcons ? getAppIconName() : null));
  if (!supportsAlternateIcons) return null;

  const choose = async (name: string | null) => {
    if (name === selected) return;
    selectHaptic();
    try {
      await setAlternateAppIcon(name);
      setSelected(name);
    } catch {
      showToast('Could not change the icon. Please try again.');
    }
  };

  return (
    <View style={styles.section}>
      <Text style={styles.title}>App icon</Text>
      <View style={styles.row}>
        {ICONS.map(({ name, label, source }) => {
          const on = name === selected;
          return (
            <PressableScale
              key={label}
              onPress={() => choose(name)}
              containerStyle={styles.slot}
              style={styles.choice}
              accessibilityLabel={on ? `${label} icon, selected` : `${label} icon`}
            >
              <View style={[styles.frame, on && styles.frameOn]}>
                <Image source={source} style={styles.icon} />
              </View>
              <Text style={[styles.label, on && styles.labelOn]}>{label}</Text>
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  title: { ...typography.h5, color: colors.textPrimary },
  row: { flexDirection: 'row', gap: spacing.sm },
  slot: { flex: 1 },
  choice: { alignItems: 'center', gap: spacing.xs },
  frame: { width: '100%', aspectRatio: 1, padding: 3, borderRadius: radius.xl, borderWidth: 2, borderColor: colors.surface, backgroundColor: colors.surface, ...shadows.md },
  frameOn: { borderColor: colors.primary },
  icon: { width: '100%', height: '100%', borderRadius: radius.lg },
  label: { ...typography.caption, color: colors.textSecondary, textAlign: 'center' },
  labelOn: { ...typography.labelSmall, color: colors.textPrimary },
});
