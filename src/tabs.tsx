import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { TKey } from './i18n';
import { useApp } from './settings';

export type Tab = 'home' | 'calendar' | 'expenses' | 'lists' | 'more';

const TABS: { tab: Tab; emoji: string; label: TKey }[] = [
  { tab: 'home', emoji: '🏠', label: 'tabHome' },
  { tab: 'calendar', emoji: '📅', label: 'calendar' },
  { tab: 'expenses', emoji: '💶', label: 'expenses' },
  { tab: 'lists', emoji: '📝', label: 'tabLists' },
  { tab: 'more', emoji: '☰', label: 'tabMore' },
];

/** La barre d'onglets en bas de l'écran. */
export function TabBar({ current, onChange }: { current: Tab; onChange: (t: Tab) => void }) {
  const { c, t } = useApp();
  return (
    <View style={{ flexDirection: 'row', borderTopWidth: 1, borderTopColor: c.border, backgroundColor: c.card, paddingTop: 6, paddingBottom: 4 }}>
      {TABS.map((x) => {
        const on = x.tab === current;
        return (
          <Pressable key={x.tab} onPress={() => onChange(x.tab)} style={{ flex: 1, alignItems: 'center', gap: 2, paddingVertical: 2 }}>
            <Text style={{ fontSize: 22, opacity: on ? 1 : 0.55, color: c.text }}>{x.emoji}</Text>
            <Text style={{ fontSize: 11, color: on ? c.primary : c.muted, fontWeight: on ? '700' : '500' }} numberOfLines={1}>
              {t(x.label)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
