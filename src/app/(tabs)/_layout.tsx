import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import React from 'react';
import { TabBar } from '@/components/TabBar';
import { useStore } from '@/store/useStore';
import { useTheme } from '@/theme/ThemeProvider';

export default function TabsLayout() {
  const onboarded = useStore(s => s.settings.onboarded);
  const { c } = useTheme();
  if (!onboarded) return <Redirect href="/onboarding" />;
  return (
    <Tabs screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: c.bg } }} tabBar={props => <TabBar {...props} />}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="ibadah" />
      <Tabs.Screen name="reflect" />
      <Tabs.Screen name="grow" />
      <Tabs.Screen name="journey" />
    </Tabs>
  );
}
