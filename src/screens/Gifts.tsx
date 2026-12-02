import React, { useState } from 'react';
import { Linking, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { confirmDelete, notify } from '../dialog';
import { money } from '../i18n';
import { useApp } from '../settings';
import { Icon, IconText } from '../icons';
import { Ctx, Item } from '../types';
import { Button, Card, Chips, DeleteX, Empty, Header, Input, PasteButton } from '../ui';
import { memberName, useItems } from '../useItems';

/** Ajoute "https://" si on a juste écrit "amazon.fr/…" */
function fixUrl(url: string) {
  const u = url.trim();
  if (!u) return '';
  return /^https?:\/\//i.test(u) ? u : `https://${u}`;
}

/** Formulaire d'une idée cadeau (ajout ou modification). */
function GiftForm({ ctx, initial, onSave, onCancel }: {
  ctx: Ctx;
  initial?: Item;
  onSave: (title: string, data: Record<string, any>) => Promise<void>;
  onCancel: () => void;
}) {
  const { c, s, t, lang } = useApp();
  const others = ctx.members.filter((m) => m.user_id !== ctx.me);
  const options = [
    ...ctx.members.map((m) => ({ value: m.user_id, label: m.user_id === ctx.me ? `${m.display_name} (${t('me')})` : m.display_name })),
    { value: 'other', label: t('someoneElse') },
  ];
  const d = initial?.data ?? {};
  const [title, setTitle] = useState(initial?.title ?? '');
  const [price, setPrice] = useState(d.price != null ? String(d.price).replace('.', lang === 'en' ? '.' : ',') : '');
  const [link, setLink] = useState(d.link ?? '');
  const [note, setNote] = useState(d.note ?? '');
  const [forWho, setForWho] = useState<string>(d.for ?? others[0]?.user_id ?? 'other');
  const [otherName, setOtherName] = useState(d.for_name ?? '');
  const [secret, setSecret] = useState<boolean>(d.secret ?? true);
  const canBeSecret = forWho !== ctx.me && forWho !== 'other';

  const save = async () => {
    if (!title.trim()) return notify(t('ideaWord'), t('ideaMissing'));
    let priceValue: number | undefined;
    if (price.trim()) {
      priceValue = parseFloat(price.replace(',', '.').replace(/[^\d.]/g, ''));
      if (isNaN(priceValue) || priceValue < 0) return notify(t('amountWord'), t('amountBad'));
    }
    await onSave(title.trim(), {
      for: forWho,
      for_name: forWho === 'other' ? otherName.trim() || t('someone') : undefined,
      price: priceValue,
      link: fixUrl(link),
      note: note.trim(),
      secret: secret && canBeSecret,
    });
  };

  return (
    <Card style={{ gap: 10 }}>
      <Input value={title} onChangeText={setTitle} placeholder={t('ideaPh')} />
      <Text style={s.label}>{t('priceLabel')}</Text>
      <Input value={price} onChangeText={setPrice} placeholder={t('pricePh')} keyboardType="decimal-pad" />
      <Text style={s.label}>{t('linkLabel')}</Text>
      <View style={s.row}>
        <Input style={{ flex: 1, minWidth: 0 }} value={link} onChangeText={setLink} placeholder={t('linkPh')} autoCapitalize="none" autoCorrect={false} keyboardType="url" />
        <PasteButton onPaste={setLink} />
      </View>
      <Text style={s.label}>{t('noteLabel')}</Text>
      <Input value={note} onChangeText={setNote} placeholder={t('notePh')} multiline />
      <Text style={s.label}>{t('forWhomWord')}</Text>
      <Chips options={options} selected={[forWho]} onToggle={setForWho} />
      {forWho === 'other' && <Input value={otherName} onChangeText={setOtherName} placeholder={t('otherNamePh')} />}
      {canBeSecret && (
        <View style={[s.row, { justifyContent: 'space-between' }]}>
          <Text style={[s.text, { flex: 1 }]}>{t('surprise')}</Text>
          <Switch value={secret} onValueChange={setSecret} trackColor={{ true: c.primary }} thumbColor="#fff" />
        </View>
      )}
      <View style={s.row}>
        <Button title={t('cancel')} variant="secondary" onPress={onCancel} style={{ flex: 1 }} />
        <Button title={t('save')} onPress={save} style={{ flex: 1 }} />
      </View>
    </Card>
  );
}

export default function Gifts({ ctx, onBack }: { ctx: Ctx; onBack: () => void }) {
  const { c, s, t, lang } = useApp();
  const { items, add, update, remove } = useItems(ctx, 'gift');
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);

  // 🤫 Une idée "surprise" n'est pas affichée à la personne à qui elle est destinée.
  const visible = items.filter((g) => !(g.data.secret && g.data.for === ctx.me));
  const hiddenCount = items.length - visible.length;
  const forLabel = (g: Item) => (g.data.for === 'other' ? g.data.for_name : memberName(ctx, g.data.for, t('formerMember')));

  return (
    <View style={s.screen}>
      <Header title={t('gifts')} onBack={onBack} />
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        {adding ? (
          <GiftForm ctx={ctx} onCancel={() => setAdding(false)}
            onSave={async (title, data) => { await add(title, data); setAdding(false); }} />
        ) : (
          <Button title={t('addIdea')} onPress={() => { setEditing(null); setAdding(true); }} />
        )}

        {visible.length === 0 && <Empty text={t('noGifts')} />}
        {visible.map((g) =>
          editing === g.id ? (
            <GiftForm key={g.id} ctx={ctx} initial={g} onCancel={() => setEditing(null)}
              onSave={async (title, data) => { await update(g, { title, data }); setEditing(null); }} />
          ) : (
            <Pressable key={g.id} onPress={() => { setAdding(false); setEditing(g.id); }}>
              <Card style={{ paddingVertical: 10 }}>
                <View style={s.row}>
                  <Pressable onPress={() => update(g, { done: !g.done })} hitSlop={10}>
                    {g.done ? <Icon name="todo" size={26} color={c.green} /> : <Icon name="gifts" size={26} />}
                  </Pressable>
                  <View style={{ flex: 1, gap: 2 }}>
                    <View style={[s.row, { justifyContent: 'space-between' }]}>
                      <Text style={[s.text, { flex: 1 }, g.done && { textDecorationLine: 'line-through', color: c.muted }]}>{g.title}</Text>
                      {g.data.price != null && <Text style={[s.bold, { color: c.primary }]}>{money(Number(g.data.price), lang)}</Text>}
                    </View>
                    <Text style={s.muted}>
                      {t('forPerson', { name: forLabel(g) })}{g.data.secret ? ` · ${t('surpriseTag')}` : ''}
                    </Text>
                    {!!g.data.note && <Text style={s.muted}>{g.data.note}</Text>}
                    {!!g.data.link && (
                      <Pressable onPress={() => Linking.openURL(g.data.link)} hitSlop={6}>
                        <IconText icon="link" style={s.link} numberOfLines={1}>{t('openLink')}</IconText>
                      </Pressable>
                    )}
                  </View>
                  <DeleteX onPress={() => confirmDelete(() => remove(g.id), t('thisIdea'))} />
                </View>
              </Card>
            </Pressable>
          ),
        )}
        {hiddenCount > 0 && <Text style={[s.muted, { textAlign: 'center' }]}>{t('hiddenSurprises', { n: hiddenCount })}</Text>}
        {visible.length > 0 && <Text style={[s.muted, { textAlign: 'center' }]}>{t('giftHint')}</Text>}
      </ScrollView>
    </View>
  );
}
