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

- Séance : « Adapter ma séance avec Gemini ». Programme : onglet Programme > Assistant Gemini. Bilan : Suivi > « Faire le bilan avec Gemini ».
- Sans clé : l'appli copie la consigne, ouvre l'appli Gemini, tu colles sa réponse dans l'appli.
- Avec une clé API gratuite (https://aistudio.google.com/apikey) collée dans l'onglet Programme : la réponse est automatique. La clé reste dans le navigateur de l'appareil, elle n'est ni synchronisée ni exportée.
- Gemini propose, rien n'est appliqué sans ton accord. Un changement de programme peut être annulé.

## Fichiers

- `index.html` : toute l'application
- `config.js` : réglages Supabase
- `sw.js`, `manifest.webmanifest`, icônes : installation et hors-ligne
- `supabase/schema.sql` : schéma de la base
