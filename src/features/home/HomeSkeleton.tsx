import React from 'react';
import { View } from 'react-native';
import { Card, Gap, Row, Skeleton } from '@/components/ui';
import { t } from '@/i18n';

/** Shown for a moment while the day's data settles — sand shimmer, no spinners. */
export function HomeSkeleton() {
  return (
    <View accessibilityLabel={t('Loading your day')} accessibilityRole="progressbar">
      <Skeleton height={190} r={24} />
      <Gap />
      <Card>
        <Skeleton height={22} width="55%" />
        <Gap h={18} />
        <Row gap={14}>{[0, 1, 2, 3, 4].map(i => <Skeleton key={i} height={38} width={38} r={19} />)}</Row>
        <Gap h={18} />
        <Skeleton height={14} width="40%" />
        <Gap h={10} />
        <Skeleton height={6} r={3} />
        <Gap h={18} />
        <Row gap={10}><Skeleton height={40} width="48%" /><Skeleton height={40} width="48%" /></Row>
      </Card>
      <Gap />
      <Card>
        <Skeleton height={22} width="45%" />
        <Gap h={14} />
        <Skeleton height={14} width="80%" />
        <Gap h={8} />
        <Skeleton height={14} width="62%" />
      </Card>
    </View>
  );
}
