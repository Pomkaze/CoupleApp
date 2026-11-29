import { Alert, Platform } from 'react-native';
import { Lang, translate } from './i18n';

let lang: Lang = 'fr';
export function setDialogLang(l: Lang) {
  lang = l;
}

/** Affiche un message (fonctionne aussi dans le navigateur web). */
export function notify(title: string, message?: string) {
  if (Platform.OS === 'web') window.alert(message ? `${title}\n\n${message}` : title);
  else Alert.alert(title, message);
}

/** Demande "Oui / Annuler" (fonctionne aussi dans le navigateur web). */
export function ask(title: string, message: string, yesLabel: string, onYes: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n\n${message}`)) onYes();
    return;
  }
  Alert.alert(title, message, [
    { text: translate(lang, 'cancel'), style: 'cancel' },
    { text: yesLabel, style: 'destructive', onPress: onYes },
  ]);
}

export function confirmDelete(onYes: () => void, what?: string) {
  ask(
    translate(lang, 'deleteTitle'),
    translate(lang, 'deleteMsg', { what: what ?? translate(lang, 'thisItem') }),
    translate(lang, 'delete'),
    onYes,
  );
}

export function oops(message: string) {
  notify(translate(lang, 'oops'), message);
}

export function needDbUpdateMessage() {
  return translate(lang, 'needDbUpdate');
}
