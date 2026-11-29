/**
 * 📅 Sélecteurs de date et d'heure, faits "maison" en JavaScript :
 * ils marchent dans Expo Go (Android, iPhone) et dans le navigateur, sans module natif.
 */
import React, { useEffect, useRef, useState } from 'react';
import { Modal, NativeScrollEvent, NativeSyntheticEvent, Pressable, ScrollView, Text, View } from 'react-native';
import { isoOf, monthName, todayIso, weekDayInitials } from './dates';
import { useApp } from './settings';
import { Button } from './ui';

function Sheet({ visible, onClose, children }: { visible: boolean; onClose: () => void; children: React.ReactNode }) {
  const { c } = useApp();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable onPress={onClose}
        style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', alignItems: 'center', padding: 20 }}>
        {/* on empêche un clic dans la carte de fermer la fenêtre */}
        <Pressable onPress={() => {}}
          style={{ backgroundColor: c.card, borderRadius: 18, padding: 16, width: '100%', maxWidth: 380, gap: 12 }}>
          {children}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

/** Petit calendrier mensuel : on touche un jour pour le choisir. */
export function DatePicker({ visible, value, onPick, onClose }: {
  visible: boolean;
  value?: string | null; // "2026-12-25"
  onPick: (iso: string) => void;
  onClose: () => void;
}) {
  const { c, s, t, lang } = useApp();
  const start = value || todayIso();
  const [year, setYear] = useState(+start.slice(0, 4));
  const [month, setMonth] = useState(+start.slice(5, 7) - 1);

  useEffect(() => {
    if (visible) {
      const v = value || todayIso();
      setYear(+v.slice(0, 4));
      setMonth(+v.slice(5, 7) - 1);
    }
  }, [visible, value]);

  const move = (delta: number) => {
    const d = new Date(year, month + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth());
  };

  const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7; // lundi = 0
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [...Array(firstWeekday).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  const today = todayIso();

  return (
    <Sheet visible={visible} onClose={onClose}>
      <View style={[s.row, { justifyContent: 'space-between' }]}>
        <Pressable onPress={() => move(-1)} hitSlop={12}><Text style={{ fontSize: 26, color: c.primary }}>‹</Text></Pressable>
        <Text style={[s.bold, { textTransform: 'capitalize' }]}>{monthName(month, lang)} {year}</Text>
        <Pressable onPress={() => move(1)} hitSlop={12}><Text style={{ fontSize: 26, color: c.primary }}>›</Text></Pressable>
      </View>
      <View style={{ flexDirection: 'row' }}>
        {weekDayInitials(lang).map((d, i) => (
          <Text key={i} style={[s.muted, { width: `${100 / 7}%`, textAlign: 'center', fontWeight: '600' }]}>{d}</Text>
        ))}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {cells.map((day, i) => {
          const iso = day ? isoOf(year, month, day) : '';
          const selected = iso === value;
          const isToday = iso === today;
          return (
            <View key={i} style={{ width: `${100 / 7}%`, aspectRatio: 1, padding: 2 }}>
              {day && (
                <Pressable onPress={() => { onPick(iso); onClose(); }}
                  style={{
                    flex: 1, borderRadius: 100, alignItems: 'center', justifyContent: 'center',
                    backgroundColor: selected ? c.primary : 'transparent',
                    borderWidth: isToday && !selected ? 1.5 : 0, borderColor: c.primary,
                  }}>
                  <Text style={{ color: selected ? '#fff' : c.text, fontWeight: isToday || selected ? '700' : '400' }}>{day}</Text>
                </Pressable>
              )}
            </View>
          );
        })}
      </View>
      <View style={s.row}>
        <Button title={t('today')} variant="secondary" style={{ flex: 1 }} onPress={() => { onPick(today); onClose(); }} />
        <Button title={t('cancel')} variant="secondary" style={{ flex: 1 }} onPress={onClose} />
      </View>
    </Sheet>
  );
}

const ROW = 44;
const VISIBLE = 5;

/** Une colonne qui défile (heures ou minutes). La valeur au milieu est celle choisie. */
function Wheel({ values, value, onChange }: { values: number[]; value: number; onChange: (v: number) => void }) {
  const { c } = useApp();
  const ref = useRef<any>(null); // la liste qui défile
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const index = Math.max(0, values.indexOf(value));

  useEffect(() => {
    const id = setTimeout(() => ref.current?.scrollTo({ y: index * ROW, animated: false }), 50);
    return () => clearTimeout(id);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const settle = (y: number) => {
    const i = Math.min(values.length - 1, Math.max(0, Math.round(y / ROW)));
    ref.current?.scrollTo({ y: i * ROW, animated: true });
    if (values[i] !== value) onChange(values[i]);
  };

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = e.nativeEvent.contentOffset.y;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => settle(y), 120);
  };

  return (
    <View style={{ height: ROW * VISIBLE, width: 80 }}>
      <View pointerEvents="none" style={{
        position: 'absolute', top: ROW * 2, left: 0, right: 0, height: ROW,
        borderRadius: 10, backgroundColor: c.primaryLight,
      }} />
      <ScrollView ref={ref} showsVerticalScrollIndicator={false} snapToInterval={ROW} decelerationRate="fast"
        onScroll={onScroll} scrollEventThrottle={16} contentContainerStyle={{ paddingVertical: ROW * 2 }}>
        {values.map((v, i) => (
          <Pressable key={v} onPress={() => { ref.current?.scrollTo({ y: i * ROW, animated: true }); onChange(v); }}
            style={{ height: ROW, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontSize: v === value ? 24 : 18, color: v === value ? c.primary : c.muted, fontWeight: v === value ? '700' : '400' }}>
              {String(v).padStart(2, '0')}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = Array.from({ length: 12 }, (_, i) => i * 5);

/** Choix de l'heure avec deux colonnes qui défilent (heures, minutes par 5). */
export function TimePicker({ visible, value, title, onPick, onClose }: {
  visible: boolean;
  value?: string | null; // "19:30"
  title: string;
  onPick: (time: string) => void;
  onClose: () => void;
}) {
  const { s, t } = useApp();
  const [h, setH] = useState(19);
  const [m, setM] = useState(0);

  useEffect(() => {
    if (!visible) return;
    if (value && /^\d{2}:\d{2}$/.test(value)) {
      setH(+value.slice(0, 2));
      setM(Math.round(+value.slice(3) / 5) * 5 % 60);
    } else {
      setH(19);
      setM(0);
    }
  }, [visible, value]);

  return (
    <Sheet visible={visible} onClose={onClose}>
      <Text style={[s.bold, { textAlign: 'center' }]}>{title}</Text>
      {visible && (
        <View style={[s.row, { justifyContent: 'center' }]}>
          <Wheel values={HOURS} value={h} onChange={setH} />
          <Text style={[s.bold, { fontSize: 24 }]}>:</Text>
          <Wheel values={MINUTES} value={m} onChange={setM} />
        </View>
      )}
      <View style={s.row}>
        <Button title={t('cancel')} variant="secondary" style={{ flex: 1 }} onPress={onClose} />
        <Button title="OK" style={{ flex: 1 }}
          onPress={() => { onPick(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`); onClose(); }} />
      </View>
    </Sheet>
  );
}
