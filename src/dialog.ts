/**
 * 💬 Fenêtres de message et de confirmation.
 * Elles sont dessinées par l'app elle-même (src/DialogHost.tsx), avec les couleurs du thème :
 * si l'apparence de l'app change, ces fenêtres suivent automatiquement.
 */
import type { IconName } from './icons';
import { Alert, Platform } from 'react-native';
import { Lang, translate } from './i18n';

let lang: Lang = 'fr';
export function setDialogLang(l: Lang) {
  lang = l;
}

export type DialogButton = { label: string; variant?: 'primary' | 'secondary' | 'danger'; onPress?: () => void };
export type DialogRequest = { icon?: IconName; title: string; message?: string; buttons: DialogButton[] };

let host: ((d: DialogRequest) => void) | null = null;
/** Appelé par <DialogHost /> quand il est affiché. */
export function registerDialogHost(fn: ((d: DialogRequest) => void) | null) {
  host = fn;
}

function show(d: DialogRequest) {
  if (host) return host(d);
  // secours, si la fenêtre maison n'est pas encore prête
  const text = d.message ? `${d.title}\n\n${d.message}` : d.title;
  if (Platform.OS === 'web') {
    if (d.buttons.length > 1) { if (window.confirm(text)) d.buttons[d.buttons.length - 1].onPress?.(); }
    else window.alert(text);
    return;
  }
  Alert.alert(d.title, d.message, d.buttons.map((b) => ({ text: b.label, onPress: b.onPress })));
}

/** Affiche un message avec un bouton OK. */
export function notify(title: string, message?: string, icon?: IconName) {
  show({ icon, title, message, buttons: [{ label: 'OK', variant: 'primary' }] });
}

/** Demande "Annuler / Oui". */
export function ask(title: string, message: string, yesLabel: string, onYes: () => void, icon: IconName = 'question', danger = true) {
  show({
    icon, title, message,
    buttons: [
      { label: translate(lang, 'cancel'), variant: 'secondary' },
      { label: yesLabel, variant: danger ? 'danger' : 'primary', onPress: onYes },
    ],
  });
}

export function confirmDelete(onYes: () => void, what?: string) {
  ask(
    translate(lang, 'deleteTitle'),
    translate(lang, 'deleteMsg', { what: what ?? translate(lang, 'thisItem') }),
    translate(lang, 'delete'),
    onYes,
    'trash',
  );
}

export function oops(message: string) {
  notify(translate(lang, 'oops'), message, 'sad');
}

export function needDbUpdateMessage() {
  return translate(lang, 'needDbUpdate');
}
