import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { colors } from '../theme';
import { Ctx, ScreenName } from '../types';
import { styles } from '../ui';

const TILES: { screen: ScreenName; emoji: string; label: string }[] = [
  { screen: 'expenses', emoji: '💶', label: 'Dépenses' },
  { screen: 'date_idea', emoji: '🍷', label: 'Idées de date' },
  { screen: 'todo', emoji: '✅', label: 'To-do' },
  { screen: 'calendar', emoji: '📅', label: 'Calendrier' },
  { screen: 'shopping', emoji: '🛒', label: 'Courses' },
  { screen: 'gifts', emoji: '🎁', label: 'Idées cadeaux' },
  { screen: 'sizes', emoji: '👕', label: 'Tailles' },
  { screen: 'group', emoji: '👥', label: 'Groupe' },
];

export default function Home({ ctx, go }: { ctx: Ctx; go: (s: ScreenName) => void }) {
  const { group, members } = ctx;
  return (
    <ScrollView style={styles.screen} contentContainerStyle={[styles.content, { paddingTop: 24 }]}>
      <Text style={styles.title}>{group.name}</Text>
      <Text style={styles.muted}>{members.map((m) => m.display_name).join(' · ')}</Text>
      {members.length < 2 && (
        <Text style={[styles.muted, { marginTop: 4 }]}>Tu es seul·e dans ce groupe pour l’instant. Invite les autres depuis « Groupe ».</Text>
      )}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 8 }}>
        {TILES.map((t) => (
          <Pressable key={t.screen} onPress={() => go(t.screen)}
            style={({ pressed }) => ({
              width: '47%', aspectRatio: 1.3, backgroundColor: '#fff', borderRadius: 16, borderWidth: 1,
              borderColor: colors.border, alignItems: 'center', justifyContent: 'center', gap: 6, opacity: pressed ? 0.7 : 1,
            })}>
            <Text style={{ fontSize: 34 }}>{t.emoji}</Text>
            <Text style={[styles.text, { fontWeight: '600' }]}>{t.label}</Text>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}
