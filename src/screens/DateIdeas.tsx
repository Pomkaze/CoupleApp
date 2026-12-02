/**
 * 🍷 Idées de date : liste avec filtres, fiche détaillée, formulaire avec menus déroulants,
 * catégories personnalisables (5 par défaut, on peut en ajouter et en supprimer).
 */
import React, { useState } from 'react';
import { Linking, Pressable, ScrollView, Text, View, ViewStyle } from 'react-native';
import { longDate, shortDate, todayIso } from '../dates';
import { confirmDelete, notify } from '../dialog';
import { TKey } from '../i18n';
import { useApp } from '../settings';
import { Icon, IconText } from '../icons';
import { Ctx, Item } from '../types';
import { Button, Card, Empty, Header, Input, PasteButton } from '../ui';
import { useItems } from '../useItems';
import { EventForm, openPlace } from './Calendar';

type Cat = { id: string; emoji: string; name: string };

const NO_CAT = '__none';
const EMOJIS = ['🍕', '🎬', '🎤', '🎮', '🎨', '🧘', '🏖️', '💃', '🍷', '🎳', '📚', '✨'];
const DEFAULT_CATS: { id: string; emoji: string; key: TKey }[] = [
  { id: 'resto', emoji: '🍽️', key: 'catResto' },
  { id: 'sortie', emoji: '🎭', key: 'catSortie' },
  { id: 'maison', emoji: '🏠', key: 'catHome' },
  { id: 'plein_air', emoji: '🌿', key: 'catOutdoor' },
  { id: 'escapade', emoji: '✈️', key: 'catTrip' },
];
const BUDGETS: { value: number; key: TKey }[] = [
  { value: 0, key: 'diBudgetNone' },
  { value: 1, key: 'diBudget1' },
  { value: 2, key: 'diBudget2' },
  { value: 3, key: 'diBudget3' },
];
const DURATIONS: { value: string; key: TKey }[] = [
  { value: '', key: 'diDurNone' },
  { value: '1-2h', key: 'diDur12' },
  { value: 'evening', key: 'diDurEvening' },
  { value: 'half', key: 'diDurHalf' },
  { value: 'day', key: 'diDurDay' },
  { value: 'weekend', key: 'diDurWeekend' },
];

/** Ajoute "https://" si on a juste écrit "site.fr/…" */
function fixUrl(url: string) {
  const u = url.trim();
  if (!u) return '';
  return /^https?:\/\//i.test(u) ? u : `https://${u}`;
}

/**
 * Les catégories du groupe sont rangées (chiffrées) dans un seul élément "date_categories".
 * Tant que personne ne les a modifiées, on affiche les 5 catégories par défaut.
 */
function useCategories(ctx: Ctx) {
  const { t } = useApp();
  const { items, add, update } = useItems(ctx, 'date_categories');
  const store = items.length ? items[items.length - 1] : null; // le plus ancien, si jamais il y en a deux
  const cats: Cat[] = store
    ? (store.data.list ?? [])
    : DEFAULT_CATS.map((d) => ({ id: d.id, emoji: d.emoji, name: t(d.key) }));
  const save = async (list: Cat[]) => (store ? update(store, { data: { list } }) : add('categories', { list }));
  const addCat = async (emoji: string, name: string) => {
    const cat = { id: Math.random().toString(36).slice(2, 10), emoji: emoji.trim() || '✨', name: name.trim() };
    await save([...cats, cat]);
    return cat;
  };
  const removeCat = (id: string) => save(cats.filter((x) => x.id !== id));
  return { cats, addCat, removeCat };
}

// ─────────────────────────── petits morceaux d'interface ───────────────────────────

/** Bouton de menu déroulant : texte + ▾, bordure rose quand il est ouvert. */
function DropButton({ label, open, onPress, style, muted }: {
  label: string; open: boolean; onPress: () => void; style?: ViewStyle; muted?: boolean;
}) {
  const { c } = useApp();
  return (
    <Pressable onPress={onPress}
      style={[{
        height: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6,
        backgroundColor: c.input, borderRadius: 12, paddingHorizontal: 14,
        borderWidth: open ? 2 : 1, borderColor: open ? c.primary : c.border,
      }, style]}>
      <Text numberOfLines={1} style={{ flex: 1, fontSize: 16, color: muted ? c.muted : c.text }}>{label}</Text>
      <Text style={{ color: c.muted, fontSize: 13 }}>{open ? '▴' : '▾'}</Text>
    </Pressable>
  );
}

/** La boîte blanche du menu ouvert. */
function Menu({ children }: { children: React.ReactNode }) {
  const { c } = useApp();
  return (
    <View style={{
      backgroundColor: c.card, borderRadius: 14, padding: 6, borderWidth: 1, borderColor: c.border,
      shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 6,
    }}>
      {children}
    </View>
  );
}

function MenuItem({ label, on, onPress, accent }: { label: string; on?: boolean; onPress: () => void; accent?: boolean }) {
  const { c } = useApp();
  return (
    <Pressable onPress={onPress}
      style={({ pressed }) => ({
        paddingVertical: 11, paddingHorizontal: 12, borderRadius: 10, flexDirection: 'row', justifyContent: 'space-between',
        backgroundColor: on ? c.primaryLight : pressed ? c.bg : 'transparent',
      })}>
      <Text style={{ fontSize: 15, color: on || accent ? c.primary : c.text, fontWeight: on || accent ? '600' : '400' }}>{label}</Text>
      {on && <Icon name="check" size={20} />}
    </Pressable>
  );
}

function Separator() {
  const { c } = useApp();
  return <View style={{ height: 1, backgroundColor: c.border, marginVertical: 4 }} />;
}

/** Petite boîte pour créer une catégorie : smiley + nom. */
function NewCatBox({ onCreate, onCancel }: { onCreate: (emoji: string, name: string) => void; onCancel: () => void }) {
  const { c, s, t } = useApp();
  const [emoji, setEmoji] = useState('✨');
  const [name, setName] = useState('');
  const create = () => {
    if (!name.trim()) return notify(t('diNewCatTitle'), t('diCatMissing'));
    onCreate(emoji, name);
  };
  return (
    <View style={{ backgroundColor: c.primaryLight, borderRadius: 12, padding: 10, gap: 8 }}>
      <Text style={[s.bold, { color: c.primary, fontSize: 15 }]}>{t('diNewCatTitle')}</Text>
      <View style={s.row}>
        <Input value={emoji} onChangeText={setEmoji} style={{ width: 54, textAlign: 'center', fontSize: 22, paddingHorizontal: 4 }} />
        <Input value={name} onChangeText={setName} placeholder={t('diCatNamePh')} style={{ flex: 1, minWidth: 0 }} autoFocus />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: 'row', gap: 4 }}>
          {EMOJIS.map((e) => (
            <Pressable key={e} onPress={() => setEmoji(e)}
              style={{ width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center',
                borderWidth: 2, borderColor: emoji === e ? c.primary : 'transparent', backgroundColor: emoji === e ? c.card : 'transparent' }}>
              <Text style={{ fontSize: 22 }}>{e}</Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>
      <View style={s.row}>
        <Button title={t('cancel')} variant="secondary" onPress={onCancel} style={{ flex: 1, paddingVertical: 10 }} />
        <Button title={t('diCreate')} onPress={create} style={{ flex: 1, paddingVertical: 10 }} />
      </View>
    </View>
  );
}

/** ★★★★☆ : on touche une étoile pour noter (si onRate est donné). */
function Stars({ value, onRate, size = 26 }: { value: number; onRate?: (n: number) => void; size?: number }) {
  const { c } = useApp();
  return (
    <View style={{ flexDirection: 'row', gap: 4 }}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Pressable key={n} disabled={!onRate} onPress={() => onRate?.(n === value ? 0 : n)} hitSlop={4}>
          <Text style={{ fontSize: size, color: n <= value ? '#F5B301' : c.border }}>★</Text>
        </Pressable>
      ))}
    </View>
  );
}

// ─────────────────────────── formulaire ───────────────────────────

function IdeaForm({ initial, cats, addCat, onSave, onCancel }: {
  initial?: Item;
  cats: Cat[];
  addCat: (emoji: string, name: string) => Promise<Cat>;
  onSave: (title: string, data: Record<string, any>) => Promise<void>;
  onCancel: () => void;
}) {
  const { c, s, t } = useApp();
  const d = initial?.data ?? {};
  const [title, setTitle] = useState(initial?.title ?? '');
  const [cat, setCat] = useState<string>(d.cat ?? '');
  const [budget, setBudget] = useState<number>(d.budget ?? 0);
  const [dur, setDur] = useState<string>(d.duration ?? '');
  const [details, setDetails] = useState<string>(d.details ?? '');
  const [place, setPlace] = useState<string>(d.place ?? '');
  const [links, setLinks] = useState<string[]>(d.links?.length ? d.links : ['']);
  const [open, setOpen] = useState<null | 'cat' | 'budget' | 'dur'>(null);
  const [search, setSearch] = useState('');
  const [creating, setCreating] = useState(false);

  const current = cats.find((x) => x.id === cat);
  const toggle = (m: 'cat' | 'budget' | 'dur') => { setOpen(open === m ? null : m); setCreating(false); setSearch(''); };
  const shown = cats.filter((x) => x.name.toLowerCase().includes(search.trim().toLowerCase()));

  const save = async () => {
    if (!title.trim()) return notify(t('diNew'), t('diTitleMissing'));
    await onSave(title.trim(), {
      ...d,
      cat: current ? cat : '',
      budget,
      duration: dur,
      details: details.trim(),
      place: place.trim(),
      links: links.map(fixUrl).filter(Boolean),
    });
  };

  return (
    <View style={{ gap: 10 }}>
      <Input value={title} onChangeText={setTitle} placeholder={t('dateIdeaPh')} />

      <Text style={s.label}>{t('diCategory')}</Text>
      <DropButton label={current ? `${current.emoji}  ${current.name}` : t('diChoose')} muted={!current}
        open={open === 'cat'} onPress={() => toggle('cat')} />
      {open === 'cat' && (
        <Menu>
          {cats.length > 5 && (
            <Input value={search} onChangeText={setSearch} placeholder={t('diSearchCat')}
              style={{ margin: 4, marginBottom: 6, backgroundColor: c.bg, borderWidth: 0, paddingVertical: 9, fontSize: 15 }} />
          )}
          <ScrollView style={{ maxHeight: 300 }} nestedScrollEnabled keyboardShouldPersistTaps="handled">
            <MenuItem label={t('diNoCat')} on={!current} onPress={() => { setCat(''); setOpen(null); }} />
            {shown.map((x) => (
              <MenuItem key={x.id} label={`${x.emoji}  ${x.name}`} on={x.id === cat} onPress={() => { setCat(x.id); setOpen(null); }} />
            ))}
          </ScrollView>
          <Separator />
          {creating ? (
            <NewCatBox onCancel={() => setCreating(false)}
              onCreate={async (emoji, name) => { const nc = await addCat(emoji, name); setCat(nc.id); setCreating(false); setOpen(null); }} />
          ) : (
            <MenuItem label={t('diNewCat')} accent onPress={() => setCreating(true)} />
          )}
        </Menu>
      )}

      <View style={[s.row, { alignItems: 'flex-start' }]}>
        <View style={{ flex: 1, minWidth: 0, gap: 6 }}>
          <Text style={s.label}>{t('diBudget')}</Text>
          <DropButton label={t(BUDGETS[budget]?.key ?? 'diBudgetNone')} muted={!budget} open={open === 'budget'} onPress={() => toggle('budget')} />
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: 6 }}>
          <Text style={s.label}>{t('diDuration')}</Text>
          <DropButton label={t(DURATIONS.find((x) => x.value === dur)?.key ?? 'diDurNone')} muted={!dur}
            open={open === 'dur'} onPress={() => toggle('dur')} />
        </View>
      </View>
      {open === 'budget' && (
        <View style={{ width: '50%', paddingRight: 5 }}>
          <Menu>
            {BUDGETS.map((b) => <MenuItem key={b.value} label={t(b.key)} on={b.value === budget} onPress={() => { setBudget(b.value); setOpen(null); }} />)}
          </Menu>
        </View>
      )}
      {open === 'dur' && (
        <View style={{ width: '50%', paddingLeft: 5, alignSelf: 'flex-end' }}>
          <Menu>
            {DURATIONS.map((x) => <MenuItem key={x.value} label={t(x.key)} on={x.value === dur} onPress={() => { setDur(x.value); setOpen(null); }} />)}
          </Menu>
        </View>
      )}

      <Text style={s.label}>{t('diDetails')}</Text>
      <Input value={details} onChangeText={setDetails} placeholder={t('diDetailsPh')} multiline style={{ minHeight: 70, textAlignVertical: 'top' }} />
      <Text style={s.label}>{t('diPlace')}</Text>
      <View style={s.row}>
        <Input style={{ flex: 1, minWidth: 0 }} value={place} onChangeText={setPlace} placeholder={t('diPlacePh')} autoCorrect={false} />
        <PasteButton onPaste={setPlace} />
      </View>
      <Text style={s.label}>{t('diLinks')}</Text>
      {links.map((l, i) => (
        <View key={i} style={s.row}>
          <Input value={l} onChangeText={(v) => setLinks(links.map((x, j) => (j === i ? v : x)))} placeholder={t('diLinkPh')}
            autoCapitalize="none" autoCorrect={false} keyboardType="url" style={{ flex: 1, minWidth: 0, fontSize: 15 }} />
          <PasteButton onPaste={(v) => setLinks(links.map((x, j) => (j === i ? v : x)))} />
          {links.length > 1 && (
            <Pressable onPress={() => setLinks(links.filter((_, j) => j !== i))} hitSlop={10}>
              <Icon name="close" size={20} color={c.muted} />
            </Pressable>
          )}
        </View>
      ))}
      <Pressable onPress={() => setLinks([...links, ''])} hitSlop={6}>
        <Text style={{ color: c.primary, fontWeight: '600', fontSize: 15 }}>{t('diAddLink')}</Text>
      </Pressable>

      <View style={[s.row, { marginTop: 6 }]}>
        <Button title={t('cancel')} variant="secondary" onPress={onCancel} style={{ flex: 1 }} />
        <Button title={t('save')} onPress={save} style={{ flex: 1 }} />
      </View>
    </View>
  );
}

// ─────────────────────────── fiche détaillée ───────────────────────────

function IdeaDetail({ ctx, idea, cat, onEdit, onClose, update, remove }: {
  ctx: Ctx;
  idea: Item;
  cat?: Cat;
  onEdit: () => void;
  onClose: () => void; // retour à la liste
  update: (item: Item, changes: Partial<Pick<Item, 'title' | 'data' | 'done'>>) => Promise<void>;
  remove: (id: string) => Promise<void>;
}) {
  const { c, s, t, lang } = useApp();
  const events = useItems(ctx, 'event');
  const d = idea.data;
  const [planning, setPlanning] = useState(false);
  const [memory, setMemory] = useState<string>(d.memory ?? '');
  const [rating, setRating] = useState<number>(d.rating ?? 0);
  const budgetLabel = d.budget ? '€'.repeat(d.budget) : '';
  const durLabel = d.duration ? t(DURATIONS.find((x) => x.value === d.duration)?.key ?? 'diDurNone') : '';

  return (
    <View style={{ gap: 12 }}>
      <Card style={{ gap: 10 }}>
        <View style={[s.row, { alignItems: 'flex-start' }]}>
          <Text style={{ fontSize: 34 }}>{cat?.emoji ?? '💡'}</Text>
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={[s.bold, { fontSize: 19 }]}>{idea.title}</Text>
            <View style={s.chips}>
              <Pill text={cat ? cat.name : t('diNoCat')} />
              {!!budgetLabel && <Pill text={budgetLabel} />}
              {!!durLabel && <Pill text={durLabel} />}
            </View>
          </View>
        </View>
        {!!d.details && <Text style={s.text}>{d.details}</Text>}
        {!!d.place && (
          <Pressable onPress={() => openPlace(d.place)} hitSlop={6}>
            <IconText icon="location" style={s.link}>{d.place}</IconText>
          </Pressable>
        )}
        {(d.links ?? []).map((l: string, i: number) => (
          <Pressable key={i} onPress={() => Linking.openURL(l)} hitSlop={6}>
            <IconText icon="link" style={s.link} numberOfLines={1}>{l.replace(/^https?:\/\/(www\.)?/i, '')}</IconText>
          </Pressable>
        ))}
        {!!d.planned && <IconText icon="calendar" style={[s.text, { color: c.primary, fontWeight: '600' }]}>{t('diPlanned', { date: longDate(d.planned, lang) })}</IconText>}
        {idea.done && !!d.doneAt && <IconText icon="todo" color={c.green} style={s.muted}>{t('diDoneOn', { date: shortDate(d.doneAt, lang) })}</IconText>}
      </Card>

      {idea.done ? null : planning ? (
        <EventForm draft={{ title: idea.title, location: d.place }} onCancel={() => setPlanning(false)}
          onSave={async (title, data) => {
            await events.add(title, data);
            await update(idea, { data: { ...d, planned: data.date } });
            setPlanning(false);
          }} />
      ) : (
        <Button icon="calendar" title={t('diPlan')} onPress={() => setPlanning(true)} />
      )}

      {!idea.done && (
        <Button icon="check" title={t('diMarkDone')} variant="secondary"
          onPress={() => update(idea, { done: true, data: { ...d, doneAt: todayIso() } })} />
      )}

      {idea.done && (
        <Card style={{ gap: 10, borderColor: c.primary, borderWidth: 2 }}>
          <Text style={[s.bold, { fontSize: 18, color: c.primary }]}>{t('diHowWasIt')}</Text>
          <Text style={s.label}>{t('diRating')}</Text>
          <Stars value={rating} onRate={setRating} size={34} />
          <Text style={s.label}>{t('diMemory')}</Text>
          <Input value={memory} onChangeText={setMemory} placeholder={t('diMemoryPh')} multiline style={{ minHeight: 70, textAlignVertical: 'top' }} />
          <Button icon="check" title={t('diValidate')} style={{ marginTop: 4 }}
            onPress={async () => { await update(idea, { data: { ...d, rating, memory: memory.trim() } }); onClose(); }} />
          <Pressable hitSlop={8} style={{ alignItems: 'center', paddingVertical: 4 }}
            onPress={() => update(idea, { done: false, data: { ...d, doneAt: undefined } })}>
            <Text style={{ color: c.muted, fontSize: 14 }}>{t('diMarkTodo')}</Text>
          </Pressable>
        </Card>
      )}

      <View style={[s.row, { marginTop: 8 }]}>
        <Button title={t('edit')} variant="secondary" onPress={onEdit} style={{ flex: 1 }} />
        <Button title={t('delete')} variant="danger" style={{ flex: 1 }}
          onPress={() => confirmDelete(async () => { await remove(idea.id); onClose(); }, `« ${idea.title} »`)} />
      </View>
    </View>
  );
}

function Pill({ text }: { text: string }) {
  const { s } = useApp();
  return <View style={[s.tag, { paddingHorizontal: 10, paddingVertical: 3 }]}><Text style={[s.tagText, { fontSize: 13 }]}>{text}</Text></View>;
}

// ─────────────────────────── gestion des catégories ───────────────────────────

function ManageCats({ cats, addCat, removeCat }: {
  cats: Cat[]; addCat: (emoji: string, name: string) => Promise<Cat>; removeCat: (id: string) => Promise<void>;
}) {
  const { c, s, t } = useApp();
  const [creating, setCreating] = useState(false);
  return (
    <View style={{ gap: 10 }}>
      <Card style={{ paddingVertical: 4 }}>
        {cats.length === 0 && <Empty text={t('diNoCats')} />}
        {cats.map((x, i) => (
          <View key={x.id} style={[s.row, { paddingVertical: 12 }, i > 0 && { borderTopWidth: 1, borderTopColor: c.border }]}>
            <Text style={{ fontSize: 22 }}>{x.emoji}</Text>
            <Text style={[s.text, { flex: 1 }]}>{x.name}</Text>
            <Pressable hitSlop={10} onPress={() => confirmDelete(() => removeCat(x.id), t('diCatWhat', { name: x.name }))}>
              <Icon name="trash" size={22} color={c.muted} outline />
            </Pressable>
          </View>
        ))}
      </Card>
      {creating ? (
        <NewCatBox onCancel={() => setCreating(false)} onCreate={async (e, n) => { await addCat(e, n); setCreating(false); }} />
      ) : (
        <Button title={t('diNewCat')} variant="secondary" onPress={() => setCreating(true)} />
      )}
      <Text style={[s.muted, { textAlign: 'center' }]}>{t('diCatHint')}</Text>
    </View>
  );
}

// ─────────────────────────── écran principal ───────────────────────────

type View_ = { k: 'list' } | { k: 'detail'; id: string } | { k: 'form'; id?: string } | { k: 'cats' };

export default function DateIdeas({ ctx, onBack }: { ctx: Ctx; onBack: () => void }) {
  const { c, s, t, lang } = useApp();
  const { items, add, update, remove } = useItems(ctx, 'date_idea');
  const { cats, addCat, removeCat } = useCategories(ctx);
  const [view, setView] = useState<View_>({ k: 'list' });
  const [catFilter, setCatFilter] = useState<string>(''); // '' = toutes
  const [budgetFilter, setBudgetFilter] = useState<number>(0); // 0 = tous
  const [status, setStatus] = useState<'todo' | 'done' | 'all'>('todo');
  const [open, setOpen] = useState<null | 'cat' | 'budget'>(null);

  const catOf = (i: Item) => cats.find((x) => x.id === i.data.cat);
  const current = view.k === 'detail' || (view.k === 'form' && view.id) ? items.find((i) => i.id === (view as any).id) : undefined;

  // ── sous-écrans ──
  if (view.k === 'cats') {
    return (
      <View style={s.screen}>
        <Header title={t('diCatsTitle')} onBack={() => setView({ k: 'list' })} />
        <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
          <ManageCats cats={cats} addCat={addCat} removeCat={async (id) => { await removeCat(id); if (catFilter === id) setCatFilter(''); }} />
        </ScrollView>
      </View>
    );
  }
  if (view.k === 'form') {
    const back = () => setView(current ? { k: 'detail', id: current.id } : { k: 'list' });
    return (
      <View style={s.screen}>
        <Header title={current ? t('diEditTitle') : t('diNew')} onBack={back} />
        <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
          <IdeaForm initial={current} cats={cats} addCat={addCat} onCancel={back}
            onSave={async (title, data) => {
              if (current) await update(current, { title, data });
              else await add(title, data);
              back();
            }} />
        </ScrollView>
      </View>
    );
  }
  if (view.k === 'detail' && current) {
    return (
      <View style={s.screen}>
        <Header title={t('dateIdeas')} onBack={() => setView({ k: 'list' })} />
        <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
          <IdeaDetail key={current.id} ctx={ctx} idea={current} cat={catOf(current)} update={update} remove={remove}
            onEdit={() => setView({ k: 'form', id: current.id })} onClose={() => setView({ k: 'list' })} />
        </ScrollView>
      </View>
    );
  }

  // ── la liste ──
  const filtered = items.filter((i) => {
    if (status === 'todo' && i.done) return false;
    if (status === 'done' && !i.done) return false;
    if (catFilter === NO_CAT && catOf(i)) return false;
    if (catFilter && catFilter !== NO_CAT && i.data.cat !== catFilter) return false;
    if (budgetFilter && (i.data.budget ?? 0) !== budgetFilter) return false;
    return true;
  });
  const filterCat = cats.find((x) => x.id === catFilter);
  const catLabel = catFilter === NO_CAT ? t('diNoCat') : filterCat ? `${filterCat.emoji} ${filterCat.name}` : t('diAllCats');
  const budgetLabel = budgetFilter ? '€'.repeat(budgetFilter) : t('diAllBudgets');
  const hasNoCat = items.some((i) => !catOf(i));
  const counts = { todo: items.filter((i) => !i.done).length, done: items.filter((i) => i.done).length, all: items.length };

  return (
    <View style={s.screen}>
      <Header title={t('dateIdeas')} onBack={onBack} />
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        <View style={s.row}>
          <DropButton label={catLabel} open={open === 'cat'} onPress={() => setOpen(open === 'cat' ? null : 'cat')}
            style={{ flex: 1, minWidth: 0, borderRadius: 25, backgroundColor: catFilter ? c.primaryLight : c.card }} />
          <DropButton label={budgetLabel} open={open === 'budget'} onPress={() => setOpen(open === 'budget' ? null : 'budget')}
            style={{ flex: 1, minWidth: 0, borderRadius: 25, backgroundColor: budgetFilter ? c.primaryLight : c.card }} />
        </View>
        {open === 'cat' && (
          <Menu>
            <ScrollView style={{ maxHeight: 340 }} nestedScrollEnabled>
              <MenuItem label={t('diAnyCat')} on={!catFilter} onPress={() => { setCatFilter(''); setOpen(null); }} />
              {cats.map((x) => (
                <MenuItem key={x.id} label={`${x.emoji}  ${x.name}`} on={catFilter === x.id} onPress={() => { setCatFilter(x.id); setOpen(null); }} />
              ))}
              {hasNoCat && <MenuItem label={t('diNoCat')} on={catFilter === NO_CAT} onPress={() => { setCatFilter(NO_CAT); setOpen(null); }} />}
            </ScrollView>
            <Separator />
            <MenuItem label={t('diManageCats')} accent onPress={() => { setOpen(null); setView({ k: 'cats' }); }} />
          </Menu>
        )}
        {open === 'budget' && (
          <View style={{ width: '62%', alignSelf: 'flex-end' }}>
            <Menu>
              <MenuItem label={t('diAnyBudget')} on={!budgetFilter} onPress={() => { setBudgetFilter(0); setOpen(null); }} />
              {BUDGETS.slice(1).map((b) => (
                <MenuItem key={b.value} label={t(b.key)} on={budgetFilter === b.value} onPress={() => { setBudgetFilter(b.value); setOpen(null); }} />
              ))}
            </Menu>
          </View>
        )}

        {/* À faire / Faites / Toutes */}
        <View style={{ flexDirection: 'row', backgroundColor: c.primaryLight, borderRadius: 12, padding: 4 }}>
          {(['todo', 'done', 'all'] as const).map((k) => (
            <Pressable key={k} onPress={() => setStatus(k)}
              style={{ flex: 1, paddingVertical: 9, borderRadius: 9, alignItems: 'center', backgroundColor: status === k ? c.card : 'transparent' }}>
              <Text style={{ fontSize: 15, color: status === k ? c.primary : c.muted, fontWeight: status === k ? '700' : '500' }}>
                {t(k === 'todo' ? 'diTodo' : k === 'done' ? 'diDone' : 'diAll')} ({counts[k]})
              </Text>
            </Pressable>
          ))}
        </View>

        <Button title={t('diAddIdea')} onPress={() => { setOpen(null); setView({ k: 'form' }); }} />

        {items.length === 0 ? <Empty text={t('dateIdeasEmpty')} />
          : filtered.length === 0 ? <Empty text={status === 'done' && !catFilter && !budgetFilter ? t('diNoDone') : t('diNoMatch')} />
            : null}

        {filtered.map((i) => {
          const cat = catOf(i);
          const dur = i.data.duration ? t(DURATIONS.find((x) => x.value === i.data.duration)?.key ?? 'diDurNone') : '';
          const bits = [cat?.name ?? t('diNoCat'), i.data.budget ? '€'.repeat(i.data.budget) : '', dur].filter(Boolean);
          return (
            <Pressable key={i.id} onPress={() => { setOpen(null); setView({ k: 'detail', id: i.id }); }}>
              <Card style={{ paddingVertical: 12, opacity: i.done ? 0.75 : 1 }}>
                <View style={s.row}>
                  <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: c.primaryLight, alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ fontSize: 22 }}>{cat?.emoji ?? '💡'}</Text>
                  </View>
                  <View style={{ flex: 1, gap: 3 }}>
                    <Text style={[s.bold, { fontWeight: '600' }]} numberOfLines={2}>{i.title}</Text>
                    <Text style={s.muted} numberOfLines={1}>{bits.join(' · ')}</Text>
                    {i.done && !!i.data.rating && <Stars value={i.data.rating} size={14} />}
                    {!i.done && !!i.data.planned && <IconText icon="calendar" style={[s.muted, { color: c.primary }]}>{shortDate(i.data.planned, lang)}</IconText>}
                  </View>
                  {i.done ? <Icon name="todo" size={22} color={c.green} /> : <Icon name="chevron" size={22} color={c.muted} />}
                </View>
              </Card>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
