import React, { useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { colors } from '../theme';
import { confirmDelete } from '../dialog';
import { Ctx, ItemKind } from '../types';
import { Button, Card, Empty, Header, Input, styles } from '../ui';
import { useItems } from '../useItems';

/** Écran de liste simple, utilisé pour la to-do, les courses et les idées de date. */
export default function ListScreen({ ctx, kind, title, placeholder, emptyText, onBack }: {
  ctx: Ctx;
  kind: ItemKind;
  title: string;
  placeholder: string;
  emptyText: string;
  onBack: () => void;
}) {
  const { items, loading, add, update, remove } = useItems(ctx, kind);
  const [text, setText] = useState('');

  const submit = () => {
    if (!text.trim()) return;
    add(text.trim());
    setText('');
  };

  const sorted = [...items].sort((a, b) => Number(a.done) - Number(b.done));
  const doneItems = items.filter((i) => i.done);

  return (
    <View style={styles.screen}>
      <Header title={title} onBack={onBack} />
      <View style={[styles.row, { padding: 16, paddingBottom: 0 }]}>
        <Input style={{ flex: 1 }} value={text} onChangeText={setText} placeholder={placeholder}
          onSubmitEditing={submit} returnKeyType="done" />
        <Button title="+" onPress={submit} />
      </View>
      <FlatList
        data={sorted}
        keyExtractor={(i) => i.id}
        contentContainerStyle={styles.content}
        ListEmptyComponent={loading ? undefined : <Empty text={emptyText} />}
        renderItem={({ item }) => (
          <Card style={{ paddingVertical: 10 }}>
            <View style={styles.row}>
              <Pressable onPress={() => update(item, { done: !item.done })} hitSlop={10}
                style={{
                  width: 26, height: 26, borderRadius: 8, borderWidth: 2, borderColor: colors.primary,
                  backgroundColor: item.done ? colors.primary : '#fff', alignItems: 'center', justifyContent: 'center',
                }}>
                {item.done && <Text style={{ color: '#fff', fontWeight: '700' }}>✓</Text>}
              </Pressable>
              <Text style={[styles.text, { flex: 1 }, item.done && { textDecorationLine: 'line-through', color: colors.muted }]}>
                {item.title}
              </Text>
              <Pressable onPress={() => confirmDelete(() => remove(item.id))} hitSlop={10}>
                <Text style={{ fontSize: 18, color: colors.muted }}>✕</Text>
              </Pressable>
            </View>
          </Card>
        )}
        ListFooterComponent={doneItems.length > 1 ? (
          <Button title={`Effacer les ${doneItems.length} éléments cochés`} variant="secondary"
            onPress={() => confirmDelete(() => doneItems.forEach((i) => remove(i.id)), 'les éléments cochés')} />
        ) : undefined}
      />
    </View>
  );
}
