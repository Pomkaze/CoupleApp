import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { confirmDelete, notify } from '../dialog';
import { colors } from '../theme';
import { Ctx, Item } from '../types';
import { Button, Card, Chips, Empty, Header, Input, styles } from '../ui';
import { memberName, useItems } from '../useItems';

const euros = (n: number) => `${n.toFixed(2).replace('.', ',')} €`;

/** Calcule combien chacun a payé en trop (+) ou en moins (-). */
function computeBalances(expenses: Item[]) {
  const bal: Record<string, number> = {};
  for (const e of expenses) {
    const amount = Number(e.data.amount) || 0;
    const split: string[] = e.data.split ?? [];
    if (!split.length) continue;
    bal[e.data.paid_by] = (bal[e.data.paid_by] ?? 0) + amount;
    for (const u of split) bal[u] = (bal[u] ?? 0) - amount / split.length;
  }
  return bal;
}

/** Trouve une liste simple de remboursements "X doit Y €  à Z". */
function settle(bal: Record<string, number>) {
  const debtors = Object.entries(bal).filter(([, v]) => v < -0.005).map(([u, v]) => ({ u, v: -v }));
  const creditors = Object.entries(bal).filter(([, v]) => v > 0.005).map(([u, v]) => ({ u, v }));
  debtors.sort((a, b) => b.v - a.v);
  creditors.sort((a, b) => b.v - a.v);
  const out: { from: string; to: string; amount: number }[] = [];
  let i = 0, j = 0;
  while (i < debtors.length && j < creditors.length) {
    const x = Math.min(debtors[i].v, creditors[j].v);
    out.push({ from: debtors[i].u, to: creditors[j].u, amount: x });
    debtors[i].v -= x;
    creditors[j].v -= x;
    if (debtors[i].v < 0.005) i++;
    if (creditors[j].v < 0.005) j++;
  }
  return out;
}

export default function Expenses({ ctx, onBack }: { ctx: Ctx; onBack: () => void }) {
  const { items, add, remove } = useItems(ctx, 'expense');
  const everyone = ctx.members.map((m) => m.user_id);
  const options = ctx.members.map((m) => ({ value: m.user_id, label: m.display_name }));

  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [paidBy, setPaidBy] = useState(ctx.me);
  const [split, setSplit] = useState<string[]>(everyone);

  const balances = useMemo(() => computeBalances(items), [items]);
  const transfers = useMemo(() => settle(balances), [balances]);
  const total = items.reduce((s, e) => s + (Number(e.data.amount) || 0), 0);

  const openForm = () => {
    setTitle(''); setAmount(''); setPaidBy(ctx.me); setSplit(everyone); setShowForm(true);
  };

  const save = async () => {
    const value = parseFloat(amount.replace(',', '.'));
    if (!title.trim()) return notify('Titre', 'Écris à quoi correspond la dépense.');
    if (!value || value <= 0) return notify('Montant', 'Écris un montant valide, ex : 12,50');
    if (!split.length) return notify('Pour qui ?', 'Choisis au moins une personne.');
    await add(title.trim(), { amount: Math.round(value * 100) / 100, paid_by: paidBy, split, date: new Date().toISOString() });
    setShowForm(false);
  };

  const settleUp = (t: { from: string; to: string; amount: number }) =>
    add('Remboursement', { amount: Math.round(t.amount * 100) / 100, paid_by: t.from, split: [t.to], date: new Date().toISOString(), refund: true });

  return (
    <View style={styles.screen}>
      <Header title="Dépenses" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Card style={{ gap: 8 }}>
          <Text style={[styles.text, { fontWeight: '700' }]}>Équilibre</Text>
          {transfers.length === 0 ? (
            <Text style={styles.muted}>Tout le monde est à jour 🎉</Text>
          ) : transfers.map((t, k) => (
            <View key={k} style={[styles.row, { justifyContent: 'space-between' }]}>
              <Text style={[styles.text, { flex: 1 }]}>
                <Text style={{ fontWeight: '700' }}>{memberName(ctx, t.from)}</Text> doit {euros(t.amount)} à{' '}
                <Text style={{ fontWeight: '700' }}>{memberName(ctx, t.to)}</Text>
              </Text>
              <Pressable onPress={() => settleUp(t)}>
                <Text style={{ color: colors.primary, fontWeight: '600' }}>Rembourser</Text>
              </Pressable>
            </View>
          ))}
          <Text style={styles.muted}>Total des dépenses : {euros(total)}</Text>
        </Card>

        {showForm ? (
          <Card style={{ gap: 10 }}>
            <Input value={title} onChangeText={setTitle} placeholder="Quoi ? (ex : Restaurant)" />
            <Input value={amount} onChangeText={setAmount} placeholder="Montant (ex : 42,50)" keyboardType="decimal-pad" />
            <Text style={styles.label}>Payé par</Text>
            <Chips options={options} selected={[paidBy]} onToggle={setPaidBy} />
            <Text style={styles.label}>Pour qui (partagé à parts égales)</Text>
            <Chips options={options} selected={split}
              onToggle={(u) => setSplit((s) => (s.includes(u) ? s.filter((x) => x !== u) : [...s, u]))} />
            <View style={[styles.row, { marginTop: 6 }]}>
              <Button title="Annuler" variant="secondary" onPress={() => setShowForm(false)} style={{ flex: 1 }} />
              <Button title="Enregistrer" onPress={save} style={{ flex: 1 }} />
            </View>
          </Card>
        ) : (
          <Button title="+ Ajouter une dépense" onPress={openForm} />
        )}

        {items.length === 0 && <Empty text="Aucune dépense pour l’instant." />}
        {items.map((e) => (
          <Pressable key={e.id} onLongPress={() => confirmDelete(() => remove(e.id), 'cette dépense')}>
            <Card style={{ paddingVertical: 10 }}>
              <View style={[styles.row, { justifyContent: 'space-between' }]}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.text}>{e.data.refund ? '↩️ ' : ''}{e.title}</Text>
                  <Text style={styles.muted}>
                    Payé par {memberName(ctx, e.data.paid_by)} · pour {(e.data.split ?? []).map((u: string) => memberName(ctx, u)).join(', ')}
                  </Text>
                </View>
                <Text style={[styles.text, { fontWeight: '700' }]}>{euros(Number(e.data.amount) || 0)}</Text>
              </View>
            </Card>
          </Pressable>
        ))}
        {items.length > 0 && <Text style={[styles.muted, { textAlign: 'center' }]}>Appui long sur une dépense pour la supprimer.</Text>}
      </ScrollView>
    </View>
  );
}
