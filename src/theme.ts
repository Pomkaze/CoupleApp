import { StyleSheet } from 'react-native';

export type Colors = typeof light;

export const light = {
  bg: '#FFF7F5',
  card: '#FFFFFF',
  primary: '#E5556F',
  primaryLight: '#FDE3E8',
  text: '#2B2B2B',
  muted: '#8A8A8A',
  border: '#EFE3E1',
  input: '#FFFFFF',
  green: '#2E9E6A',
  red: '#D64545',
  dark: false,
};

export const dark: Colors = {
  bg: '#17141A',
  card: '#231F27',
  primary: '#F07A90',
  primaryLight: '#3A2730',
  text: '#F2EDEF',
  muted: '#A39CA6',
  border: '#352F3A',
  input: '#1D1A21',
  green: '#4CC38A',
  red: '#F06A6A',
  dark: true,
};

/** Mode "auto" : thème clair de 7 h à 20 h, sombre le reste du temps. */
export function isNightNow(date = new Date()) {
  const h = date.getHours();
  return h < 7 || h >= 20;
}

export function makeStyles(c: Colors) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.bg },
    content: { padding: 16, gap: 12, paddingBottom: 40 },
    button: { paddingVertical: 14, paddingHorizontal: 18, borderRadius: 12, alignItems: 'center' },
    buttonText: { fontSize: 16, fontWeight: '600' },
    input: {
      backgroundColor: c.input, borderWidth: 1, borderColor: c.border, borderRadius: 12,
      paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, color: c.text,
    },
    card: { backgroundColor: c.card, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: c.border },
    header: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: c.border, backgroundColor: c.card,
    },
    headerTitle: { fontSize: 18, fontWeight: '700', color: c.text, flex: 1, textAlign: 'center' },
    back: { color: c.primary, fontSize: 16, width: 70 },
    title: { fontSize: 24, fontWeight: '700', color: c.text },
    label: { fontSize: 14, fontWeight: '600', color: c.muted, marginTop: 4 },
    text: { fontSize: 16, color: c.text },
    bold: { fontSize: 16, color: c.text, fontWeight: '700' },
    muted: { fontSize: 14, color: c.muted },
    empty: { textAlign: 'center', color: c.muted, marginTop: 24, fontSize: 15 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: c.border, backgroundColor: c.card },
    tag: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10, backgroundColor: c.primaryLight },
    tagText: { fontSize: 12, color: c.primary, fontWeight: '600' },
    link: { fontSize: 14, color: c.primary, textDecorationLine: 'underline' },
  });
}

export type Styles = ReturnType<typeof makeStyles>;
