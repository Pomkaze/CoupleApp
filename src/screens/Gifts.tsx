import React, { useState } from 'react';
import { Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { confirmDelete, notify } from '../dialog';
import { colors } from '../theme';
import { Ctx } from '../types';
import { Button, Card, Chips, Empty, Header, Input, styles } from '../ui';
import { memberName, useItems } from '../useItems';

export default function Gifts({ ctx, onBack }: { ctx: Ctx; onBack: () => void }) {
  const { items, add, update, remove } = useItems(ctx, 'gift');
  const others = ctx.members.filter((m) => m.user_id !== ctx.me);
  const options = [
    ...ctx.members.map((m) => ({ value: m.user_id, label: m.user_id === ctx.me ? `${m.display_name} (moi)` : m.display_name })),
    { value: 'other', label: 'Quelqu’un d’autre' },
  ];

  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [forWho, setForWho] = useState<string>(others[0]?.user_id ?? 'other');
  const [otherName, setOtherName] = useState('');
  const [secret, setSecret] = useState(true);

  const save = async () => {
    if (!title.trim()) return notify('Idée', 'Écris l’idée de cadeau.');
    await add(title.trim(), {
      for: forWho,
      for_name: forWho === 'other' ? otherName.trim() || 'Quelqu’un' : undefined,
      note: note.trim(),
      secret: secret && forWho !== ctx.me && forWho !== 'other',
    });
    setTitle(''); setNote(''); setOtherName(''); setShowForm(false);
  };

  // 🤫 Une idée "surprise" n'est pas affichée à la personne à qui elle est destinée.
  const visible = items.filter((g) => !(g.data.secret && g.data.for === ctx.me));
  const hiddenCount = items.length - visible.length;
  const label = (g: (typeof items)[number]) => (g.data.for === 'other' ? g.data.for_name : memberName(ctx, g.data.for));

  return (
    <View style={styles.screen}>
      <Header title="Idées cadeaux" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {showForm ? (
          <Card style={{ gap: 10 }}>
            <Input value={title} onChangeText={setTitle} placeholder="Idée (ex : Parfum, livre…)" />
            <Input value={note} onChangeText={setNote} placeholder="Détail, lien, prix… (facultatif)" />
            <Text style={styles.label}>Pour qui ?</Text>
            <Chips options={options} selected={[forWho]} onToggle={setForWho} />
            {forWho === 'other' && <Input value={otherName} onChangeText={setOtherName} placeholder="Prénom (ex : Maman)" />}
            {forWho !== ctx.me && forWho !== 'other' && (
              <View style={[styles.row, { justifyContent: 'space-between' }]}>
                <Text style={[styles.text, { flex: 1 }]}>🤫 Surprise (cachée à cette personne)</Text>
                <Switch value={secret} onValueChange={setSecret} trackColor={{ true: colors.primary }} />
              </View>
            )}
            <View style={styles.row}>
              <Button title="Annuler" variant="secondary" onPress={() => setShowForm(false)} style={{ flex: 1 }} />
              <Button title="Enregistrer" onPress={save} style={{ flex: 1 }} />
            </View>
          </Card>
        ) : (
          <Button title="+ Ajouter une idée" onPress={() => setShowForm(true)} />
        )}

        {visible.length === 0 && <Empty text="Aucune idée de cadeau pour l’instant." />}
        {visible.map((g) => (
          <Card key={g.id} style={{ paddingVertical: 10 }}>
            <View style={styles.row}>
              <Pressable onPress={() => update(g, { done: !g.done })} hitSlop={10}>
                <Text style={{ fontSize: 22 }}>{g.done ? '✅' : '🎁'}</Text>
              </Pressable>
              <View style={{ flex: 1 }}>
                <Text style={[styles.text, g.done && { textDecorationLine: 'line-through', color: colors.muted }]}>{g.title}</Text>
                <Text style={styles.muted}>Pour {label(g)}{g.data.secret ? ' · 🤫 surprise' : ''}{g.data.note ? ` · ${g.data.note}` : ''}</Text>
              </View>
              <Pressable onPress={() => confirmDelete(() => remove(g.id), 'cette idée')} hitSlop={10}>
                <Text style={{ fontSize: 18, color: colors.muted }}>✕</Text>
              </Pressable>
            </View>
          </Card>
        ))}
        {hiddenCount > 0 && <Text style={[styles.muted, { textAlign: 'center' }]}>🤫 {hiddenCount} surprise(s) pour toi, cachée(s) !</Text>}
        {visible.length > 0 && <Text style={[styles.muted, { textAlign: 'center' }]}>Touche 🎁 quand le cadeau est offert.</Text>}
      </ScrollView>
    </View>
  );
}
