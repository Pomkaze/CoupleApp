import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { confirmDelete, notify } from '../dialog';
import { Ctx, Item } from '../types';
import { money } from '../i18n';
import { useApp } from '../settings';
import { IconText } from '../icons';
import { Button, Card, Chips, DeleteX, Empty, Header, Input } from '../ui';
import { memberName, useItems } from '../useItems';


/** Calcule combien chacun a payé en trop (+) ou en moins (-). */
export function computeBalances(expenses: Item[]) {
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
export function settle(bal: Record<string, number>) {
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

/** Formulaire d'une dépense (ajout ou modification). */
function ExpenseForm({ ctx, initial, onSave, onCancel }: {
  ctx: Ctx;
  initial?: Item;
  onSave: (title: string, data: Record<string, any>) => Promise<void>;
  onCancel: () => void;
}) {
  const { s, t, lang } = useApp();
  const d = initial?.data ?? {};
  const options = ctx.members.map((m) => ({ value: m.user_id, label: m.display_name }));
  const [title, setTitle] = useState(initial?.title ?? '');
  const [amount, setAmount] = useState(d.amount != null ? Number(d.amount).toFixed(2).replace('.', lang === 'en' ? '.' : ',') : '');
  const [paidBy, setPaidBy] = useState<string>(d.paid_by ?? ctx.me);
  const [split, setSplit] = useState<string[]>(d.split ?? ctx.members.map((m) => m.user_id));

  const save = async () => {
    const value = parseFloat(amount.replace(',', '.'));
    if (!title.trim()) return notify(t('titleWord'), t('titleMissingExpense'));
    if (!value || value <= 0) return notify(t('amountWord'), t('amountBad'));
    if (!split.length) return notify(t('forWhomWord'), t('forWhomMissing'));
    await onSave(title.trim(), {
      ...d,
      amount: Math.round(value * 100) / 100,
      paid_by: paidBy,
      split,
      date: d.date ?? new Date().toISOString(),
    });
  };

  return (
    <Card style={{ gap: 10 }}>
      <Input value={title} onChangeText={setTitle} placeholder={t('whatPh')} />
      <Input value={amount} onChangeText={setAmount} placeholder={t('amountPh')} keyboardType="decimal-pad" />
      <Text style={s.label}>{t('paidBy')}</Text>
      <Chips options={options} selected={[paidBy]} onToggle={setPaidBy} />
      <Text style={s.label}>{t('forWhomSplit')}</Text>
      <Chips options={options} selected={split}
        onToggle={(u) => setSplit((cur) => (cur.includes(u) ? cur.filter((x) => x !== u) : [...cur, u]))} />
      <View style={[s.row, { marginTop: 6 }]}>
        <Button title={t('cancel')} variant="secondary" onPress={onCancel} style={{ flex: 1 }} />
        <Button title={t('save')} onPress={save} style={{ flex: 1 }} />
      </View>
    </Card>
  );
}

export default function Expenses({ ctx, onBack }: { ctx: Ctx; onBack?: () => void }) {
  const { c: colors, s: styles, t, lang } = useApp();
  const euros = (n: number) => money(n, lang);
  const name = (u?: string) => memberName(ctx, u, t('formerMember'));
  const { items, add, update, remove } = useItems(ctx, 'expense');
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);

  const balances = useMemo(() => computeBalances(items), [items]);
  const transfers = useMemo(() => settle(balances), [balances]);
  const total = items.filter((e) => !e.data.refund).reduce((sum, e) => sum + (Number(e.data.amount) || 0), 0);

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

        {adding ? (
          <ExpenseForm ctx={ctx} onCancel={() => setAdding(false)}
            onSave={async (title, data) => { await add(title, data); setAdding(false); }} />
        ) : (
          <Button title={t('addExpense')} onPress={() => { setEditing(null); setAdding(true); }} />
        )}

        {items.length === 0 && <Empty text={t('noExpenses')} />}
        {items.map((e) =>
          editing === e.id ? (
            <ExpenseForm key={e.id} ctx={ctx} initial={e} onCancel={() => setEditing(null)}
              onSave={async (title, data) => { await update(e, { title, data }); setEditing(null); }} />
          ) : (
            <Pressable key={e.id} onPress={() => { setAdding(false); setEditing(e.id); }}
              onLongPress={() => confirmDelete(() => remove(e.id), t('thisExpense'))}>
              <Card style={{ paddingVertical: 10 }}>
                <View style={styles.row}>
                  <View style={{ flex: 1 }}>
                    {e.data.refund ? <IconText icon="refund" style={styles.text}>{e.title}</IconText> : <Text style={styles.text}>{e.title}</Text>}
                    <Text style={styles.muted}>
                      {t('paidByFor', { payer: name(e.data.paid_by), who: (e.data.split ?? []).map((u: string) => name(u)).join(', ') })}
                    </Text>
                  </View>
                  <Text style={styles.bold}>{euros(Number(e.data.amount) || 0)}</Text>
                  <DeleteX onPress={() => confirmDelete(() => remove(e.id), t('thisExpense'))} />
                </View>
              </Card>
            </Pressable>
          ),
        )}
        {items.length > 0 && <Text style={[styles.muted, { textAlign: 'center' }]}>{t('expenseHint')}</Text>}
      </ScrollView>
    </View>
  );
}
