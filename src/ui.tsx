import React from 'react';
import { Platform, Pressable, Text, TextInput, TextInputProps, View, ViewStyle } from 'react-native';
import { notify } from './dialog';
import { useApp } from './settings';
import { Icon, IconName } from './icons';

export function Button({ title, onPress, variant = 'primary', disabled, style, icon }: {
  title: string;
  icon?: IconName;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
  style?: ViewStyle;
}) {
  const { c, s } = useApp();
  const bg = variant === 'primary' ? c.primary : variant === 'danger' ? c.red : c.primaryLight;
  const fg = variant === 'secondary' ? c.primary : '#fff';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [s.button, { backgroundColor: bg, opacity: disabled ? 0.5 : pressed ? 0.8 : 1 }, style]}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {icon && <Icon name={icon} size={20} color={fg} />}
        {!!title && <Text style={[s.buttonText, { color: fg }]}>{title}</Text>}
      </View>
    </Pressable>
  );
}

export function Input(props: TextInputProps) {
  const { c, s } = useApp();
  return <TextInput placeholderTextColor={c.muted} {...props} style={[s.input, props.style]} />;
}

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  const { s } = useApp();
  return <View style={[s.card, style]}>{children}</View>;
}

export function Header({ title, onBack, right }: { title: string; onBack?: () => void; right?: React.ReactNode }) {
  const { s, t } = useApp();
  return (
    <View style={s.header}>
      {onBack ? (
        <Pressable onPress={onBack} hitSlop={12}>
          <Text style={s.back}>{t('back')}</Text>
        </Pressable>
      ) : <View style={{ width: 70 }} />}
      <Text style={s.headerTitle} numberOfLines={1}>{title}</Text>
      <View style={{ width: 70, alignItems: 'flex-end' }}>{right}</View>
    </View>
  );
}

export function Empty({ text }: { text: string }) {
  const { s } = useApp();
  return <Text style={s.empty}>{text}</Text>;
}

/** Petite étiquette colorée (tag). */
export function Tag({ label }: { label: string }) {
  const { s } = useApp();
  return <View style={s.tag}><Text style={s.tagText}>{label}</Text></View>;
}

/** Bouton croix discret pour supprimer. */
export function DeleteX({ onPress }: { onPress: () => void }) {
  const { c } = useApp();
  return (
    <Pressable onPress={onPress} hitSlop={10}>
      <Icon name="close" size={20} color={c.muted} />
    </Pressable>
  );
}

/** Petite rangée de "pastilles" pour choisir une ou plusieurs options. */
export function Chips<T extends string>({ options, selected, onToggle }: {
  options: { value: T; label: string }[];
  selected: T[];
  onToggle: (value: T) => void;
}) {
  const { c, s } = useApp();
  return (
    <View style={s.chips}>
      {options.map((o) => {
        const on = selected.includes(o.value);
        return (
          <Pressable key={o.value} onPress={() => onToggle(o.value)}
            style={[s.chip, on && { backgroundColor: c.primary, borderColor: c.primary }]}>
            <Text style={{ color: on ? '#fff' : c.text }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Bouton "Coller" à côté d'une case : colle ce qui a été copié (ex : un lien Google Maps). */
export function PasteButton({ onPaste }: { onPaste: (text: string) => void }) {
  const { c, t } = useApp();
  const paste = async () => {
    try {
      let text = '';
      if (Platform.OS === 'web') text = await (navigator as any).clipboard.readText();
      else text = await require('expo-clipboard').getStringAsync();
      if (text && text.trim()) onPaste(text.trim());
      else notify(t('pasteEmpty'));
    } catch {
      notify(t('pasteFail'));
    }
  };
  return (
    <Pressable onPress={paste} hitSlop={4}
      style={({ pressed }) => ({
        height: 48, paddingHorizontal: 12, borderRadius: 12, justifyContent: 'center',
        backgroundColor: c.primaryLight, opacity: pressed ? 0.7 : 1,
      })}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Icon name="paste" size={18} />
        <Text style={{ color: c.primary, fontWeight: '600', fontSize: 15 }}>{t('paste')}</Text>
      </View>
    </Pressable>
  );
}
