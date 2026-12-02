import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { shortDate, todayIso } from '../dates';
import { money, TKey } from '../i18n';
import { useApp } from '../settings';
import { Ctx, Item, ScreenName } from '../types';
import { Card } from '../ui';
import { Icon, IconBadge, IconName, IconText } from '../icons';
import { memberName, useItems } from '../useItems';
import { upcomingBirthdays } from './Contacts';
import { computeBalances, settle } from './Expenses';

/** Grille de grosses tuiles (utilisée par les onglets "Listes" et "Plus"). */
export function Tiles({ tiles, go }: { tiles: { screen: ScreenName; icon: IconName; label: TKey }[]; go: (s: ScreenName) => void }) {
  const { c, s, t } = useApp();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
      {tiles.map((tile) => (
        <Pressable key={tile.screen} onPress={() => go(tile.screen)}
          style={({ pressed }) => ({
            width: '47%', aspectRatio: 1.3, backgroundColor: c.card, borderRadius: 16, borderWidth: 1,
            borderColor: c.border, alignItems: 'center', justifyContent: 'center', gap: 6, opacity: pressed ? 0.7 : 1,
          })}>
          <IconBadge name={tile.icon} size={30} />
          <Text style={[s.text, { fontWeight: '600' }]}>{t(tile.label)}</Text>
        </Pressable>
      ))}
    </View>
  );
}

/** Une carte du tableau de bord, qu'on touche pour ouvrir la section. */
function Widget({ title, icon, onPress, children }: { title: string; icon: IconName; onPress: () => void; children: React.ReactNode }) {
  const { c, s } = useApp();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}>
      <Card style={{ gap: 6 }}>
        <View style={[s.row, { justifyContent: 'space-between' }]}>
          <View style={[s.row, { gap: 8 }]}>
            <IconBadge name={icon} size={15} />
            <Text style={[s.label, { marginTop: 0 }]}>{title.toUpperCase()}</Text>
          </View>
          <Icon name="chevron" size={22} />
        </View>
        {children}
      </Card>
    </Pressable>
  );
}

/** 🏠 Accueil : un résumé de tout ce qui compte aujourd'hui. */
export default function Home({ ctx, go }: { ctx: Ctx; go: (s: ScreenName) => void }) {
  const { c, s, t, lang } = useApp();
  const events = useItems(ctx, 'event').items;
  const expenses = useItems(ctx, 'expense').items;
  const todos = useItems(ctx, 'todo').items;
  const contacts = useItems(ctx, 'contact').items;
  const shopping = useItems(ctx, 'shopping').items;
  const today = todayIso();
  const me = ctx.members.find((m) => m.user_id === ctx.me)?.display_name ?? '';

  // prochain événement (ou en cours)
  const next = [...events]
    .filter((e) => (e.data.endDate || e.data.date) >= today)
    .sort((a, b) => `${a.data.date} ${a.data.time ?? ''}`.localeCompare(`${b.data.date} ${b.data.time ?? ''}`))[0];
  const dateLabel = (e: Item) =>
    `${e.data.date <= today ? t('today') : shortDate(e.data.date, lang)}${e.data.time ? ` · ${e.data.time}` : ''}${e.data.endDate ? ` → ${shortDate(e.data.endDate, lang)}` : ''}`;

  // équilibre des dépenses
  const transfers = settle(computeBalances(expenses));
  const name = (u: string) => memberName(ctx, u, t('formerMember'));

  // tâches : en retard ou pour aujourd'hui, puis celles sans date
  const open = todos.filter((x) => !x.done);
  const urgent = open.filter((x) => x.data.due && x.data.due <= today).sort((a, b) => a.data.due.localeCompare(b.data.due));
  const taskList = urgent.length ? urgent : open.filter((x) => !x.data.due);

  const bday = upcomingBirthdays(ctx, contacts, 366)[0];
  const toBuy = shopping.filter((x) => !x.done).length;

  return (
    <ScrollView style={s.screen} contentContainerStyle={[s.content, { paddingTop: 24 }]}>
      <Text style={s.title}>{me ? t('hello', { name: me }) : ctx.group.name}</Text>
      <Text style={s.muted}>{ctx.group.name} · {ctx.members.map((m) => m.display_name).join(' · ')}</Text>
      {ctx.members.length < 2 && <Text style={s.muted}>{t('aloneHint')}</Text>}

      <Widget title={t('nextEvent')} icon="calendar" onPress={() => go('calendar')}>
        {next ? (
          <>
            <Text style={s.bold}>{next.title}</Text>
            <Text style={{ color: c.primary, fontWeight: '600' }}>{dateLabel(next)}</Text>
            {!!next.data.location && <IconText icon="location" color={c.muted} style={s.muted}>{next.data.location}</IconText>}
          </>
        ) : <Text style={s.muted}>{t('nothingSoon')}</Text>}
      </Widget>

      <Widget title={t('balance')} icon="expenses" onPress={() => go('expenses')}>
        {transfers.length === 0 ? <Text style={s.text}>{t('allSettled')}</Text> : transfers.slice(0, 3).map((tr, i) => (
          <Text key={i} style={s.text}>{t('owes', { from: name(tr.from), to: name(tr.to), amount: money(tr.amount, lang) })}</Text>
        ))}
      </Widget>

      <Widget title={t('todayTasks')} icon="todo" onPress={() => go('todo')}>
        {taskList.length === 0 ? <Text style={s.text}>{t('noTasksToday')}</Text> : (
          <>
            {taskList.slice(0, 3).map((x) => (
              <Text key={x.id} style={[s.text, x.data.due && x.data.due < today && { color: c.red }]}>• {x.title}</Text>
            ))}
            {taskList.length > 3 && <Text style={s.muted}>{t('moreTasks', { n: taskList.length - 3 })}</Text>}
          </>
        )}
      </Widget>

      {bday && (
        <Widget title={t('nextBirthday')} icon="birthday" onPress={() => go('contacts')}>
          <Text style={s.bold}>{bday.name}{bday.age ? ` · ${t('turnsAge', { n: bday.age })}` : ''}</Text>
          <Text style={{ color: c.primary, fontWeight: '600' }}>
            {bday.inDays === 0 ? t('todayBang') : `${shortDate(bday.date, lang)} · ${t('inDays', { n: bday.inDays })}`}
          </Text>
        </Widget>
      )}

      {toBuy > 0 && (
        <Widget title={t('shopping')} icon="shopping" onPress={() => go('shopping')}>
          <Text style={s.text}>{t('toBuy', { n: toBuy })}</Text>
        </Widget>
      )}
    </ScrollView>
  );
}
