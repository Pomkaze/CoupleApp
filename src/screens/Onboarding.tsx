import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { encrypt, generateKey, parseInvite } from '../crypto';
import { notify, oops } from '../dialog';
import { saveGroupKey } from '../keys';
import { supabase } from '../supabase';
import { useApp } from '../settings';
import { Button, Card, Input } from '../ui';

export default function Onboarding({ initialInvite, onDone, onCancel }: {
  initialInvite?: string;
  onDone: (groupId: string) => void;
  onCancel?: () => void;
}) {
  const { s: styles, t } = useApp();
  const [name, setName] = useState('');
  const [groupName, setGroupName] = useState('');
  const [invite, setInvite] = useState(initialInvite ?? '');
  const [busy, setBusy] = useState(false);

  const create = async () => {
    if (!name.trim()) return notify(t('yourName'), t('yourNameMissing'));
    setBusy(true);
    const key = generateKey(); // 🔒 la clé secrète du groupe, créée ici
    const { data, error } = await supabase.rpc('create_group', {
      group_name_enc: encrypt(key, groupName.trim() || t('defaultGroupName')),
      my_name_enc: encrypt(key, name.trim()),
    });
    if (error) {
      setBusy(false);
      return oops(error.message);
    }
    await saveGroupKey(data.id, key);
    setBusy(false);
    onDone(data.id);
  };

  const join = async () => {
    if (!name.trim()) return notify(t('yourName'), t('yourNameMissing'));
    const parsed = parseInvite(invite);
    if (!parsed) return notify(t('inviteTitle'), t('inviteBad'));
    setBusy(true);
    const { data, error } = await supabase.rpc('join_group', {
      code: parsed.code,
      my_name_enc: encrypt(parsed.key, name.trim()),
    });
    if (error) {
      setBusy(false);
      return oops(error.message.includes('Code invalide') ? t('inviteUnknown') : error.message);
    }
    await saveGroupKey(data.id, parsed.key);
    setBusy(false);
    onDone(data.id);
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: 32 }]} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>{t('welcome')}</Text>
        <Text style={styles.muted}>{t('welcomeText')}</Text>

        <Text style={styles.label}>{t('yourName')}</Text>
        <Input value={name} onChangeText={setName} placeholder={t('yourNamePh')} />

        {!initialInvite && (
          <Card style={{ gap: 10, marginTop: 8 }}>
            <Text style={styles.bold}>{t('createGroup')}</Text>
            <Input value={groupName} onChangeText={setGroupName} placeholder={t('groupNamePh')} />
            <Button title={t('createBtn')} onPress={create} disabled={busy} />
          </Card>
        )}

        <Card style={{ gap: 10 }}>
          <Text style={styles.bold}>{t('joinTitle')}</Text>
          <Input value={invite} onChangeText={setInvite} placeholder={t('invitePh')}
            autoCapitalize="none" autoCorrect={false} />
          <Button title={t('joinBtn')} variant={initialInvite ? 'primary' : 'secondary'} onPress={join} disabled={busy} />
        </Card>

        {onCancel && <View><Button title={t('cancel')} variant="secondary" onPress={onCancel} /></View>}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
