/**
 * 🔔 Rappels locaux : ils sont programmés sur le téléphone lui-même.
 * Rien ne passe par Internet, donc le chiffrement de bout en bout reste intact.
 *
 * Le module est chargé "à la demande" : s'il manque (web, ancienne version d'Expo Go…),
 * l'application continue de marcher, simplement sans rappels.
 */
import { Platform } from 'react-native';
import { addDays, daysUntil, nextBirthday, todayIso } from './dates';
import { Lang, translate } from './i18n';
import { Ctx, Item } from './types';

let mod: any | null | undefined;
function N(): any | null {
  if (mod !== undefined) return mod;
  if (Platform.OS === 'web') return (mod = null);
  try {
    mod = require('expo-notifications');
    mod.setNotificationHandler({
      handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
    });
    if (Platform.OS === 'android') {
      mod.setNotificationChannelAsync('default', { name: 'Rappels', importance: mod.AndroidImportance?.HIGH ?? 4 }).catch(() => {});
    }
  } catch {
    mod = null;
  }
  return mod;
}

export function notificationsAvailable() {
  return !!N();
}

/** Demande l'autorisation. Renvoie true si c'est accepté. */
export async function askPermission(): Promise<boolean> {
  const n = N();
  if (!n) return false;
  try {
    const current = await n.getPermissionsAsync();
    if (current.granted) return true;
    const res = await n.requestPermissionsAsync();
    return !!res.granted;
  } catch {
    return false;
  }
}

type Reminder = { when: Date; title: string; body: string };

function at(iso: string, time: string) {
  const [h, m] = time.split(':').map(Number);
  return new Date(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10), h, m);
}

/** Calcule les rappels des 60 prochains jours. */
export function buildReminders(ctx: Ctx, events: Item[], todos: Item[], contacts: Item[], lang: Lang): Reminder[] {
  const t = (k: any, v?: any) => translate(lang, k, v);
  const now = new Date();
  const today = todayIso();
  const horizon = addDays(today, 60);
  const out: Reminder[] = [];

  for (const e of events) {
    if (!e.data.date || e.data.date < today || e.data.date > horizon) continue;
    if (e.data.time) {
      const start = at(e.data.date, e.data.time);
      out.push({ when: new Date(start.getTime() - 3600_000), title: `📅 ${e.title}`, body: t('notifInOneHour', { time: e.data.time }) });
    } else {
      out.push({ when: at(e.data.date, '09:00'), title: `📅 ${e.title}`, body: t('notifToday') });
    }
  }
  for (const td of todos) {
    if (td.done || !td.data.due || td.data.due < today || td.data.due > horizon) continue;
    out.push({ when: at(td.data.due, '09:00'), title: t('notifTodo'), body: td.title });
  }
  for (const c of contacts) {
    if (!c.data.bday) continue;
    const day = nextBirthday(c.data.bday, today);
    if (daysUntil(day, today) > 60) continue;
    const name = c.data.member ? ctx.members.find((m) => m.user_id === c.data.member)?.display_name ?? c.title : c.title;
    if (c.data.member === ctx.me) continue; // pas besoin de se rappeler son propre anniversaire
    out.push({ when: at(day, '09:00'), title: t('notifBirthday', { name }), body: t('notifBirthdayBody') });
  }
  // iPhone limite à 64 rappels programmés : on garde les plus proches
  return out.filter((r) => r.when > now).sort((a, b) => a.when.getTime() - b.when.getTime()).slice(0, 60);
}

/** Remplace tous les rappels programmés par la nouvelle liste. */
export async function scheduleReminders(reminders: Reminder[]) {
  const n = N();
  if (!n) return;
  try {
    await n.cancelAllScheduledNotificationsAsync();
    for (const r of reminders) {
      await n.scheduleNotificationAsync({
        content: { title: r.title, body: r.body },
        trigger: { type: n.SchedulableTriggerInputTypes?.DATE ?? 'date', date: r.when, channelId: 'default' },
      });
    }
  } catch (e) {
    console.warn('Rappels non programmés', e);
  }
}

export async function cancelReminders() {
  const n = N();
  if (!n) return;
  try {
    await n.cancelAllScheduledNotificationsAsync();
  } catch {}
}
