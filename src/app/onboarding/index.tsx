import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { BackHandler, Text, View } from 'react-native';
import { Arch } from '@/components/Arch';
import { Sheet } from '@/components/Feedback';
import { Icon } from '@/components/Icon';
import { Button, Card, FadeUp, Field, Gap, IconBadge, IconButton, Notice, Row, Screen, SourceCard, T, Toggle } from '@/components/ui';
import { useAccountFlow, useSignedIn } from '@/features/account/AccountFlow';
import { AreaGrid, canEnableLock, lockLabel, ReminderEditor } from '@/features/onboarding/shared';
import { todayKey } from '@/lib/dates';
import { ensureNotificationPermission } from '@/lib/notifications';
import { useStore } from '@/store/useStore';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';

const STEPS = 5;

function Progress({ step, onBack }: { step: number; onBack: () => void }) {
  const { c } = useTheme();
  return (
    <Row gap={14} style={{ marginBottom: 26 }}>
      <IconButton name="arrow_back" a11y="Back" onPress={onBack} />
      <Row gap={6} style={{ flex: 1 }}>
        {Array.from({ length: STEPS }, (_, i) => <View key={i} style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: i < step ? c.forest : c.sand }} />)}
      </Row>
      <T v="caption" color={c.ink3} style={{ minWidth: 36, textAlign: 'right' }}>{step} of {STEPS}</T>
    </Row>
  );
}

const PILLARS = [
  { icon: 'nights_stay', title: 'Remember Allah & reflect', body: 'Record Salah (namaz), Qur’an, dhikr (remembrance of Allah) and duʿāʾ (personal prayer) quietly — then reflect on your day with Allah, yourself and others.' },
  { icon: 'menu_book', title: 'Grow in character & knowledge', body: 'Fourteen qualities, sourced lessons, gentle journeys, and a private plan to make things right with others.' },
  { icon: 'spa', title: 'Growth, not scores', body: 'No points, no rankings. Your character is not a number, and only Allah knows the heart.' },
];
const PROMISES = [
  { icon: 'lock', text: 'Stored on your device and encrypted' },
  { icon: 'visibility_off', text: 'Never scored, and never read by AI unless you choose to' },
  { icon: 'block', text: 'No ads, and your data is never sold' },
  { icon: 'download', text: 'Export or delete everything, any time' },
];

export default function Onboarding() {
  const { c } = useTheme();
  const settings = useStore(s => s.settings);
  const setSettings = useStore(s => s.setSettings);
  const hasEntries = useStore(s => s.entries.length > 0);
  const [step, setStep] = useState(0);
  const { signedIn, email } = useSignedIn();

  const finish = () => {
    setSettings({ onboarded: true, name: settings.name.trim(), since: hasEntries ? settings.since : todayKey() });
    router.replace('/');
  };
  // A restored backup already carries its own settings (and marks onboarding complete).
  const flow = useAccountFlow({ onDone: restored => { if (restored) router.replace('/'); else finish(); } });
  const next = () => setStep(s => Math.min(STEPS, s + 1));
  const back = () => setStep(s => Math.max(0, s - 1));
  // Android back button steps backwards through onboarding instead of leaving the app.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { if (step > 0) { setStep(step - 1); return true; } return false; });
    return () => sub.remove();
  }, [step]);

  if (step === 0) {
    return (
      <Screen key="welcome" footer={
        <View>
          <Button label="Begin" icon="arrow_forward" onPress={next} full />
          <T v="caption" center color={c.ink3} style={{ marginTop: 14 }}>Takes about two minutes. No account needed to start.</T>
          <T v="caption" center italic color={c.ink3} style={{ marginTop: 6, fontFamily: fonts.serifItalic, fontSize: 13 }}>Developed with care by Shazia Farheen · Remember me in your duʿāʾ (prayers)</T>
        </View>}>
        <FadeUp style={{ alignItems: 'center', paddingTop: 28 }}>
          <Arch width={188} height={242} double>
            <View style={{ height: '100%', alignItems: 'center', justifyContent: 'center', paddingTop: 44 }}>
              <Text accessibilityLabel="Tazkiyah, in Arabic" style={{ fontFamily: fonts.arabic, fontSize: 46, lineHeight: 80, color: c.goldInk }}>تزكية</Text>
              <Text style={{ fontFamily: fonts.sansSemi, fontSize: 10.5, letterSpacing: 3, color: c.ink3, marginTop: 6 }}>TAZKIYAH</Text>
            </View>
          </Arch>
          <T v="display" center style={{ marginTop: 28 }}>Rah-e-Tazkiyah</T>
          <T center color={c.ink2} style={{ marginTop: 10, fontSize: 15 }}>The path of purifying the soul · Growth of character</T>
          <T v="section" italic center color={c.goldInk} style={{ marginTop: 14 }}>“Become better, from within.”</T>
          <View style={{ marginTop: 24, maxWidth: 380, alignSelf: 'stretch', backgroundColor: c.surface2, borderRadius: 20, padding: 18 }}>
            <T v="label">What does Rah-e-Tazkiyah mean?</T>
            <T style={{ marginTop: 6, fontSize: 15.5, lineHeight: 24 }}>Rah-e-Tazkiyah means “the path of tazkiyah”. Rah is the Urdu word for a path, and tazkiyah (تزكية) is the Arabic word for purifying and growing the soul.</T>
          </View>
        </FadeUp>
      </Screen>
    );
  }

  if (step === 1) {
    return (
      <Screen key="s1" footer={<Button label="Continue" onPress={next} full />}>
        <Progress step={1} onBack={back} />
        <FadeUp>
          <T v="overline">The daily practice · Muhasaba (self-reflection)</T>
          <T v="title" style={{ marginTop: 6 }}>Taking account of yourself — gently, and honestly.</T>
          <T style={{ marginTop: 12, fontSize: 16, lineHeight: 25 }}>Muhasaba (مُحاسَبة) means taking account of yourself: looking honestly at your day — what went well and where you fell short — so you can begin again tomorrow. In Rah-e-Tazkiyah it is a short, private reflection each evening.</T>
          <Gap h={22} />
          <SourceCard quote="“Take account of yourselves before you are taken to account.”" cite="ʿUmar ibn al-Khaṭṭāb (raḍiya Allāhu ʿanhu) · reported in Jāmiʿ al-Tirmidhī, following ḥadīth 2459" />
          <Gap h={26} />
          <View style={{ gap: 20 }}>
            {PILLARS.map(p => (
              <Row key={p.title} gap={14} align="flex-start">
                <IconBadge name={p.icon} size={42} />
                <View style={{ flex: 1 }}>
                  <T v="label" style={{ fontSize: 16 }}>{p.title}</T>
                  <T style={{ marginTop: 3 }}>{p.body}</T>
                </View>
              </Row>
            ))}
          </View>
        </FadeUp>
      </Screen>
    );
  }

  if (step === 2) {
    const n = settings.areas.length;
    return (
      <Screen key="s2" footer={
        <View>
          <T v="caption" center color={c.ink3} style={{ marginBottom: 10 }}>{n ? `${n} selected` : 'Choose at least one'}</T>
          <Button label="Continue" onPress={next} disabled={!n} full />
        </View>}>
        <Progress step={2} onBack={back} />
        <FadeUp>
          <T v="title">What would you like to grow in?</T>
          <T style={{ marginTop: 10, fontSize: 16 }}>Choose a few to begin with. You can change these any time.</T>
          <Gap h={20} />
          <SourceCard quote="“Today there is action and no reckoning, and tomorrow there is reckoning and no action.”" cite="ʿAlī ibn Abī Ṭālib (raḍiya Allāhu ʿanhu) · reported by al-Bukhārī in Kitāb al-Riqāq, before ḥadīth 6417" />
          <Gap h={16} />
          <AreaGrid value={settings.areas} onChange={areas => setSettings({ areas })} />
        </FadeUp>
      </Screen>
    );
  }

  if (step === 3) {
    return (
      <Screen key="s3" footer={<Button label="Continue" full onPress={async () => { if (settings.remind) { try { await ensureNotificationPermission(); } catch { /* reminders stay optional */ } } next(); }} />}>
        <Progress step={3} onBack={back} />
        <FadeUp>
          <T v="title">When would you like to reflect?</T>
          <T style={{ marginTop: 10, fontSize: 16 }}>Most people find the quiet after the last prayer works best.</T>
          <Gap h={20} />
          <ReminderEditor value={settings} onChange={v => setSettings(v)} />
        </FadeUp>
      </Screen>
    );
  }

  if (step === 4) {
    return (
      <Screen key="s4" footer={
        <View>
          <Button label="Continue" onPress={next} full />
          <T v="caption" center color={c.ink3} style={{ marginTop: 12 }}>Rah-e-Tazkiyah is a reflection companion. It does not judge faith or give religious rulings.</T>
        </View>}>
        <Progress step={4} onBack={back} />
        <FadeUp>
          <IconBadge name="shield_lock" size={56} />
          <T v="title" style={{ marginTop: 18 }}>What you write here is yours alone.</T>
          <T style={{ marginTop: 10, fontSize: 16 }}>Rah-e-Tazkiyah is built for honesty, and honesty needs privacy.</T>
          <View style={{ marginTop: 18, borderTopWidth: 1, borderTopColor: c.line }}>
            {PROMISES.map(p => (
              <Row key={p.text} gap={14} style={{ paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: c.line }}>
                <Icon name={p.icon} size={20} color={c.forest} />
                <T color={c.ink} style={{ flex: 1 }}>{p.text}</T>
              </Row>
            ))}
          </View>
          <Card pad={16} style={{ marginTop: 22 }}>
            <Row gap={14}>
              <Icon name="face" size={22} color={c.forest} />
              <View style={{ flex: 1 }}>
                <T v="label">{lockLabel}</T>
                <T v="caption" style={{ marginTop: 1 }}>Asked each time you open Rah-e-Tazkiyah</T>
              </View>
              <Toggle value={settings.lock} a11y={lockLabel} onChange={async v => { if (!v) setSettings({ lock: false }); else if (await canEnableLock()) setSettings({ lock: true }); }} />
            </Row>
          </Card>
        </FadeUp>
      </Screen>
    );
  }

  return (
    <Screen key="s5" footer={signedIn
      ? <Button label="Continue" onPress={finish} full />
      : <Button label="Continue without an account" variant="text" onPress={finish} full />}>
      <Progress step={5} onBack={back} />
      <FadeUp>
        <T v="title">Create your private account</T>
        <T style={{ marginTop: 10, fontSize: 16 }}>So your encrypted backup is yours alone. There are no public profiles and no one can find you here.</T>
        <Gap h={20} />
        <T v="caption" color={c.ink} style={{ marginBottom: 6, fontFamily: fonts.sansSemi }}>What should we call you?</T>
        <Field value={settings.name} onChangeText={name => setSettings({ name })} serif={false} placeholder="Your first name (optional)" autoCapitalize="words" autoComplete="given-name" maxLength={40} accessibilityLabel="Your first name, optional" returnKeyType="done" />
        <T v="caption" color={c.ink3} style={{ marginTop: 6 }}>Only used to greet you. It stays on this device.</T>
        <Gap h={20} />
        {signedIn ? (
          <View style={{ gap: 10 }}>
            <Card tone="sage" pad={16}>
              <Row gap={12} align="flex-start">
                <Icon name="check_circle" size={20} color={c.forest} />
                <View style={{ flex: 1 }}>
                  <T v="label">You’re signed in</T>
                  <T v="caption" color={c.ink2} style={{ marginTop: 2 }}>{email}{settings.backup ? ' · encrypted backup is on' : ''}</T>
                </View>
              </Row>
            </Card>
            {!settings.backup ? <Button label="Set up encrypted backup" variant="secondary" iconLeft="key" onPress={() => flow.afterSignIn()} full /> : null}
            {!settings.backup ? <Notice icon="key" tone="card">Your recovery phrase is the only key to your backup — even we can’t read it.</Notice> : null}
          </View>
        ) : flow.optionsView}
      </FadeUp>
      <Sheet visible={!!flow.stepView} onClose={flow.reset}>{flow.stepView}</Sheet>
    </Screen>
  );
}
