# delibera-mobile

Application mobile de Délibéra (Expo, Android et iOS) : délibérations pour les jurys, suivi pour
les gestionnaires, journal d'audit pour les auditeurs. Règles du projet : [AGENT.md](AGENT.md) ;
périmètre : [docs/perimetre.md](docs/perimetre.md).

## Démarrer

Prérequis : Node 22, pnpm 10, l'application Expo Go ou un émulateur.

```bash
pnpm install
cp .env.example .env        # EXPO_PUBLIC_API_URL, EXPO_PUBLIC_MODE_FICTIF
pnpm start                  # puis a (Android), i (iOS) ou w (aperçu web)
```

### Mode fictif (sans API)

Avec `EXPO_PUBLIC_MODE_FICTIF=true` (développement seulement) :

- adresse `jury@…`, `gestion@…` ou `audit@…` pour un profil, toute autre adresse pour les trois ;
- mot de passe quelconque, code de l'application d'authentification : `123456`.

Les écrans de délibération (M7) utilisent toujours des données fictives tant que l'API ne les sert pas.

## Scripts

| Commande | Rôle |
|---|---|
| `pnpm verifier` | lint, typecheck et tests (comme la CI) |
| `pnpm theme` | régénère le thème depuis `tokens/tokens.json` (`--sync` : copie depuis `../delibera-ui`) |
| `pnpm android` / `pnpm ios` / `pnpm web` | lance sur une plateforme |

## Nettoyage du modèle Expo

Fichiers du modèle `create-expo-app` encore présents, à supprimer :

```bash
rm -rf src/components src/constants src/hooks src/app/explore.tsx scripts/reset-project.js LICENSE
pnpm remove @expo/ui expo-glass-effect expo-symbols expo-device expo-web-browser expo-image
```

Retirer ensuite la ligne `explore` de `src/app/_layout.tsx`.
