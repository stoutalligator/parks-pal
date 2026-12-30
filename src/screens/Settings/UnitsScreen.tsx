import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useApp } from '@/context/AppContext';
import { colors, spacing, radius, shadows, typography } from '@/theme';
import { Units } from '@/types';
import ScreenHeader from '@/components/ScreenHeader';
import PressableScale from '@/components/PressableScale';
import Paper from '@/components/Paper';

const UNIT_OPTIONS: { key: Units; name: string; detail: string }[] = [
  { key: 'mi', name: 'Miles', detail: 'and feet' },
  { key: 'km', name: 'Kilometers', detail: 'and meters' },
];

export default function UnitsScreen() {
  const { userProfile, updateUnits } = useApp();
  const navigation = useNavigation<any>();

  return (
    <SafeAreaView edges={['top']} style={styles.container}>
      <Paper />
      <ScreenHeader title="Units" onBack={() => navigation.goBack()} />
      <View style={styles.content}>
        <Text style={styles.label}>Distance &amp; Elevation</Text>
        <View style={styles.row}>
          {UNIT_OPTIONS.map(({ key, name, detail }) => {
            const on = userProfile.units === key;
            return (
              <PressableScale
                key={key}
                onPress={() => updateUnits(key)}
                containerStyle={styles.slot}
                style={[styles.card, on && styles.cardOn]}
                accessibilityLabel={on ? `${name}, selected` : name}
              >
                <Text style={[styles.unit, on && styles.unitOn]}>{key}</Text>
                <Text style={styles.name}>{name}</Text>
                <Text style={styles.hint}>{detail}</Text>
              </PressableScale>
            );
          })}
        </View>
        <Text style={styles.hint}>
          {userProfile.units === 'mi'
            ? 'Trail distances and elevation gain show in miles and feet.'
            : 'Trail distances and elevation gain show in kilometers and meters.'}
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: spacing.xl, paddingTop: spacing.md, gap: spacing.md },
  label: { ...typography.h4, color: colors.textPrimary },
  row: { flexDirection: 'row', gap: spacing.md },
  slot: { flex: 1 },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 2, borderColor: colors.surface, paddingVertical: spacing.xl, alignItems: 'center', ...shadows.md },
  cardOn: { borderColor: colors.primary },
  unit: { ...typography.h1, color: colors.textMuted },
  unitOn: { color: colors.primary },
  name: { ...typography.labelSemiBold, color: colors.textPrimary },
  hint: { ...typography.bodySmall, color: colors.textSecondary },
});
