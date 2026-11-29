import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { confirmDelete, notify } from '../dialog';
import { colors } from '../theme';
import { Ctx } from '../types';
import { Button, Card, Empty, Header, Input, styles } from '../ui';
import { useItems } from '../useItems';

const DAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

/** "25/12/2026" -> "2026-12-25" (ou null si la date n'existe pas) */
function parseFrDate(text: string): string | null {
  const m = text.trim().match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})$/);
  if (!m) return null;
  const d = +m[1], mo = +m[2], y = m[3].length === 2 ? 2000 + +m[3] : +m[3];
  const date = new Date(y, mo - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== mo - 1 || date.getDate() !== d) return null;
  return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function prettyDate(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return `${DAYS[date.getDay()]} ${d} ${MONTHS[m - 1]} ${y}`;
}

function todayIso() {
  const t = new Date();
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
}

export default function Calendar({ ctx, onBack }: { ctx: Ctx; onBack: () => void }) {
  const { items, add, remove } = useItems(ctx, 'event');
  const [showForm, setShowForm] = useState(false);
  const [showPast, setShowPast] = useState(false);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');

  const save = async () => {
    const iso = parseFrDate(date);
    if (!title.trim()) return notify('Titre', 'Écris le nom de l’événement.');
    if (!iso) return notify('Date', 'Écris la date comme ceci : 25/12/2026');
    if (time && !/^\d{1,2}[:h]\d{2}$/.test(time.trim())) return notify('Heure', 'Écris l’heure comme ceci : 19:30');
    await add(title.trim(), { date: iso, time: time.trim().replace('h', ':') });
    setTitle(''); setDate(''); setTime(''); setShowForm(false);
  };

  const today = todayIso();
  const sorted = [...items].sort((a, b) =>
    `${a.data.date} ${a.data.time ?? ''}`.localeCompare(`${b.data.date} ${b.data.time ?? ''}`));
  const upcoming = sorted.filter((e) => e.data.date >= today);
  const past = sorted.filter((e) => e.data.date < today).reverse();

  const renderList = (list: typeof items) => {
    let lastDate = '';
    return list.map((e) => {
      const showDate = e.data.date !== lastDate;
      lastDate = e.data.date;
      return (
        <View key={e.id} style={{ gap: 6 }}>
          {showDate && (
            <Text style={[styles.label, { textTransform: 'capitalize' }]}>
              {e.data.date === today ? 'Aujourd’hui' : prettyDate(e.data.date)}
            </Text>
          )}
          <Card style={{ paddingVertical: 10 }}>
            <View style={styles.row}>
              <Text style={[styles.text, { color: colors.primary, width: 52 }]}>{e.data.time || '—'}</Text>
              <Text style={[styles.text, { flex: 1 }]}>{e.title}</Text>
              <Pressable onPress={() => confirmDelete(() => remove(e.id), 'cet événement')} hitSlop={10}>
                <Text style={{ fontSize: 18, color: colors.muted }}>✕</Text>
              </Pressable>
            </View>
          </Card>
        </View>
      );
    });
  };

  return (
    <View style={styles.screen}>
      <Header title="Calendrier" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {showForm ? (
          <Card style={{ gap: 10 }}>
            <Input value={title} onChangeText={setTitle} placeholder="Quoi ? (ex : Dîner chez mes parents)" />
            <Input value={date} onChangeText={setDate} placeholder="Date (ex : 25/12/2026)" keyboardType="numbers-and-punctuation" />
            <Input value={time} onChangeText={setTime} placeholder="Heure (facultatif, ex : 19:30)" keyboardType="numbers-and-punctuation" />
            <View style={styles.row}>
              <Button title="Annuler" variant="secondary" onPress={() => setShowForm(false)} style={{ flex: 1 }} />
              <Button title="Enregistrer" onPress={save} style={{ flex: 1 }} />
            </View>
          </Card>
        ) : (
          <Button title="+ Ajouter un événement" onPress={() => setShowForm(true)} />
        )}

        {upcoming.length === 0 && <Empty text="Rien de prévu pour l’instant." />}
        {renderList(upcoming)}

        {past.length > 0 && (
          <Button title={showPast ? 'Masquer les événements passés' : `Voir les événements passés (${past.length})`}
            variant="secondary" onPress={() => setShowPast(!showPast)} />
        )}
        {showPast && renderList(past)}
      </ScrollView>
    </View>
  );
}
