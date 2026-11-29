import * as Clipboard from 'expo-clipboard';
import React, { useState } from 'react';
import { Platform, Pressable, ScrollView, Share, Text, View } from 'react-native';
import { WEB_URL } from '../config';
import { encrypt, makeInvite } from '../crypto';
import { ask, notify } from '../dialog';
import { forgetGroupKey } from '../keys';
import { supabase } from '../supabase';
import { colors } from '../theme';
import { Ctx, Group } from '../types';
import { Button, Card, Header, Input, styles } from '../ui';

export default function GroupScreen({ ctx, groups, onBack, onChanged, onSwitch, onAddGroup, onLeft }: {
  ctx: Ctx;
  groups: Group[];
  onBack: () => void;
  onChanged: () => void;
  onSwitch: (id: string) => void;
  onAddGroup: () => void;
  onLeft: () => void;
}) {
  const myName = ctx.members.find((m) => m.user_id === ctx.me)?.display_name ?? '';
  const [groupName, setGroupName] = useState(ctx.group.name);
  const [name, setName] = useState(myName);

  const invite = makeInvite(ctx.group.invite_code, ctx.key);
  const link = WEB_URL ? `${WEB_URL.replace(/\/$/, '')}/#join=${invite}` : '';
  const message =
    `Rejoins notre groupe « ${ctx.group.name} » sur l’app de couple 💞\n\n` +
    (link ? `Ouvre ce lien : ${link}\n\nOu, dans l’app, colle cette invitation :\n${invite}` : `Dans l’app, colle cette invitation :\n${invite}`) +
    `\n\n🔒 Garde ce message privé : il contient la clé secrète du groupe.`;

  const share = async () => {
    try {
      if (Platform.OS === 'web' && !(navigator as any).share) {
        await Clipboard.setStringAsync(message);
        return notify('Copié !', 'L’invitation est copiée. Colle-la dans un message privé.');
      }
      await Share.share({ message });
    } catch {
      await Clipboard.setStringAsync(message);
      notify('Copié !', 'L’invitation est copiée. Colle-la dans un message privé.');
    }
  };

  const copy = async () => {
    await Clipboard.setStringAsync(link || invite);
    notify('Copié !', 'Colle-la dans un message privé.');
  };

  const saveNames = async () => {
    if (groupName.trim() && groupName.trim() !== ctx.group.name) {
      const { error } = await supabase.from('groups').update({ name_enc: encrypt(ctx.key, groupName.trim()) }).eq('id', ctx.group.id);
      if (error) return notify('Oups', error.message);
    }
    if (name.trim() && name.trim() !== myName) {
      const { error } = await supabase.from('group_members').update({ name_enc: encrypt(ctx.key, name.trim()) })
        .eq('group_id', ctx.group.id).eq('user_id', ctx.me);
      if (error) return notify('Oups', error.message);
    }
    onChanged();
    notify('Enregistré ✓');
  };

  const leave = () =>
    ask('Quitter le groupe ?',
      ctx.members.length <= 1
        ? 'Tu es le dernier membre : toutes les données de ce groupe deviendront illisibles pour toujours.'
        : 'Tu ne verras plus les données de ce groupe. Il faudra une nouvelle invitation pour revenir.',
      'Quitter', async () => {
        const { error } = await supabase.from('group_members').delete().eq('group_id', ctx.group.id).eq('user_id', ctx.me);
        if (error) return notify('Oups', error.message);
        await forgetGroupKey(ctx.group.id);
        onLeft();
      });

  return (
    <View style={styles.screen}>
      <Header title="Groupe" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Card style={{ gap: 10 }}>
          <Text style={[styles.text, { fontWeight: '700' }]}>Inviter quelqu’un 💌</Text>
          <Text style={styles.muted}>
            Envoie l’invitation à ta ou tes partenaires. Elle contient la clé secrète du groupe : partage-la seulement en privé.
            N’importe quel membre peut la renvoyer si quelqu’un change de téléphone.
          </Text>
          <Text selectable style={[styles.text, { fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', fontSize: 12, color: colors.primary }]}>
            {link || invite}
          </Text>
          <View style={styles.row}>
            <Button title="Copier" variant="secondary" onPress={copy} style={{ flex: 1 }} />
            <Button title="Partager" onPress={share} style={{ flex: 1 }} />
          </View>
        </Card>

        <Card style={{ gap: 8 }}>
          <Text style={[styles.text, { fontWeight: '700' }]}>Membres ({ctx.members.length})</Text>
          {ctx.members.map((m) => (
            <Text key={m.user_id} style={styles.text}>• {m.display_name}{m.user_id === ctx.me ? ' (moi)' : ''}</Text>
          ))}
        </Card>

        <Card style={{ gap: 8 }}>
          <Text style={styles.label}>Nom du groupe</Text>
          <Input value={groupName} onChangeText={setGroupName} />
          <Text style={styles.label}>Mon prénom</Text>
          <Input value={name} onChangeText={setName} />
          <Button title="Enregistrer" onPress={saveNames} />
        </Card>

        <Card style={{ gap: 8 }}>
          <Text style={[styles.text, { fontWeight: '700' }]}>Mes groupes</Text>
          {groups.map((g) => (
            <Pressable key={g.id} onPress={() => onSwitch(g.id)}>
              <Text style={[styles.text, g.id === ctx.group.id && { color: colors.primary, fontWeight: '700' }]}>
                {g.id === ctx.group.id ? '● ' : '○ '}{g.name}
              </Text>
            </Pressable>
          ))}
          <Button title="Créer ou rejoindre un autre groupe" variant="secondary" onPress={onAddGroup} />
        </Card>

        <Button title="Quitter ce groupe" variant="danger" onPress={leave} />
      </ScrollView>
    </View>
  );
}
