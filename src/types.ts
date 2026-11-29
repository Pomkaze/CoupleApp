export type Group = { id: string; name: string; invite_code: string };

export type Member = { user_id: string; display_name: string };

export type ItemKind = 'expense' | 'date_idea' | 'todo' | 'shopping' | 'shopping_list' | 'event' | 'gift' | 'size' | 'contact' | 'date_categories';

/** Un élément, une fois déchiffré sur le téléphone. */
export type Item = {
  id: string;
  kind: ItemKind;
  title: string;
  data: Record<string, any>;
  done: boolean;
  created_by: string | null;
  created_at: string;
};

/** Tout ce dont un écran a besoin pour travailler sur le groupe actif. */
export type Ctx = {
  group: Group;
  key: Uint8Array;
  members: Member[];
  me: string; // mon identifiant utilisateur
};

export type ScreenName =
  | 'home'
  | 'expenses'
  | 'date_idea'
  | 'todo'
  | 'shopping'
  | 'calendar'
  | 'gifts'
  | 'sizes'
  | 'group'
  | 'settings'
  | 'contacts';
