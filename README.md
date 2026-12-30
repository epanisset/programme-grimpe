# Programme grimpe

Entraînement quotidien de 5 à 10 minutes pour progresser en escalade : séances, chronos, dessins animés, progression sur 4 semaines, suivi, et un assistant Gemini pour adapter les séances et le programme.

Application statique (un seul `index.html`), installable sur l'écran d'accueil du téléphone.

## Publier sur GitHub Pages

1. Dépôt GitHub > Settings > Pages.
2. Source : « Deploy from a branch », branche `main`, dossier `/ (root)`.
3. L'adresse est `https://<ton-compte>.github.io/<nom-du-depot>/`. Ouvre-la sur le téléphone, puis « Ajouter à l'écran d'accueil ».

## Synchronisation (Supabase)

- Table `public.grimpe_state` : une ligne par utilisateur, protégée par RLS (`supabase/schema.sql`).
- `config.js` contient l'URL du projet et la clé **publishable**. Elle est faite pour être publique : seule la politique RLS protège les données.
- Dans Supabase > Authentication > URL Configuration, mets l'adresse GitHub Pages dans « Site URL » pour que le lien de confirmation e-mail renvoie vers l'appli.
- Dans l'appli : Suivi > Compte et synchro > Créer un compte, puis te connecter sur chaque appareil.
- En cas de conflit, la version la plus récente gagne. Au premier branchement d'un appareil qui a déjà des données, l'appli demande lesquelles garder.

## Assistant Gemini

- Séance : « Adapter ma séance avec Gemini ». Programme : onglet Programme > Assistant Gemini. Bilan : Suivi > « Faire le bilan avec Gemini ». Illustrations : onglet Programme > Illustrations (tout redessiner) ou bouton par exercice.
- **Une fois connecté**, Gemini répond directement : l'appli appelle la fonction Supabase `grimpe-gemini` (`supabase/functions/grimpe-gemini/index.ts`), qui garde la clé dans ses secrets. La clé n'est jamais dans le navigateur ni dans ce dépôt. Plafond : 150 demandes par jour et par compte (secret facultatif `GEMINI_DAILY_LIMIT`).
- Installation côté Supabase : déployer la fonction, appliquer `supabase/schema.sql`, puis ajouter le secret `GEMINI_API_KEY` (Edge Functions > Secrets, clé gratuite sur https://aistudio.google.com/apikey).
- Sans connexion : copier la consigne, ouvrir Gemini, coller sa réponse. Une clé perso (réglages avancés) est aussi possible ; elle reste sur l'appareil.
- Gemini propose, rien n'est appliqué sans ton accord. Un changement de programme et un nouveau dessin peuvent être annulés.
- Les dessins proposés par Gemini sont du SVG : l'appli ne garde que des formes simples (lignes, cercles, rectangles, chemins) et rejette tout le reste.

## Fichiers

- `index.html` : toute l'application
- `config.js` : réglages Supabase
- `sw.js`, `manifest.webmanifest`, icônes : installation et hors-ligne
- `supabase/schema.sql` : tables, règles RLS et compteur d'usage
- `supabase/functions/grimpe-gemini/index.ts` : fonction qui appelle Gemini
