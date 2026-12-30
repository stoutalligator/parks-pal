import React, { useState } from 'react';
import { Alert, Text, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ParksStackParamList } from '@/navigation/types';
import { useApp } from '@/context/AppContext';
import { colors, spacing, typography } from '@/theme';
import ScreenHeader from '@/components/ScreenHeader';
import VerifiedNote from '@/components/VerifiedNote';
import ReportSheet from '@/components/ReportSheet';
import { PawIcon } from '@/components/FieldGuideIcons';
import Paper from '@/components/Paper';
import { ANIMAL_ART } from '@/data/animalArt';
import { getParkScene } from '@/data/parkImages';
import SpeciesProfile from '@/components/park/SpeciesProfile';
import { seasonMonths } from '@/utils/season';

type Props = NativeStackScreenProps<ParksStackParamList, 'AnimalDetail'>;

export default function AnimalDetailScreen({ route, navigation }: Props) {
  const { animalId } = route.params;
  const { parks, animals, animalDetails, trips, isAnimalSpotted, markAnimalSpotted, unmarkAnimalSpotted, sightingDate } = useApp();
  const [reportVisible, setReportVisible] = useState(false);

  const animal = animals.find((x) => x.id === animalId);
  const detail = animalDetails[animalId];
  const park = animal ? parks.find((p) => p.id === animal.parkId) : undefined;

  if (!animal) {
    return (
      <SafeAreaView edges={['top']} style={styles.container}>
        <Paper />
        <ScreenHeader title="Animal" onBack={() => navigation.goBack()} />
        <Text style={styles.notFound}>Animal not found.</Text>
      </SafeAreaView>
    );
  }

  const unmark = () => {
    const date = sightingDate('animal', animal.id);
    unmarkAnimalSpotted(animal.id);
    // A sighting that came from a trip belongs to that trip's record.
    const onTrip = trips.some((t) => t.parkId === animal.parkId && t.wildlifeSightings?.includes(animal.name));
    if (date && onTrip) Alert.alert('Saved on a trip', 'Edit that trip to remove it.');
  };

  return (
    <View style={styles.container}>
      <SpeciesProfile
        key={animal.id}
        kind="animal"
        id={animal.id}
        parkId={animal.parkId}
        parkName={park?.name ?? 'National Park'}
        name={animal.name}
        scientificName={detail?.scientificName}
        description={animal.description}
        rarity={animal.rarity}
        art={ANIMAL_ART[animal.name]}
        icon={<PawIcon size={56} color={colors.brown} />}
        scene={park && getParkScene(park.id)}
        calendar={{
          title: 'Best season',
          months: detail ? seasonMonths(detail.bestSeason) : null,
          rows: detail ? [['Season', detail.bestSeason], ['Best time', detail.bestTimeOfDay]] : [],
        }}
        notes={detail
          ? [
              { label: 'Where to look', text: detail.whereToLook, tags: detail.tags },
              { label: 'Viewing tip', text: detail.viewingTip },
              { label: 'Did you know', text: detail.didYouKnow },
            ]
          : []}
        peers={animals
          .filter((x) => x.parkId === animal.parkId)
          .map((x) => ({ id: x.id, name: x.name, art: ANIMAL_ART[x.name], got: isAnimalSpotted(x.id) }))}
        onPeer={(animalId) => navigation.setParams({ animalId })}
        onBack={() => navigation.goBack()}
        onReport={() => setReportVisible(true)}
        onMark={() => markAnimalSpotted(animal.id, animal.parkId, animal.name)}
        onUnmark={unmark}
        footer={detail && <VerifiedNote lastVerified={detail.lastVerified} tags={detail.tags} />}
      />
      <ReportSheet
        visible={reportVisible}
        onClose={() => setReportVisible(false)}
        entryType="animal"
        entryId={animal.id}
        entryName={animal.name}
        parkId={animal.parkId}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  notFound: { ...typography.body, color: colors.textSecondary, textAlign: 'center', marginTop: spacing.xl },
});
