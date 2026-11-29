import React from 'react';
import { Pressable, Text, TextInput, TextInputProps, View, ViewStyle } from 'react-native';
import { useApp } from './settings';

export function Button({ title, onPress, variant = 'primary', disabled, style }: {
  title: string;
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
      <Text style={[s.buttonText, { color: fg }]}>{title}</Text>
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

/** Bouton "✕" discret pour supprimer. */
export function DeleteX({ onPress }: { onPress: () => void }) {
  const { c } = useApp();
  return (
    <Pressable onPress={onPress} hitSlop={10}>
      <Text style={{ fontSize: 18, color: c.muted }}>✕</Text>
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
