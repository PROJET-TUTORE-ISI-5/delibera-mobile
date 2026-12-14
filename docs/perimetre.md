# Périmètre de l'application mobile [Proposition]

Ce document attend la validation de l'équipe.

## Profils

| Profil | Espace | Écrans |
|---|---|---|
| Membre de jury | Délibérations | Liste des jurys, tableau de bord, dossier étudiant, décision, relèvement de note |
| Gestionnaire académique | Délibérations | Suivi des délibérations (lecture) ; import et paramètres sur le site web |
| Auditeur | Journal | Journal d'audit, détail d'une entrée |

Quatre onglets, comme la maquette « Délibéra Mobile – Maquettes » : Accueil, Délibérations,
Journal, Compte. Délibérations et Journal dépendent des permissions renvoyées par `GET /moi`
(`src/lib/permissions.ts`).

## Hors périmètre

- Mode hors ligne : l'application fonctionne en ligne seulement.
- Première connexion, changement de mot de passe, enrôlement TOTP : sur le site web.
- Saisie et import de notes : sur le site web.

## Dépendances

- **M7 (délibération et jury)** : pas encore dans l'API ; écrans sur données fictives.
- **Décision 0008** (authentification mobile) : acceptée, à implémenter dans delibera-core-api.
- **Notifications push** (Expo Push Service) : décision à rédiger côté API (jetons d'appareil,
  événements notifiés).
- Identifiant d'application `com.delibera.mobile` : provisoire, à confirmer avant publication.
