import { router } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';
import { toast } from '@/components/Feedback';
import { Icon } from '@/components/Icon';
import { BackPill, Button, Card, Gap, IconBadge, Notice, Row, Screen, T, Toggle } from '@/components/ui';
import { t } from '@/i18n';
import { ASSISTANT_PROVIDER } from '@/lib/ai';
import { ensureSession } from '@/lib/auth';
import { backendConfigured } from '@/lib/supabase';
import { useStore } from '@/store/useStore';
import { useTheme } from '@/theme/ThemeProvider';

const DOES = ['Summarise entries you select; notice recurring themes; suggest one small practice'];
const NEVER = [
  'Never assesses īmān (faith), sincerity or your relationship with Allah',
  'Never diagnoses mental health or issues religious rulings',
  'Never reads Between Me & Allah, your duʿāʾs (personal prayers) or your Rights notes',
  'Rah-e-Tazkiyah never stores, logs or analyses what you share with it',
];
const HOW = [
  { icon: 'checklist', title: 'You choose every entry', body: 'Each time, you tick the journal entries it may read. Only those leave your device, and only for that one summary.' },
  { icon: 'cloud_lock', title: 'Where your words go', body: 'The entries you tick travel through Rah-e-Tazkiyah’s server to {provider}, a service that passes them to a company running a free, open-weight AI model, and the summary comes straight back. Rah-e-Tazkiyah keeps no copy and logs none of it. Because the model is free to use, the company running it may keep what you share and use it to improve AI models. Please tick only entries you are comfortable sharing on those terms.' },
  { icon: 'auto_stories', title: 'It reflects back, it doesn’t advise', body: 'It can only mirror what you wrote — a recurring theme, a gentle question, one small practice. For rulings or personal guidance, please ask a scholar you trust.' },
  { icon: 'favorite', title: 'If things feel heavy', body: 'The assistant is not a counsellor. If you are struggling, please reach out to someone you trust or a qualified professional.' },
];

export default function Assistant() {
  const { c } = useTheme();
  const aiOn = useStore(s => s.settings.aiOn);
  const setSettings = useStore(s => s.setSettings);
  const [busy, setBusy] = useState(false);
  const on = aiOn && backendConfigured;

  const change = async (v: boolean) => {
    if (busy) return;
    if (!v) { setSettings({ aiOn: false }); toast(t('Online reflection assistant is off')); return; }
    if (!backendConfigured) { toast(t('The assistant isn’t connected in this build')); return; }
    setBusy(true);
    const res = await ensureSession(); // signed-out people get an anonymous session, used only for fair-use limits
    setBusy(false);
    if (!res.ok) { toast(res.error); return; }
    setSettings({ aiOn: true });
    toast(t('Online reflection assistant is on — it reads only what you choose'));
  };

  return (
    <Screen>
      <BackPill label={t('Profile')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/profile'))} />
      <Gap h={22} />
      <IconBadge name="auto_awesome" size={52} />
      <T v="title" style={{ marginTop: 16 }}>{t('Online reflection assistant')}</T>
      <T style={{ marginTop: 8, fontSize: 16 }}>{t('Optional help organising your own words. You choose every entry it reads.')}</T>

      <Card pad={16} style={{ marginTop: 20 }}>
        <Row gap={14}>
          <View style={{ flex: 1 }}>
            <T v="label">{on ? t('On') : t('Off')}</T>
            <T v="caption" style={{ marginTop: 2 }}>{busy ? t('Connecting…') : on ? t('Reads only the entries you select, each time') : t('Off by default. Nothing is read unless you turn this on.')}</T>
          </View>
          <Toggle value={on} a11y={t('Online reflection assistant')} onChange={change} />
        </Row>
      </Card>
      <Gap h={10} />
      <Notice icon="lock" tone="card">{t('You don’t need this to reflect. The Reflection mirror in your weekly reflection is written on your device — free, offline, and nothing is sent. This online assistant is an optional extra.')}</Notice>
      {!backendConfigured ? <><Gap h={10} /><Notice icon="cloud" tone="card">{t('The assistant isn’t connected in this build, so it can’t be turned on yet. Everything else in Rah-e-Tazkiyah works without it.')}</Notice></> : null}

      <View style={{ marginTop: 22, gap: 12 }}>
        {DOES.map(x => <Row key={x} gap={12} align="flex-start"><Icon name="check" size={18} color={c.forest} /><T color={c.ink} style={{ flex: 1 }}>{t(x)}</T></Row>)}
        {NEVER.map(x => <Row key={x} gap={12} align="flex-start"><Icon name="block" size={18} color={c.ink3} /><T color={c.ink} style={{ flex: 1 }}>{t(x)}</T></Row>)}
      </View>

      <T v="section" style={{ marginTop: 30, marginBottom: 12 }}>{t('How it works')}</T>
      <View style={{ gap: 10 }}>
        {HOW.map(h => (
          <Card key={h.title} pad={16}>
            <Row gap={12} align="flex-start">
              <Icon name={h.icon} size={20} color={c.forest} />
              <View style={{ flex: 1 }}>
                <T v="label">{t(h.title)}</T>
                <T v="caption" style={{ marginTop: 4 }}>{t(h.body, { provider: ASSISTANT_PROVIDER })}</T>
              </View>
            </Row>
          </Card>
        ))}
      </View>

      <Gap h={18} />
      <Notice>{t('Suggestions only reflect your own words. The assistant cannot assess īmān, judge sincerity, diagnose, or issue religious rulings.')}</Notice>
      <Gap h={22} />
      {on
        ? <Button label={t('Use it in your weekly reflection')} icon="arrow_forward" full onPress={() => router.push('/reflect?section=weekly')} />
        : <Button label={busy ? t('Connecting…') : t('Turn on')} full disabled={busy || !backendConfigured} onPress={() => change(true)} />}
      {!on ? <><Gap h={8} /><Button label={t('Not now')} variant="text" full onPress={() => (router.canGoBack() ? router.back() : router.replace('/profile'))} /></> : null}
    </Screen>
  );
}
