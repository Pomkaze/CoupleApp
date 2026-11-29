import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { confirmDelete, notify } from '../dialog';
import { colors } from '../theme';
import { Ctx } from '../types';
import { Button, Card, Chips, Header, Input, styles } from '../ui';
import { useItems } from '../useItems';

const CATEGORIES = ['Haut', 'Bas / pantalon', 'Jean', 'Robe', 'Chaussures', 'Soutien-gorge', 'Sous-vêtements', 'Bague', 'Autre'];

export default function Sizes({ ctx, onBack }: { ctx: Ctx; onBack: () => void }) {
  const { items, add, remove } = useItems(ctx, 'size');
  const [adding, setAdding] = useState<string | null>(null); // membre pour qui on ajoute
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [custom, setCustom] = useState('');
  const [value, setValue] = useState('');

  const save = async () => {
    const cat = category === 'Autre' ? custom.trim() : category;
    if (!cat) return notify('Catégorie', 'Écris la catégorie (ex : Gants).');
    if (!value.trim()) return notify('Taille', 'Écris la taille (ex : M, 38, 90B…).');
    await add(cat, { member: adding, value: value.trim() });
    setValue(''); setCustom(''); setAdding(null);
  };

  return (
    <View style={styles.screen}>
      <Header title="Tailles" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {ctx.members.map((m) => {
          const mine = items
            .filter((s) => s.data.member === m.user_id)
            .sort((a, b) => a.title.localeCompare(b.title));
          return (
            <Card key={m.user_id} style={{ gap: 8 }}>
              <Text style={[styles.text, { fontWeight: '700', fontSize: 18 }]}>{m.display_name}</Text>
              {mine.length === 0 && <Text style={styles.muted}>Aucune taille enregistrée.</Text>}
              {mine.map((s) => (
                <View key={s.id} style={[styles.row, { justifyContent: 'space-between' }]}>
                  <Text style={[styles.text, { flex: 1 }]}>{s.title}</Text>
                  <Text style={[styles.text, { fontWeight: '700', color: colors.primary }]}>{s.data.value}</Text>
                  <Pressable onPress={() => confirmDelete(() => remove(s.id), 'cette taille')} hitSlop={10}>
                    <Text style={{ fontSize: 16, color: colors.muted, marginLeft: 8 }}>✕</Text>
                  </Pressable>
                </View>
              ))}
              {adding === m.user_id ? (
                <View style={{ gap: 8, marginTop: 6 }}>
                  <Chips options={CATEGORIES.map((c) => ({ value: c, label: c }))} selected={[category]} onToggle={setCategory} />
                  {category === 'Autre' && <Input value={custom} onChangeText={setCustom} placeholder="Catégorie (ex : Gants)" />}
                  <Input value={value} onChangeText={setValue} placeholder="Taille (ex : M, 38, 90B…)" />
                  <View style={styles.row}>
                    <Button title="Annuler" variant="secondary" onPress={() => setAdding(null)} style={{ flex: 1 }} />
                    <Button title="Enregistrer" onPress={save} style={{ flex: 1 }} />
                  </View>
                </View>
              ) : (
                <Button title="+ Ajouter une taille" variant="secondary" onPress={() => setAdding(m.user_id)} />
              )}
            </Card>
          );
        })}
      </ScrollView>
    </View>
  );
}
