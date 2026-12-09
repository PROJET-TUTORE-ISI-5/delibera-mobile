# AGENT.md : delibera-mobile

Application mobile de Délibéra (Android et iOS) pour les membres de jury, les gestionnaires
académiques et les auditeurs. À lire avant toute modification, par une personne ou par un agent.

## 1. Pile

- Expo SDK 58, React Native 0.88, React 19 (React Compiler actif), TypeScript strict.
- expo-router (routes dans `src/app`, routes typées), `NativeTabs` pour les onglets.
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
- La navigation suit l'état de la session via `Stack.Protected` (`src/app/_layout.tsx`) :
  **pas de `router.replace` après connexion ou déconnexion**, changer l'état suffit.

## 4. Organisation

```
src/app/            routes (expo-router) ; (espace)/ = onglets après connexion
src/composants/     composants d'interface partagés (ui.tsx)
src/lib/            client API, session, permissions, formats, configuration
src/modules/<m>/    types.ts, api.ts, fictif.ts, libelles.ts (securite, audit, deliberation)
src/theme/          couleurs générées (ne pas modifier à la main)
scripts/            generer-theme.mjs
```

## 5. Mode fictif

- `EXPO_PUBLIC_MODE_FICTIF=true` : connexion et journal sans API, en développement seulement
  (`__DEV__`), jamais dans un build de production.
- Le module M7 (délibération) n'existe pas encore dans l'API : `config.deliberationDisponible`
  reste à `false` et ses écrans lisent `fictif.ts`. Passer à `true` quand ses routes sont publiées.

## 6. Thème

- `pnpm theme` régénère `src/global.css` et `src/theme/couleurs.ts` depuis `tokens/tokens.json` ;
  `pnpm theme --sync` recopie d'abord les jetons depuis `../delibera-ui`.
- Utiliser les classes Tailwind (`bg-bg-app`, `text-fg-muted`…), jamais de couleur en dur.
- Sur le web, le thème sombre n'est pas géré (aperçu seulement) ; sur mobile, il suit le système.

## 7. Qualité

Avant chaque commit : `pnpm verifier` (lint, typecheck, tests). La CI rejoue la même chose.
Messages de commit en français, au format Conventional Commits.
