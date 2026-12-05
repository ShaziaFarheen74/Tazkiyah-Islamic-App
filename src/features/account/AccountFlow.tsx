/**
 * Sign-in + encrypted-backup setup, shared by onboarding (step 5) and Profile → Encrypted backup.
 * It is a small step machine with no modals of its own, so the host decides where each step is shown:
 *   onboarding: `options` inline, every later step inside a Sheet
 *   profile:    everything inside the account Sheet
 */
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, Text, View } from 'react-native';
import { toast } from '@/components/Feedback';
import { Icon } from '@/components/Icon';
import { Button, Check, Field, Gap, Notice, Row, T } from '@/components/ui';
import { isAnonymous, sendEmailCode, signInWithApple, signInWithGoogle, useAuth, verifyEmailCode } from '@/lib/auth';
import { backupInfo, createRecoveryPhrase, getStoredPhrase, pushBackup, restoreBackup } from '@/lib/backup';
import { backendConfigured } from '@/lib/supabase';
import { useStore } from '@/store/useStore';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, radius } from '@/theme/tokens';

export type AccountStep = 'options' | 'email' | 'code' | 'restore' | 'phrase';

export function useSignedIn() {
  const session = useAuth(s => s.session);
  const signedIn = !!session && !isAnonymous(session);
  return { session, signedIn, email: signedIn ? session?.user.email ?? 'your account' : null };
}

/* ------------------------------ Small pieces ------------------------------ */
function ProviderButton({ icon, label, onPress, disabled, busy }: { icon: string; label: string; onPress: () => void; disabled?: boolean; busy?: boolean }) {
  const { c } = useTheme();
  return (
    <Pressable onPress={disabled || busy ? undefined : onPress} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled, busy: !!busy }}
      style={({ pressed }) => ({ minHeight: 54, borderRadius: 14, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, opacity: disabled ? 0.45 : pressed ? 0.85 : 1 })}>
      {busy ? <ActivityIndicator size="small" color={c.forest} /> : <Icon name={icon} size={20} />}
      <Text style={{ fontFamily: fonts.sansSemi, fontSize: 15.5, color: c.ink }}>{label}</Text>
    </Pressable>
  );
}

export function PhraseGrid({ phrase }: { phrase: string }) {
  const { c } = useTheme();
  return (
    <View accessible accessibilityLabel={`Recovery phrase: ${phrase}`} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {phrase.split(' ').map((w, i) => (
        <View key={i} style={{ width: '31.5%', flexGrow: 1, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: c.surface2, borderRadius: radius.input, paddingVertical: 10, paddingHorizontal: 10 }}>
          <Text style={{ fontFamily: fonts.sansMedium, fontSize: 11, color: c.ink3, width: 16 }}>{i + 1}</Text>
          <Text selectable style={{ fontFamily: fonts.sansSemi, fontSize: 14, color: c.ink }}>{w}</Text>
        </View>
      ))}
    </View>
  );
}

/** Enter the 12 words to bring reflections back on this device. */
export function RestoreForm({ onRestored, onStartFresh }: { onRestored: () => void; onStartFresh?: () => void }) {
  const [phrase, setPhrase] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { c } = useTheme();
  const go = async () => {
    setBusy(true); setError('');
    const res = await restoreBackup(phrase);
    setBusy(false);
    if (!res.ok) { setError(res.error); return; }
    toast('Your reflections are back on this device');
    onRestored();
  };
  return (
    <View>
      <T v="section">Restore from your backup</T>
      <T style={{ marginTop: 6, marginBottom: 14 }}>Enter the 12 words of your recovery phrase, in order. They never leave this device — they only unlock your backup here.</T>
      <Field value={phrase} onChangeText={t => { setPhrase(t); setError(''); }} multiline serif={false} autoCapitalize="none" autoCorrect={false} spellCheck={false} placeholder="word one  word two  word three …" accessibilityLabel="Recovery phrase" minHeight={92} />
      {error ? <T v="caption" color={c.danger} style={{ marginTop: 8 }}>{error}</T> : null}
      <Gap h={16} />
      <Button label={busy ? 'Restoring…' : 'Restore my reflections'} onPress={go} disabled={busy || phrase.trim().split(/\s+/).length < 12} full />
      {onStartFresh ? (
        <>
          <Gap h={10} />
          <Button label="Start fresh on this device instead" variant="text" onPress={onStartFresh} full />
          <T v="caption" center color={c.ink3}>Starting fresh makes a new recovery phrase and replaces the old backup the next time this device backs up.</T>
        </>
      ) : null}
    </View>
  );
}

/* ------------------------------- The flow -------------------------------- */
export function useAccountFlow({ onDone }: { onDone: (restored: boolean) => void }) {
  const { c } = useTheme();
  const setSettings = useStore(s => s.setSettings);
  const [step, setStep] = useState<AccountStep>('options');
  const [busy, setBusy] = useState<'' | 'apple' | 'google' | 'email' | 'verify' | 'finish'>('');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [phrase, setPhrase] = useState('');
  const [written, setWritten] = useState(false);

  const reset = useCallback(() => { setStep('options'); setBusy(''); setError(''); setCode(''); setWritten(false); }, []);

  /** After any successful sign-in: restore an existing backup, or create this account's recovery phrase. */
  const afterSignIn = useCallback(async () => {
    const info = await backupInfo();
    if (info.exists) { setStep('restore'); return; }
    setPhrase((await getStoredPhrase()) ?? (await createRecoveryPhrase()));
    setWritten(false); setStep('phrase');
  }, []);

  const startFresh = useCallback(async () => { setPhrase(await createRecoveryPhrase()); setWritten(false); setStep('phrase'); }, []);

  const provider = async (which: 'apple' | 'google') => {
    setBusy(which);
    const res = await (which === 'apple' ? signInWithApple() : signInWithGoogle());
    setBusy('');
    if (!res.ok) { toast(res.error); return; }
    await afterSignIn();
  };
  const sendCode = async () => {
    setBusy('email'); setError('');
    const res = await sendEmailCode(email);
    setBusy('');
    if (!res.ok) { setError(res.error); return; }
    setCode(''); setStep('code');
  };
  const verify = async () => {
    setBusy('verify'); setError('');
    const res = await verifyEmailCode(email, code);
    setBusy('');
    if (!res.ok) { setError('That code didn’t work. Check it and try again, or send a new one.'); return; }
    await afterSignIn();
  };
  const finishPhrase = async () => {
    setBusy('finish');
    setSettings({ backup: true });
    const res = await pushBackup();
    setBusy('');
    toast(res.ok ? 'Encrypted backup is on' : 'Backup will retry when you’re online');
    reset(); onDone(false);
  };

  const off = !backendConfigured;
  const optionsView = (
    <View style={{ gap: 10 }}>
      <ProviderButton icon="phone_iphone" label="Continue with Apple" onPress={() => provider('apple')} disabled={off || !!busy} busy={busy === 'apple'} />
      <ProviderButton icon="account_circle" label="Continue with Google" onPress={() => provider('google')} disabled={off || !!busy} busy={busy === 'google'} />
      <ProviderButton icon="mail" label="Continue with email" onPress={() => { setError(''); setStep('email'); }} disabled={off || !!busy} />
      <Gap h={4} />
      {off
        ? <Notice icon="cloud" tone="card">Accounts aren’t connected in this build yet — your reflections stay encrypted on this device.</Notice>
        : <Notice icon="key" tone="card">You’ll also set a recovery phrase. Your sensitive reflections are encrypted with it — even we can’t read them.</Notice>}
    </View>
  );

  let stepView: React.ReactNode = null;
  if (step === 'email') {
    stepView = (
      <View>
        <T v="section">Continue with email</T>
        <T style={{ marginTop: 6, marginBottom: 14 }}>We’ll send a 6-digit code. No password to remember, and no marketing emails.</T>
        <Field value={email} onChangeText={t => { setEmail(t); setError(''); }} serif={false} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="emailAddress" accessibilityLabel="Email address" onSubmitEditing={sendCode} returnKeyType="send" />
        {error ? <T v="caption" color={c.danger} style={{ marginTop: 8 }}>{error}</T> : null}
        <Gap h={16} />
        <Button label={busy === 'email' ? 'Sending…' : 'Send code'} onPress={sendCode} disabled={!!busy || !/^\S+@\S+\.\S+$/.test(email.trim())} full />
        <Gap h={8} />
        <Button label="Back" variant="text" onPress={reset} full />
      </View>
    );
  } else if (step === 'code') {
    stepView = (
      <View>
        <T v="section">Enter your code</T>
        <T style={{ marginTop: 6, marginBottom: 14 }}>We sent a 6-digit code to {email.trim().toLowerCase()}. It can take a minute to arrive.</T>
        <Field value={code} onChangeText={t => { setCode(t.replace(/\D/g, '').slice(0, 6)); setError(''); }} serif={false} placeholder="123456" keyboardType="number-pad" autoComplete={Platform.OS === 'android' ? 'sms-otp' : 'one-time-code'} textContentType="oneTimeCode" maxLength={6} accessibilityLabel="Six digit code"
          style={{ fontFamily: fonts.sansSemi, fontSize: 24, letterSpacing: 8, textAlign: 'center' }} />
        {error ? <T v="caption" color={c.danger} style={{ marginTop: 8 }}>{error}</T> : null}
        <Gap h={16} />
        <Button label={busy === 'verify' ? 'Checking…' : 'Verify & continue'} onPress={verify} disabled={!!busy || code.length < 6} full />
        <Gap h={8} />
        <Button label={busy === 'email' ? 'Sending…' : 'Send a new code'} variant="text" onPress={sendCode} disabled={!!busy} full />
      </View>
    );
  } else if (step === 'restore') {
    stepView = <RestoreForm onRestored={() => { reset(); onDone(true); }} onStartFresh={startFresh} />;
  } else if (step === 'phrase') {
    stepView = (
      <View>
        <Row gap={10}><Icon name="key" size={22} color={c.forest} /><T v="section" style={{ flex: 1 }}>Your recovery phrase</T></Row>
        <T style={{ marginTop: 6, marginBottom: 14 }}>These 12 words are the only key to your encrypted backup. Write them down and keep them somewhere safe — we never see them, so we can’t reset them for you.</T>
        <PhraseGrid phrase={phrase} />
        <Pressable onPress={() => setWritten(w => !w)} accessibilityRole="checkbox" accessibilityState={{ checked: written }} accessibilityLabel="I’ve written it down somewhere safe" style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, marginTop: 14 }}>
          <Check on={written} onPress={() => setWritten(w => !w)} a11y="I’ve written it down somewhere safe" />
          <Text style={{ fontFamily: fonts.sansMedium, fontSize: 14.5, color: c.ink, flex: 1 }}>I’ve written it down somewhere safe</Text>
        </Pressable>
        <Gap h={10} />
        <Button label={busy === 'finish' ? 'Backing up…' : 'Turn on encrypted backup'} onPress={finishPhrase} disabled={!written || !!busy} full />
        <T v="caption" center color={c.ink3} style={{ marginTop: 10 }}>You can see this phrase again in Profile, on this device only.</T>
      </View>
    );
  }

  return { step, optionsView, stepView, reset, afterSignIn, startFresh, busy: !!busy };
}
