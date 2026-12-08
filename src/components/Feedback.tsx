import React, { useEffect } from 'react';
import { Animated, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { t } from '@/i18n';
import { create } from 'zustand';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';
import { Icon } from './Icon';
import { useAnimatedValue } from '@/lib/animatedValue';

/* Toasts auto-dismiss at 3s; destructive actions always offer Undo. */
type ToastState = { text: string | null; undo: (() => void) | null; show: (text: string, undo?: () => void) => void; hide: () => void };
let timer: ReturnType<typeof setTimeout> | null = null;
export const useToast = create<ToastState>(set => ({
  text: null, undo: null,
  show: (text, undo) => { if (timer) clearTimeout(timer); set({ text, undo: undo ?? null }); timer = setTimeout(() => set({ text: null, undo: null }), undo ? 5000 : 3000); },
  hide: () => { if (timer) clearTimeout(timer); set({ text: null, undo: null }); },
}));
export const toast = (text: string, undo?: () => void) => useToast.getState().show(text, undo);

export function ToastHost() {
  const { text, undo, hide } = useToast();
  const insets = useSafeAreaInsets();
  const a = useAnimatedValue(0);
  useEffect(() => { Animated.timing(a, { toValue: text ? 1 : 0, duration: 240, useNativeDriver: true }).start(); }, [text, a]);
  if (!text) return null;
  return (
    <Animated.View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: insets.bottom + 104, alignItems: 'center', opacity: a, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] }}>
      <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#252923', borderRadius: 14, paddingVertical: 12, paddingHorizontal: 16, maxWidth: 420, marginHorizontal: 20 }}>
        <Icon name="check_circle" size={18} color="#A8B9A3" filled />
        <Text style={{ fontFamily: fonts.sansMedium, fontSize: 14, color: '#F8F6EF', flexShrink: 1 }}>{text}</Text>
        {undo ? <Pressable onPress={() => { undo(); hide(); }} hitSlop={10} accessibilityRole="button"><Text style={{ fontFamily: fonts.sansSemi, fontSize: 14, color: '#C9AD72' }}>{t('Undo')}</Text></Pressable> : null}
      </View>
    </Animated.View>
  );
}

/** Bottom sheet on mobile; centred dialog on wide screens. */
export function Sheet({ visible, onClose, children }: { visible: boolean; onClose: () => void; children: React.ReactNode }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable accessibilityLabel={t('Close')} onPress={onClose} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(20,28,24,0.45)' }} />
        <View style={{ backgroundColor: c.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingBottom: insets.bottom + 20, maxHeight: '88%', width: '100%', maxWidth: 560, alignSelf: 'center' }}>
          <View style={{ alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: c.line2, marginTop: 10, marginBottom: 6 }} />
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingTop: 12 }}>{children}</ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
