import React from 'react';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { isRTL } from '@/i18n';
import { useTheme } from '@/theme/ThemeProvider';

/** The design uses Material Symbols (outlined). These map the few names that differ in Material Icons. */
const ALIAS: Record<string, string> = {
  cloud_lock: 'cloud-done', shield_lock: 'security', home: 'home', settings_heart: 'brightness-5',
};
const OUTLINED = new Set(['home', 'favorite', 'bookmark', 'flag', 'lock', 'info', 'check_circle', 'schedule', 'notifications', 'mail', 'delete', 'verified', 'cloud', 'event', 'description', 'account_circle', 'light_mode', 'dark_mode', 'group', 'work', 'call', 'edit', 'face', 'pending', 'bedtime', 'nights_stay', 'wb_sunny', 'forum', 'handshake', 'spa', 'luggage', 'elderly', 'healing', 'home_work', 'key', 'science', 'visibility_off', 'auto_stories', 'fact_check', 'calendar_month', 'sentiment_satisfied', 'volunteer_activism', 'wb_twilight', 'record_voice_over', 'voice_over_off', 'family_restroom', 'child_care', 'cleaning_services', 'diversity_3', 'menu_book', 'no_meals', 'hourglass_empty', 'self_improvement', 'air', 'brightness_5', 'auto_awesome', 'phone_iphone', 'picture_as_pdf', 'delete_forever', 'notifications_off', 'translate', 'download', 'contrast', 'checklist', 'edit_note', 'event_repeat', 'alarm', 'block']);

const MIRRORED = new Set(['arrow-forward', 'arrow-back', 'chevron-right', 'chevron-left', 'east', 'west', 'navigate-next', 'navigate-before', 'arrow-right-alt', 'keyboard-arrow-right', 'keyboard-arrow-left', 'arrow-forward-ios', 'arrow-back-ios', 'trending-flat', 'logout', 'login', 'redo', 'undo', 'reply', 'send']);

const glyphs = MaterialIcons.glyphMap as Record<string, number>;

export function Icon({ name, size = 22, color, filled }: { name: string; size?: number; color?: string; filled?: boolean }) {
  const { c } = useTheme();
  const base = (ALIAS[name] ?? name).replace(/_/g, '-');
  const outlined = `${base}-outline`;
  const alt = base === 'favorite' ? 'favorite-border' : base === 'bookmark' ? 'bookmark-border' : base === 'check-circle' ? 'check-circle-outline' : base === 'info' ? 'info-outline' : base === 'lock' ? 'lock-outline' : base === 'delete' ? 'delete-outline' : base === 'mail' ? 'mail-outline' : base === 'notifications' ? 'notifications-none' : base === 'flag' ? 'outlined-flag' : base === 'event' ? 'event-note' : null;
  let glyph = base;
  if (!filled && OUTLINED.has(name)) {
    if (alt && alt in glyphs) glyph = alt;
    else if (outlined in glyphs) glyph = outlined;
  }
  if (!(glyph in glyphs)) glyph = base in glyphs ? base : 'circle';
  // Arrows point the way you read: mirrored in Urdu (right to left).
  const flip = isRTL() && MIRRORED.has(base);
  return <MaterialIcons name={glyph as any} size={size} color={color ?? c.ink} style={flip ? { transform: [{ scaleX: -1 }] } : undefined} />;
}
