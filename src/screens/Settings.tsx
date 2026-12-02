import React from 'react';
import { Platform, ScrollView, Switch, Text, View } from 'react-native';
import { Icon } from '../icons';
import { notify } from '../dialog';
import { askPermission, cancelReminders, notificationsAvailable } from '../notifications';
import { Lang } from '../i18n';
import { ThemeMode, useApp } from '../settings';
import { Card, Chips, Header } from '../ui';

export default function Settings({ onBack }: { onBack?: () => void }) {
  const { c, s, t, lang, setLang, themeMode, setThemeMode, notifOn, setNotifOn } = useApp();
  const toggleNotif = async (on: boolean) => {
    if (!on) { setNotifOn(false); cancelReminders(); return; }
    if (!notificationsAvailable()) return notify(t('notifications'), t('notifUnavailable'));
    if (await askPermission()) setNotifOn(true);
    else notify(t('notifications'), t('notifDenied'));
  };
  return (
    <View style={s.screen}>
      <Header title={t('settings')} onBack={onBack} />
      <ScrollView contentContainerStyle={s.content}>
        <Card style={{ gap: 10 }}>
          <Text style={s.bold}>{t('language')}</Text>
          <Chips<Lang>
            options={[{ value: 'fr', label: '🇫🇷 Français' }, { value: 'en', label: '🇬🇧 English' }, { value: 'de', label: '🇩🇪 Deutsch' }]}
            selected={[lang]} onToggle={setLang} />
        </Card>
        <Card style={{ gap: 10 }}>
          <Text style={s.bold}>{t('appearance')}</Text>
          <Chips<ThemeMode>
            options={[
              { value: 'auto', label: t('themeAuto') },
              { value: 'light', label: t('themeLight') },
              { value: 'dark', label: t('themeDark') },
            ]}
            selected={[themeMode]} onToggle={setThemeMode} />
          <Text style={s.muted}>{t('themeAutoHelp')}</Text>
        </Card>
        <Card style={{ gap: 10 }}>
          <View style={[s.row, { gap: 8 }]}><Icon name="bell" size={20} /><Text style={s.bold}>{t('notifications')}</Text></View>
          {Platform.OS === 'web' ? <Text style={s.muted}>{t('notifWeb')}</Text> : (
            <>
              <View style={[s.row, { justifyContent: 'space-between' }]}>
                <Text style={s.text}>{t('notifEnable')}</Text>
                <Switch value={notifOn} onValueChange={toggleNotif} trackColor={{ true: c.primary }} thumbColor="#fff" />
              </View>
              <Text style={s.muted}>{t('notifHelp')}</Text>
            </>
          )}
        </Card>
      </ScrollView>
    </View>
  );
}
