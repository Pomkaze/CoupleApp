import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { parseDate, shortDate, toInputDate, todayIso } from '../dates';
import { confirmDelete, notify } from '../dialog';
import { useApp } from '../settings';
import { IconText } from '../icons';
import { Ctx, Item } from '../types';
import { Button, Card, Chips, DeleteX, Empty, Header, Input, Tag } from '../ui';
import { useItems } from '../useItems';
import { Check } from './ListScreen';

/** Formulaire d'une tâche : titre, date limite facultative, tags. */
function TodoForm({ initial, allTags, onSave, onCancel }: {
  initial?: Item;
  allTags: string[];
  onSave: (title: string, data: Record<string, any>) => Promise<void>;
  onCancel: () => void;
}) {
  const { s, t } = useApp();
  const [title, setTitle] = useState(initial?.title ?? '');
  const [due, setDue] = useState(toInputDate(initial?.data.due));
  const [tags, setTags] = useState<string[]>(initial?.data.tags ?? []);
  const [newTag, setNewTag] = useState('');

  const options = Array.from(new Set([...allTags, ...tags])).sort().map((x) => ({ value: x, label: `#${x}` }));
  const toggle = (tag: string) => setTags((cur) => (cur.includes(tag) ? cur.filter((x) => x !== tag) : [...cur, tag]));
  const addTag = () => {
    const tag = newTag.trim().replace(/^#/, '').toLowerCase();
    if (tag && !tags.includes(tag)) setTags([...tags, tag]);
    setNewTag('');
  };

  const save = async () => {
    if (!title.trim()) return notify(t('taskTitle'), t('newTask'));
    let iso: string | undefined;
    if (due.trim()) {
      const parsed = parseDate(due);
      if (!parsed) return notify(t('dateWord'), t('dateBad'));
      iso = parsed;
    }
    await onSave(title.trim(), { ...(initial?.data ?? {}), due: iso, tags });
  };

  return (
    <Card style={{ gap: 10 }}>
      <Input value={title} onChangeText={setTitle} placeholder={t('newTask')} autoFocus={!initial} />
      <Text style={s.label}>{t('dueDate')}</Text>
      <Input value={due} onChangeText={setDue} placeholder={t('dueDatePh')} keyboardType="numbers-and-punctuation" />
      <Text style={s.label}>{t('tags')}</Text>
      {options.length > 0 && <Chips options={options} selected={tags} onToggle={toggle} />}
      <View style={s.row}>
        <Input style={{ flex: 1 }} value={newTag} onChangeText={setNewTag} placeholder={t('newTagPh')}
          onSubmitEditing={addTag} autoCapitalize="none" />
        <Button title={t('addTag')} variant="secondary" onPress={addTag} />
      </View>
      <View style={[s.row, { marginTop: 6 }]}>
        <Button title={t('cancel')} variant="secondary" onPress={onCancel} style={{ flex: 1 }} />
        <Button title={t('save')} onPress={save} style={{ flex: 1 }} />
      </View>
    </Card>
  );
}

export default function Todo({ ctx, onBack }: { ctx: Ctx; onBack: () => void }) {
  const { c, s, t, lang } = useApp();
  const { items, loading, add, update, remove } = useItems(ctx, 'todo');
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>('__all');

  const allTags = useMemo(() => Array.from(new Set(items.flatMap((i) => i.data.tags ?? []))).sort() as string[], [items]);
  const today = todayIso();

  // Tri : à faire avant fait, puis par date limite (les plus proches d'abord), puis les plus récentes.
  const sorted = items
    .filter((i) => filter === '__all' || (i.data.tags ?? []).includes(filter))
    .sort((a, b) => {
      if (a.done !== b.done) return Number(a.done) - Number(b.done);
      const da = a.data.due ?? '9999', db = b.data.due ?? '9999';
      if (da !== db) return da.localeCompare(db);
      return b.created_at.localeCompare(a.created_at);
    });
  const doneItems = items.filter((i) => i.done);

  return (
    <View style={s.screen}>
      <Header title={t('todo')} onBack={onBack} />
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        {adding ? (
          <TodoForm allTags={allTags} onCancel={() => setAdding(false)}
            onSave={async (title, data) => { await add(title, data); setAdding(false); }} />
        ) : (
          <Button title={`+ ${t('newTask')}`} onPress={() => { setEditing(null); setAdding(true); }} />
        )}

        {allTags.length > 0 && (
          <Chips
            options={[{ value: '__all', label: t('all') }, ...allTags.map((x) => ({ value: x, label: `#${x}` }))]}
            selected={[filter]} onToggle={setFilter} />
        )}

        {!loading && sorted.length === 0 && <Empty text={t('todoEmpty')} />}
        {sorted.map((item) =>
          editing === item.id ? (
            <TodoForm key={item.id} initial={item} allTags={allTags} onCancel={() => setEditing(null)}
              onSave={async (title, data) => { await update(item, { title, data }); setEditing(null); }} />
          ) : (
            <Pressable key={item.id} onPress={() => { setAdding(false); setEditing(item.id); }}>
              <Card style={{ paddingVertical: 10 }}>
                <View style={s.row}>
                  <Check on={item.done} onPress={() => update(item, { done: !item.done })} />
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text style={[s.text, item.done && { textDecorationLine: 'line-through', color: c.muted }]}>{item.title}</Text>
                    {(item.data.due || item.data.tags?.length > 0) && (
                      <View style={[s.row, { flexWrap: 'wrap', gap: 6 }]}>
                        {item.data.due && (
                          <IconText icon="calendar" color={!item.done && item.data.due < today ? c.red : c.muted}
                            style={[s.muted, !item.done && item.data.due < today && { color: c.red, fontWeight: '600' }]}>
                            {item.data.due === today ? t('today') : t('dueOn', { date: shortDate(item.data.due, lang) })}
                            {!item.done && item.data.due < today ? ` · ${t('overdue')}` : ''}
                          </IconText>
                        )}
                        {(item.data.tags ?? []).map((tag: string) => <Tag key={tag} label={`#${tag}`} />)}
                      </View>
                    )}
                  </View>
                  <DeleteX onPress={() => confirmDelete(() => remove(item.id), t('thisTask'))} />
                </View>
              </Card>
            </Pressable>
          ),
        )}
        {sorted.length > 0 && <Text style={[s.muted, { textAlign: 'center' }]}>{t('tapToEdit')}</Text>}
        {doneItems.length > 1 && (
          <Button icon="check" title={t('clearChecked', { n: doneItems.length })} variant="secondary"
            onPress={() => confirmDelete(() => doneItems.forEach((i) => remove(i.id)), t('checkedItems'))} />
        )}
      </ScrollView>
    </View>
  );
}
