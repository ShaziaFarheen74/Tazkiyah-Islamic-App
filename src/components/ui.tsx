import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import {
  Platform, Animated, Easing, Pressable, ScrollView, StyleProp, StyleSheet, Text, TextInput, TextInputProps, TextStyle, View, ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { isRTL, t } from '@/i18n';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, radius, screenPadding, shadow, type as typeScale } from '@/theme/tokens';
import { Icon } from './Icon';
import { Arch } from './Arch';
import { useAnimatedValue } from '@/lib/animatedValue';

/* ------------------------------ Text ------------------------------ */
type TV = keyof typeof typeScale;
type TProps = { v?: TV; color?: string; italic?: boolean; center?: boolean; style?: StyleProp<TextStyle>; children?: React.ReactNode; numberOfLines?: number; selectable?: boolean };
export function T({ v = 'body', color, italic, center, style, children, ...rest }: TProps) {
  const { c } = useTheme();
  const base = typeScale[v] as TextStyle;
  const fam = italic && String(base.fontFamily).startsWith('Newsreader') ? fonts.serifItalic : base.fontFamily;
  const defColor = v === 'body' || v === 'caption' ? c.ink2 : v === 'overline' ? c.goldInk : c.ink;
  const merged = [base, { fontFamily: fam, color: color ?? defColor }, center && { textAlign: 'center' as const }, style];
  return <Text {...rest} style={isRTL() ? urduSized(merged) : merged}>{children}</Text>;
}
/** Nastaliq needs taller lines, and reads small at caption sizes. */
function urduSized(style: StyleProp<TextStyle>): TextStyle {
  const f = StyleSheet.flatten(style) ?? {};
  const size = f.fontSize ?? 15;
  const fontSize = size < 16 ? size * 1.12 : size;
  return { ...f, fontSize, lineHeight: Math.max((f.lineHeight ?? size * 1.4) * 1.3, fontSize * (fontSize > 30 ? 1.6 : fontSize < 16 ? 2.5 : 1.8)), letterSpacing: 0 };
}
/** Arabic text — Amiri, min 22px, right-aligned. */
export function Arabic({ children, size = 24, color, style }: { children: React.ReactNode; size?: number; color?: string; style?: StyleProp<TextStyle> }) {
  const { c } = useTheme();
  return <Text style={[{ fontFamily: fonts.arabic, fontSize: size, lineHeight: size * 1.75, color: color ?? c.goldInk, textAlign: 'right', writingDirection: 'rtl' }, style]}>{children}</Text>;
}
export const Overline = ({ children, color, style }: { children: React.ReactNode; color?: string; style?: StyleProp<TextStyle> }) => <T v="overline" color={color} style={style}>{children}</T>;

/* ----------------------------- Layout ----------------------------- */
export const TAB_BAR_SPACE = 96;
export function Screen({ children, scroll = true, tabbed = false, padded = true, footer, scrollRef, scrollHint, style }: {
  children: React.ReactNode; scroll?: boolean; tabbed?: boolean; padded?: boolean; footer?: React.ReactNode; scrollRef?: React.Ref<any>;
  /** Show "More below" while part of the page is hidden under the fold. On by default for every scrolling screen. */
  scrollHint?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const { c, scheme } = useTheme();
  const insets = useSafeAreaInsets();
  const pad = { paddingHorizontal: padded ? screenPadding : 0, paddingTop: insets.top + 12, paddingBottom: (tabbed ? TAB_BAR_SPACE : 24) + insets.bottom };
  const hint = scroll && (scrollHint ?? true);
  const view = useRef<React.ComponentRef<typeof ScrollView>>(null);
  // Callers only ever scroll the page (back to the top when a section changes).
  useImperativeHandle(scrollRef, () => ({ scrollTo: (o: { x?: number; y?: number; animated?: boolean }) => view.current?.scrollTo(o) }), []);
  const sizes = useRef({ view: 0, content: 0, y: 0 });
  const [more, setMore] = useState(false);
  const fade = useAnimatedValue(0);
  useEffect(() => { Animated.timing(fade, { toValue: more ? 1 : 0, duration: 220, useNativeDriver: true }).start(); }, [more, fade]);
  const measure = (patch: Partial<typeof sizes.current>) => {
    if (!hint) return;
    const s = Object.assign(sizes.current, patch);
    const hidden = s.content - s.view - s.y > 32; // more than a sliver is still below the fold
    setMore(prev => (prev === hidden ? prev : hidden));
  };
  const scrollDown = () => {
    const s = sizes.current;
    view.current?.scrollTo({ y: Math.min(s.y + s.view * 0.7, s.content - s.view), animated: true });
  };
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <View style={{ flex: 1, width: '100%', maxWidth: 560, alignSelf: 'center' }}>
        {scroll ? (
          <View style={{ flex: 1 }}>
            <ScrollView ref={view} contentContainerStyle={[pad, style]} keyboardShouldPersistTaps="handled"
              // A visible scroll bar tells people there is more to see; Android keeps it on screen.
              showsVerticalScrollIndicator persistentScrollbar indicatorStyle={scheme === 'dark' ? 'white' : 'black'}
              scrollEventThrottle={64}
              onLayout={hint ? e => measure({ view: e.nativeEvent.layout.height }) : undefined}
              onContentSizeChange={hint ? (_w, h) => measure({ content: h }) : undefined}
              onScroll={hint ? e => measure({ y: e.nativeEvent.contentOffset.y, view: e.nativeEvent.layoutMeasurement.height, content: e.nativeEvent.contentSize.height }) : undefined}>
              {children}
            </ScrollView>
            {hint ? <MoreBelow visible={more} opacity={fade} onPress={scrollDown} bottom={tabbed ? 60 + Math.max(insets.bottom, 10) : 0} /> : null}
          </View>
        ) : (
          <View style={[{ flex: 1 }, pad, style]}>{children}</View>
        )}
        {footer ? <View style={{ paddingHorizontal: screenPadding, paddingBottom: insets.bottom + 16, paddingTop: 8, backgroundColor: c.bg }}>{footer}</View> : null}
      </View>
    </View>
  );
}
/** A soft fade over the last line of the page and a quiet "More below" pill that scrolls down when tapped. */
function MoreBelow({ visible, opacity, onPress, bottom }: { visible: boolean; opacity: Animated.Value; onPress: () => void; bottom: number }) {
  const { c } = useTheme();
  return (
    <Animated.View pointerEvents={visible ? 'box-none' : 'none'} accessibilityElementsHidden={!visible} importantForAccessibility={visible ? 'auto' : 'no-hide-descendants'}
      style={{ position: 'absolute', left: 0, right: 0, bottom, height: 64, opacity, alignItems: 'center', justifyContent: 'flex-end' }}>
      <Svg pointerEvents="none" width="100%" height="64" style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="more-below" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={c.bg} stopOpacity="0" />
            <Stop offset="0.7" stopColor={c.bg} stopOpacity="0.92" />
            <Stop offset="1" stopColor={c.bg} stopOpacity="1" />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="64" fill="url(#more-below)" />
      </Svg>
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={t('More below. Scroll down')} hitSlop={8}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 6, paddingVertical: 6, paddingLeft: 12, paddingRight: 8, borderRadius: radius.pill, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, opacity: pressed ? 0.85 : 1, ...shadow.card })}>
        <T v="caption" color={c.ink2}>{t('More below')}</T>
        <Icon name="keyboard_arrow_down" size={18} color={c.ink2} />
      </Pressable>
    </Animated.View>
  );
}
export const Row = ({ children, gap = 8, wrap, align = 'center', justify, style }: { children: React.ReactNode; gap?: number; wrap?: boolean; align?: ViewStyle['alignItems']; justify?: ViewStyle['justifyContent']; style?: StyleProp<ViewStyle> }) =>
  <View style={[{ flexDirection: 'row', alignItems: align, gap, flexWrap: wrap ? 'wrap' : 'nowrap', justifyContent: justify }, style]}>{children}</View>;
export const Gap = ({ h = 16 }: { h?: number }) => <View style={{ height: h }} />;
export function Divider({ style }: { style?: StyleProp<ViewStyle> }) { const { c } = useTheme(); return <View style={[{ height: StyleSheet.hairlineWidth * 2, backgroundColor: c.line }, style]} />; }

export function Card({ children, style, tone = 'surface', onPress, pad = 20, r = radius.card }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; tone?: 'surface' | 'quiet' | 'sage' | 'hero' | 'outline'; onPress?: () => void; pad?: number; r?: number }) {
  const { c } = useTheme();
  const bg = tone === 'surface' ? c.surface : tone === 'quiet' ? c.surface2 : tone === 'sage' ? c.sageTint : tone === 'hero' ? c.hero : 'transparent';
  const s: ViewStyle = { backgroundColor: bg, borderRadius: r, padding: pad, borderWidth: tone === 'hero' ? 0 : 1, borderColor: tone === 'sage' ? 'transparent' : c.line, ...(tone === 'surface' ? shadow.card : tone === 'hero' ? shadow.hero : {}) };
  if (onPress) return <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [s, pressed && { opacity: 0.92, transform: [{ scale: 0.99 }] }, style]}>{children}</Pressable>;
  return <View style={[s, style]}>{children}</View>;
}

/* ----------------------------- Buttons ---------------------------- */
type BtnProps = { label: string; onPress?: () => void; variant?: 'primary' | 'secondary' | 'text' | 'danger' | 'onHero' | 'onHeroGhost'; icon?: string; iconLeft?: string; disabled?: boolean; small?: boolean; full?: boolean; style?: StyleProp<ViewStyle>; a11y?: string };
export function Button({ label, onPress, variant = 'primary', icon, iconLeft, disabled, small, full = false, style, a11y }: BtnProps) {
  const { c } = useTheme();
  const bg = variant === 'primary' ? c.forest : variant === 'danger' ? c.danger : variant === 'secondary' ? c.surface : variant === 'onHero' ? '#F8F6EF' : 'transparent';
  const fg = variant === 'primary' ? c.onForest : variant === 'danger' ? '#FFFFFF' : variant === 'onHero' ? '#173D32' : variant === 'onHeroGhost' ? c.onHero : c.ink;
  const border = variant === 'secondary' ? c.line2 : variant === 'onHeroGhost' ? 'rgba(248,246,239,0.35)' : 'transparent';
  return (
    <Pressable onPress={disabled ? undefined : onPress} accessibilityRole="button" accessibilityLabel={a11y ?? label} accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [{ minHeight: small ? 40 : 54, paddingHorizontal: small ? 16 : 24, borderRadius: radius.pill, backgroundColor: bg, borderWidth: 1, borderColor: border, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, alignSelf: full ? 'stretch' : 'flex-start', opacity: disabled ? 0.45 : pressed ? 0.9 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] }, style]}>
      {iconLeft ? <Icon name={iconLeft} size={small ? 17 : 19} color={fg} /> : null}
      <Text style={{ fontFamily: fonts.sansSemi, fontSize: small ? 13.5 : 16, color: fg, textAlign: 'center' }}>{label}</Text>
      {icon ? <Icon name={icon} size={small ? 17 : 19} color={fg} /> : null}
    </Pressable>
  );
}
export function IconButton({ name, onPress, a11y, size = 42, tone = 'surface' }: { name: string; onPress?: () => void; a11y: string; size?: number; tone?: 'surface' | 'plain' }) {
  const { c } = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={a11y} hitSlop={6}
      style={({ pressed }) => ({ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: tone === 'surface' ? c.surface : 'transparent', borderWidth: tone === 'surface' ? 1 : 0, borderColor: c.line, opacity: pressed ? 0.7 : 1 })}>
      <Icon name={name} size={20} />
    </Pressable>
  );
}
export function BackPill({ label, onPress }: { label: string; onPress: () => void }) {
  const { c } = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={t('Back to {label}', { label })} style={({ pressed }) => ({ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, height: 40, paddingHorizontal: 14, borderRadius: 999, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, opacity: pressed ? 0.7 : 1 })}>
      <Icon name="arrow_back" size={18} />
      <Text style={{ fontFamily: fonts.sansMedium, fontSize: 14, color: c.ink }}>{label}</Text>
    </Pressable>
  );
}

/* --------------------------- Chips & tabs -------------------------- */
export function Chip({ label, selected, onPress, icon, small, tone = 'default', a11y }: { label: string; selected?: boolean; onPress?: () => void; icon?: string; small?: boolean; tone?: 'default' | 'tag'; a11y?: string }) {
  const { c } = useTheme();
  if (tone === 'tag') return <View style={{ alignSelf: 'flex-start', paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999, backgroundColor: c.sageTint }}><Text style={{ fontFamily: fonts.sansMedium, fontSize: 11.5, color: c.sageInk === '#0F1915' ? c.ink : c.sageInk }}>{label}</Text></View>;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: !!selected }} accessibilityLabel={a11y}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: small ? 34 : 40, paddingHorizontal: small ? 13 : 16, borderRadius: 999, backgroundColor: selected ? c.forest : c.surface, borderWidth: 1, borderColor: selected ? c.forest : c.line2, opacity: pressed ? 0.8 : 1 })}>
      {icon ? <Icon name={icon} size={16} color={selected ? c.onForest : c.ink} /> : null}
      <Text style={{ fontFamily: fonts.sansMedium, fontSize: small ? 13 : 14.5, color: selected ? c.onForest : c.ink }}>{label}</Text>
    </Pressable>
  );
}
/**
 * A row of chips that wraps onto the next line instead of scrolling sideways (many people never find
 * a sideways scroll). Past `max` chips, the rest fold behind a "More" chip; the selected one always shows.
 */
export function ChipRows({ children, max = 6, selectedIndex = -1, small = true }: { children: React.ReactNode; max?: number; selectedIndex?: number; small?: boolean }) {
  const [open, setOpen] = useState(false);
  const all = React.Children.toArray(children);
  const folds = all.length > max + 1;
  let shown = all;
  if (folds && !open) {
    shown = all.slice(0, max);
    if (selectedIndex >= max) shown = [...all.slice(0, max - 1), all[selectedIndex]];
  }
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {shown}
      {folds ? <Chip small={small} icon={open ? 'expand_less' : 'expand_more'} label={open ? t('Less') : t('More · {n}', { n: all.length - shown.length })} onPress={() => setOpen(v => !v)} a11y={open ? t('Show fewer options') : t('Show {n} more options', { n: all.length - shown.length })} /> : null}
    </View>
  );
}
export function PillTabs<K extends string>({ items, value, onChange, small, max }: { items: { id: K; label: string; icon?: string }[]; value: K; onChange: (k: K) => void; small?: boolean; max?: number }) {
  return (
    <ChipRows small={small} max={max ?? 6} selectedIndex={items.findIndex(it => it.id === value)}>
      {items.map(it => <Chip key={it.id} label={it.label} icon={it.icon} small={small} selected={it.id === value} onPress={() => onChange(it.id)} />)}
    </ChipRows>
  );
}
export function Toggle({ value, onChange, a11y }: { value: boolean; onChange: (v: boolean) => void; a11y: string }) {
  const { c } = useTheme();
  const x = useAnimatedValue(value ? 1 : 0);
  useEffect(() => { Animated.spring(x, { toValue: value ? 1 : 0, useNativeDriver: false, friction: 7, tension: 90 }).start(); }, [value, x]);
  return (
    <Pressable onPress={() => onChange(!value)} accessibilityRole="switch" accessibilityLabel={a11y} accessibilityState={{ checked: value }} hitSlop={8}
      style={{ width: 50, height: 30, borderRadius: 15, backgroundColor: value ? c.forest : c.sand, padding: 3, justifyContent: 'center' }}>
      <Animated.View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: value ? c.onForest : c.surface, transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [0, 20] }) }] }} />
    </Pressable>
  );
}
export function Check({ on, onPress, a11y, size = 22 }: { on: boolean; onPress?: () => void; a11y: string; size?: number }) {
  const { c } = useTheme();
  return (
    <Pressable onPress={onPress} hitSlop={10} accessibilityRole="checkbox" accessibilityLabel={a11y} accessibilityState={{ checked: on }}
      style={{ width: size, height: size, borderRadius: size / 2, borderWidth: on ? 0 : 1.5, borderColor: c.line2, backgroundColor: on ? c.forest : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
      {on ? <Icon name="check" size={size * 0.68} color={c.onForest} /> : null}
    </Pressable>
  );
}

/* ----------------------------- Inputs ----------------------------- */
export function Field({ style, serif = true, minHeight, ...props }: TextInputProps & { serif?: boolean; minHeight?: number }) {
  const { c } = useTheme();
  const [focus, setFocus] = React.useState(false);
  return (
    <TextInput placeholderTextColor={c.ink3} {...props}
      onFocus={e => { setFocus(true); props.onFocus?.(e); }} onBlur={e => { setFocus(false); props.onBlur?.(e); }}
      style={[{ borderWidth: 1, borderColor: focus ? c.forest : c.line2, borderRadius: radius.input, backgroundColor: c.surface, paddingHorizontal: 14, paddingVertical: 12, color: c.ink, minHeight: minHeight ?? (props.multiline ? 96 : 46), textAlignVertical: props.multiline ? 'top' : 'center' },
        serif ? { fontFamily: fonts.serif, fontSize: 18, lineHeight: 26 } : { fontFamily: fonts.sans, fontSize: 14.5 }, style]} />
  );
}
/** Rounded search input with a clear button. */
export function SearchField({ value, onChangeText, placeholder, a11y }: { value: string; onChangeText: (t: string) => void; placeholder: string; a11y?: string }) {
  const { c } = useTheme();
  const [focus, setFocus] = React.useState(false);
  return (
    <Row gap={10} style={{ borderWidth: 1, borderColor: focus ? c.forest : c.line2, borderRadius: radius.pill, backgroundColor: c.surface, paddingHorizontal: 16, minHeight: 46 }}>
      <Icon name="search" size={19} color={c.ink3} />
      <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={c.ink3} accessibilityLabel={a11y ?? placeholder}
        onFocus={() => setFocus(true)} onBlur={() => setFocus(false)} returnKeyType="search" autoCorrect={false} autoCapitalize="none"
        style={[{ flex: 1, fontFamily: fonts.sans, fontSize: 14.5, color: c.ink, paddingVertical: 10 }, Platform.OS === 'web' && ({ outlineStyle: 'none' } as unknown as TextStyle)]} />
      {value ? <Pressable onPress={() => onChangeText('')} hitSlop={10} accessibilityRole="button" accessibilityLabel={t('Clear search')}><Icon name="close" size={18} color={c.ink3} /></Pressable> : null}
    </Row>
  );
}
export function PrivateLine({ text }: { text?: string }) {
  const { c } = useTheme();
  return <Row gap={6} style={{ marginTop: 8 }}><Icon name="lock" size={14} color={c.ink3} /><T v="caption" color={c.ink3}>{text ?? t('Only you can see this')}</T></Row>;
}

/* ------------------------- Content patterns ------------------------ */
export function SourceCard({ kind, quote, cite, grade, arabic, tone = 'quiet', children, verified = true }: { kind?: string; quote: string; cite: string; grade?: string; arabic?: string; tone?: 'quiet' | 'surface'; children?: React.ReactNode; verified?: boolean }) {
  const { c } = useTheme();
  return (
    <Card tone={tone} pad={18}>
      {kind ? <Overline style={{ marginBottom: 6 }}>{kind}</Overline> : null}
      {arabic ? <Arabic style={{ marginBottom: 10 }}>{arabic}</Arabic> : null}
      <T v="writing" italic>{quote}</T>
      <Row gap={8} align="flex-start" style={{ marginTop: 12 }}>
        {verified ? <Icon name="verified" size={16} color={c.gold} /> : null}
        <View style={{ flex: 1 }}>
          <T v="caption" color={c.ink}>{cite}</T>
          {grade ? <T v="caption" color={c.ink3}>{grade}</T> : null}
        </View>
      </Row>
      {children}
    </Card>
  );
}
export function SectionTitle({ title, sub, right }: { title: string; sub?: string; right?: React.ReactNode }) {
  return (
    <View style={{ marginBottom: 12 }}>
      <Row justify="space-between"><T v="section" style={{ flex: 1 }}>{title}</T>{right}</Row>
      {sub ? <T v="caption" style={{ marginTop: 2 }}>{sub}</T> : null}
    </View>
  );
}
export function ProgressBar({ value, color, track, height = 5 }: { value: number; color?: string; track?: string; height?: number }) {
  const { c } = useTheme();
  return <View style={{ height, borderRadius: height, backgroundColor: track ?? c.sand, overflow: 'hidden' }}><View style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%`, height, borderRadius: height, backgroundColor: color ?? c.sage }} /></View>;
}
export function IconBadge({ name, size = 40, tone = 'sage' }: { name: string; size?: number; tone?: 'sage' | 'quiet' | 'danger' }) {
  const { c } = useTheme();
  return <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: tone === 'sage' ? c.sageTint : tone === 'danger' ? c.dangerTint : c.surface2, alignItems: 'center', justifyContent: 'center' }}><Icon name={name} size={size * 0.5} color={tone === 'danger' ? c.danger : c.forest} /></View>;
}
export function ListRow({ icon, title, sub, right, onPress, danger, last }: { icon?: string; title: string; sub?: string; right?: React.ReactNode; onPress?: () => void; danger?: boolean; last?: boolean }) {
  const { c } = useTheme();
  const body = (
    <Row gap={14} style={{ paddingVertical: 14, paddingHorizontal: 16, borderBottomWidth: last ? 0 : 1, borderBottomColor: c.line }}>
      {icon ? <Icon name={icon} size={21} color={danger ? c.danger : c.forest} /> : null}
      <View style={{ flex: 1 }}>
        <T v="label" color={danger ? c.danger : c.ink} style={{ fontFamily: fonts.sansMedium }}>{title}</T>
        {sub ? <T v="caption" color={c.ink3} style={{ marginTop: 1 }}>{sub}</T> : null}
      </View>
      {right ?? (onPress ? <Icon name="chevron_right" size={20} color={c.ink3} /> : null)}
    </Row>
  );
  return onPress ? <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>{body}</Pressable> : body;
}
export function Group({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <Card pad={0} style={[{ overflow: 'hidden' }, style]}>{children}</Card>;
}
export function EmptyState({ icon = 'bedtime', title, body, action }: { icon?: string; title: string; body: string; action?: React.ReactNode }) {
  const { c } = useTheme();
  return (
    <View style={{ borderWidth: 1, borderStyle: 'dashed', borderColor: c.line2, borderRadius: radius.card, paddingVertical: 28, paddingHorizontal: 20, alignItems: 'center' }}>
      <Arch width={46} height={60}><View style={{ marginBottom: 10 }}><Icon name={icon} size={20} color={c.goldInk} /></View></Arch>
      <T v="section" center style={{ marginTop: 14 }}>{title}</T>
      <T center style={{ marginTop: 6, marginBottom: action ? 16 : 0 }}>{body}</T>
      {action}
    </View>
  );
}
export function Skeleton({ height = 18, width = '100%', r = 12, style }: { height?: number; width?: number | `${number}%`; r?: number; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  const a = useAnimatedValue(0.55);
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(a, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      Animated.timing(a, { toValue: 0.55, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
    ]));
    loop.start(); return () => loop.stop();
  }, [a]);
  return <Animated.View style={[{ height, width, borderRadius: r, backgroundColor: c.sand, opacity: a }, style]} />;
}
/** Soft fade-and-rise used when a screen or card appears. Motion is slow and soft; nothing bounces. */
export function FadeUp({ children, delay = 0, style }: { children: React.ReactNode; delay?: number; style?: StyleProp<ViewStyle> }) {
  const a = useAnimatedValue(0);
  useEffect(() => { Animated.timing(a, { toValue: 1, duration: 440, delay, easing: Easing.bezier(0.2, 0, 0, 1), useNativeDriver: true }).start(); }, [a, delay]);
  return <Animated.View style={[{ opacity: a, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] }, style]}>{children}</Animated.View>;
}
export function Notice({ icon = 'info', children, tone = 'plain' }: { icon?: string; children: React.ReactNode; tone?: 'plain' | 'card' }) {
  const { c } = useTheme();
  const inner = <Row gap={10} align="flex-start"><Icon name={icon} size={16} color={c.ink3} /><T v="caption" color={c.ink3} style={{ flex: 1 }}>{children}</T></Row>;
  return tone === 'card' ? <View style={{ backgroundColor: c.surface2, borderRadius: radius.tile, padding: 14 }}>{inner}</View> : inner;
}
