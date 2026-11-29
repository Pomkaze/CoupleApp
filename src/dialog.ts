import { Alert, Platform } from 'react-native';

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
    { text: 'Annuler', style: 'cancel' },
    { text: yesLabel, style: 'destructive', onPress: onYes },
  ]);
}

export function confirmDelete(onYes: () => void, what = 'cet élément') {
  ask('Supprimer ?', `Veux-tu vraiment supprimer ${what} ?`, 'Supprimer', onYes);
}
