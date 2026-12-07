import { router } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';
import { toast } from '@/components/Feedback';
import { Icon } from '@/components/Icon';
import { BackPill, Button, Card, Gap, IconBadge, Notice, Row, Screen, T, Toggle } from '@/components/ui';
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
  { icon: 'cloud_lock', title: 'Where your words go', body: `The entries you tick travel through Rah-e-Tazkiyah’s server to ${ASSISTANT_PROVIDER}, a service that passes them to a company running a free, open-weight AI model, and the summary comes straight back. Rah-e-Tazkiyah keeps no copy and logs none of it. Because the model is free to use, the company running it may keep what you share and use it to improve AI models. Please tick only entries you are comfortable sharing on those terms.` },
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
    if (!v) { setSettings({ aiOn: false }); toast('Online reflection assistant is off'); return; }
    if (!backendConfigured) { toast('The assistant isn’t connected in this build'); return; }
    setBusy(true);
    const res = await ensureSession(); // signed-out people get an anonymous session, used only for fair-use limits
    setBusy(false);
    if (!res.ok) { toast(res.error); return; }
    setSettings({ aiOn: true });
    toast('Online reflection assistant is on — it reads only what you choose');
  };

  return (
    <Screen>
      <BackPill label="Profile" onPress={() => (router.canGoBack() ? router.back() : router.replace('/profile'))} />
      <Gap h={22} />
      <IconBadge name="auto_awesome" size={52} />
      <T v="title" style={{ marginTop: 16 }}>Online reflection assistant</T>
      <T style={{ marginTop: 8, fontSize: 16 }}>Optional help organising your own words. You choose every entry it reads.</T>

      <Card pad={16} style={{ marginTop: 20 }}>
        <Row gap={14}>
          <View style={{ flex: 1 }}>
            <T v="label">{on ? 'On' : 'Off'}</T>
            <T v="caption" style={{ marginTop: 2 }}>{busy ? 'Connecting…' : on ? 'Reads only the entries you select, each time' : 'Off by default. Nothing is read unless you turn this on.'}</T>
          </View>
          <Toggle value={on} a11y="Online reflection assistant" onChange={change} />
        </Row>
      </Card>
      <Gap h={10} />
      <Notice icon="lock" tone="card">You don’t need this to reflect. The Reflection mirror in your weekly reflection is written on your device — free, offline, and nothing is sent. This online assistant is an optional extra.</Notice>
      {!backendConfigured ? <><Gap h={10} /><Notice icon="cloud" tone="card">The assistant isn’t connected in this build, so it can’t be turned on yet. Everything else in Rah-e-Tazkiyah works without it.</Notice></> : null}

      <View style={{ marginTop: 22, gap: 12 }}>
        {DOES.map(t => <Row key={t} gap={12} align="flex-start"><Icon name="check" size={18} color={c.forest} /><T color={c.ink} style={{ flex: 1 }}>{t}</T></Row>)}
        {NEVER.map(t => <Row key={t} gap={12} align="flex-start"><Icon name="block" size={18} color={c.ink3} /><T color={c.ink} style={{ flex: 1 }}>{t}</T></Row>)}
      </View>

      <T v="section" style={{ marginTop: 30, marginBottom: 12 }}>How it works</T>
      <View style={{ gap: 10 }}>
        {HOW.map(h => (
          <Card key={h.title} pad={16}>
            <Row gap={12} align="flex-start">
              <Icon name={h.icon} size={20} color={c.forest} />
              <View style={{ flex: 1 }}>
                <T v="label">{h.title}</T>
                <T v="caption" style={{ marginTop: 4 }}>{h.body}</T>
              </View>
            </Row>
          </Card>
        ))}
      </View>

      <Gap h={18} />
      <Notice>Suggestions only reflect your own words. The assistant cannot assess īmān, judge sincerity, diagnose, or issue religious rulings.</Notice>
      <Gap h={22} />
      {on
        ? <Button label="Use it in your weekly reflection" icon="arrow_forward" full onPress={() => router.push('/reflect?section=weekly')} />
        : <Button label={busy ? 'Connecting…' : 'Turn on'} full disabled={busy || !backendConfigured} onPress={() => change(true)} />}
      {!on ? <><Gap h={8} /><Button label="Not now" variant="text" full onPress={() => (router.canGoBack() ? router.back() : router.replace('/profile'))} /></> : null}
    </Screen>
  );
}
