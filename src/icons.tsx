/**
 * 🎨 Les icônes de l'app, au même endroit.
 *
 * Style « pastille douce » : icônes dessinées (MaterialCommunityIcons) qui prennent
 * TOUJOURS leurs couleurs dans le thème (`useApp().c`). Si on change le thème,
 * toutes les icônes suivent automatiquement : ne jamais mettre de couleur en dur ici.
 *
 * Pour ajouter une icône : ajoute un nom dans GLYPHS (version contour, version pleine).
 * Catalogue des dessins : https://icons.expo.fyi (famille MaterialCommunityIcons).
 */
import { MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import { StyleProp, Text, TextStyle, View } from 'react-native';
import { useApp } from './settings';

// [contour, plein]
const GLYPHS = {
  home: ['home-outline', 'home'],
  calendar: ['calendar-month-outline', 'calendar-month'],
  calendarRange: ['calendar-range-outline', 'calendar-range'],
  expenses: ['wallet-outline', 'wallet'],
  lists: ['clipboard-list-outline', 'clipboard-list'],
  more: ['dots-horizontal-circle-outline', 'dots-horizontal-circle'],
  todo: ['checkbox-marked-circle-outline', 'checkbox-marked-circle'],
  shopping: ['cart-outline', 'cart'],
  dateIdeas: ['glass-wine', 'glass-wine'],
  gifts: ['gift-outline', 'gift'],
  contacts: ['card-account-details-outline', 'card-account-details'],
  sizes: ['tshirt-crew-outline', 'tshirt-crew'],
  group: ['account-group-outline', 'account-group'],
  settings: ['cog-outline', 'cog'],
  location: ['map-marker-outline', 'map-marker'],
  birthday: ['cake-variant-outline', 'cake-variant'],
  phone: ['phone-outline', 'phone'],
  mail: ['email-outline', 'email'],
  note: ['note-text-outline', 'note-text'],
  edit: ['pencil-outline', 'pencil'],
  time: ['clock-outline', 'clock'],
  trash: ['trash-can-outline', 'trash-can'],
  close: ['close', 'close'],
  check: ['check', 'check'],
  link: ['link-variant', 'link-variant'],
  paste: ['content-paste', 'content-paste'],
  bell: ['bell-outline', 'bell'],
  refund: ['cash-refund', 'cash-refund'],
  broom: ['broom', 'broom'],
  search: ['magnify', 'magnify'],
  chevron: ['chevron-right', 'chevron-right'],
  question: ['help-circle-outline', 'help-circle'],
  sad: ['emoticon-sad-outline', 'emoticon-sad'],
  tag: ['tag-outline', 'tag'],
  lock: ['lock-outline', 'lock'],
} as const;

export type IconName = keyof typeof GLYPHS;

/** Le dessin seul. Couleur par défaut : la couleur principale du thème. */
export function Icon({ name, size = 18, color, outline }: { name: IconName; size?: number; color?: string; outline?: boolean }) {
  const { c } = useApp();
  return <MaterialCommunityIcons name={GLYPHS[name][outline ? 0 : 1]} size={size} color={color ?? c.primary} />;
}

/** Icône sur sa pastille (couleur claire du thème) : tuiles, cartes de l'accueil, fenêtres. */
export function IconBadge({ name, size = 30, round }: { name: IconName; size?: number; round?: boolean }) {
  const { c } = useApp();
  const box = Math.round(size * 1.75);
  return (
    <View style={{
      width: box, height: box, borderRadius: round ? box / 2 : box * 0.3,
      backgroundColor: c.primaryLight, alignItems: 'center', justifyContent: 'center',
    }}>
      <Icon name={name} size={size} />
    </View>
  );
}

/** Icône de la barre d'onglets : pleine dans une pastille quand l'onglet est ouvert. */
export function TabIcon({ name, active }: { name: IconName; active: boolean }) {
  const { c } = useApp();
  return (
    <View style={{ paddingHorizontal: 14, paddingVertical: 3, borderRadius: 14, backgroundColor: active ? c.primaryLight : 'transparent' }}>
      <Icon name={name} size={22} color={active ? c.primary : c.muted} outline={!active} />
    </View>
  );
}

/** Une petite icône suivie d'un texte (adresse, téléphone, date…). */
export function IconText({ icon, children, style, color, numberOfLines }: {
  icon: IconName; children: React.ReactNode; style?: StyleProp<TextStyle>; color?: string; numberOfLines?: number;
}) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <Icon name={icon} size={16} color={color} />
      <Text style={[{ flexShrink: 1 }, style]} numberOfLines={numberOfLines}>{children}</Text>
    </View>
  );
}
