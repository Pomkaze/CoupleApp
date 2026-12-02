import React, { useState } from 'react';
import { Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { birthdayInput, daysUntil, nextBirthday, parseBirthday, shortDate } from '../dates';
import { confirmDelete, notify } from '../dialog';
import { useApp } from '../settings';
import { Ctx, Item } from '../types';
import { Button, Card, DeleteX, Empty, Header, Input } from '../ui';
import { useItems } from '../useItems';
import { Icon, IconText } from '../icons';
import { openPlace } from './Calendar';

/** Les anniversaires des 60 prochains jours (membres et proches), du plus proche au plus lointain. */
export function upcomingBirthdays(ctx: Ctx, contacts: Item[], days = 60) {
  return contacts
    .filter((x) => x.data.bday)
    .map((x) => {
      const date = nextBirthday(x.data.bday);
      const name = x.data.member ? ctx.members.find((m) => m.user_id === x.data.member)?.display_name ?? x.title : x.title;
      const age = x.data.byear ? +date.slice(0, 4) - x.data.byear : undefined;
      return { id: x.id, name, date, age, inDays: daysUntil(date) };
    })
    .filter((b) => b.inDays <= days)
    .sort((a, b) => a.inDays - b.inDays);
}

/** Formulaire d'une fiche (membre du groupe ou proche). */
function ContactForm({ initial, fixedName, onSave, onCancel }: {
  initial?: Item;
  fixedName?: string; // pour un membre : son prénom vient du groupe
  onSave: (title: string, data: Record<string, any>) => Promise<void>;
  onCancel: () => void;
}) {
  const { s, t } = useApp();
  const d = initial?.data ?? {};
  const [name, setName] = useState(initial?.title ?? '');
  const [relation, setRelation] = useState<string>(d.relation ?? '');
  const [bday, setBday] = useState(birthdayInput(d.bday, d.byear));
  const [address, setAddress] = useState<string>(d.address ?? '');
  const [phone, setPhone] = useState<string>(d.phone ?? '');
  const [email, setEmail] = useState<string>(d.email ?? '');
  const [notes, setNotes] = useState<string>(d.notes ?? '');

  const save = async () => {
    const title = fixedName ?? name.trim();
    if (!title) return notify(t('namePh'), t('nameMissing'));
    let b: { bday?: string; byear?: number } = {};
    if (bday.trim()) {
      const parsed = parseBirthday(bday);
      if (!parsed) return notify(t('birthday'), t('birthdayBad'));
      b = parsed;
    }
    await onSave(title, {
      ...d,
      relation: relation.trim(),
      bday: b.bday,
      byear: b.byear,
      address: address.trim(),
      phone: phone.trim(),
      email: email.trim(),
      notes: notes.trim(),
    });
  };

  return (
    <Card style={{ gap: 8 }}>
      {fixedName ? <Text style={[s.bold, { fontSize: 18 }]}>{fixedName}</Text> : (
        <>
          <Input value={name} onChangeText={setName} placeholder={t('namePh')} />
          <Input value={relation} onChangeText={setRelation} placeholder={t('relationPh')} />
        </>
      )}
      <Text style={s.label}>{t('birthday')}</Text>
      <Input value={bday} onChangeText={setBday} placeholder={t('birthdayPh')} keyboardType="numbers-and-punctuation" />
      <Text style={s.label}>{t('address')}</Text>
      <Input value={address} onChangeText={setAddress} placeholder={t('addressPh')} multiline />
      <Text style={s.label}>{t('phone')}</Text>
      <Input value={phone} onChangeText={setPhone} placeholder="06 12 34 56 78" keyboardType="phone-pad" />
      <Text style={s.label}>{t('email')}</Text>
      <Input value={email} onChangeText={setEmail} placeholder="prenom@exemple.fr" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
      <Text style={s.label}>{t('notes')}</Text>
      <Input value={notes} onChangeText={setNotes} placeholder={t('notesPh')} multiline />
      <View style={[s.row, { marginTop: 6 }]}>
        <Button title={t('cancel')} variant="secondary" onPress={onCancel} style={{ flex: 1 }} />
        <Button title={t('save')} onPress={save} style={{ flex: 1 }} />
      </View>
    </Card>
  );
}

/** Affichage d'une fiche. */
function ContactCard({ name, item, onEdit, onDelete }: { name: string; item?: Item; onEdit: () => void; onDelete?: () => void }) {
  const { c, s, t, lang } = useApp();
  const d = item?.data ?? {};
  const empty = !d.bday && !d.address && !d.phone && !d.email && !d.notes;
  return (
    <Pressable onPress={onEdit}>
      <Card style={{ gap: 4 }}>
        <View style={s.row}>
          <View style={{ flex: 1 }}>
            <Text style={s.bold}>{name}</Text>
            {!!d.relation && <Text style={s.muted}>{d.relation}</Text>}
          </View>
          {onDelete && <DeleteX onPress={onDelete} />}
        </View>
        {empty && <IconText icon="edit" style={{ color: c.primary, fontWeight: '600' }}>{t('completeProfile')}</IconText>}
        {!!d.bday && (
          <IconText icon="birthday" style={s.text}>
            {shortDate(nextBirthday(d.bday), lang).replace(/ \d{4}$|, \d{4}$/, '')}{d.byear ? ` ${d.byear}` : ''}
          </IconText>
        )}
        {!!d.address && (
          <Pressable onPress={() => openPlace(d.address)} hitSlop={4}><IconText icon="location" style={s.link}>{d.address}</IconText></Pressable>
        )}
        {!!d.phone && (
          <Pressable onPress={() => Linking.openURL(`tel:${d.phone.replace(/[^\d+]/g, '')}`)} hitSlop={4}><IconText icon="phone" style={s.link}>{d.phone}</IconText></Pressable>
        )}
        {!!d.email && (
          <Pressable onPress={() => Linking.openURL(`mailto:${d.email}`)} hitSlop={4}><IconText icon="mail" style={s.link}>{d.email}</IconText></Pressable>
        )}
        {!!d.notes && <IconText icon="note" color={c.muted} style={s.muted}>{d.notes}</IconText>}
      </Card>
    </Pressable>
  );
}

export default function Contacts({ ctx, onBack }: { ctx: Ctx; onBack: () => void }) {
  const { s, t, lang } = useApp();
  const { items, add, update, remove } = useItems(ctx, 'contact');
  const [editing, setEditing] = useState<string | null>(null); // id d'élément, "member:<id>" ou "new"

  const profiles = items.filter((x) => x.data.member);
  const others = items.filter((x) => !x.data.member).sort((a, b) => a.title.localeCompare(b.title));
  const birthdays = upcomingBirthdays(ctx, items);

  return (
    <View style={s.screen}>
      <Header title={t('contacts')} onBack={onBack} />
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        <Card style={{ gap: 6 }}>
          <View style={[s.row, { gap: 8 }]}><Icon name="birthday" size={20} /><Text style={s.bold}>{t('upcomingBirthdays')}</Text></View>
          {birthdays.length === 0 && <Text style={s.muted}>{t('noUpcomingBirthdays')}</Text>}
          {birthdays.map((b) => (
            <View key={b.id} style={[s.row, { justifyContent: 'space-between' }]}>
              <Text style={[s.text, { flex: 1 }]}>{b.name}{b.age ? ` · ${t('turnsAge', { n: b.age })}` : ''}</Text>
              <Text style={s.muted}>
                {b.inDays === 0 ? t('todayBang') : `${shortDate(b.date, lang)} · ${t('inDays', { n: b.inDays })}`}
              </Text>
            </View>
          ))}
        </Card>

        <Text style={[s.title, { fontSize: 20, marginTop: 8 }]}>{t('us')}</Text>
        {ctx.members.map((m) => {
          const profile = profiles.find((p) => p.data.member === m.user_id);
          const key = profile?.id ?? `member:${m.user_id}`;
          return editing === key ? (
            <ContactForm key={key} initial={profile} fixedName={m.display_name} onCancel={() => setEditing(null)}
              onSave={async (title, data) => {
                if (profile) await update(profile, { title, data });
                else await add(title, { ...data, member: m.user_id });
                setEditing(null);
              }} />
          ) : (
            <ContactCard key={key} name={m.display_name} item={profile} onEdit={() => setEditing(key)} />
          );
        })}

        <Text style={[s.title, { fontSize: 20, marginTop: 8 }]}>{t('ourPeople')}</Text>
        {editing === 'new' ? (
          <ContactForm onCancel={() => setEditing(null)}
            onSave={async (title, data) => { await add(title, data); setEditing(null); }} />
        ) : (
          <Button title={t('addContact')} onPress={() => setEditing('new')} />
        )}
        {others.length === 0 && <Empty text={t('noContacts')} />}
        {others.map((x) =>
          editing === x.id ? (
            <ContactForm key={x.id} initial={x} onCancel={() => setEditing(null)}
              onSave={async (title, data) => { await update(x, { title, data }); setEditing(null); }} />
          ) : (
            <ContactCard key={x.id} name={x.title} item={x} onEdit={() => setEditing(x.id)}
              onDelete={() => confirmDelete(() => remove(x.id), t('thisContact'))} />
          ),
        )}
        <Text style={[s.muted, { textAlign: 'center' }]}>{t('contactHint')}</Text>
      </ScrollView>
    </View>
  );
}
