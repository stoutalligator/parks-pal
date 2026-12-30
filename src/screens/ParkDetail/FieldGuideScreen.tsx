import React, { useState } from 'react';
import { InkPill, rarityInk } from '@/components/Pills';
import SegmentedToggle from '@/components/SegmentedToggle';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Image, ImageSourcePropType } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { FieldGuideTab, ParksStackParamList } from '@/navigation/types';
import { useApp } from '@/context/AppContext';
import { colors, spacing, radius, shadows, typography, fontFamilies } from '@/theme';
import { AnimalRarity } from '@/types';
import ScreenHeader from '@/components/ScreenHeader';
import PressableScale from '@/components/PressableScale';
import { FlowerIcon, PawIcon, TrailSignIcon } from '@/components/FieldGuideIcons';
import { ANIMAL_ART } from '@/data/animalArt';
import { PLANT_ART } from '@/data/plantArt';
import { MONTH_ABBR, currentMonth, isInBloom } from '@/utils/bloom';
import StampButton from '@/components/StampButton';
import Paper from '@/components/Paper';

type Props = NativeStackScreenProps<ParksStackParamList, 'FieldGuide'>;

const RARITIES: AnimalRarity[] = ['Common', 'Uncommon', 'Rare'];
const RARITY_FILTERS: ('All' | AnimalRarity)[] = ['All', 'Common', 'Uncommon', 'Rare'];
const RARITY_RANK: Record<AnimalRarity, number> = { Common: 0, Uncommon: 1, Rare: 2 };

type FloraFilter = 'All' | 'bloom' | 'trail' | AnimalRarity;

// One patch in the guide. Until it's collected it shows faded: a flat disc with
// a little of the drawing over it, since iOS has no greyscale image filter.
function SpeciesCell({
  name,
  art,
  icon,
  got,
  gotLabel,
  blooming = false,
  onPress,
}: {
  name: string;
  art?: ImageSourcePropType;
  icon: React.ReactElement;
  got: boolean;
  gotLabel: string;
  blooming?: boolean;
  onPress: () => void;
}) {
  return (
    <PressableScale
      onPress={onPress}
      containerStyle={styles.cell}
      style={styles.cellInner}
      accessibilityLabel={`${name}${got ? `, ${gotLabel}` : ''}${blooming ? ', in bloom' : ''}`}
    >
      <View style={styles.patch}>
        {art ? (
          <>
            {!got && <Image source={art} style={[styles.patchImage, styles.patchShadow]} />}
            <Image source={art} style={[styles.patchImage, !got && styles.patchFaded]} />
          </>
        ) : (
          <View style={styles.patchEmpty}>{icon}</View>
        )}
        {got && (
          <StampButton active size={24} style={styles.got}>
            <Text style={styles.gotCheck}>✓</Text>
          </StampButton>
        )}
        {blooming && (
          <View style={styles.bloomDot}>
            <FlowerIcon size={12} />
          </View>
        )}
      </View>
      <Text style={[styles.cellName, !got && styles.cellNameFaded]} numberOfLines={3}>{name}</Text>
    </PressableScale>
  );
}

// Patches in three columns under a heading per rarity.
function RarityGroups<T extends { id: string; rarity: AnimalRarity }>({
  items,
  isGot,
  renderItem,
}: {
  items: T[];
  isGot: (item: T) => boolean;
  renderItem: (item: T) => React.ReactElement;
}) {
  return (
    <>
      {RARITIES.map((rarity) => {
        const group = items.filter((item) => item.rarity === rarity);
        if (!group.length) return null;
        return (
          <View key={rarity}>
            <View style={styles.groupHead}>
              <InkPill label={rarity} color={rarityInk()[rarity]} upper />
              <Text style={styles.groupCount}>
                {group.filter(isGot).length} of {group.length}
              </Text>
            </View>
            <View style={styles.grid}>{group.map(renderItem)}</View>
          </View>
        );
      })}
    </>
  );
}

export default function FieldGuideScreen({ route, navigation }: Props) {
  const { parkId } = route.params;
  const { parks, animals, plants, plantDetails, isAnimalSpotted, isPlantFound } = useApp();
  const [search, setSearch] = useState('');
  const [rarityFilter, setRarityFilter] = useState<'All' | AnimalRarity>('All');
  const [floraFilter, setFloraFilter] = useState<FloraFilter>('All');

  const park = parks.find((p) => p.id === parkId);
  const allAnimals = animals.filter((a) => a.parkId === parkId);
  const allPlants = plants.filter((p) => p.parkId === parkId);
  const hasFlora = allPlants.length > 0;
  const [tab, setTab] = useState<FieldGuideTab>(route.params.tab === 'flora' && hasFlora ? 'flora' : 'fauna');

  const query = search.trim().toLowerCase();
  const month = currentMonth();
  const spottedCount = allAnimals.filter((a) => isAnimalSpotted(a.id)).length;
  const foundCount = allPlants.filter((p) => isPlantFound(p.id)).length;
  const bloomingCount = allPlants.filter((p) => isInBloom(p, month)).length;
  const hasTrailPlants = allPlants.some((p) => !!plantDetails[p.id]?.natureTrail);

  const filteredAnimals = allAnimals
    .filter((a) => a.name.toLowerCase().includes(query) && (rarityFilter === 'All' || a.rarity === rarityFilter))
    .sort((a, b) => RARITY_RANK[a.rarity] - RARITY_RANK[b.rarity]);

  const floraFilters: { key: FloraFilter; label: string }[] = [
    { key: 'All', label: 'All' },
    ...(allPlants.some((p) => p.bloomMonths.length) ? [{ key: 'bloom' as const, label: 'In bloom' }] : []),
    ...(hasTrailPlants ? [{ key: 'trail' as const, label: 'Nature trail' }] : []),
    { key: 'Common', label: 'Common' },
    { key: 'Uncommon', label: 'Uncommon' },
    { key: 'Rare', label: 'Rare' },
  ];

  const filteredPlants = allPlants
    .filter((p) => {
      if (!p.name.toLowerCase().includes(query)) return false;
      if (floraFilter === 'bloom') return isInBloom(p, month);
      if (floraFilter === 'trail') return !!plantDetails[p.id]?.natureTrail;
      return floraFilter === 'All' || p.rarity === floraFilter;
    })
    .sort(
      (a, b) =>
        Number(isInBloom(b, month)) - Number(isInBloom(a, month)) || RARITY_RANK[a.rarity] - RARITY_RANK[b.rarity]
    );

  const parkName = park?.name ?? '';
  const title = hasFlora ? `${parkName} Field Guide`.trim() : park ? `${park.name} Animals` : 'Field Guide';

  return (
    <SafeAreaView edges={['top']} style={styles.container}>
      <Paper />
      <ScreenHeader title={title} onBack={() => navigation.goBack()} />
      {hasFlora && (
        <View style={styles.segment}>
          <SegmentedToggle
            options={['fauna', 'flora'] as const}
            value={tab}
            onChange={setTab}
            labelFor={(t) => (t === 'fauna' ? 'Fauna' : 'Flora')}
            countFor={(t) => (t === 'fauna' ? `${spottedCount}/${allAnimals.length}` : `${foundCount}/${allPlants.length}`)}
          />
        </View>
      )}
      <View style={styles.searchWrap}>
        <TextInput
          style={styles.searchInput}
          placeholder={tab === 'flora' ? 'Search plants...' : 'Search animals...'}
          placeholderTextColor={colors.textMuted}
          value={search}
          onChangeText={setSearch}
        />
      </View>
      {tab === 'fauna' ? (
        <>
          <View style={styles.filterRow}>
            <SegmentedToggle compact options={RARITY_FILTERS} value={rarityFilter} onChange={setRarityFilter} />
          </View>
          <Text style={styles.progressText}>{spottedCount} of {allAnimals.length} spotted</Text>
          <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
            <RarityGroups
              items={filteredAnimals}
              isGot={(animal) => isAnimalSpotted(animal.id)}
              renderItem={(animal) => (
                <SpeciesCell
                  key={animal.id}
                  name={animal.name}
                  art={ANIMAL_ART[animal.name]}
                  icon={<PawIcon size={30} color={colors.brown} />}
                  got={isAnimalSpotted(animal.id)}
                  gotLabel="spotted"
                  onPress={() => navigation.navigate('AnimalDetail', { animalId: animal.id })}
                />
              )}
            />
          </ScrollView>
        </>
      ) : (
        <>
          <View style={styles.filterScroll}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.filterRow, styles.filterScrollRow]}>
            <SegmentedToggle
              compact
              options={floraFilters.map((f) => f.key)}
              value={floraFilter}
              onChange={setFloraFilter}
              labelFor={(key) => floraFilters.find((f) => f.key === key)?.label ?? key}
              iconFor={(key, color) =>
                key === 'bloom' ? <FlowerIcon size={11} color={color} /> : key === 'trail' ? <TrailSignIcon size={11} color={color} /> : null
              }
            />
          </ScrollView>
          </View>
          <Text style={styles.progressText}>
            {foundCount} of {allPlants.length} found · {bloomingCount} in bloom in {MONTH_ABBR[month - 1]}
          </Text>
          <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
            {filteredPlants.length ? (
              <RarityGroups
                items={filteredPlants}
                isGot={(plant) => isPlantFound(plant.id)}
                renderItem={(plant) => (
                  <SpeciesCell
                    key={plant.id}
                    name={plant.name}
                    art={PLANT_ART[plant.name]}
                    icon={<FlowerIcon size={30} color={colors.brown} />}
                    got={isPlantFound(plant.id)}
                    gotLabel="found"
                    blooming={isInBloom(plant, month)}
                    onPress={() => navigation.navigate('PlantDetail', { plantId: plant.id })}
                  />
                )}
              />
            ) : (
              <Text style={styles.emptyText}>
                {floraFilter === 'bloom' ? `Nothing here is in bloom in ${MONTH_ABBR[month - 1]}.` : 'No plants match.'}
              </Text>
            )}
          </ScrollView>
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { paddingHorizontal: spacing.xl, paddingBottom: spacing['5xl'] },

  segment: { marginHorizontal: spacing.xl, marginBottom: spacing.md },

  searchWrap: { paddingHorizontal: spacing.xl, marginBottom: spacing.md },
  searchInput: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md, ...typography.body, color: colors.textPrimary, ...shadows.sm },

  filterScroll: { flexGrow: 0, flexShrink: 0 },
  filterScrollRow: { alignItems: 'center', paddingBottom: spacing.md },
  filterRow: { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.xl, marginBottom: spacing.md },

  progressText: { ...typography.labelSemiBold, color: colors.textSecondary, paddingHorizontal: spacing.xl, marginBottom: spacing.md },
  emptyText: { ...typography.bodySmall, color: colors.textSecondary, textAlign: 'center', marginTop: spacing.xl },

  groupHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.sm },
  groupCount: { ...typography.labelSmall, color: colors.textSecondary },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: spacing.md, marginBottom: spacing.lg },
  cell: { width: '33.33%' },
  cellInner: { alignItems: 'center', paddingHorizontal: 2 },
  patch: { width: 100, height: 100 },
  patchImage: { position: 'absolute', width: 100, height: 100 },
  patchShadow: { tintColor: colors.textMuted, opacity: 0.35 },
  patchFaded: { opacity: 0.25 },
  patchEmpty: { width: 92, height: 92, margin: 4, borderRadius: 46, backgroundColor: colors.surfaceWarm, alignItems: 'center', justifyContent: 'center' },
  got: { position: 'absolute', top: 0, right: 0 },
  gotCheck: { fontSize: 12, color: colors.textInverse, fontFamily: fontFamilies.bodyBold },
  bloomDot: { position: 'absolute', bottom: 2, right: 2, width: 22, height: 22, borderRadius: 11, backgroundColor: colors.roseTint, alignItems: 'center', justifyContent: 'center' },
  cellName: { ...typography.h5, fontSize: 13, lineHeight: 16, color: colors.textPrimary, textAlign: 'center', marginTop: 2 },
  cellNameFaded: { color: colors.textMuted },
});
