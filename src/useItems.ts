import { useCallback, useEffect, useState } from 'react';
import { decrypt, encrypt } from './crypto';
import { needDbUpdateMessage, oops } from './dialog';
import { supabase } from './supabase';
import { Ctx, Item, ItemKind } from './types';

type Row = { id: string; kind: ItemKind; payload: string; done: boolean; created_by: string | null; created_at: string };
type Payload = { title: string; data: Record<string, any> };

/**
 * Charge les éléments d'un type (ex : 'todo') pour le groupe, les déchiffre,
 * et se met à jour tout seul quand quelqu'un d'autre du groupe fait un changement.
 */
export function useItems(ctx: Ctx, kind: ItemKind) {
  const groupId = ctx.group.id;
  const { key } = ctx;
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    const { data, error } = await supabase
      .from('items')
      .select('id, kind, payload, done, created_by, created_at')
      .eq('group_id', groupId)
      .eq('kind', kind)
      .order('created_at', { ascending: false });
    if (!error && data) {
      const list: Item[] = [];
      for (const row of data as Row[]) {
        const p = decrypt<Payload>(key, row.payload);
        if (p) list.push({ ...row, title: p.title, data: p.data ?? {} });
      }
      setItems(list);
    }
    setLoading(false);
  }, [groupId, kind, key]);

  useEffect(() => {
    reload();
    const channel = supabase
      .channel(`items-${groupId}-${kind}-${Math.random().toString(36).slice(2)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'items', filter: `group_id=eq.${groupId}` }, () => reload())
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [groupId, kind, reload]);

  const add = async (title: string, data: Record<string, any> = {}) => {
    const payload = encrypt(key, { title, data });
    const { error } = await supabase.from('items').insert({ group_id: groupId, kind, payload });
    if (error) oops(error.message.includes('items_kind_check') ? needDbUpdateMessage() : error.message);
    else reload();
  };

  const update = async (item: Item, changes: Partial<Pick<Item, 'title' | 'data' | 'done'>>) => {
    const next = { ...item, ...changes };
    setItems((prev) => prev.map((i) => (i.id === item.id ? next : i)));
    const row: Record<string, any> = { done: next.done };
    if (changes.title !== undefined || changes.data !== undefined) {
      row.payload = encrypt(key, { title: next.title, data: next.data });
    }
    const { error } = await supabase.from('items').update(row).eq('id', item.id);
    if (error) oops(error.message);
  };

  const remove = async (id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
    const { error } = await supabase.from('items').delete().eq('id', id);
    if (error) oops(error.message);
  };

  return { items, loading, reload, add, update, remove };
}

/** Prénom d'un membre à partir de son identifiant. */
export function memberName(ctx: Ctx, userId?: string | null, formerLabel = '?') {
  if (!userId) return '?';
  return ctx.members.find((m) => m.user_id === userId)?.display_name ?? formerLabel;
}
