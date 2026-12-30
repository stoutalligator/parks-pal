import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useApp } from '@/context/AppContext';
import { colors, spacing, typography } from '@/theme';
import { ExplorerGoal } from '@/types';
import ScreenHeader from '@/components/ScreenHeader';
import PrimaryButton from '@/components/PrimaryButton';
import ChoiceTile from '@/screens/Settings/ChoiceTile';
import { ACTIVITY_PATCHES } from '@/data/patches';
import Paper from '@/components/Paper';

const GOALS: { label: ExplorerGoal; patch: number }[] = [
  { label: 'Visit 5 parks this year', patch: ACTIVITY_PATCHES.Sunrise! },
  { label: 'Complete one region', patch: ACTIVITY_PATCHES.Viewpoint! },
  { label: 'Track past trips', patch: ACTIVITY_PATCHES.Sunset! },
  { label: 'Visit all 63 National Parks', patch: ACTIVITY_PATCHES.Stargazing! },
];

export default function EditGoalScreen() {
  const { userProfile, updateProfile, stats } = useApp();
  const navigation = useNavigation<any>();
  const [selectedGoal, setSelectedGoal] = useState<ExplorerGoal | undefined>(userProfile.goal);

  const handleSave = () => {
    updateProfile({ goal: selectedGoal });
    navigation.goBack();
  };

  return (
    <SafeAreaView edges={['top']} style={styles.container}>
      <Paper />
      <ScreenHeader title="My Goal" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.label}>What's your adventure goal?</Text>
        <View style={styles.grid}>
          {/* The stored goal value predates park #64, so only its display tracks the live count. */}
          {GOALS.map(({ label, patch }) => (
            <ChoiceTile
              key={label}
              wide
              patch={patch}
              label={label === 'Visit all 63 National Parks' ? `Visit all ${stats.totalParks} National Parks` : label}
              selected={selectedGoal === label}
              onPress={() => setSelectedGoal(label)}
            />
          ))}
        </View>

        <PrimaryButton label="Save Goal" onPress={handleSave} style={styles.saveBtn} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { paddingHorizontal: spacing.xl, paddingBottom: spacing['5xl'], gap: spacing.xl },

  label: { ...typography.h4, color: colors.textPrimary },
  grid: { gap: spacing.md },

  saveBtn: { marginTop: spacing.md },
});
