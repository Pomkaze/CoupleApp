import React, { useState } from 'react';
import { Linking, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { addMinutes, daysUntil, longDate, minutesBetween, parseDate, parseTime, shortDate, toInputDate, todayIso } from '../dates';
import { confirmDelete, notify } from '../dialog';
import { DatePicker, TimePicker } from '../pickers';
import { useApp } from '../settings';
import { Icon, IconName, IconText } from '../icons';
import { Ctx, Item } from '../types';
import { Button, Card, Chips, DeleteX, Empty, Header, Input, PasteButton } from '../ui';
import { useItems } from '../useItems';
import { upcomingBirthdays } from './Contacts';

const DURATIONS = [30, 60, 90, 120, 180];
const durationLabel = (min: number) => (min < 60 ? `${min} min` : `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60}` : ''}`);

/** Ouvre le lieu : le lien tel quel, sinon une recherche Google Maps. */
export function openPlace(place: string) {
  const p = place.trim();
  const url = /^https?:\/\//i.test(p) ? p : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p)}`;
  Linking.openURL(url);
}

/** Petit bouton carré (calendrier, horloge) à côté d'un champ. */
function IconButton({ icon, onPress }: { icon: IconName; onPress: () => void }) {
  const { c } = useApp();
  return (
    <Pressable onPress={onPress} hitSlop={6}
      style={({ pressed }) => ({
        width: 48, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
        backgroundColor: c.primaryLight, opacity: pressed ? 0.7 : 1,
      })}>
      <Icon name={icon} size={24} />
    </Pressable>
  );
}

/** Formulaire d'un événement (ajout ou modification). */
export function EventForm({ initial, draft, onSave, onCancel }: {
  initial?: Item;
  /** pré-remplissage (ex : depuis une idée de date) */
  draft?: { title?: string; location?: string };
  onSave: (title: string, data: Record<string, any>) => Promise<void>;
  onCancel: () => void;
}) {
  const { c, s, t } = useApp();
  const d = initial?.data ?? {};
  const [title, setTitle] = useState(initial?.title ?? draft?.title ?? '');
  const [date, setDate] = useState(toInputDate(d.date));
  const [endDate, setEndDate] = useState(toInputDate(d.endDate));
  const [allDay, setAllDay] = useState<boolean>(initial ? !d.time : false);
  const [start, setStart] = useState<string>(d.time ?? '');
  const [end, setEnd] = useState<string>(d.end ?? '');
  const [place, setPlace] = useState<string>(d.location ?? draft?.location ?? '');
  const [picker, setPicker] = useState<null | 'date' | 'endDate' | 'start' | 'end'>(null);

  const startOk = parseTime(start);
  const currentDuration = startOk && parseTime(end) ? minutesBetween(startOk, parseTime(end)!) : null;

  const pickDuration = (min: string) => {
    const base = startOk ?? '19:00';
    if (!startOk) setStart(base);
    setEnd(addMinutes(base, Number(min)));
  };

  const save = async () => {
    if (!title.trim()) return notify(t('titleWord'), t('eventMissing'));
    const iso = parseDate(date);
    if (!iso) return notify(t('dateWord'), t('dateBad'));
    let endIso = '';
    if (endDate.trim()) {
      const p = parseDate(endDate);
      if (!p) return notify(t('dateWord'), t('dateBad'));
      if (p < iso) return notify(t('dateWord'), t('endDateBefore'));
      if (p > iso) endIso = p;
    }
    let time = '', endTime = '';
    if (!allDay) {
      if (start.trim()) {
        const p = parseTime(start);
        if (!p) return notify(t('timeWord'), t('timeBad'));
        time = p;
      }
      if (end.trim() && time) {
        const p = parseTime(end);
        if (!p) return notify(t('timeWord'), t('timeBad'));
        if (!endIso && minutesBetween(time, p) <= 0) return notify(t('timeWord'), t('endBeforeStart'));
        endTime = p;
      }
    }
    await onSave(title.trim(), { date: iso, endDate: endIso, time, end: endTime, location: place.trim() });
  };

  return (
    <Card style={{ gap: 10 }}>
      <Input value={title} onChangeText={setTitle} placeholder={t('eventPh')} />

      <Text style={s.label}>{t('dateStart')}</Text>
      <View style={s.row}>
        <Input style={{ flex: 1, minWidth: 0 }} value={date} onChangeText={setDate} placeholder={t('eventDatePh')} keyboardType="numbers-and-punctuation" />
        <IconButton icon="calendar" onPress={() => setPicker('date')} />
      </View>
      <Text style={s.label}>{t('dateEnd')}</Text>
      <View style={s.row}>
        <Input style={{ flex: 1, minWidth: 0 }} value={endDate} onChangeText={setEndDate} placeholder="—" keyboardType="numbers-and-punctuation" />
        <IconButton icon="calendar" onPress={() => setPicker('endDate')} />
      </View>

      <View style={[s.row, { justifyContent: 'space-between' }]}>
        <Text style={s.text}>{t('allDay')}</Text>
        <Switch value={allDay} onValueChange={setAllDay} trackColor={{ true: c.primary }} thumbColor="#fff" />
      </View>

      {!allDay && (
        <>
          <Text style={s.label}>{t('startTime')}</Text>
          <View style={s.row}>
            <Input style={{ flex: 1, minWidth: 0 }} value={start} onChangeText={setStart} placeholder={t('timeHintPh')} keyboardType="numbers-and-punctuation" />
            <IconButton icon="time" onPress={() => setPicker('start')} />
          </View>
          <Text style={s.label}>{t('endTime')}</Text>
          <View style={s.row}>
            <Input style={{ flex: 1, minWidth: 0 }} value={end} onChangeText={setEnd} placeholder="—" keyboardType="numbers-and-punctuation" />
            <IconButton icon="time" onPress={() => setPicker('end')} />
          </View>
          <Text style={s.label}>{t('duration')}</Text>
          <Chips options={DURATIONS.map((m) => ({ value: String(m), label: durationLabel(m) }))}
            selected={currentDuration ? [String(currentDuration)] : []} onToggle={pickDuration} />
        </>
      )}

      <Text style={s.label}>{t('location')}</Text>
      <View style={s.row}>
        <Input style={{ flex: 1, minWidth: 0 }} value={place} onChangeText={setPlace} placeholder={t('locationPh')} autoCorrect={false} />
        <PasteButton onPaste={setPlace} />
      </View>

      <View style={[s.row, { marginTop: 6 }]}>
        <Button title={t('cancel')} variant="secondary" onPress={onCancel} style={{ flex: 1 }} />
        <Button title={t('save')} onPress={save} style={{ flex: 1 }} />
      </View>

      <DatePicker visible={picker === 'date'} value={parseDate(date)} onClose={() => setPicker(null)}
        onPick={(iso) => setDate(toInputDate(iso))} />
      <DatePicker visible={picker === 'endDate'} value={parseDate(endDate) ?? parseDate(date)} onClose={() => setPicker(null)}
        onPick={(iso) => setEndDate(toInputDate(iso))} />
      <TimePicker visible={picker === 'start'} title={t('pickTimeStart')} value={startOk} onClose={() => setPicker(null)}
        onPick={(v) => {
          // si une fin existait, on garde la même durée
          if (startOk && parseTime(end)) setEnd(addMinutes(v, minutesBetween(startOk, parseTime(end)!)));
          setStart(v);
        }} />
      <TimePicker visible={picker === 'end'} title={t('pickTimeEnd')} value={parseTime(end) ?? (startOk ? addMinutes(startOk, 60) : null)}
        onClose={() => setPicker(null)} onPick={setEnd} />
    </Card>
  );
}

export default function Calendar({ ctx, onBack }: { ctx: Ctx; onBack?: () => void }) {
  const { c, s, t, lang } = useApp();
  const { items, add, update, remove } = useItems(ctx, 'event');
  const contacts = useItems(ctx, 'contact');
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [showPast, setShowPast] = useState(false);

  const today = todayIso();
  const sorted = [...items].sort((a, b) =>
    `${a.data.date} ${a.data.time ?? ''}`.localeCompare(`${b.data.date} ${b.data.time ?? ''}`));
  // 🎂 les anniversaires (fiches Contacts) des 60 prochains jours s'affichent aussi ici
  const birthdays: Item[] = upcomingBirthdays(ctx, contacts.items).map((b) => ({
    id: `bday-${b.id}`, kind: 'event', done: false, created_by: null, created_at: '',
    title: `${t('birthdayOf', { name: b.name })}${b.age ? ` (${t('turnsAge', { n: b.age })})` : ''}`,
    data: { date: b.date, time: '', birthday: true },
  }));
  // Un événement sur plusieurs jours forme un seul bloc, placé à son premier jour
  // (ou à aujourd'hui s'il est déjà commencé, avec "en cours · jour 3/5").
  const lastDay = (e: Item) => e.data.endDate || e.data.date;
  const occurrences: Item[] = [];
  for (const e of sorted) {
    if (lastDay(e) < today) continue;
    const total = daysUntil(lastDay(e), e.data.date) + 1;
    const ongoing = e.data.date < today;
    const n = ongoing ? daysUntil(today, e.data.date) + 1 : 1;
    occurrences.push({ ...e, data: { ...e.data, date: ongoing ? today : e.data.date, _start: e.data.date, _n: n, _total: total, _ongoing: ongoing } });
  }
  const upcoming = [...occurrences, ...birthdays]
    .sort((a, b) => `${a.data.date} ${a.data._n > 1 ? '' : a.data.time ?? ''}`.localeCompare(`${b.data.date} ${b.data._n > 1 ? '' : b.data.time ?? ''}`));
  const past = sorted.filter((e) => lastDay(e) < today).reverse();

  const renderList = (list: Item[]) => {
    let lastDate = '';
    const formShown = new Set<string>();
    return list.map((e) => {
      const showDate = e.data.date !== lastDate;
      lastDate = e.data.date;
      const multi = (e.data._total ?? 1) > 1 || !!e.data.endDate;
      const startLabel = e.data._ongoing ? t('allDayShort') : (e.data.time || t('allDayShort'));
      const endLabel = e.data.end && !multi ? e.data.end : '';
      const showForm = editing === e.id && !formShown.has(e.id);
      if (showForm) formShown.add(e.id);
      const original = items.find((x) => x.id === e.id) ?? e;
      return (
        <View key={`${e.id}-${e.data.date}`} style={{ gap: 6 }}>
          {showDate && (
            <Text style={[s.label, { textTransform: 'capitalize' }]}>
              {e.data.date === today ? t('today') : longDate(e.data.date, lang)}
            </Text>
          )}
          {e.data.birthday ? (
            <Card style={{ paddingVertical: 10 }}>
              <IconText icon="birthday" style={s.text}>{e.title}</IconText>
            </Card>
          ) : showForm ? (
            <EventForm initial={original} onCancel={() => setEditing(null)}
              onSave={async (title, data) => { await update(original, { title, data }); setEditing(null); }} />
          ) : (
            <Pressable onPress={() => { setAdding(false); setEditing(e.id); }}>
              <Card style={{ paddingVertical: 10 }}>
                <View style={s.row}>
                  <View style={{ width: 62 }}>
                    <Text style={[s.text, { color: c.primary, fontWeight: '600' }, startLabel === t('allDayShort') && { fontSize: 13 }]}>{startLabel}</Text>
                    {!!endLabel && <Text style={s.muted}>→ {endLabel}</Text>}
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={s.text}>{e.title}</Text>
                    {multi && (
                      <IconText icon="calendarRange" style={[s.muted, { color: c.primary, fontWeight: '600' }]}>
                        {shortDate(e.data._start ?? e.data.date, lang)}{e.data.time ? ` ${e.data.time}` : ''} → {shortDate(e.data.endDate, lang)}{e.data.end ? ` ${e.data.end}` : ''}
                        {` · ${e.data._total} ${t('daysWord')}`}
                        {e.data._ongoing ? ` · ${t('ongoing')} (${t('dayOf', { n: e.data._n, total: e.data._total })})` : ''}
                      </IconText>
                    )}
                    {!!e.data.location && (
                      <Pressable onPress={() => openPlace(e.data.location)} hitSlop={6}>
                        <IconText icon="location" style={s.link} numberOfLines={1}>{e.data.location}</IconText>
                      </Pressable>
                    )}
                  </View>
                  <DeleteX onPress={() => confirmDelete(() => remove(e.id), t('thisEvent'))} />
                </View>
              </Card>
            </Pressable>
          )}
        </View>
      );
    });
  };

  return (
    <View style={s.screen}>
      <Header title={t('calendar')} onBack={onBack} />
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        {adding ? (
          <EventForm onCancel={() => setAdding(false)}
            onSave={async (title, data) => { await add(title, data); setAdding(false); }} />
        ) : (
          <Button title={t('addEvent')} onPress={() => { setEditing(null); setAdding(true); }} />
        )}

        {upcoming.length === 0 && <Empty text={t('nothingPlanned')} />}
        {renderList(upcoming)}
        {items.length > 0 && <Text style={[s.muted, { textAlign: 'center' }]}>{t('eventEditHint')}</Text>}

        {past.length > 0 && (
          <Button title={showPast ? t('hidePast') : t('showPast', { n: past.length })}
            variant="secondary" onPress={() => setShowPast(!showPast)} />
        )}
        {showPast && renderList(past)}
      </ScrollView>
    </View>
  );
}
