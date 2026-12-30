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
import { FlowerIcon } from '@/components/FieldGuideIcons';
import Paper from '@/components/Paper';
import { PLANT_ART } from '@/data/plantArt';
import { getParkScene } from '@/data/parkImages';
import SpeciesProfile from '@/components/park/SpeciesProfile';
import { bloomRange } from '@/utils/bloom';

type Props = NativeStackScreenProps<ParksStackParamList, 'PlantDetail'>;

export default function PlantDetailScreen({ route, navigation }: Props) {
  const { plantId } = route.params;
  const { parks, plants, plantDetails, trips, isPlantFound, markPlantFound, unmarkPlantFound, sightingDate } = useApp();
  const [reportVisible, setReportVisible] = useState(false);

  const plant = plants.find((x) => x.id === plantId);
  const detail = plantDetails[plantId];
  const park = plant ? parks.find((p) => p.id === plant.parkId) : undefined;

  if (!plant) {
    return (
      <SafeAreaView edges={['top']} style={styles.container}>
        <Paper />
        <ScreenHeader title="Plant" onBack={() => navigation.goBack()} />
        <Text style={styles.notFound}>Plant not found.</Text>
      </SafeAreaView>
    );
  }

  const unmark = () => {
    const date = sightingDate('plant', plant.id);
    unmarkPlantFound(plant.id);
    // A sighting that came from a trip belongs to that trip's record.
    const onTrip = trips.some((t) => t.parkId === plant.parkId && t.floraSightings?.includes(plant.name));
    if (date && onTrip) Alert.alert('Saved on a trip', 'Edit that trip to remove it.');
  };

  return (
    <View style={styles.container}>
      <SpeciesProfile
        key={plant.id}
        kind="plant"
        id={plant.id}
        parkId={plant.parkId}
        parkName={park?.name ?? 'National Park'}
        name={plant.name}
        scientificName={detail?.scientificName}
        description={plant.description}
        rarity={plant.rarity}
        art={PLANT_ART[plant.name]}
        icon={<FlowerIcon size={56} color={colors.brown} />}
        scene={park && getParkScene(park.id)}
        calendar={{
          title: 'Bloom calendar',
          months: plant.bloomMonths.length ? plant.bloomMonths : null,
          rows: [['Blooms', bloomRange(plant) ?? 'No flowers'], ['Type', plant.type]],
        }}
        notes={[
          ...(detail ? [{ label: 'Where to look', text: detail.whereToLook, tags: detail.tags }] : []),
          ...(detail?.natureTrail ? [{ label: 'On a nature trail', text: detail.natureTrail }] : []),
          ...(detail ? [{ label: 'How to spot it', text: detail.idTip }, { label: 'Did you know', text: detail.didYouKnow }] : []),
          { label: 'Leave no trace', text: detail?.caution ?? 'Leave it where it grows for the next visitor to find.' },
        ]}
        peers={plants
          .filter((x) => x.parkId === plant.parkId)
          .map((x) => ({ id: x.id, name: x.name, art: PLANT_ART[x.name], got: isPlantFound(x.id) }))}
        onPeer={(plantId) => navigation.setParams({ plantId })}
        onBack={() => navigation.goBack()}
        onReport={() => setReportVisible(true)}
        onMark={() => markPlantFound(plant.id, plant.parkId, plant.name)}
        onUnmark={unmark}
        footer={detail && <VerifiedNote lastVerified={detail.lastVerified} tags={detail.tags} />}
      />
      <ReportSheet
        visible={reportVisible}
        onClose={() => setReportVisible(false)}
        entryType="plant"
        entryId={plant.id}
        entryName={plant.name}
        parkId={plant.parkId}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  notFound: { ...typography.body, color: colors.textSecondary, textAlign: 'center', marginTop: spacing.xl },
});
