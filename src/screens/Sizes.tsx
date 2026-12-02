import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { confirmDelete, notify } from '../dialog';
import { TKey, translate } from '../i18n';
import { useApp } from '../settings';
import { Ctx } from '../types';
import { Button, Card, Chips, DeleteX, Header, Input } from '../ui';
import { useItems } from '../useItems';

// Les catégories sont enregistrées sous forme de clé (ex : "cat_top") pour s'afficher dans la bonne langue.
const CATEGORIES: TKey[] = ['cat_top', 'cat_bottom', 'cat_jeans', 'cat_dress', 'cat_shoes', 'cat_bra', 'cat_underwear', 'cat_ring', 'cat_other'];

export default function Sizes({ ctx, onBack }: { ctx: Ctx; onBack: () => void }) {
  const { c, s, t } = useApp();
  const { items, add, update, remove } = useItems(ctx, 'size');
  const [editing, setEditing] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [adding, setAdding] = useState<string | null>(null); // membre pour qui on ajoute
  const [category, setCategory] = useState<TKey>(CATEGORIES[0]);
  const [custom, setCustom] = useState('');
  const [value, setValue] = useState('');

  const label = (title: string) => {
    if ((CATEGORIES as string[]).includes(title)) return t(title as TKey);
    const legacy = CATEGORIES.find((k) => translate('fr', k) === title); // anciennes tailles enregistrées en français
    return legacy ? t(legacy) : title;
  };

  const save = async () => {
    const cat = category === 'cat_other' ? custom.trim() : category;
    if (!cat) return notify(t('categoryWord'), t('categoryMissing'));
    if (!value.trim()) return notify(t('sizeWord'), t('sizeMissing'));
    await add(cat, { member: adding, value: value.trim() });
    setValue(''); setCustom(''); setAdding(null);
  };

  return (
    <View style={s.screen}>
      <Header title={t('sizes')} onBack={onBack} />
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        {ctx.members.map((m) => {
          const mine = items
            .filter((x) => x.data.member === m.user_id)
            .sort((a, b) => label(a.title).localeCompare(label(b.title)));
          return (
            <Card key={m.user_id} style={{ gap: 8 }}>
              <Text style={[s.bold, { fontSize: 18 }]}>{m.display_name}</Text>
              {mine.length === 0 && <Text style={s.muted}>{t('noSizes')}</Text>}
              {mine.map((x) =>
                editing === x.id ? (
                  <View key={x.id} style={s.row}>
                    <Text style={[s.text, { flex: 1 }]}>{label(x.title)}</Text>
                    <Input style={{ width: 90 }} value={editValue} onChangeText={setEditValue} autoFocus
                      onSubmitEditing={() => { if (editValue.trim()) update(x, { data: { ...x.data, value: editValue.trim() } }); setEditing(null); }} />
                    <Button icon="check" title="" onPress={() => { if (editValue.trim()) update(x, { data: { ...x.data, value: editValue.trim() } }); setEditing(null); }} />
                  </View>
                ) : (
                  <Pressable key={x.id} onPress={() => { setEditing(x.id); setEditValue(x.data.value); }}
                    style={[s.row, { justifyContent: 'space-between', paddingVertical: 2 }]}>
                    <Text style={[s.text, { flex: 1 }]}>{label(x.title)}</Text>
                    <Text style={[s.bold, { color: c.primary, marginRight: 8 }]}>{x.data.value}</Text>
                    <DeleteX onPress={() => confirmDelete(() => remove(x.id), t('thisSize'))} />
                  </Pressable>
                ),
              )}
              {adding === m.user_id ? (
                <View style={{ gap: 8, marginTop: 6 }}>
                  <Chips options={CATEGORIES.map((k) => ({ value: k, label: t(k) }))} selected={[category]} onToggle={setCategory} />
                  {category === 'cat_other' && <Input value={custom} onChangeText={setCustom} placeholder={t('categoryPh')} />}
                  <Input value={value} onChangeText={setValue} placeholder={t('sizePh')} />
                  <View style={s.row}>
                    <Button title={t('cancel')} variant="secondary" onPress={() => setAdding(null)} style={{ flex: 1 }} />
                    <Button title={t('save')} onPress={save} style={{ flex: 1 }} />
                  </View>
                </View>
              ) : (
                <Button title={t('addSize')} variant="secondary" onPress={() => setAdding(m.user_id)} />
              )}
            </Card>
          );
        })}
      </ScrollView>
    </View>
  );
}
