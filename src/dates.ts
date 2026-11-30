import { Lang } from './i18n';

const DAYS = {
  fr: ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  de: ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'],
};
const MONTHS = {
  fr: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  de: ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'],
};
const SHORT_MONTHS_DE = ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sept.', 'Okt.', 'Nov.', 'Dez.'];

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

/** "samedi 25 décembre 2026" / "Saturday, December 25, 2026" / "Samstag, 25. Dezember 2026" */
export function longDate(iso: string, lang: Lang) {
  const [y, m, d] = iso.split('-').map(Number);
  const day = DAYS[lang][new Date(y, m - 1, d).getDay()];
  if (lang === 'fr') return `${day} ${d} ${MONTHS.fr[m - 1]} ${y}`;
  if (lang === 'de') return `${day}, ${d}. ${MONTHS.de[m - 1]} ${y}`;
  return `${day}, ${MONTHS.en[m - 1]} ${d}, ${y}`;
}

/** "25 déc." / "Dec 25" / "25. Dez." */
export function shortDate(iso: string, lang: Lang) {
  const [y, m, d] = iso.split('-').map(Number);
  const mon = MONTHS[lang][m - 1].slice(0, 3);
  const sameYear = y === new Date().getFullYear();
  if (lang === 'fr') return `${d} ${mon}.${sameYear ? '' : ` ${y}`}`;
  if (lang === 'de') return `${d}. ${SHORT_MONTHS_DE[m - 1]}${sameYear ? '' : ` ${y}`}`;
  return `${mon[0].toUpperCase()}${mon.slice(1)} ${d}${sameYear ? '' : `, ${y}`}`;
}

export function monthName(m: number, lang: Lang) {
  return MONTHS[lang][m];
}

/** Initiales des jours, en commençant par lundi. */
export function weekDayInitials(lang: Lang) {
  if (lang === 'fr') return ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
  if (lang === 'de') return ['M', 'D', 'M', 'D', 'F', 'S', 'S'];
  return ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
}

export function isoOf(y: number, m: number, d: number) {
  return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

/** "9:5", "9h05", "0905" -> "09:05" (ou null si l'heure n'existe pas). */
export function parseTime(text: string): string | null {
  const m = text.trim().match(/^(\d{1,2})\s*[:hH.]?\s*(\d{2})?$/);
  if (!m) return null;
  const h = +m[1], min = m[2] ? +m[2] : 0;
  if (h > 23 || min > 59) return null;
  return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
}

/** Ajoute des minutes à une heure "HH:MM" (sans dépasser 23:59). */
export function addMinutes(time: string, minutes: number) {
  const [h, m] = time.split(':').map(Number);
  const total = Math.min(h * 60 + m + minutes, 23 * 60 + 59);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

/** Durée entre deux heures, en minutes. */
export function minutesBetween(start: string, end: string) {
  const [h1, m1] = start.split(':').map(Number);
  const [h2, m2] = end.split(':').map(Number);
  return h2 * 60 + m2 - (h1 * 60 + m1);
}

/** Anniversaire : "25/12" ou "25/12/1995" -> { bday: "12-25", byear: 1995 } */
export function parseBirthday(text: string): { bday: string; byear?: number } | null {
  const m = text.trim().match(/^(\d{1,2})[\/.\-](\d{1,2})(?:[\/.\-](\d{4}))?$/);
  if (!m) return null;
  const d = +m[1], mo = +m[2], y = m[3] ? +m[3] : undefined;
  const check = new Date(y ?? 2000, mo - 1, d); // 2000 est bissextile : le 29/02 est accepté
  if (check.getMonth() !== mo - 1 || check.getDate() !== d) return null;
  if (y && (y < 1900 || y > new Date().getFullYear())) return null;
  return { bday: `${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`, byear: y };
}

export function birthdayInput(bday?: string, byear?: number) {
  if (!bday) return '';
  const [m, d] = bday.split('-');
  return `${d}/${m}${byear ? `/${byear}` : ''}`;
}

/** Prochaine date d'anniversaire (aujourd'hui compris), au format "AAAA-MM-JJ". */
export function nextBirthday(bday: string, today = todayIso()) {
  const y = +today.slice(0, 4);
  let [m, d] = bday.split('-').map(Number);
  const make = (year: number) => {
    // 29 février une année non bissextile -> 28 février
    const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
    const day = m === 2 && d === 29 && !leap ? 28 : d;
    return `${year}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  };
  const thisYear = make(y);
  return thisYear >= today ? thisYear : make(y + 1);
}

/** Nombre de jours entre aujourd'hui et une date. */
export function daysUntil(iso: string, today = todayIso()) {
  const a = new Date(+today.slice(0, 4), +today.slice(5, 7) - 1, +today.slice(8, 10));
  const b = new Date(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));
  return Math.round((b.getTime() - a.getTime()) / 86400000);
}

/** "2026-12-12" + 3 jours -> "2026-12-15" */
export function addDays(iso: string, n: number) {
  const d = new Date(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10) + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
