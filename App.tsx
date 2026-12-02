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
import Home, { Tiles } from './src/screens/Home';
import DateIdeas from './src/screens/DateIdeas';
import DialogHost from './src/DialogHost';
import Onboarding from './src/screens/Onboarding';
import Contacts from './src/screens/Contacts';
import Settings from './src/screens/Settings';
import Shopping from './src/screens/Shopping';
import Sizes from './src/screens/Sizes';
import Todo from './src/screens/Todo';
import { supabase } from './src/supabase';
import { TKey } from './src/i18n';
import { IconName } from './src/icons';
import { SettingsProvider, useApp } from './src/settings';
import { Ctx, Group, Member, ScreenName } from './src/types';
import { Tab, TabBar } from './src/tabs';
import { Header } from './src/ui';
import { useItems } from './src/useItems';
import { buildReminders, scheduleReminders } from './src/notifications';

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
      <SettingsProvider>
        <Shell />
        <DialogHost />
      </SettingsProvider>
    </SafeAreaProvider>
  );
}

/** Le cadre de l'app : couleurs du thème (jour / nuit) et barre d'état. */
function Shell() {
  const { c } = useApp();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }} edges={['top', 'bottom']}>
      <StatusBar style={c.dark ? 'light' : 'dark'} />
      {isConfigured ? <Main /> : <NotConfigured />}
    </SafeAreaView>
  );
}

function Main() {
  const { c: colors, s: styles, t } = useApp();
  const [me, setMe] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [groups, setGroups] = useState<Loaded[] | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [tab, setTab] = useState<Tab>('home');
  const [screen, setScreen] = useState<ScreenName | null>(null); // écran ouvert dans un onglet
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

  // Bouton "retour" d'Android : ferme l'écran ouvert, sinon revient à l'onglet Accueil.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (screen) { setScreen(null); return true; }
      if (tab !== 'home') { setTab('home'); return true; }
      return false;
    });
    return () => sub.remove();
  }, [screen, tab]);

  const switchTo = async (id: string) => {
    await setActiveGroupId(id);
    setActiveId(id);
    setScreen(null);
    setTab('home');
  };

  if (error) {
    return (
      <View style={[styles.screen, styles.content, { justifyContent: 'center' }]}>
        <Text style={styles.title}>{t('connectFail')}</Text>
        <Text style={styles.text}>{error}</Text>
        <Text style={styles.muted}>{t('connectFailHelp')}</Text>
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
          setScreen(null);
          setTab('home');
          await loadGroups();
        }}
      />
    );
  }

  const ctx: Ctx = { group: active.group, key: active.key, members, me };
  const back = () => setScreen(null);

  /** Ouvre un écran : depuis l'accueil, on bascule dans le bon onglet. */
  const go = (target: ScreenName) => {
    if (target === 'calendar' || target === 'expenses') { setTab(target); setScreen(null); return; }
    setTab(LISTS.includes(target) ? 'lists' : 'more');
    setScreen(target);
  };

  const renderScreen = (name: ScreenName) => {
    switch (name) {
      case 'gifts': return <Gifts ctx={ctx} onBack={back} />;
      case 'sizes': return <Sizes ctx={ctx} onBack={back} />;
      case 'todo': return <Todo ctx={ctx} onBack={back} />;
      case 'settings': return <Settings onBack={back} />;
      case 'shopping': return <Shopping ctx={ctx} onBack={back} />;
      case 'contacts': return <Contacts ctx={ctx} onBack={back} />;
      case 'date_idea':
        return <DateIdeas ctx={ctx} onBack={back} />;
      case 'group':
        return (
          <GroupScreen ctx={ctx} groups={groups.map((g) => g.group)} onBack={back}
            onChanged={() => { loadGroups(); loadMembers(); }}
            onSwitch={switchTo}
            onAddGroup={() => setOnboarding(true)}
            onLeft={async () => { await setActiveGroupId(null); setScreen(null); setTab('home'); await loadGroups(); }} />
        );
      default: return null;
    }
  };

  let body: React.ReactNode;
  if (tab === 'calendar') body = <Calendar ctx={ctx} />;
  else if (tab === 'expenses') body = <Expenses ctx={ctx} />;
  else if (tab === 'home') body = <Home ctx={ctx} go={go} />;
  else if (screen) body = renderScreen(screen);
  else body = (
    <View style={styles.screen}>
      <Header title={t(tab === 'lists' ? 'tabLists' : 'tabMore')} />
      <ScrollView contentContainerStyle={styles.content}>
        <Tiles tiles={tab === 'lists' ? LIST_TILES : MORE_TILES} go={setScreen} />
      </ScrollView>
    </View>
  );

  return (
    <View style={{ flex: 1 }}>
      <NotificationSync ctx={ctx} />
      <View style={{ flex: 1 }}>{body}</View>
      <TabBar current={tab} onChange={(x) => { setTab(x); setScreen(null); }} />
    </View>
  );
}

const LISTS: ScreenName[] = ['todo', 'shopping', 'date_idea', 'gifts'];
const LIST_TILES: { screen: ScreenName; icon: IconName; label: TKey }[] = [
  { screen: 'todo', icon: 'todo', label: 'todo' },
  { screen: 'shopping', icon: 'shopping', label: 'shopping' },
  { screen: 'date_idea', icon: 'dateIdeas', label: 'dateIdeas' },
  { screen: 'gifts', icon: 'gifts', label: 'gifts' },
];
const MORE_TILES: { screen: ScreenName; icon: IconName; label: TKey }[] = [
  { screen: 'contacts', icon: 'contacts', label: 'contacts' },
  { screen: 'sizes', icon: 'sizes', label: 'sizes' },
  { screen: 'group', icon: 'group', label: 'group' },
  { screen: 'settings', icon: 'settings', label: 'settings' },
];

/** Reprogramme les rappels du téléphone dès que les événements, tâches ou contacts changent. */
function NotificationSync({ ctx }: { ctx: Ctx }) {
  const { notifOn, lang } = useApp();
  const events = useItems(ctx, 'event').items;
  const todos = useItems(ctx, 'todo').items;
  const contacts = useItems(ctx, 'contact').items;
  useEffect(() => {
    if (Platform.OS === 'web') return;
    if (!notifOn) return; // (les rappels sont annulés dans Réglages quand on désactive)
    const id = setTimeout(() => scheduleReminders(buildReminders(ctx, events, todos, contacts, lang)), 1500);
    return () => clearTimeout(id);
  }, [notifOn, lang, events, todos, contacts, ctx.members]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

function NotConfigured() {
  const { s: styles, t } = useApp();
  return (
    <ScrollView style={styles.screen} contentContainerStyle={[styles.content, { paddingTop: 40 }]}>
      <Text style={styles.title}>{t('notReady')}</Text>
      <Text style={styles.text}>{t('notReadyText')}</Text>
    </ScrollView>
  );
}
