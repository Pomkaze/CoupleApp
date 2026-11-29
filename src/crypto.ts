/**
 * 🔒 Chiffrement de bout en bout.
 *
 * Chaque groupe a une clé secrète de 32 octets, créée sur le téléphone de la
 * personne qui crée le groupe. Elle est gardée sur le téléphone et ne circule
 * que dans le lien d'invitation. Tout ce qui part vers Supabase est chiffré
 * avec cette clé (algorithme XSalsa20-Poly1305 de la librairie tweetnacl).
 */
import nacl from 'tweetnacl';

/**
 * Source de hasard sûre, sans module natif supplémentaire :
 *  - navigateur web : crypto.getRandomValues
 *  - Android / iPhone (Expo Go) : générateur d'UUID du cœur d'Expo
 *    (SecureRandom sur Android, SecRandom sur iPhone), dont on garde les 15 octets aléatoires.
 */
function secureRandomBytes(n: number): Uint8Array {
  const g: any = globalThis as any;
  if (g.crypto?.getRandomValues) {
    const out = new Uint8Array(n);
    g.crypto.getRandomValues(out);
    return out;
  }
  if (typeof g.expo?.uuidv4 === 'function') {
    const out: number[] = [];
    while (out.length < n) {
      const hex: string = g.expo.uuidv4().replace(/-/g, '');
      // positions 12 (version "4") et 16 (variante) ne sont pas aléatoires : on les retire
      const rnd = hex.slice(0, 12) + hex.slice(13, 16) + hex.slice(17);
      for (let i = 0; i + 1 < rnd.length && out.length < n; i += 2) out.push(parseInt(rnd.slice(i, i + 2), 16));
    }
    return new Uint8Array(out);
  }
  throw new Error('Aucun générateur aléatoire sûr disponible');
}

nacl.setPRNG((x: Uint8Array, n: number) => {
  const bytes = secureRandomBytes(n);
  for (let i = 0; i < n; i++) x[i] = bytes[i];
});

// ---------- petits utilitaires texte <-> octets ----------
function utf8Encode(str: string): Uint8Array {
  const out: number[] = [];
  for (let i = 0; i < str.length; i++) {
    let c = str.charCodeAt(i);
    if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {
      c = 0x10000 + ((c - 0xd800) << 10) + (str.charCodeAt(++i) - 0xdc00);
    }
    if (c < 0x80) out.push(c);
    else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
    else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    else out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
  }
  return new Uint8Array(out);
}

function utf8Decode(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; ) {
    const b = bytes[i++];
    let c: number;
    if (b < 0x80) c = b;
    else if (b < 0xe0) c = ((b & 31) << 6) | (bytes[i++] & 63);
    else if (b < 0xf0) c = ((b & 15) << 12) | ((bytes[i++] & 63) << 6) | (bytes[i++] & 63);
    else c = ((b & 7) << 18) | ((bytes[i++] & 63) << 12) | ((bytes[i++] & 63) << 6) | (bytes[i++] & 63);
    if (c >= 0x10000) {
      c -= 0x10000;
      s += String.fromCharCode(0xd800 + (c >> 10), 0xdc00 + (c & 1023));
    } else s += String.fromCharCode(c);
  }
  return s;
}

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

/** Base64 "url" (sans + / =), pratique pour les liens. */
export function toB64(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0);
    s += B64[(n >> 18) & 63] + B64[(n >> 12) & 63];
    if (i + 1 < bytes.length) s += B64[(n >> 6) & 63];
    if (i + 2 < bytes.length) s += B64[n & 63];
  }
  return s;
}

export function fromB64(str: string): Uint8Array {
  const clean = str.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const out: number[] = [];
  for (let i = 0; i < clean.length; i += 4) {
    const v = [0, 1, 2, 3].map((k) => (i + k < clean.length ? B64.indexOf(clean[i + k]) : 0));
    if (v.some((x) => x < 0)) throw new Error('Texte base64 invalide');
    const n = (v[0] << 18) | (v[1] << 12) | (v[2] << 6) | v[3];
    out.push((n >> 16) & 255);
    if (i + 2 < clean.length) out.push((n >> 8) & 255);
    if (i + 3 < clean.length) out.push(n & 255);
  }
  return new Uint8Array(out);
}

// ---------- clés et chiffrement ----------
export function generateKey(): Uint8Array {
  return nacl.randomBytes(nacl.secretbox.keyLength);
}

/** Chiffre n'importe quelle valeur (texte, objet...) -> texte illisible. */
export function encrypt(key: Uint8Array, value: unknown): string {
  const nonce = nacl.randomBytes(nacl.secretbox.nonceLength);
  const box = nacl.secretbox(utf8Encode(JSON.stringify(value)), nonce, key);
  const full = new Uint8Array(nonce.length + box.length);
  full.set(nonce);
  full.set(box, nonce.length);
  return toB64(full);
}

/** Déchiffre. Renvoie null si la clé n'est pas la bonne ou si le texte est abîmé. */
export function decrypt<T = any>(key: Uint8Array, text: string): T | null {
  try {
    const full = fromB64(text);
    const nonce = full.slice(0, nacl.secretbox.nonceLength);
    const box = full.slice(nacl.secretbox.nonceLength);
    const opened = nacl.secretbox.open(box, nonce, key);
    if (!opened) return null;
    return JSON.parse(utf8Decode(opened)) as T;
  } catch {
    return null;
  }
}

// ---------- invitation = code du groupe + clé secrète ----------
export function makeInvite(code: string, key: Uint8Array): string {
  return `${code}.${toB64(key)}`;
}

/** Accepte l'invitation seule, ou un lien qui la contient (…#join=CODE.CLE). */
export function parseInvite(text: string): { code: string; key: Uint8Array } | null {
  const match = text.trim().match(/([A-Z0-9]{10})\.([A-Za-z0-9_-]{43})/i);
  if (!match) return null;
  try {
    const key = fromB64(match[2]);
    if (key.length !== nacl.secretbox.keyLength) return null;
    return { code: match[1].toUpperCase(), key };
  } catch {
    return null;
  }
}
