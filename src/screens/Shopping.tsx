import React, { useState } from 'react';
import { Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { ask, confirmDelete } from '../dialog';
import { useApp } from '../settings';
import { Ctx, Item } from '../types';
import { Button, Card, Chips, DeleteX, Empty, Header, Input } from '../ui';
import { useItems } from '../useItems';
import { Check } from './ListScreen';

type Sort = 'recent' | 'oldest' | 'az';
const MAIN = '__main'; // la liste "Courses" par défaut

export default function Shopping({ ctx, onBack }: { ctx: Ctx; onBack: () => void }) {
  const { c, s, t } = useApp();
  const articles = useItems(ctx, 'shopping');
  const lists = useItems(ctx, 'shopping_list');

  const [current, setCurrent] = useState<string>(MAIN);
  const [text, setText] = useState('');
  const [sort, setSort] = useState<Sort>('recent');
  const [hideChecked, setHideChecked] = useState(false);
  const [listForm, setListForm] = useState<null | 'new' | 'rename'>(null);
  const [listName, setListName] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [editList, setEditList] = useState(MAIN);

  const listOf = (i: Item) => i.data.list ?? MAIN;
  // La liste principale n'a pas de "dossier" au départ. Si on la renomme ou la supprime,
  // on enregistre ce choix dans un élément spécial (data.main = true).
  const mainItem = lists.items.find((l) => l.data.main);
  const mainHidden = !!mainItem?.data.hidden;
  const sortedLists = lists.items.filter((l) => !l.data.main).sort((a, b) => a.created_at.localeCompare(b.created_at));
  const currentList = sortedLists.find((l) => l.id === current);
  const remaining = (id: string) => articles.items.filter((i) => listOf(i) === id && !i.done).length;
  const listOptions = [
    ...(mainHidden ? [] : [{ value: MAIN, label: mainItem ? mainItem.title : `🛒 ${t('mainList')}` }]),
    ...sortedLists.map((l) => ({ value: l.id, label: l.title })),
  ];
  // si la liste affichée n'existe plus (supprimée), on bascule sur la première disponible
  if (!lists.loading && listOptions.length > 0 && !listOptions.some((o) => o.value === current)) {
    setTimeout(() => setCurrent(listOptions[0].value), 0);
  }
  const currentName = current === MAIN ? (mainItem?.title ?? t('mainList')) : currentList?.title ?? '';

  const inList = articles.items.filter((i) => listOf(i) === current);
  const shown = inList
    .filter((i) => !(hideChecked && i.done))
    .sort((a, b) => {
      if (a.done !== b.done) return Number(a.done) - Number(b.done);
      if (sort === 'az') return a.title.localeCompare(b.title, undefined, { sensitivity: 'base' });
      if (sort === 'oldest') return a.created_at.localeCompare(b.created_at);
      return b.created_at.localeCompare(a.created_at);
    });
  const checked = inList.filter((i) => i.done);

  const addArticle = () => {
    if (!text.trim()) return;
    articles.add(text.trim(), current === MAIN ? {} : { list: current });
    setText('');
  };

  const saveList = async () => {
    const name = listName.trim();
    if (!name) return;
    if (listForm === 'rename' && current === MAIN) {
      if (mainItem) await lists.update(mainItem, { title: name });
      else await lists.add(name, { main: true });
    } else if (listForm === 'rename' && currentList) await lists.update(currentList, { title: name });
    else await lists.add(name);
    setListForm(null);
    setListName('');
  };

  const deleteList = () => {
    confirmDelete(async () => {
      articles.items.filter((i) => listOf(i) === current).forEach((i) => articles.remove(i.id));
      if (current === MAIN) {
        if (mainItem) await lists.update(mainItem, { data: { ...mainItem.data, hidden: true } });
        else await lists.add(t('mainList'), { main: true, hidden: true });
      } else if (currentList) {
        await lists.remove(currentList.id);
      }
      const next = listOptions.find((o) => o.value !== current);
      setCurrent(next ? next.value : MAIN);
    }, t('thisList'));
  };

  /** Supprime tous les articles de la liste affichée, mais garde la liste. */
  const emptyList = () => {
    ask(t('emptyListTitle'), t('emptyListMsg', { n: inList.length, name: currentName }), t('emptyListYes'),
      () => inList.forEach((i) => articles.remove(i.id)), '🧹');
  };

  const createList = async () => {
    const name = listName.trim();
    if (!name) return;
    // s'il n'y a plus aucune liste, la nouvelle reprend la place de la liste principale
    if (listOptions.length === 0 && mainItem) {
      await lists.update(mainItem, { title: name, data: { main: true } });
      setCurrent(MAIN);
      setListForm(null);
      setListName('');
      return;
    }
    await saveList();
  };

  const startEdit = (i: Item) => {
    setEditing(i.id);
    setEditText(i.title);
    setEditList(listOf(i));
  };

  const saveEdit = async (i: Item) => {
    if (!editText.trim()) return;
    const data = { ...i.data };
    if (editList === MAIN) delete data.list;
    else data.list = editList;
    await articles.update(i, { title: editText.trim(), data });
    setEditing(null);
  };

  return (
    <View style={s.screen}>
      <Header title={t('shopping')} onBack={onBack} />
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        {/* Les listes (dossiers) */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {listOptions.map((o) => {
            const on = o.value === current;
            const n = remaining(o.value);
            return (
              <Pressable key={o.value} onPress={() => { setCurrent(o.value); setListForm(null); setEditing(null); }}
                style={[s.chip, on && { backgroundColor: c.primary, borderColor: c.primary }]}>
                <Text style={{ color: on ? '#fff' : c.text, fontWeight: on ? '700' : '400' }}>
                  {o.label}{n ? ` (${n})` : ''}
                </Text>
              </Pressable>
            );
          })}
          <Pressable onPress={() => { setListForm('new'); setListName(''); }} style={[s.chip, { borderStyle: 'dashed', borderColor: c.primary }]}>
            <Text style={{ color: c.primary, fontWeight: '600' }}>{t('newList')}</Text>
          </Pressable>
        </ScrollView>

        {listForm && (
          <Card style={{ gap: 10 }}>
            <Input value={listName} onChangeText={setListName} placeholder={t('newListPh')} autoFocus onSubmitEditing={createList} />
            <View style={s.row}>
              <Button title={t('cancel')} variant="secondary" onPress={() => setListForm(null)} style={{ flex: 1 }} />
              <Button title={t('save')} onPress={createList} style={{ flex: 1 }} />
            </View>
          </Card>
        )}
        {listOptions.length === 0 && !listForm && <Empty text={t('noLists')} />}
        {listOptions.length > 0 && !listForm && (
          <View style={[s.row, { justifyContent: 'flex-end', gap: 16 }]}>
            <Pressable onPress={() => { setListForm('rename'); setListName(currentName); }}>
              <Text style={{ color: c.primary, fontWeight: '600' }}>✏️ {t('renameList')}</Text>
            </Pressable>
            {inList.length > 0 && (
              <Pressable onPress={emptyList}>
                <Text style={{ color: c.primary, fontWeight: '600' }}>🧹 {t('emptyList')}</Text>
              </Pressable>
            )}
            <Pressable onPress={deleteList}>
              <Text style={{ color: c.red, fontWeight: '600' }}>🗑️ {t('deleteList')}</Text>
            </Pressable>
          </View>
        )}

        {/* Ajout rapide */}
        {listOptions.length > 0 && <View style={s.row}>
          <Input style={{ flex: 1, minWidth: 0 }} value={text} onChangeText={setText} placeholder={t('addArticle')}
            onSubmitEditing={addArticle} returnKeyType="done" blurOnSubmit={false} />
          <Button title="+" onPress={addArticle} />
        </View>}

        {/* Tris */}
        {inList.length > 1 && (
          <View style={[s.row, { justifyContent: 'space-between', flexWrap: 'wrap' }]}>
            <Chips<Sort>
              options={[{ value: 'recent', label: t('sortRecent') }, { value: 'oldest', label: t('sortOldest') }, { value: 'az', label: t('sortAZ') }]}
              selected={[sort]} onToggle={setSort} />
            {checked.length > 0 && (
              <View style={s.row}>
                <Text style={s.muted}>{t('hideChecked')}</Text>
                <Switch value={hideChecked} onValueChange={setHideChecked} trackColor={{ true: c.primary }} thumbColor="#fff" />
              </View>
            )}
          </View>
        )}

        {!articles.loading && listOptions.length > 0 && shown.length === 0 && <Empty text={t('shoppingEmpty')} />}
        {shown.map((item) =>
          editing === item.id ? (
            <Card key={item.id} style={{ gap: 10 }}>
              <Input value={editText} onChangeText={setEditText} autoFocus onSubmitEditing={() => saveEdit(item)} />
              {listOptions.length > 1 && (
                <>
                  <Text style={s.label}>{t('moveTo')}</Text>
                  <Chips options={listOptions} selected={[editList]} onToggle={setEditList} />
                </>
              )}
              <View style={s.row}>
                <Button title={t('cancel')} variant="secondary" onPress={() => setEditing(null)} style={{ flex: 1 }} />
                <Button title={t('save')} onPress={() => saveEdit(item)} style={{ flex: 1 }} />
              </View>
            </Card>
          ) : (
            <Pressable key={item.id} onPress={() => startEdit(item)}>
              <Card style={{ paddingVertical: 10 }}>
                <View style={s.row}>
                  <Check on={item.done} onPress={() => articles.update(item, { done: !item.done })} />
                  <Text style={[s.text, { flex: 1 }, item.done && { textDecorationLine: 'line-through', color: c.muted }]}>
                    {item.title}
                  </Text>
                  <DeleteX onPress={() => confirmDelete(() => articles.remove(item.id))} />
                </View>
              </Card>
            </Pressable>
          ),
        )}
        {shown.length > 0 && <Text style={[s.muted, { textAlign: 'center' }]}>{t('itemHint')}</Text>}
        {checked.length > 1 && (
          <Button title={t('clearChecked', { n: checked.length })} variant="secondary"
            onPress={() => confirmDelete(() => checked.forEach((i) => articles.remove(i.id)), t('checkedItems'))} />
        )}
      </ScrollView>
    </View>
  );
}
