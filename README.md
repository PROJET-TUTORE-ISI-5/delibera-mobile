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

Avec `EXPO_PUBLIC_MODE_FICTIF=true` (développement, ou APK de démonstration) :

- adresse `jury@…`, `gestion@…` ou `audit@…` pour un profil, toute autre adresse pour les trois ;
- mot de passe quelconque, code de l'application d'authentification : `123456`.

Les écrans de délibération (M7) utilisent toujours des données fictives tant que l'API ne les sert pas.

## APK de démonstration (Android)

Build dans le nuage EAS, sans Android Studio : la machine locale n'a rien à compiler.

```bash
npx eas-cli@latest login                                 # compte Expo (une fois)
npx eas-cli@latest init                                  # lie le projet à EAS (une fois)
npx eas-cli@latest build -p android --profile demo       # APK, mode fictif
```

À la fin, EAS donne un lien et un QR code pour installer l'APK. Le profil `demo` active le mode
fictif (identifiants ci-dessus) : aucune API n'est nécessaire. Le profil `production` (AAB pour
le Play Store) ne l'active jamais. Voir `eas.json`.

## Scripts

| Commande | Rôle |
|---|---|
| `pnpm verifier` | lint, typecheck et tests (comme la CI) |
| `pnpm theme` | régénère le thème depuis `tokens/tokens.json` (`--sync` : copie depuis `../delibera-ui`) |
| `pnpm android` / `pnpm ios` / `pnpm web` | lance sur une plateforme |

