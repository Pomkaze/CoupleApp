import { Lang } from './i18n';

const DAYS = {
  fr: ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
};
const MONTHS = {
  fr: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};

/** "25/12/2026" -> "2026-12-25" (ou null si la date n'existe pas). */
export function parseDate(text: string): string | null {
  const m = text.trim().match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})$/);
  if (!m) return null;
  const d = +m[1], mo = +m[2], y = m[3].length === 2 ? 2000 + +m[3] : +m[3];
  const date = new Date(y, mo - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== mo - 1 || date.getDate() !== d) return null;
  return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

/** "2026-12-25" -> "25/12/2026" (pour pré-remplir un champ). */
export function toInputDate(iso?: string) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

export function todayIso() {
  const t = new Date();
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
}

/** "samedi 25 décembre 2026" / "Saturday, December 25, 2026" */
export function longDate(iso: string, lang: Lang) {
  const [y, m, d] = iso.split('-').map(Number);
  const day = DAYS[lang][new Date(y, m - 1, d).getDay()];
  return lang === 'fr' ? `${day} ${d} ${MONTHS.fr[m - 1]} ${y}` : `${day}, ${MONTHS.en[m - 1]} ${d}, ${y}`;
}

/** "25 déc." / "Dec 25" */
export function shortDate(iso: string, lang: Lang) {
  const [y, m, d] = iso.split('-').map(Number);
  const mon = MONTHS[lang][m - 1].slice(0, 3);
  const sameYear = y === new Date().getFullYear();
  return lang === 'fr' ? `${d} ${mon}.${sameYear ? '' : ` ${y}`}` : `${mon[0].toUpperCase()}${mon.slice(1)} ${d}${sameYear ? '' : `, ${y}`}`;
}
