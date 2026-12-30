import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useApp } from '@/context/AppContext';
import { colors, spacing, radius, shadows, typography } from '@/theme';
import { ExplorerStyle } from '@/types';
import ScreenHeader from '@/components/ScreenHeader';
import PrimaryButton from '@/components/PrimaryButton';
import ChoiceTile from '@/screens/Settings/ChoiceTile';
import { STYLE_PATCHES } from '@/data/patches';
import Paper from '@/components/Paper';

const STYLES = Object.keys(STYLE_PATCHES) as ExplorerStyle[];

export default function EditProfileScreen() {
  const { userProfile, updateProfile } = useApp();
  const navigation = useNavigation<any>();
  const [name, setName] = useState(userProfile.name);
  const [selectedStyle, setSelectedStyle] = useState<ExplorerStyle | undefined>(userProfile.explorerStyle);

  const handleSave = () => {
    updateProfile({
      name: name.trim() || userProfile.name,
      explorerStyle: selectedStyle,
    });
    navigation.goBack();
  };

  return (
    <SafeAreaView edges={['top']} style={styles.container}>
      <Paper />
      <ScreenHeader title="Profile" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.field}>
          <Text style={styles.label}>Name</Text>
          <TextInput
            style={styles.input}
            placeholder="Your name"
            placeholderTextColor={colors.textMuted}
            value={name}
            onChangeText={setName}
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>What kind of explorer are you?</Text>
          <View style={styles.grid}>
            {STYLES.map((label) => (
              <ChoiceTile key={label} label={label} patch={STYLE_PATCHES[label]} selected={selectedStyle === label} onPress={() => setSelectedStyle(label)} />
            ))}
          </View>
        </View>

        <PrimaryButton label="Save Changes" onPress={handleSave} style={styles.saveBtn} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { paddingHorizontal: spacing.xl, paddingBottom: spacing['5xl'], gap: spacing.xl },

  field: { gap: spacing.sm },
  label: { ...typography.h4, color: colors.textPrimary },
  input: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg, ...typography.body, color: colors.textPrimary, ...shadows.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: spacing.md },

  saveBtn: { marginTop: spacing.md },
});
