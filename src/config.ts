// ⚙️ Remplace ces deux valeurs par celles de TON projet Supabase.
// Où les trouver : Supabase > ton projet > Project Settings > API
//   - "Project URL"            -> SUPABASE_URL
//   - "anon public" (API key)  -> SUPABASE_ANON_KEY
// La clé "anon" est faite pour être dans l'application : elle ne donne
// accès qu'aux données autorisées par les règles de sécurité (schema.sql).
export const SUPABASE_URL = 'https://ofxxndhbouldsndzgbdm.supabase.co';
export const SUPABASE_ANON_KEY = 'sb_publishable_ea4yp4aFmE5tojhZm3_hIA_LlHOVG1j';

export const isConfigured =
  !SUPABASE_URL.includes('VOTRE-PROJET') && !SUPABASE_ANON_KEY.includes('VOTRE-CLE');

// 🌐 Adresse de la version web, une fois en ligne (ex : https://pomkaze.github.io/CoupleApp).
// Sert à fabriquer le lien d'invitation. Laisse vide tant que ce n'est pas en ligne.
export const WEB_URL: string = '';
