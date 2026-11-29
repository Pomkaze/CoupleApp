# 💞 Couple

Une application pour centraliser la vie à deux… ou à plus (couples, trouples, polycules).

| | |
|---|---|
| 💶 **Dépenses** | Comme Tricount : qui a payé quoi, qui doit combien à qui (toucher pour modifier) |
| 🍷 **Idées de date** | Catégories (5 par défaut, personnalisables), budget, durée, lieu, liens, « Planifier » dans le calendrier, note ⭐ et souvenir une fois faite |
| ✅ **To-do** | Les tâches à partager, avec date limite et tags (#administratif…) |
| 📅 **Calendrier** | Événements avec petit calendrier, heure qui défile, heure de fin, lieu (ouvre Google Maps), anniversaires |
| 🛒 **Courses** | Plusieurs listes (Lidl, courses rêvées…), tris A→Z / récents, masquer les cochés |
| 🎁 **Idées cadeaux** | Avec prix, lien, détails, et un mode « surprise » caché à la personne concernée |
| 👕 **Tailles** | Les tailles de chacun (haut, bas, chaussures…) |
| 📇 **Contacts** | Fiche de chaque membre (anniversaire, adresse, téléphone) et des proches, prochains anniversaires |
| ⚙️ **Réglages** | Français / English, thème jour ☀️ / nuit 🌙 (auto selon l'heure) |

## 🔒 Vie privée : chiffrement de bout en bout

Chaque groupe a une **clé secrète** créée sur le téléphone de la personne qui crée le groupe.
Cette clé ne voyage **que dans le lien d'invitation**. Tout est chiffré sur le téléphone avant
d'être envoyé à Supabase : même l'administrateur de la base de données ne peut pas lire les
dépenses, les listes, les prénoms ou le nom du groupe. Il voit seulement combien d'éléments
existent, leur type et leur date.

⚠️ Si **tous** les membres d'un groupe perdent l'application en même temps (téléphone changé,
app supprimée), les données du groupe sont perdues. Tant qu'un membre l'a encore, il peut
renvoyer l'invitation (écran **Groupe → Partager**).

---

## 🧰 Mise en route, étape par étape

### Étape 1 — Créer la base de données (Supabase, gratuit)

1. Va sur <https://supabase.com> et clique sur **Start your project**.
2. Connecte-toi avec **GitHub** (le plus simple).
3. Clique sur **New project** :
   - **Name** : `CoupleApp`
   - **Database Password** : clique sur *Generate a password* et garde-le précieusement
   - **Region** : *West EU (Paris)* ou la plus proche de chez toi
   - Clique sur **Create new project** et attends 1 à 2 minutes.
4. Dans le menu de gauche, ouvre **SQL Editor**, clique sur **New query**,
   colle **tout** le contenu du fichier [`supabase/schema.sql`](supabase/schema.sql),
   puis clique sur **Run**. Tu dois voir « Success ».
5. Dans le menu de gauche, ouvre **Authentication → Sign In / Providers**
   et active **Allow anonymous sign-ins**, puis **Save**.
   (Pas besoin d'e-mail ni de mot de passe : chaque téléphone reçoit un identifiant automatiquement.)
6. Clique sur le bouton **Connect** en haut de la page du projet (ou **Project Settings → API**).
   Note deux valeurs :
   - **Project URL** (ressemble à `https://abcdefgh.supabase.co`)
   - **anon public key** ou **publishable key** (un long texte)

   Ces deux valeurs peuvent être partagées sans risque : la sécurité repose sur les règles
   du fichier `schema.sql` et sur le chiffrement.
7. Mets ces deux valeurs dans [`src/config.ts`](src/config.ts) (ou envoie-les à Claude, qui le fera).

### 🔄 Mises à jour de la base de données

Quand une nouvelle version en a besoin, un fichier apparaît dans [`supabase/updates/`](supabase/updates/).
Copie-colle chaque nouveau fichier dans **SQL Editor → New query → Run** (une seule fois par fichier).

### Étape 2 — Installer les outils sur ton ordinateur (une seule fois)

1. Installe **Node.js** (version LTS) depuis <https://nodejs.org>.
2. Récupère le code : sur la page GitHub du projet, bouton vert **Code → Download ZIP**,
   puis dézippe le dossier (ou utilise **GitHub Desktop** pour pouvoir récupérer les mises à jour facilement).
3. Ouvre un terminal **dans ce dossier** :
   - Windows : clic droit dans le dossier → **Ouvrir dans le Terminal**
   - Mac : clic droit sur le dossier → **Nouveau terminal au dossier**
4. Tape cette commande puis Entrée (ça prend 1 à 2 minutes) :
   ```bash
   npm install
   ```

### Étape 3 — Lancer l'application sur ton téléphone avec Expo Go

1. Installe **Expo Go** sur ton téléphone (Play Store sur Android, App Store sur iPhone).
2. Sur l'ordinateur, dans le terminal :
   ```bash
   npx expo start
   ```
   Un **QR code** s'affiche.
3. Sur Android : ouvre **Expo Go** → **Scan QR code**, et scanne-le.
   Sur iPhone : scanne-le avec l'appareil photo.
4. L'application s'ouvre 🎉. Chaque fois que le code change, elle se recharge toute seule.

Le téléphone et l'ordinateur doivent être sur le **même Wi-Fi**. Si ça ne marche pas, essaie :
```bash
npx expo start --tunnel
```

Pour essayer la **version web** (celle qui servira pour l'iPhone), appuie sur la touche `w` dans le terminal.

### Étape 4 — Tester seul, puis inviter

1. Ouvre l'app, écris ton prénom et crée un groupe. Tu peux tout tester seul.
2. Pour simuler un deuxième membre, ouvre la version web (touche `w`) dans une fenêtre de
   navigation privée, et rejoins le groupe avec l'invitation (écran **Groupe → Copier**).
3. Le jour J, envoie l'invitation à ta ou tes partenaires par message privé 💌

---

## 🗺️ Prochaines étapes

**Idées gardées pour plus tard :**
- [ ] Identité : nom de l'app, logo, couleur principale choisie par le couple, photo de couple sur l'accueil
- [ ] Micro-animations, petite vibration quand on coche, icônes à la place des émojis
- [ ] Compteur de relation (« ensemble depuis 2 ans, 3 mois ») et dates importantes
- [ ] Dépenses : catégories, graphique du mois, photo du ticket
- [ ] Souvenirs : journal ou galerie photo partagée
- [ ] Mot doux / humeur du jour affiché sur l'accueil de l'autre
- [ ] Recherche dans toute l'app
- [ ] Notification « X a ajouté une dépense » (demande une vraie app installée, pas Expo Go)

**Mise en ligne :**
- [ ] Mettre la version web en ligne gratuitement, installable sur iPhone (Safari → Partager → *Sur l'écran d'accueil*)
- [ ] Fabriquer un fichier APK pour installer l'app sur Android sans Expo Go
- [ ] Icône et écran de démarrage personnalisés

## 🧑‍💻 Pour les curieux : comment c'est fait

- **Expo / React Native** (TypeScript) : une seule base de code pour Android, iPhone et le web.
- **Supabase** : base de données Postgres + synchronisation en temps réel entre les téléphones.
- **tweetnacl** : chiffrement (XSalsa20-Poly1305) fait sur l'appareil.

```
App.tsx              démarrage, connexion, choix du groupe, navigation
src/config.ts        ⚙️ adresse et clé Supabase
src/i18n.ts          🌍 toutes les phrases, en français et en anglais
src/theme.ts         🎨 couleurs jour / nuit
src/settings.tsx     langue et thème choisis
src/crypto.ts        🔒 chiffrement et invitations
src/useItems.ts      lecture / écriture des données + synchro en direct
src/screens/         un fichier par écran
supabase/schema.sql  tables et règles de sécurité de la base de données
```
