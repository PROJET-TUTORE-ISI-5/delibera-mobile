# Périmètre de l'application mobile [Proposition]

Ce document attend la validation de l'équipe.

## Profils

| Profil | Espace | Écrans |
|---|---|---|
| Membre de jury | Délibérations | Liste des jurys, tableau de bord, dossier étudiant, décision, relèvement de note |
| Gestionnaire académique | Délibérations | Suivi des délibérations (lecture) ; import et paramètres sur le site web |
| Auditeur | Journal | Journal d'audit, détail d'une entrée |

Quatre onglets, comme la maquette « Délibéra Mobile – Maquettes » (page « Écrans », refaite le
17/12/2026) : Accueil, Délibérations, Journal, Compte. Délibérations et Journal dépendent des
permissions renvoyées par `GET /moi` (`src/lib/permissions.ts`). Président et membre du jury ne
sont pas des rôles : ils viennent de la composition de chaque jury (`jurys` de `GET /moi`).

## Hors périmètre

- Mode hors ligne : l'application fonctionne en ligne seulement.
- Première connexion, changement de mot de passe, enrôlement TOTP : sur le site web.
- Saisie et import de notes : sur le site web.

## Écarts à la maquette

- **Cloche de notifications** (accueil) : masquée, l'API n'a pas de notifications. Le bloc
  « À faire » de l'accueil (réouverture demandée, PV prêt à signer) couvre le besoin.
- **Effectif des délibérations** (« 12 étudiants ») : absent de `GET /deliberations`. Il vient des
  dossiers de chaque délibération (`GET /deliberations/{id}/situations`), une requête par carte,
  mise en cache et partagée avec le tableau de bord.
- **Recherche et puces** de la liste des délibérations : appliquées aux délibérations renvoyées,
  l'API ne filtrant que par un statut à la fois.
- **Écart au seuil** (« écart −2 », tableau de bord et dossier) : non affiché, l'API ne le
  fournit pas et le client ne calcule rien (BNF02). Les crédits annuels et cumulés le remplacent
  (choix de l'équipe du 24/12/2026).
- **Connexion perdue** (décision du jury) : la décision gardée repart seule après 10 s, ou tout de
  suite avec « Réessayer maintenant ». Le retour du réseau n'est pas détecté (pas de bibliothèque
  d'état réseau) : la mention « ou dès le retour du réseau » de la maquette est retirée.
- **Filière** (tableau de bord) : le bouton ouvre une rangée de puces avec les filières présentes
  dans les dossiers.
- **Onglets de la séance** (Suivi, Synthèse, Procès-verbaux, Statistiques, Réclamations) et
  **relevé de situation (PDF)** : avec les écrans du président (lot 3), qui partagent le
  téléchargement des PDF.
- **PDF** (aperçu du PV, relevé de situation) : téléchargés et ouverts, et enregistrables sur
  l'appareil à la demande de l'utilisateur. C'est la seule exception à la règle « rien n'est gardé
  sur l'appareil hormis le jeton de renouvellement » ; décision de l'équipe du 23/12/2026.

## Dépendances

- **M7 (délibération et jury)** : routes de delibera-core-api, les mêmes que delibera-frontoffice
  (`src/modules/deliberation/api.ts`). Données fictives en mode fictif seulement.
- **Décision 0008** (authentification mobile) : acceptée, à implémenter dans delibera-core-api.
- **Notifications push** (Expo Push Service) : décision à rédiger côté API (jetons d'appareil,
  événements notifiés).
- Identifiant d'application `com.delibera.mobile` : provisoire, à confirmer avant publication.
