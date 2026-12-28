# AGENT.md : delibera-mobile

Application mobile de Délibéra (Android et iOS) pour les membres de jury, les gestionnaires
académiques et les auditeurs. À lire avant toute modification, par une personne ou par un agent.

## 1. Pile

- Expo SDK 58, React Native 0.88, React 19 (React Compiler actif), TypeScript strict.
- expo-router (routes dans `src/app`, routes typées) ; onglets JavaScript (`expo-router/js-tabs`)
  avec la barre de la maquette (`src/composants/barre-onglets.tsx`).
- NativeWind 4 + Tailwind 3 : couleurs et rayons générés depuis `tokens/tokens.json` (delibera-ui).
- @tanstack/react-query pour les données.
- pnpm 10 (`node-linker=hoisted`, requis par Expo).

## 2. Règles métier (non négociables)

1. **Aucun calcul côté client (BNF02).** Crédits, écarts, options de relèvement, état proposé :
   tout vient de l'API. L'application affiche et transmet des choix.
2. **Identifiant d'école jamais envoyé (BNF12).** Le serveur le déduit du jeton.
3. **Six états de décision seulement** (`src/modules/deliberation/types.ts`).
4. **Motif obligatoire** pour toute décision et tout relèvement.
5. **`SOUS_CONDITION` jamais présélectionné**, et il exige au moins une UE.
6. **409 `MODIFICATION_CONCURRENTE`** : on recharge le dossier, on garde le motif saisi, on prévient.
7. **Aucune donnée réelle d'étudiant** dans le code, les tests ou les captures (loi n° 2024/017).
8. Les éléments marqués **[Proposition]** attendent la validation de l'équipe (`docs/perimetre.md`).

## 3. Authentification (décision 0008 de delibera-core-api)

- Routes `/api/v1/auth/mobile/*` : le jeton de renouvellement voyage dans le corps, jamais de cookie.
- Jeton d'accès en mémoire seulement ; jeton de renouvellement dans expo-secure-store
  (`WHEN_UNLOCKED_THIS_DEVICE_ONLY`). Sur le web (aperçu de développement), mémoire seulement.
- Sur 401 : un seul renouvellement à la fois (`unSeulAppel`), puis une seule nouvelle tentative.
- Changement de mot de passe imposé et enrôlement TOTP : sur le site web, pas dans l'application.
- Second facteur (décision 0038) : `CODE_TOTP` (application) ou `CODE_EMAIL` (code par e-mail,
  renvoi par `POST /auth/mobile/code/renvoi` après 45 s), tous deux sur `src/app/code.tsx`.
- Mot de passe oublié (CU18) : `src/app/mot-de-passe-oublie.tsx` (gardé « déconnecté ») et
  `src/app/reinitialisation.tsx`, ouvert par `delibera://reinitialisation?jeton=…` quel que soit
  l'état de la session ; routes publiques dans `src/modules/securite/reinitialisation.ts`.
- La navigation suit l'état de la session via `Stack.Protected` (`src/app/_layout.tsx`) :
  **pas de `router.replace` après connexion ou déconnexion**, changer l'état suffit.

## 4. Organisation

```
src/app/            routes (expo-router) ; (espace)/ = onglets après connexion
src/composants/     composants de la maquette : ui.tsx (base), lignes.tsx, icone.tsx, logo.tsx,
                    barre-onglets.tsx, pdf.tsx ; icones-svg.ts est généré
src/ecrans/         parties d'écran partagées ou trop longues pour la route (seance/ : onglets de
                    la séance ; jury/ : composition d'un jury ; pilotage/ : cycle de vie ;
                    accueil/ : blocs de l'administrateur d'école et de l'auditeur ;
                    journal/ : feuilles Filtres et Export du journal ;
                    plateforme/ : console et tuile au sigle (administrateur de la plateforme) ;
                    imports/ : carte d'un import)
src/lib/            client API, session, permissions, formats, configuration, fichiers (PDF)
src/modules/<m>/    types.ts, api.ts, fictif.ts, libelles.ts (securite, audit, deliberation,
                    documents, ecole, importation, comptes, plateforme)
src/theme/          couleurs générées (ne pas modifier à la main)
scripts/            generer-theme.mjs, generer-icones.mjs
assets/icones/      icônes SVG exportées de la maquette
```

## 5. Mode fictif

- `EXPO_PUBLIC_MODE_FICTIF=true` : connexion, délibérations et journal sans API, en développement (`__DEV__`)
  ou dans le build de démonstration (profil EAS `demo`, `EXPO_PUBLIC_PROFIL=demo`). Jamais dans un
  build de production : le profil `production` ne l'active pas, quelle que soit la variable
  (`modeFictifPermis`, `src/lib/config.ts`).
- Les données fictives (`src/modules/*/fictif.ts`) suivent le format exact des réponses de l'API
  (mêmes types que delibera-frontoffice) : noms et matricules inventés, valeurs calculées en dur.

## 6. Thème

- `pnpm theme` régénère `src/global.css` et `src/theme/couleurs.ts` depuis `tokens/tokens.json` ;
  `pnpm theme --sync` recopie d'abord les jetons depuis `../delibera-ui`.
- Utiliser les classes Tailwind (`bg-bg-app`, `text-fg-muted`…), jamais de couleur en dur.
- Thème : Clair, Sombre ou Système (par défaut), choisi dans Mon compte (`src/lib/theme`, même réglage que la fiche 0018 du site). Il passe par `colorScheme.set` de NativeWind : `useCouleurs` et les classes suivent. Choix gardé sur le téléphone (SecureStore ; localStorage sur l'aperçu web).

### Langue (fiche 0019 du site)
- Français (par défaut) et anglais, choisis dans Mon compte (`src/i18n`) ; sans choix, la langue du
  téléphone si elle est proposée. Choix gardé sur le téléphone (SecureStore ; localStorage sur
  l'aperçu web), rien n'est envoyé à l'API. PDF officiels et e-mails restent en français.
- Catalogues `src/messages/fr.json` (référence, typée par `global.d.ts`) et `en.json` ; un test
  vérifie que l'anglais a les mêmes clés et les mêmes variables.
- Dans un composant : `useTranslations("espace")` de use-intl. Tables et fonctions pures : une clé
  (`"auth.motDePasse.criteres.CHIFFRE"`), traduite à l'affichage par `useTexte()`. Hors composant
  (client API, session, formats) : `traduire(cle)`, dans la langue courante.
- Formats (`src/lib/format.ts`) : fr-FR ou en-GB selon la langue courante.
- Aucun texte d'interface en dur. Pluriels et variantes en ICU (`{n, plural, one {…} other {…}}`).

## 7. Design

- Source : le fichier Figma **« Délibéra Mobile – Maquettes »** (pages Écrans et Composants). Il
  prime sur les écrans bureau du fichier Délibéra principal. Un écart volontaire se signale à
  l'équipe et se note dans le commentaire du composant.
- Police Inter (quatre graisses, `@expo-google-fonts/inter`). Une famille par graisse :
  `font-inter`, `font-inter-medium`, `font-inter-semibold`, `font-inter-bold` ; jamais
  `font-medium` ni `font-semibold` (sans effet sur Android avec une police chargée).
- Texte : `<Typo style="…" couleur="…">` (styles de la maquette : `titre-ecran`, `intertitre`,
  `corps`, `petit`…). La couleur passe par `couleur`, jamais par `className` : deux classes du même
  type ne se départagent pas par leur ordre dans `className`.
- Icônes : `<Icone nom="…" />`, tracés de `assets/icones` (`pnpm icones` régénère
  `icones-svg.ts`). Pas de bibliothèque d'icônes tierce.
- Écran empilé : `<Ecran entete={{ titre, sousTitre }}>` (en-tête de la maquette, pas l'en-tête
  natif). Écran d'onglet : `<Ecran bordsHaut>` et un `<Titre>`.
- Cibles tactiles d'au moins 44 px (boutons et champs de 48 px, comme la maquette).
- `Bloqué pour dette` est violet (DecisionBadge de Délibéra UI), même si le kit mobile n'a pas ce ton.

## 8. Qualité

Avant chaque commit : `pnpm verifier` (lint, typecheck, tests). La CI rejoue la même chose.
Tests d'écran dans `src/test/ecrans/` (pas dans `src/app/`, où expo-router en ferait des routes) :
session et routeur simulés, `rendre()` de `src/test/rendu.tsx`. Avec Testing Library 14,
`render` et `fireEvent` sont asynchrones : `await`.
Messages de commit en français, au format Conventional Commits.
