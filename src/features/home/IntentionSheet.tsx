import React, { useState } from 'react';
import { View } from 'react-native';
import { Sheet, toast } from '@/components/Feedback';
import { Button, Chip, Field, Gap, Overline, PrivateLine, Row, T } from '@/components/ui';
import { AREAS } from '@/content/library';
import { todayKey } from '@/lib/dates';
import { useStore } from '@/store/useStore';
import { useTheme } from '@/theme/ThemeProvider';

/** Set or edit the intention for today. Suggestions come from the growth areas the person chose. */
export function IntentionSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { c } = useTheme();
  const today = todayKey();
  const current = useStore(s => s.intentions[today]?.text) ?? '';
  const areas = useStore(s => s.settings.areas);
  const setIntention = useStore(s => s.setIntention);
  const [text, setText] = useState(current);
  // Start from today's saved intention each time the sheet opens.
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) { setWasVisible(visible); if (visible) setText(current); }

  const suggestions = AREAS.filter(a => areas.includes(a.id)).slice(0, 3);
  const save = () => {
    setIntention(today, text);
    toast(text.trim() ? 'Intention set for today' : 'Intention cleared');
    onClose();
  };

  return (
    <Sheet visible={visible} onClose={onClose}>
      <Overline>Intention for today</Overline>
      <T v="section" style={{ marginTop: 4 }}>What do you intend for today?</T>
      <T style={{ marginTop: 4, marginBottom: 14 }}>One small, specific sentence is enough.</T>
      <Field multiline autoFocus value={text} onChangeText={setText} placeholder="Today, I intend to…" accessibilityLabel="Intention for today" minHeight={104} />
      <PrivateLine />
      {suggestions.length ? (
        <View style={{ marginTop: 14 }}>
          <T v="caption" color={c.ink3} style={{ marginBottom: 8 }}>From your growth areas</T>
          <Row gap={8} wrap>
            {suggestions.map(a => <Chip key={a.id} small label={a.sug} onPress={() => setText(a.sug)} />)}
          </Row>
        </View>
      ) : null}
      <Gap h={18} />
      <Row gap={8} justify="flex-end">
        <Button small variant="secondary" label="Cancel" onPress={onClose} />
        <Button small label="Save" onPress={save} disabled={!text.trim() && !current} />
      </Row>
    </Sheet>
  );
}
