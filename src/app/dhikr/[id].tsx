import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { DhikrCounter } from '@/features/ibadah/DhikrCounter';

export default function DhikrGoalScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <DhikrCounter id={String(id ?? '')} />;
}
