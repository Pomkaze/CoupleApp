import React, { useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { confirmDelete } from '../dialog';
import { useApp } from '../settings';
import { Icon } from '../icons';
import { Ctx, ItemKind } from '../types';
import { Button, Card, DeleteX, Empty, Header, Input } from '../ui';
import { useItems } from '../useItems';

/** Case à cocher ronde, utilisée dans les listes. */
export function Check({ on, onPress }: { on: boolean; onPress: () => void }) {
  const { c } = useApp();
  return (
    <Pressable onPress={onPress} hitSlop={10}
      style={{
        width: 26, height: 26, borderRadius: 8, borderWidth: 2, borderColor: c.primary,
        backgroundColor: on ? c.primary : c.card, alignItems: 'center', justifyContent: 'center',
      }}>
      {on && <Icon name="check" size={18} color={c.card} />}
    </Pressable>
  );
}

/** Écran de liste simple, utilisé pour les courses et les idées de date. */
export default function ListScreen({ ctx, kind, title, placeholder, emptyText, onBack }: {
  ctx: Ctx;
  kind: ItemKind;
  title: string;
  placeholder: string;
  emptyText: string;
  onBack: () => void;
}) {
  const { c, s, t } = useApp();
  const { items, loading, add, update, remove } = useItems(ctx, kind);
  const [text, setText] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [editText, setEditText] = useState('');

  const submit = () => {
    if (!text.trim()) return;
    add(text.trim());
    setText('');
  };

  const sorted = [...items].sort((a, b) => Number(a.done) - Number(b.done));
  const doneItems = items.filter((i) => i.done);

  return (
    <View style={s.screen}>
      <Header title={title} onBack={onBack} />
      <View style={[s.row, { padding: 16, paddingBottom: 0 }]}>
        <Input style={{ flex: 1 }} value={text} onChangeText={setText} placeholder={placeholder}
          onSubmitEditing={submit} returnKeyType="done" />
        <Button title="+" onPress={submit} />
      </View>
      <FlatList
        data={sorted}
        keyExtractor={(i) => i.id}
        contentContainerStyle={s.content}
        ListEmptyComponent={loading ? undefined : <Empty text={emptyText} />}
        renderItem={({ item }) =>
          editing === item.id ? (
            <Card style={{ gap: 10 }}>
              <Input value={editText} onChangeText={setEditText} autoFocus multiline />
              <View style={s.row}>
                <Button title={t('cancel')} variant="secondary" onPress={() => setEditing(null)} style={{ flex: 1 }} />
                <Button title={t('save')} style={{ flex: 1 }}
                  onPress={() => { if (editText.trim()) update(item, { title: editText.trim() }); setEditing(null); }} />
              </View>
            </Card>
          ) : (
            <Pressable onPress={() => { setEditing(item.id); setEditText(item.title); }}>
              <Card style={{ paddingVertical: 10 }}>
                <View style={s.row}>
                  <Check on={item.done} onPress={() => update(item, { done: !item.done })} />
                  <Text style={[s.text, { flex: 1 }, item.done && { textDecorationLine: 'line-through', color: c.muted }]}>
                    {item.title}
                  </Text>
                  <DeleteX onPress={() => confirmDelete(() => remove(item.id))} />
                </View>
              </Card>
            </Pressable>
          )}
        ListFooterComponent={
          <View style={{ gap: 12 }}>
            {items.length > 0 && <Text style={[s.muted, { textAlign: 'center' }]}>{t('itemHint')}</Text>}
            {doneItems.length > 1 && (
              <Button icon="check" title={t('clearChecked', { n: doneItems.length })} variant="secondary"
                onPress={() => confirmDelete(() => doneItems.forEach((i) => remove(i.id)), t('checkedItems'))} />
            )}
          </View>
        }
      />
    </View>
  );
}
