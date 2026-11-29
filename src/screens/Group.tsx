import React, { useState } from 'react';
import { Platform, Pressable, ScrollView, Share, Text, View } from 'react-native';
import { WEB_URL } from '../config';
import { encrypt, makeInvite } from '../crypto';
import { ask, notify, oops } from '../dialog';
import { forgetGroupKey } from '../keys';
import { supabase } from '../supabase';
import { Ctx, Group } from '../types';
import { useApp } from '../settings';
import { Button, Card, Header, Input } from '../ui';

/** Copie dans le presse-papiers. Renvoie false si ce n'est pas possible sur cet appareil. */
async function copyText(text: string): Promise<boolean> {
  try {
    if (Platform.OS === 'web') {
      await navigator.clipboard.writeText(text);
      return true;
    }
    const Clipboard = require('expo-clipboard'); // chargé seulement ici, au cas où il manquerait
    await Clipboard.setStringAsync(text);
    return true;
  } catch {
    return false;
  }
}

export default function GroupScreen({ ctx, groups, onBack, onChanged, onSwitch, onAddGroup, onLeft }: {
  ctx: Ctx;
  groups: Group[];
  onBack: () => void;
  onChanged: () => void;
  onSwitch: (id: string) => void;
  onAddGroup: () => void;
  onLeft: () => void;
}) {
  const { c: colors, s: styles, t } = useApp();
  const myName = ctx.members.find((m) => m.user_id === ctx.me)?.display_name ?? '';
  const [groupName, setGroupName] = useState(ctx.group.name);
  const [name, setName] = useState(myName);

  const invite = makeInvite(ctx.group.invite_code, ctx.key);
  const link = WEB_URL ? `${WEB_URL.replace(/\/$/, '')}/#join=${invite}` : '';
  const message = [
    t('shareMsgIntro', { name: ctx.group.name }),
    link ? t('shareMsgLink', { link, invite }) : t('shareMsgCode', { invite }),
    t('shareMsgPrivate'),
  ].join('\n\n');

  const share = async () => {
    try {
      if (Platform.OS === 'web' && !(navigator as any).share) {
        if (await copyText(message)) notify(t('copied'), t('copiedInvite'));
        return;
      }
      await Share.share({ message });
    } catch {
      if (await copyText(message)) notify(t('copied'), t('copiedInvite'));
    }
  };

  const copy = async () => {
    if (await copyText(link || invite)) notify(t('copied'), t('copiedMsg'));
    else share();
  };

  const saveNames = async () => {
    if (groupName.trim() && groupName.trim() !== ctx.group.name) {
      const { error } = await supabase.from('groups').update({ name_enc: encrypt(ctx.key, groupName.trim()) }).eq('id', ctx.group.id);
      if (error) return oops(error.message);
    }
    if (name.trim() && name.trim() !== myName) {
      const { error } = await supabase.from('group_members').update({ name_enc: encrypt(ctx.key, name.trim()) })
        .eq('group_id', ctx.group.id).eq('user_id', ctx.me);
      if (error) return oops(error.message);
    }
    onChanged();
    notify(t('saved'));
  };

  const leave = () =>
    ask(t('leaveTitle'), ctx.members.length <= 1 ? t('leaveLast') : t('leaveOther'), t('leave'), async () => {
        const { error } = await supabase.from('group_members').delete().eq('group_id', ctx.group.id).eq('user_id', ctx.me);
        if (error) return oops(error.message);
        await forgetGroupKey(ctx.group.id);
        onLeft();
      });

  return (
    <View style={styles.screen}>
      <Header title={t('group')} onBack={onBack} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Card style={{ gap: 10 }}>
          <Text style={styles.bold}>{t('inviteSomeone')}</Text>
          <Text style={styles.muted}>{t('inviteHelp')}</Text>
          <Text selectable style={[styles.text, { fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', fontSize: 12, color: colors.primary }]}>
            {link || invite}
          </Text>
          <View style={styles.row}>
            <Button title={t('copy')} variant="secondary" onPress={copy} style={{ flex: 1 }} />
            <Button title={t('share')} onPress={share} style={{ flex: 1 }} />
          </View>
        </Card>

        <Card style={{ gap: 8 }}>
          <Text style={styles.bold}>{t('members', { n: ctx.members.length })}</Text>
          {ctx.members.map((m) => (
            <Text key={m.user_id} style={styles.text}>• {m.display_name}{m.user_id === ctx.me ? ` (${t('me')})` : ''}</Text>
          ))}
        </Card>

        <Card style={{ gap: 8 }}>
          <Text style={styles.label}>{t('groupName')}</Text>
          <Input value={groupName} onChangeText={setGroupName} />
          <Text style={styles.label}>{t('myName')}</Text>
          <Input value={name} onChangeText={setName} />
          <Button title={t('save')} onPress={saveNames} />
        </Card>

        <Card style={{ gap: 8 }}>
          <Text style={styles.bold}>{t('myGroups')}</Text>
          {groups.map((g) => (
            <Pressable key={g.id} onPress={() => onSwitch(g.id)}>
              <Text style={[styles.text, g.id === ctx.group.id && { color: colors.primary, fontWeight: '700' }]}>
                {g.id === ctx.group.id ? '● ' : '○ '}{g.name}
              </Text>
            </Pressable>
          ))}
          <Button title={t('addGroup')} variant="secondary" onPress={onAddGroup} />
        </Card>

        <Button title={t('leaveGroup')} variant="danger" onPress={leave} />
      </ScrollView>
    </View>
  );
}
