import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { confirmDelete, notify } from '../dialog';
import { Ctx, Item } from '../types';
import { money } from '../i18n';
import { useApp } from '../settings';
import { Button, Card, Chips, Empty, Header, Input } from '../ui';
import { memberName, useItems } from '../useItems';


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
  const { c: colors, s: styles, t, lang } = useApp();
  const euros = (n: number) => money(n, lang);
  const name = (u?: string) => memberName(ctx, u, t('formerMember'));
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
    if (!title.trim()) return notify(t('titleWord'), t('titleMissingExpense'));
    if (!value || value <= 0) return notify(t('amountWord'), t('amountBad'));
    if (!split.length) return notify(t('forWhomWord'), t('forWhomMissing'));
    await add(title.trim(), { amount: Math.round(value * 100) / 100, paid_by: paidBy, split, date: new Date().toISOString() });
    setShowForm(false);
  };

  const settleUp = (tr: { from: string; to: string; amount: number }) =>
    add(t('refund'), { amount: Math.round(tr.amount * 100) / 100, paid_by: tr.from, split: [tr.to], date: new Date().toISOString(), refund: true });

  return (
    <View style={styles.screen}>
      <Header title={t('expenses')} onBack={onBack} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Card style={{ gap: 8 }}>
          <Text style={styles.bold}>{t('balance')}</Text>
          {transfers.length === 0 ? (
            <Text style={styles.muted}>{t('allSettled')}</Text>
          ) : transfers.map((tr, k) => (
            <View key={k} style={[styles.row, { justifyContent: 'space-between' }]}>
              <Text style={[styles.text, { flex: 1 }]}>
                {t('owes', { from: name(tr.from), to: name(tr.to), amount: euros(tr.amount) })}
              </Text>
              <Pressable onPress={() => settleUp(tr)}>
                <Text style={{ color: colors.primary, fontWeight: '600' }}>{t('reimburse')}</Text>
              </Pressable>
            </View>
          ))}
          <Text style={styles.muted}>{t('totalExpenses', { amount: euros(total) })}</Text>
        </Card>

        {showForm ? (
          <Card style={{ gap: 10 }}>
            <Input value={title} onChangeText={setTitle} placeholder={t('whatPh')} />
            <Input value={amount} onChangeText={setAmount} placeholder={t('amountPh')} keyboardType="decimal-pad" />
            <Text style={styles.label}>{t('paidBy')}</Text>
            <Chips options={options} selected={[paidBy]} onToggle={setPaidBy} />
            <Text style={styles.label}>{t('forWhomSplit')}</Text>
            <Chips options={options} selected={split}
              onToggle={(u) => setSplit((s) => (s.includes(u) ? s.filter((x) => x !== u) : [...s, u]))} />
            <View style={[styles.row, { marginTop: 6 }]}>
              <Button title={t('cancel')} variant="secondary" onPress={() => setShowForm(false)} style={{ flex: 1 }} />
              <Button title={t('save')} onPress={save} style={{ flex: 1 }} />
            </View>
          </Card>
        ) : (
          <Button title={t('addExpense')} onPress={openForm} />
        )}

        {items.length === 0 && <Empty text={t('noExpenses')} />}
        {items.map((e) => (
          <Pressable key={e.id} onLongPress={() => confirmDelete(() => remove(e.id), t('thisExpense'))}>
            <Card style={{ paddingVertical: 10 }}>
              <View style={[styles.row, { justifyContent: 'space-between' }]}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.text}>{e.data.refund ? '↩️ ' : ''}{e.title}</Text>
                  <Text style={styles.muted}>
                    {t('paidByFor', { payer: name(e.data.paid_by), who: (e.data.split ?? []).map((u: string) => name(u)).join(', ') })}
                  </Text>
                </View>
                <Text style={[styles.text, { fontWeight: '700' }]}>{euros(Number(e.data.amount) || 0)}</Text>
              </View>
            </Card>
          </Pressable>
        ))}
        {items.length > 0 && <Text style={[styles.muted, { textAlign: 'center' }]}>{t('longPressDelete')}</Text>}
      </ScrollView>
    </View>
  );
}
