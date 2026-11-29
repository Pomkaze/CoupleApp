import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { TKey } from '../i18n';
import { useApp } from '../settings';
import { Ctx, ScreenName } from '../types';

const TILES: { screen: ScreenName; emoji: string; label: TKey }[] = [
  { screen: 'expenses', emoji: '💶', label: 'expenses' },
  { screen: 'date_idea', emoji: '🍷', label: 'dateIdeas' },
  { screen: 'todo', emoji: '✅', label: 'todo' },
  { screen: 'calendar', emoji: '📅', label: 'calendar' },
  { screen: 'shopping', emoji: '🛒', label: 'shopping' },
  { screen: 'gifts', emoji: '🎁', label: 'gifts' },
  { screen: 'sizes', emoji: '👕', label: 'sizes' },
  { screen: 'contacts', emoji: '📇', label: 'contacts' },
  { screen: 'group', emoji: '👥', label: 'group' },
  { screen: 'settings', emoji: '⚙️', label: 'settings' },
];

export default function Home({ ctx, go }: { ctx: Ctx; go: (s: ScreenName) => void }) {
  const { c, s, t } = useApp();
  const { group, members } = ctx;
  return (
    <ScrollView style={s.screen} contentContainerStyle={[s.content, { paddingTop: 24 }]}>
      <Text style={s.title}>{group.name}</Text>
      <Text style={s.muted}>{members.map((m) => m.display_name).join(' · ')}</Text>
      {members.length < 2 && <Text style={[s.muted, { marginTop: 4 }]}>{t('aloneHint')}</Text>}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 8 }}>
        {TILES.map((tile) => (
          <Pressable key={tile.screen} onPress={() => go(tile.screen)}
            style={({ pressed }) => ({
              width: '47%', aspectRatio: 1.3, backgroundColor: c.card, borderRadius: 16, borderWidth: 1,
              borderColor: c.border, alignItems: 'center', justifyContent: 'center', gap: 6, opacity: pressed ? 0.7 : 1,
            })}>
            <Text style={{ fontSize: 34 }}>{tile.emoji}</Text>
            <Text style={[s.text, { fontWeight: '600' }]}>{t(tile.label)}</Text>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}
