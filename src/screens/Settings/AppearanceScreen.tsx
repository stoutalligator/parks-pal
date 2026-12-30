import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { colors, radius, shadows, spacing, typography } from '@/theme';
import { activeTheme, setTheme } from '@/theme/themeStore';
import { Theme, themes } from '@/theme/themes';
import { selectHaptic } from '@/utils/haptics';
import ScreenHeader from '@/components/ScreenHeader';
import { showToast } from '@/components/Toast';
import Paper from '@/components/Paper';
import AppIconPicker from '@/screens/Settings/AppIconPicker';

export default function AppearanceScreen() {
  const navigation = useNavigation<any>();
  const [selected, setSelected] = useState(activeTheme().id);

  const choose = async (theme: Theme) => {
    if (theme.id === selected) return;
    selectHaptic();
    setSelected(theme.id);
    const restarted = await setTheme(theme.id);
    if (!restarted) showToast('Close and reopen Parks Pal to see your new colors.', 'success');
  };

  return (
    <SafeAreaView edges={['top']} style={styles.container}>
      <Paper />
      <ScreenHeader title="Appearance" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <AppIconPicker />
        <Text style={styles.section}>Colors</Text>
        <Text style={styles.hint}>Pick your colors. The app reloads to apply them. Park artwork stays the same.</Text>
        {themes.map((theme) => {
          const on = theme.id === selected;
          return (
            <TouchableOpacity
              key={theme.id}
              style={[styles.row, on && styles.rowOn]}
              activeOpacity={0.7}
              onPress={() => choose(theme)}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              accessibilityLabel={theme.name}
            >
              <View style={[styles.swatch, { backgroundColor: theme.colors.background }]}>
                {[theme.colors.primary, theme.colors.textPrimary, theme.colors.accent].map((color, i) => (
                  <View key={i} style={[styles.dot, { backgroundColor: color }]} />
                ))}
              </View>
              <Text style={styles.name}>{theme.name}</Text>
              {on && <Text style={styles.check}>{'✓'}</Text>}
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { paddingHorizontal: spacing.xl, paddingBottom: spacing['5xl'], gap: spacing.md },
  section: { ...typography.h5, color: colors.textPrimary },
  hint: { ...typography.bodySmall, color: colors.textSecondary },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: radius.xl, borderWidth: 2, borderColor: colors.border, backgroundColor: colors.surface, ...shadows.sm },
  rowOn: { borderColor: colors.primary },
  swatch: { flexDirection: 'row', gap: spacing.xs, padding: spacing.sm, borderRadius: radius.full, borderWidth: 1, borderColor: colors.border },
  dot: { width: 20, height: 20, borderRadius: 10 },
  name: { ...typography.labelSemiBold, color: colors.textPrimary, flex: 1 },
  check: { ...typography.labelBold, color: colors.primary, fontSize: 18 },
});
