import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Lang } from '../i18n';
import { ThemeMode, useApp } from '../settings';
import { Card, Chips, Header } from '../ui';

export default function Settings({ onBack }: { onBack: () => void }) {
  const { s, t, lang, setLang, themeMode, setThemeMode } = useApp();
  return (
    <View style={s.screen}>
      <Header title={t('settings')} onBack={onBack} />
      <ScrollView contentContainerStyle={s.content}>
        <Card style={{ gap: 10 }}>
          <Text style={s.bold}>{t('language')}</Text>
          <Chips<Lang>
            options={[{ value: 'fr', label: '🇫🇷 Français' }, { value: 'en', label: '🇬🇧 English' }]}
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
      </ScrollView>
    </View>
  );
}
