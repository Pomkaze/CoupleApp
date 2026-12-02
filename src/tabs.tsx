import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { TKey } from './i18n';
import { useApp } from './settings';
import { IconName, TabIcon } from './icons';

export type Tab = 'home' | 'calendar' | 'expenses' | 'lists' | 'more';

const TABS: { tab: Tab; icon: IconName; label: TKey }[] = [
  { tab: 'home', icon: 'home', label: 'tabHome' },
  { tab: 'calendar', icon: 'calendar', label: 'calendar' },
  { tab: 'expenses', icon: 'expenses', label: 'expenses' },
  { tab: 'lists', icon: 'lists', label: 'tabLists' },
  { tab: 'more', icon: 'more', label: 'tabMore' },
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
            <TabIcon name={x.icon} active={on} />
            <Text style={{ fontSize: 11, color: on ? c.primary : c.muted, fontWeight: on ? '700' : '500' }} numberOfLines={1}>
              {t(x.label)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
