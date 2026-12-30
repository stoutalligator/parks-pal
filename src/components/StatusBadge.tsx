import React from 'react';
import { InkPill } from '@/components/Pills';
import { colors } from '@/theme';
import { ParkStatus } from '@/types';

const CONFIG: Record<ParkStatus, { label: string; ink: string }> = {
  visited: { label: 'Visited', ink: colors.primary },
  planned: { label: 'Planned', ink: colors.skyDark },
  notVisited: { label: 'Not Visited', ink: colors.textMuted },
};

export default function StatusBadge({ status }: { status: ParkStatus }) {
  const { label, ink } = CONFIG[status];
  return <InkPill label={label} color={ink} upper />;
}
