import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, BackHandler, Platform, ScrollView, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { isConfigured } from './src/config';
import { decrypt } from './src/crypto';
import { getActiveGroupId, loadGroupKey, setActiveGroupId } from './src/keys';
import Calendar from './src/screens/Calendar';
import Expenses from './src/screens/Expenses';
import Gifts from './src/screens/Gifts';
import GroupScreen from './src/screens/Group';
import Home from './src/screens/Home';
import ListScreen from './src/screens/ListScreen';
import Onboarding from './src/screens/Onboarding';
import Sizes from './src/screens/Sizes';
import { supabase } from './src/supabase';
import { colors } from './src/theme';
import { Ctx, Group, Member, ScreenName } from './src/types';
import { styles } from './src/ui';

/** Sur la version web, un lien d'invitation ressemble à  https://…/#join=CODE.CLE */
function readInviteFromUrl(): string | undefined {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return undefined;
  const m = window.location.hash.match(/join=([^&]+)/);
  if (!m) return undefined;
  window.history.replaceState(null, '', window.location.pathname); // on retire la clé de la barre d'adresse
  return decodeURIComponent(m[1]);
}

type Loaded = { group: Group; key: Uint8Array };

export default function App() {
  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top', 'bottom']}>
        <StatusBar style="dark" />
        {isConfigured ? <Main /> : <NotConfigured />}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

function Main() {
  const [me, setMe] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [groups, setGroups] = useState<Loaded[] | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [screen, setScreen] = useState<ScreenName>('home');
  const [onboarding, setOnboarding] = useState(false);
  const [invite] = useState(readInviteFromUrl);

  // 1) Connexion anonyme : chaque appareil reçoit un identifiant, sans e-mail ni mot de passe.
  useEffect(() => {
    (async () => {
      let { data } = await supabase.auth.getSession();
      if (!data.session) {
        const res = await supabase.auth.signInAnonymously();
        if (res.error) return setError(res.error.message);
        data = { session: res.data.session! };
      }
      setMe(data.session!.user.id);
    })();
  }, []);

  // 2) Mes groupes (seulement ceux dont j'ai la clé sur cet appareil).
  const loadGroups = useCallback(async () => {
    const { data, error } = await supabase.from('groups').select('id, name_enc, invite_code');
    if (error) return setError(error.message);
    const list: Loaded[] = [];
    for (const g of data ?? []) {
      const key = await loadGroupKey(g.id);
      if (!key) continue;
      list.push({ key, group: { id: g.id, invite_code: g.invite_code, name: decrypt<string>(key, g.name_enc) ?? '🔒' } });
    }
    setGroups(list);
    const saved = await getActiveGroupId();
    const pick = list.find((l) => l.group.id === saved) ?? list[0];
    setActiveId(pick?.group.id ?? null);
    if (!pick || invite) setOnboarding(true);
  }, [invite]);

  useEffect(() => {
    if (me) loadGroups();
  }, [me, loadGroups]);

  const active = groups?.find((g) => g.group.id === activeId);

  // 3) Les membres du groupe actif (mis à jour en direct).
  const loadMembers = useCallback(async () => {
    if (!active) return;
    const { data } = await supabase.from('group_members').select('user_id, name_enc, joined_at')
      .eq('group_id', active.group.id).order('joined_at');
    setMembers((data ?? []).map((m) => ({ user_id: m.user_id, display_name: decrypt<string>(active.key, m.name_enc) ?? '🔒' })));
  }, [active]);

  useEffect(() => {
    if (!active) return;
    loadMembers();
    const channel = supabase.channel(`members-${active.group.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'group_members', filter: `group_id=eq.${active.group.id}` }, () => loadMembers())
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [active, loadMembers]);

  // Bouton "retour" d'Android : revient à l'accueil.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (screen !== 'home') {
        setScreen('home');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [screen]);

  const switchTo = async (id: string) => {
    await setActiveGroupId(id);
    setActiveId(id);
    setScreen('home');
  };

  if (error) {
    return (
      <View style={[styles.screen, styles.content, { justifyContent: 'center' }]}>
        <Text style={styles.title}>Connexion impossible</Text>
        <Text style={styles.text}>{error}</Text>
        <Text style={styles.muted}>Vérifie ta connexion Internet, et que la connexion anonyme est activée dans Supabase (voir le README).</Text>
      </View>
    );
  }

  if (!me || !groups) {
    return <View style={[styles.screen, { justifyContent: 'center' }]}><ActivityIndicator color={colors.primary} /></View>;
  }

  if (onboarding || !active) {
    return (
      <Onboarding
        initialInvite={invite}
        onCancel={active ? () => setOnboarding(false) : undefined}
        onDone={async (id) => {
          await setActiveGroupId(id);
          setOnboarding(false);
          setScreen('home');
          await loadGroups();
        }}
      />
    );
  }

  const ctx: Ctx = { group: active.group, key: active.key, members, me };
  const back = () => setScreen('home');

  switch (screen) {
    case 'expenses': return <Expenses ctx={ctx} onBack={back} />;
    case 'calendar': return <Calendar ctx={ctx} onBack={back} />;
    case 'gifts': return <Gifts ctx={ctx} onBack={back} />;
    case 'sizes': return <Sizes ctx={ctx} onBack={back} />;
    case 'todo':
      return <ListScreen ctx={ctx} kind="todo" title="To-do" placeholder="Nouvelle tâche…" emptyText="Rien à faire, profitez ! 😌" onBack={back} />;
    case 'shopping':
      return <ListScreen ctx={ctx} kind="shopping" title="Courses" placeholder="Ajouter un article…" emptyText="La liste de courses est vide." onBack={back} />;
    case 'date_idea':
      return <ListScreen ctx={ctx} kind="date_idea" title="Idées de date" placeholder="Ex : Pique-nique au bord du lac" emptyText="Ajoutez vos idées de sorties en amoureux 💕" onBack={back} />;
    case 'group':
      return (
        <GroupScreen ctx={ctx} groups={groups.map((g) => g.group)} onBack={back}
          onChanged={() => { loadGroups(); loadMembers(); }}
          onSwitch={switchTo}
          onAddGroup={() => setOnboarding(true)}
          onLeft={async () => { await setActiveGroupId(null); setScreen('home'); await loadGroups(); }} />
      );
    default:
      return <Home ctx={ctx} go={setScreen} />;
  }
}

function NotConfigured() {
  return (
    <ScrollView style={styles.screen} contentContainerStyle={[styles.content, { paddingTop: 40 }]}>
      <Text style={styles.title}>Presque prêt ! 🛠️</Text>
      <Text style={styles.text}>
        L’application n’est pas encore reliée à ta base de données Supabase.
      </Text>
      <Text style={styles.text}>
        Ouvre le fichier src/config.ts et remplace SUPABASE_URL et SUPABASE_ANON_KEY par les valeurs de ton projet Supabase
        (Project Settings → API). Le README explique tout, étape par étape.
      </Text>
    </ScrollView>
  );
}
