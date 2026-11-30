import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { setDialogLang } from './dialog';
import { deviceLang, Lang, translate, TKey } from './i18n';
import { Colors, dark, isNightNow, light, makeStyles, Styles } from './theme';

export type ThemeMode = 'auto' | 'light' | 'dark';

type Settings = {
  lang: Lang;
  setLang: (l: Lang) => void;
  themeMode: ThemeMode;
  setThemeMode: (m: ThemeMode) => void;
  notifOn: boolean;
  setNotifOn: (on: boolean) => void;
  c: Colors;
  s: Styles;
  t: (key: TKey, vars?: Record<string, string | number>) => string;
};

const SettingsContext = createContext<Settings | null>(null);

/** Garde la langue et le thème choisis sur l'appareil, et les fournit à tous les écrans. */
export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>(deviceLang());
  const [themeMode, setModeState] = useState<ThemeMode>('auto');
  const [night, setNight] = useState(isNightNow());
  const [notifOn, setNotifState] = useState(false);

  useEffect(() => {
    AsyncStorage.multiGet(['lang', 'themeMode', 'notifOn']).then((pairs) => {
      const l = pairs[0][1], m = pairs[1][1];
      setNotifState(pairs[2][1] === '1');
      if (l === 'fr' || l === 'en' || l === 'de') setLangState(l);
      if (m === 'auto' || m === 'light' || m === 'dark') setModeState(m);
    });
    // en mode auto, on vérifie l'heure chaque minute
    const timer = setInterval(() => setNight(isNightNow()), 60_000);
    return () => clearInterval(timer);
  }, []);

  setDialogLang(lang);

  const value = useMemo<Settings>(() => {
    const isDark = themeMode === 'dark' || (themeMode === 'auto' && night);
    const c = isDark ? dark : light;
    return {
      lang,
      themeMode,
      c,
      s: makeStyles(c),
      t: (key, vars) => translate(lang, key, vars),
      setLang: (l) => { setLangState(l); AsyncStorage.setItem('lang', l); },
      setThemeMode: (m) => { setModeState(m); AsyncStorage.setItem('themeMode', m); },
      notifOn,
      setNotifOn: (on) => { setNotifState(on); AsyncStorage.setItem('notifOn', on ? '1' : '0'); },
    };
  }, [lang, themeMode, night, notifOn]);

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

/** Dans un écran : const { t, c, s } = useApp(); */
export function useApp() {
  const v = useContext(SettingsContext);
  if (!v) throw new Error('useApp doit être utilisé dans <SettingsProvider>');
  return v;
}
