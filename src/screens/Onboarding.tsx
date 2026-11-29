import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { encrypt, generateKey, parseInvite } from '../crypto';
import { notify } from '../dialog';
import { saveGroupKey } from '../keys';
import { supabase } from '../supabase';
import { Button, Card, Input, styles } from '../ui';

export default function Onboarding({ initialInvite, onDone, onCancel }: {
  initialInvite?: string;
  onDone: (groupId: string) => void;
  onCancel?: () => void;
}) {
  const [name, setName] = useState('');
  const [groupName, setGroupName] = useState('');
  const [invite, setInvite] = useState(initialInvite ?? '');
  const [busy, setBusy] = useState(false);

  const create = async () => {
    if (!name.trim()) return notify('Ton prénom', 'Écris d’abord ton prénom.');
    setBusy(true);
    const key = generateKey(); // 🔒 la clé secrète du groupe, créée ici
    const { data, error } = await supabase.rpc('create_group', {
      group_name_enc: encrypt(key, groupName.trim() || 'Notre groupe'),
      my_name_enc: encrypt(key, name.trim()),
    });
    if (error) {
      setBusy(false);
      return notify('Oups', error.message);
    }
    await saveGroupKey(data.id, key);
    setBusy(false);
    onDone(data.id);
  };

  const join = async () => {
    if (!name.trim()) return notify('Ton prénom', 'Écris d’abord ton prénom.');
    const parsed = parseInvite(invite);
    if (!parsed) return notify('Invitation', 'Colle l’invitation complète reçue (le lien ou le texte avec un point au milieu).');
    setBusy(true);
    const { data, error } = await supabase.rpc('join_group', {
      code: parsed.code,
      my_name_enc: encrypt(parsed.key, name.trim()),
    });
    if (error) {
      setBusy(false);
      return notify('Oups', error.message.includes('Code invalide') ? 'Cette invitation n’existe pas.' : error.message);
    }
    await saveGroupKey(data.id, parsed.key);
    setBusy(false);
    onDone(data.id);
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: 32 }]} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Bienvenue 💞</Text>
        <Text style={styles.muted}>
          Crée un groupe pour ton couple (ou ton trouple, ton polycule…), puis envoie l’invitation aux autres pour relier vos téléphones.
          Tout est chiffré : personne d’autre que les membres ne peut lire vos données.
        </Text>

        <Text style={styles.label}>Ton prénom</Text>
        <Input value={name} onChangeText={setName} placeholder="Ex : Hugo" />

        {!initialInvite && (
          <Card style={{ gap: 10, marginTop: 8 }}>
            <Text style={[styles.text, { fontWeight: '700' }]}>Créer un nouveau groupe</Text>
            <Input value={groupName} onChangeText={setGroupName} placeholder="Nom du groupe (ex : Hugo & Léa)" />
            <Button title="Créer le groupe" onPress={create} disabled={busy} />
          </Card>
        )}

        <Card style={{ gap: 10 }}>
          <Text style={[styles.text, { fontWeight: '700' }]}>Rejoindre avec une invitation</Text>
          <Input value={invite} onChangeText={setInvite} placeholder="Colle ici l’invitation reçue"
            autoCapitalize="none" autoCorrect={false} />
          <Button title="Rejoindre" variant={initialInvite ? 'primary' : 'secondary'} onPress={join} disabled={busy} />
        </Card>

        {onCancel && <View><Button title="Annuler" variant="secondary" onPress={onCancel} /></View>}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
