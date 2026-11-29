/**
 * La fenêtre de message / confirmation de l'app, aux couleurs du thème (jour / nuit).
 * Toute l'app passe par src/dialog.ts (notify, ask, confirmDelete) qui l'affiche ici.
 */
import React, { useEffect, useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { DialogRequest, registerDialogHost } from './dialog';
import { useApp } from './settings';
import { Button } from './ui';

export default function DialogHost() {
  const { c, s } = useApp();
  const [queue, setQueue] = useState<DialogRequest[]>([]);
  const d = queue[0];

  useEffect(() => {
    registerDialogHost((req) => setQueue((q) => [...q, req]));
    return () => registerDialogHost(null);
  }, []);

  const close = () => setQueue((q) => q.slice(1));
  const cancel = d?.buttons.find((b) => b.variant === 'secondary') ?? (d?.buttons.length === 1 ? d.buttons[0] : undefined);

  return (
    <Modal visible={!!d} transparent animationType="fade" onRequestClose={() => { close(); cancel?.onPress?.(); }}>
      <Pressable onPress={() => { if (cancel) { close(); cancel.onPress?.(); } }}
        style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', alignItems: 'center', padding: 24 }}>
        {d && (
          <Pressable onPress={() => {}}
            style={{ backgroundColor: c.card, borderRadius: 20, padding: 22, width: '100%', maxWidth: 360, gap: 10, alignItems: 'center',
              borderWidth: 1, borderColor: c.border }}>
            {!!d.icon && (
              <View style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: c.primaryLight, alignItems: 'center', justifyContent: 'center', marginBottom: 2 }}>
                <Text style={{ fontSize: 28 }}>{d.icon}</Text>
              </View>
            )}
            <Text style={[s.bold, { fontSize: 19, textAlign: 'center' }]}>{d.title}</Text>
            {!!d.message && <Text style={[s.muted, { fontSize: 15, textAlign: 'center', lineHeight: 21 }]}>{d.message}</Text>}
            <View style={[s.row, { marginTop: 10, alignSelf: 'stretch' }]}>
              {d.buttons.map((b, i) => (
                <Button key={i} title={b.label} variant={b.variant ?? 'primary'} style={{ flex: 1 }}
                  onPress={() => { close(); b.onPress?.(); }} />
              ))}
            </View>
          </Pressable>
        )}
      </Pressable>
    </Modal>
  );
}
