# Périmètre de l'application mobile

Élargissement à tous les rôles retenu par l'équipe le 24/12/2026.

## Profils

Principe (maquette mobile v2, complétée le 24/12/2026, retenu par l'équipe le 24/12/2026) : sur
mobile, la consultation et les actions rapides de chaque rôle ; les saisies lourdes restent sur le
site web.

| Profil | Onglets | Écrans | Lot |
|---|---|---|---|
| Membre de jury | Délibérations | Liste des jurys, tableau de bord, décision en lot, dossier étudiant, décision, relèvement de note, jury (lecture) | 1, 2, 5 |
| Président du jury | Délibérations | En plus : synthèse et clôture, signature du PV, autorisation de réouverture, statistiques | 3 |
| Gestionnaire académique | Délibérations, Imports | Relance de la pré-délibération, ouverture de la séance, saisie du rattrapage, notes signalées, publication, nouvelle réclamation, historique des imports | 6 |
| Administrateur d'école | Comptes, Jurys, Journal | Comptes et leurs actions (déverrouiller, réinitialiser la double authentification, désactiver), composition des jurys, paramètres de l'école | 7 |
| Auditeur | Journal | Journal (recherche, filtres), détail d'une entrée, export XLSX | 4, 8 |
| Administrateur de la plateforme | Écoles, Journal | Tableau de bord, écoles clientes, suspension, nouvelle école et premier administrateur | 9 |

**Onglets** (`ongletsDeLaBarre`, `src/lib/permissions.ts`) : Accueil en premier, Compte en dernier ;
entre les deux, les trois premiers espaces ouverts par les permissions de `GET /moi`, dans l'ordre
Délibérations, Imports, Comptes, Jurys, Écoles, Journal. Un compte qui cumule des rôles a l'union
de leurs espaces ; ceux qui ne tiennent pas dans la barre restent joignables depuis l'accueil.
Président et membre du jury ne sont pas des rôles : ils viennent de la composition de chaque jury
(`jurys` de `GET /moi`). Chaque onglet apparaît avec le lot qui livre ses écrans.

## Hors périmètre

- Mode hors ligne : l'application fonctionne en ligne seulement.
- Première connexion, changement de mot de passe imposé, enrôlement TOTP : sur le site web. Le mot
  de passe oublié se traite dans l'application (maquette « 1 bis », voir ci-dessous).
- Restent sur le site web : téléversement des imports et saisie des notes, éditeur de règles,
  matrice des rôles, création d'un compte avec ses rôles et périmètres.
- Plusieurs écoles (décision 0044 de l'API) :
  - « Mon compte » propose « Mes écoles » pour changer d'école dans la même session ;
  - l'écran Comptes affiche le statut « Invitation envoyée » et permet de renvoyer l'invitation ;
  - l'invitation, son retrait, le retrait d'un compte partagé et l'acceptation restent sur le site web. Le lien de l'e-mail ouvre la page web `/invitation`.

## Écarts à la maquette

- **Code reçu par e-mail** (décision 0038 de l'API) : un compte sans application
  d'authentification reçoit un code à 6 chiffres par e-mail. L'écran « Code de vérification »
  l'accueille : il rappelle l'adresse et propose « Renvoyer le code » après 45 s. La maquette
  n'a que le code de l'application. L'activation d'une application se fait dans « Mon compte »
  du site web, pas dans l'application.

- **Mot de passe oublié** (maquette « 1 bis ») : le lien de l'e-mail reste un lien web
  (`/app/reinitialisation?jeton=…`). Sur un téléphone, cette page propose « Ouvrir dans
  l'application » (`delibera://reinitialisation?jeton=…`) et garde le formulaire web en secours
  (choix de l'équipe du 24/12/2026). L'adresse « Pour … » et l'écran « Ce lien a expiré » avant
  toute saisie viennent de `POST /auth/reinitialisation/contexte` (décision 0037 de l'API). Le
  schéma `delibera://` ne s'ouvre pas dans Expo Go : il faut une version installée de
  l'application (build de développement ou de production). La robustesse (faible, moyenne, bonne,
  très bonne) compte les critères remplis ; l'API reste seule juge (règles en plus : ni nom ni
  adresse dans le mot de passe).

- **Cloche de notifications** (accueil) : affichée pour un compte d'école, branchée sur
  `GET /notifications` (décision 0039 de l'API : jury, réclamations, résultats publiés,
  conservées 15 jours). Pastille tant qu'une notification est non lue, nombre relu toutes les
  60 s, au retour de l'application au premier plan et après une lecture (pas de notification
  poussée). L'écran Notifications, absent de
  la maquette, reprend les lignes de liste ; toucher une notification ouvre la délibération.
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
- **Onglets de la séance** : affichés selon le statut et les droits (Synthèse en séance pour le
  président, Procès-verbaux pour le président, Réclamations après la clôture, Statistiques pour le
  président ou STATS_CONSULTER).
- **Clôture** : « Valider et clôturer » demande une confirmation (feuille du bas), absente de la
  maquette, comme la signature du PV.
- **Restent sur le site web** : génération du PV, listes par décision (PDF, XLSX), enregistrement
  et instruction des réclamations, demande de réouverture.
- **PDF** (aperçu du PV, relevé de situation) : téléchargés et ouverts (fichier dans le cache de
  l'application), et enregistrables sur l'appareil dans le dossier que l'utilisateur choisit
  (`src/lib/fichiers.ts`). C'est la seule exception à la règle « rien n'est gardé
  sur l'appareil hormis le jeton de renouvellement » ; décision de l'équipe du 23/12/2026.
- **Jury (onglet de la délibération)** : en lecture pour tous ; « Désignation le 15/12 » au lieu
  de « désigné(e) le », car le genre n'est pas connu. L'adresse e-mail des membres n'est pas dans
  la délibération (`MembreJuryVue`) : elle n'est pas affichée.
- **Logo de l'école** (accueil) : lu par `GET /ecoles/courante/logo`, PNG ou SVG reconnu à son
  contenu ; le sigle tant qu'il n'y a pas de logo ou si la lecture échoue.
- **Cycle de vie (gestionnaire)** : onglet de la délibération, ouvert d'office pour un
  gestionnaire hors jury. L'étape « En préparation » n'a pas de date de création (absente de
  `DeliberationVue`). L'ouverture de la séance demande une confirmation (feuille du bas), le
  rattrapage ne se saisissant plus ensuite. Sur l'accueil, « Relancer » et « Publier » ouvrent cet
  onglet au lieu d'agir directement.
- **Publication** : la feuille donne le délai de réclamation en jours ; la date de fin est fixée
  par l'API à la publication, puis affichée.
- **Rattrapage** : saisie des notes seulement (statut « présent ») ; absences et autres statuts
  se saisissent sur le site web. L'exclusion d'une note signalée demande une confirmation.
- **Nouvelle réclamation** : pas de champ « Date de dépôt », l'API date le dépôt (`ReclamationRequete`
  n'a pas de date). L'objet envoyé reprend le choix : « Décision du jury » ou l'EC et sa note.
- **Imports** : cartes sans chevron, il n'y a pas d'écran de détail (les compteurs de
  `GET /imports` sont déjà sur la carte).
- **Comptes** : la ligne d'un compte ne dit pas « membre de N jurys » (absent de
  `GET /utilisateurs`) ; la fiche liste les jurys. « Renvoyer le lien d'activation » apparaît pour
  un compte en attente. Pas de désactivation de son propre compte depuis la fiche.
- **Accueil de l'administrateur** : la tâche « Compte verrouillé » n'indique pas l'heure de fin ni
  le nombre d'échecs (absents de la liste) ; la fiche les donne.
- **Jury d'une délibération** : l'adresse e-mail ne s'affiche que pour une personne ajoutée et pas
  encore enregistrée (`MembreJuryVue` n'a pas d'e-mail). Ajouter un président fait de l'ancien un
  membre. Une délibération clôturée a un jury figé, en lecture.
- **Paramètres de l'école** : « Retirer le logo » en plus de la maquette (`DELETE
  /ecoles/courante/logo`) ; le fuseau horaire reste sur le site web.
- **Accueil de l'auditeur** : « À surveiller » liste les refus d'accès (`REFUS_ACCES`) et les
  échecs de connexion (`CONNEXION_ECHOUEE`) du jour, avec le résumé de la dernière entrée (pas
  « verrouillé à … », qui demanderait de croiser deux actions). Bloc masqué sans alerte.
- **Journal** : les entrées restent groupées par semaine (la maquette groupe par jour). Les dates
  du filtre se saisissent au clavier (jj/mm/aaaa) ; le filtre « Délibération » n'apparaît que pour
  un compte qui lit des délibérations (un auditeur seul n'en lit aucune). Les filtres vivent dans
  l'adresse de l'écran (liens de l'accueil, retour arrière). L'export XLSX passe par le menu de
  partage du téléphone (« Enregistrer dans Fichiers ») : exception à « rien n'est gardé sur
  l'appareil », comme les PDF, le fichier n'étant écrit que dans le cache.
- **Console de la plateforme** : pas d'onglet « Journal » (le journal d'audit est propre à chaque
  école ; l'administrateur de la plateforme n'en lit aucun) ; l'onglet Accueil s'appelle « Tableau
  de bord » avec l'icône de l'accueil. Les nombres de comptes et de délibérations en cours sont
  la somme des écoles de `GET /plateforme/utilisation`.
- **Écoles** : la liste montre le sigle, pas le logo de chaque école ; recherche et vues filtrées
  sur l'appareil (`GET /ecoles` n'a pas de filtre). « Modifier l'école » ouvre une feuille (nom,
  fuseau horaire, double authentification), absente de la maquette. Le nom de l'administrateur
  s'intitule « Nom de l'administrateur » pour le distinguer du nom de l'école. Le motif de
  suspension est exigé par l'écran (facultatif pour l'API).
- **Journal du compte** : la fiche ouvre le journal filtré sur les actions de ce compte
  (`utilisateurId`), avec une puce pour retirer le filtre.
- **Journal** : entrées groupées par semaine (lundi au dimanche, fuseau du téléphone ; l'API
  filtre les jours dans le fuseau de l'école). Le détail garde la ligne « Résumé », absente de la
  maquette.

## Dépendances

- **M7 (délibération et jury)** : routes de delibera-core-api, les mêmes que delibera-frontoffice
  (`src/modules/deliberation/api.ts`). Données fictives en mode fictif seulement.
- **Décision 0035** (filtre du journal par catégorie) : paramètre `categorie` de
  `GET /journal-audit`, utilisé par les puces Toutes / Délibération / Notes / Sécurité.
- **Décision 0008** (authentification mobile) : implémentée dans delibera-core-api (routes
  `/api/v1/auth/mobile/*`, 09/12/2026) et utilisée par l'application (`src/modules/securite`).
- **Notifications push** (Expo Push Service) : décision à rédiger côté API (jetons d'appareil,
  événements notifiés).
- Identifiant d'application `com.delibera.mobile` : provisoire, à confirmer avant publication.
