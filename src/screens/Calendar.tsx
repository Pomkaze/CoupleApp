import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { longDate, parseDate, todayIso } from '../dates';
import { confirmDelete, notify } from '../dialog';
import { useApp } from '../settings';
import { Ctx, Item } from '../types';
import { Button, Card, DeleteX, Empty, Header, Input } from '../ui';
import { useItems } from '../useItems';

export default function Calendar({ ctx, onBack }: { ctx: Ctx; onBack: () => void }) {
  const { c, s, t, lang } = useApp();
  const { items, add, remove } = useItems(ctx, 'event');
  const [showForm, setShowForm] = useState(false);
  const [showPast, setShowPast] = useState(false);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');

  const save = async () => {
    const iso = parseDate(date);
    if (!title.trim()) return notify(t('titleWord'), t('eventMissing'));
    if (!iso) return notify(t('dateWord'), t('dateBad'));
    if (time && !/^\d{1,2}[:h]\d{2}$/.test(time.trim())) return notify(t('timeWord'), t('timeBad'));
    await add(title.trim(), { date: iso, time: time.trim().replace('h', ':') });
    setTitle(''); setDate(''); setTime(''); setShowForm(false);
  };

  const today = todayIso();
  const sorted = [...items].sort((a, b) =>
    `${a.data.date} ${a.data.time ?? ''}`.localeCompare(`${b.data.date} ${b.data.time ?? ''}`));
  const upcoming = sorted.filter((e) => e.data.date >= today);
  const past = sorted.filter((e) => e.data.date < today).reverse();

  const renderList = (list: Item[]) => {
    let lastDate = '';
    return list.map((e) => {
      const showDate = e.data.date !== lastDate;
      lastDate = e.data.date;
      return (
        <View key={e.id} style={{ gap: 6 }}>
          {showDate && (
            <Text style={[s.label, { textTransform: 'capitalize' }]}>
              {e.data.date === today ? t('today') : longDate(e.data.date, lang)}
            </Text>
          )}
          <Card style={{ paddingVertical: 10 }}>
            <View style={s.row}>
              <Text style={[s.text, { color: c.primary, width: 52 }]}>{e.data.time || '—'}</Text>
              <Text style={[s.text, { flex: 1 }]}>{e.title}</Text>
              <DeleteX onPress={() => confirmDelete(() => remove(e.id), t('thisEvent'))} />
            </View>
          </Card>
        </View>
      );
    });
  };

  return (
    <View style={s.screen}>
      <Header title={t('calendar')} onBack={onBack} />
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        {showForm ? (
          <Card style={{ gap: 10 }}>
            <Input value={title} onChangeText={setTitle} placeholder={t('eventPh')} />
            <Input value={date} onChangeText={setDate} placeholder={t('eventDatePh')} keyboardType="numbers-and-punctuation" />
            <Input value={time} onChangeText={setTime} placeholder={t('timePh')} keyboardType="numbers-and-punctuation" />
            <View style={s.row}>
              <Button title={t('cancel')} variant="secondary" onPress={() => setShowForm(false)} style={{ flex: 1 }} />
              <Button title={t('save')} onPress={save} style={{ flex: 1 }} />
            </View>
          </Card>
        ) : (
          <Button title={t('addEvent')} onPress={() => setShowForm(true)} />
        )}

        {upcoming.length === 0 && <Empty text={t('nothingPlanned')} />}
        {renderList(upcoming)}

        {past.length > 0 && (
          <Button title={showPast ? t('hidePast') : t('showPast', { n: past.length })}
            variant="secondary" onPress={() => setShowPast(!showPast)} />
        )}
        {showPast && renderList(past)}
      </ScrollView>
    </View>
  );
}
