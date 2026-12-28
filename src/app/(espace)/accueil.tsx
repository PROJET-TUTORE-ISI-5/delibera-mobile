import { useQueries, useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useEffect } from "react";
import { AppState, Pressable, View } from "react-native";
import { useTranslations } from "use-intl";

import { traduire } from "@/i18n/traducteur";
import { Icone } from "@/composants/icone";
import { LogoEcole } from "@/composants/logo-ecole";

import { Alerte, Bouton, Carte, Ecran, Pastille, Typo } from "@/composants/ui";
import { config } from "@/lib/config";
import { dateNumerique, jourMois } from "@/lib/format";
import { aUneDesPermissions, espacesVisibles } from "@/lib/permissions";
import {
  CarteParametres,
  CompteursComptes,
  useTachesAdmin,
  type Tache,
} from "@/ecrans/accueil/administration";
import { ActiviteDuJour } from "@/ecrans/accueil/audit";
import { ConsolePlateforme } from "@/ecrans/plateforme/console";
import { bilanImport } from "@/ecrans/imports/carte-import";
import { cheminReclamation } from "@/ecrans/seance/reclamations";
import {
  demandeEnAttente,
  lireDeliberations,
  lireRattrapage,
  lireReclamations,
  lireSituations,
} from "@/modules/deliberation/api";
import { compteursRattrapage } from "@/modules/deliberation/rattrapage";
import { estCasCritique, estNonStatue } from "@/modules/deliberation/dossiers";
import { STATUTS_DELIBERATION } from "@/modules/deliberation/libelles";
import {
  libelleDeliberation,
  qualiteDans,
  texteQualite,
} from "@/modules/deliberation/reperes";
import type { DeliberationVue } from "@/modules/deliberation/types";
import { lireProcesVerbaux } from "@/modules/documents/api";
import { lireImports } from "@/modules/importation/api";
import { lireNombreNonLues } from "@/modules/notifications/api";
import { STATUTS_IMPORT, TYPES_DONNEES } from "@/modules/importation/libelles";
import { useMoi, useSession } from "@/modules/securite/session";

function etudiants(n: number): string {
  return traduire("espaces.nEtudiants", { n });
}

/** Carte « Séance en cours » : cas critiques, non statués et tranchés, puis reprise. */
function SeanceEnCours({ deliberation }: { deliberation: DeliberationVue }) {
  const tx = useTranslations("espaces");
  const { appeler } = useSession();
  const moi = useMoi();
  const situations = useQuery({
    queryKey: ["deliberation", deliberation.id, "situations"],
    queryFn: () => lireSituations(appeler, deliberation.id),
  });
  // Dénombrement des dossiers renvoyés par l'API (aucun calcul de crédits ni d'état ici).
  const lignes = situations.data ?? [];
  const chiffres = [
    { libelle: tx("casCritiques"), nombre: lignes.filter(estCasCritique).length },
    { libelle: tx("nonStatues"), nombre: lignes.filter(estNonStatue).length },
    {
      libelle: tx("tranches"),
      nombre: lignes.filter((l) => !estNonStatue(l)).length,
    },
  ];
  const statut = STATUTS_DELIBERATION[deliberation.statut];
  const detail = [
    texteQualite(qualiteDans(moi, deliberation.id)),
    situations.data ? etudiants(lignes.length) : undefined,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <Carte accent>
      <View className="flex-row items-center justify-between">
        <Typo style="legende-forte" couleur="bleu">
          {tx("seanceEnCours")}
        </Typo>
        <Pastille libelle={statut.libelle} ton={statut.ton} />
      </View>
      <View className="gap-0.5">
        <Typo style="titre">{libelleDeliberation(deliberation)}</Typo>
        {detail ? <Typo style="corps">{detail}</Typo> : null}
      </View>
      {situations.data ? (
        <View className="flex-row gap-2">
          {chiffres.map((c) => (
            <View
              key={c.libelle}
              className="flex-1 gap-0.5 rounded-row bg-bg-surface p-2.5"
              accessible
              accessibilityLabel={`${c.libelle} : ${c.nombre}`}
            >
              <Typo style="titre">{c.nombre}</Typo>
              <Typo style="petit">{c.libelle}</Typo>
            </View>
          ))}
        </View>
      ) : null}
      <Bouton
        libelle={tx("reprendreSeance")}
        onPress={() => router.push(`/deliberations/${deliberation.id}`)}
      />
    </Carte>
  );
}

/** Autre délibération à venir de l'utilisateur (carte de la maquette, sous la séance). */
function AutreDeliberation({
  deliberation,
}: {
  deliberation: DeliberationVue;
}) {
  const tx = useTranslations("espaces");
  const { appeler } = useSession();
  const moi = useMoi();
  const situations = useQuery({
    queryKey: ["deliberation", deliberation.id, "situations"],
    queryFn: () => lireSituations(appeler, deliberation.id),
    enabled: deliberation.statut !== "EN_PREPARATION",
    staleTime: 60_000,
  });
  const statut = STATUTS_DELIBERATION[deliberation.statut];
  const qualite = qualiteDans(moi, deliberation.id);
  const designation = deliberation.jury.find(
    (j) => j.utilisateurId === moi.id,
  )?.dateDesignation;
  const detail = [
    texteQualite(qualite),
    situations.data ? etudiants(situations.data.length) : undefined,
    designation ? tx("designeE", { dateNumerique: dateNumerique(designation) }) : undefined,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${libelleDeliberation(deliberation)}, ${statut.libelle}`}
      onPress={() => router.push(`/deliberations/${deliberation.id}`)}
      className="gap-2 rounded-card border border-border bg-bg-surface p-4 active:bg-bg-inset"
    >
      <View className="flex-row items-center justify-between gap-2">
        <Typo style="intertitre">{libelleDeliberation(deliberation)}</Typo>
        <Pastille libelle={statut.libelle} ton={statut.ton} />
      </View>
      {detail ? <Typo style="petit">{detail}</Typo> : null}
    </Pressable>
  );
}

/**
 * Tâches du président (maquette « Accueil ») : réouverture demandée par le gestionnaire (après
 * la clôture) et PV prêt à signer, pour les jurys qu'il préside.
 */
function useTachesPresident(presidees: DeliberationVue[]): Tache[] {
  const tx = useTranslations("espaces");
  const { appeler } = useSession();
  const apresCloture = presidees.filter((d) => d.statut === "CLOTUREE");
  const avecPv = presidees.filter(
    (d) => d.statut === "EN_SEANCE" || d.statut === "CLOTUREE",
  );
  const reclamations = useQueries({
    queries: apresCloture.map((d) => ({
      queryKey: ["deliberation", d.id, "reclamations"],
      queryFn: () => lireReclamations(appeler, d.id),
    })),
  });
  const pvs = useQueries({
    queries: avecPv.map((d) => ({
      queryKey: ["deliberation", d.id, "proces-verbaux"],
      queryFn: () => lireProcesVerbaux(appeler, d.id),
    })),
  });

  return [
    ...apresCloture.flatMap((d, i) =>
      (reclamations[i]?.data ?? []).filter(demandeEnAttente).map((r) => ({
        cle: `rec-${r.id}`,
        titre: tx("reouvertureDemandee"),
        detail: tx("reclamation", { libelleDeliberation: libelleDeliberation(d), numero: r.numero }),
        action: tx("actions.examiner"),
        alerte: true,
        icone: "info" as const,
        ouvrir: () => router.push(cheminReclamation(r)),
      })),
    ),
    ...avecPv.flatMap((d, i) => {
      const dernier = pvs[i]?.data?.[0];
      if (!dernier || dernier.projet || dernier.dateSignature) return [];
      return [
        {
          cle: `pv-${dernier.id}`,
          titre: tx("pvPretSigner"),
          detail: tx("versionGenereeSeance", { libelleDeliberation: libelleDeliberation(d), version: dernier.version }),
          action: tx("actions.signer"),
          alerte: false,
          icone: "shield" as const,
          ouvrir: () =>
            router.push(`/deliberations/${d.id}?onglet=proces-verbaux`),
        },
      ];
    }),
  ];
}

/**
 * Tâches du gestionnaire académique (maquette « Accueil · gestionnaire ») : relancer la
 * pré-délibération, saisir le rattrapage, examiner les notes signalées, publier les résultats.
 * Les nombres sont ceux des lignes renvoyées par l'API.
 */
function useTachesGestion(liste: DeliberationVue[]): Tache[] {
  const tx = useTranslations("espaces");
  const { appeler } = useSession();
  const moi = useMoi();
  const avantSeance = liste.filter(
    (d) =>
      (d.statut === "EN_PREPARATION" || d.statut === "PRE_DELIBEREE") &&
      d.datePreDeliberation !== null &&
      aUneDesPermissions(moi, ["RATTRAPAGE_SAISIR"]),
  );
  const rattrapages = useQueries({
    queries: avantSeance.map((d) => ({
      queryKey: ["deliberation", d.id, "rattrapage"],
      queryFn: () => lireRattrapage(appeler, d.id),
      retry: false,
    })),
  });
  const niveau = (d: DeliberationVue) => libelleDeliberation(d).split(" · ")[0];

  return [
    ...avantSeance.flatMap((d, i) => {
      const r = rattrapages[i]?.data;
      if (!r) return [];
      const c = compteursRattrapage(r);
      const signalees = r.lignes.filter((l) => l.etat === "SIGNALEE").length;
      const taches: Tache[] = [];
      if (
        r.notesApresCalcul > 0 &&
        aUneDesPermissions(moi, ["PREDELIB_LANCER"])
      ) {
        taches.push({
          cle: `calcul-${d.id}`,
          titre: tx("relancerPreDeliberation"),
          detail: tx("notesApresCalcul", { niveau: niveau(d), n: r.notesApresCalcul }),
          action: tx("actions.relancer"),
          alerte: true,
          icone: "alert",
          ouvrir: () => router.push(`/deliberations/${d.id}?onglet=cycle`),
        });
      }
      if (c.aSaisir > 0 && r.modifiable) {
        taches.push({
          cle: `saisie-${d.id}`,
          titre: tx("saisirRattrapage"),
          detail: tx("notesASaisir", { niveau: niveau(d), aSaisir: c.aSaisir, attendues: c.attendues }),
          action: tx("actions.saisir"),
          alerte: false,
          icone: "pencil",
          ouvrir: () => router.push(`/deliberations/rattrapage/${d.id}`),
        });
      }
      if (signalees > 0 && r.modifiable) {
        taches.push({
          cle: `signalees-${d.id}`,
          titre:
            signalees > 1 ? tx("notesSignalees", { signalees }) : tx("t1NoteSignalee"),
          detail: tx("rattrapageEcDejaValides", { niveau: niveau(d) }),
          action: tx("actions.examiner"),
          alerte: false,
          icone: "info",
          ouvrir: () =>
            router.push(`/deliberations/rattrapage/${d.id}?vue=signalees`),
        });
      }
      return taches;
    }),
    ...(aUneDesPermissions(moi, ["PV_GENERER"])
      ? liste
          .filter((d) => d.statut === "CLOTUREE" && !d.datePublication)
          .map((d) => ({
            cle: `publication-${d.id}`,
            titre: tx("publierResultats"),
            detail: tx("clotureeLe", {
              niveau: niveau(d),
              date: d.dateCloture ? dateNumerique(d.dateCloture).slice(0, 5) : "aucun",
            }),
            action: tx("actions.publier"),
            alerte: false,
            icone: "shield" as const,
            ouvrir: () => router.push(`/deliberations/${d.id}?onglet=cycle`),
          }))
      : []),
  ];
}

/** Bloc « À faire » (maquettes « Accueil » et « Accueil · gestionnaire »). */
function AFaire({ taches }: { taches: Tache[] }) {
  const tx = useTranslations("espaces");
  if (taches.length === 0) return null;
  return (
    <View className="gap-2">
      <Typo style="section" accessibilityRole="header">
        {tx("aFaire", { n: taches.length })}
      </Typo>
      {taches.map((t) => (
        <View
          key={t.cle}
          className={
            t.alerte
              ? "flex-row items-center gap-3 rounded-card bg-status-warning-soft p-3.5"
              : "flex-row items-center gap-3 rounded-card border border-border bg-bg-surface p-3.5"
          }
        >
          <Icone
            nom={t.icone}
            taille={20}
            couleur={t.alerte ? "badge-orange" : "badge-blue"}
          />
          <View className="flex-1 gap-0.5">
            <Typo style="libelle" couleur="primaire">
              {t.titre}
            </Typo>
            <Typo style="petit">{t.detail}</Typo>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${t.action} : ${t.titre}, ${t.detail}`}
            onPress={t.ouvrir}
            className="rounded-control border border-border bg-bg-surface px-3 py-2 active:bg-bg-inset"
          >
            <Typo style="libelle" couleur="lien">
              {t.action}
            </Typo>
          </Pressable>
        </View>
      ))}
    </View>
  );
}

/**
 * Cloche de l'en-tête (décision 0039 de l'API) : pastille tant qu'une notification est non lue,
 * nombre relu toutes les 60 s, au retour de l'application au premier plan et après une lecture
 * (même clé de cache que l'écran Notifications) ; ouvre l'écran Notifications.
 */
function Cloche() {
  const { appeler } = useSession();
  const nonLues = useQuery({
    queryKey: ["notifications", "non-lues"],
    queryFn: () => lireNombreNonLues(appeler),
    refetchInterval: 60_000,
  });
  const { refetch } = nonLues;
  useEffect(() => {
    const abonnement = AppState.addEventListener("change", (etat) => {
      if (etat === "active") void refetch();
    });
    return () => abonnement.remove();
  }, [refetch]);
  const nombre = nonLues.data ?? 0;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        nombre > 0
          ? `Notifications, ${nombre} non lue${nombre > 1 ? "s" : ""}`
          : "Notifications"
      }
      hitSlop={4}
      onPress={() => router.push("/notifications")}
      className="h-11 w-11 items-center justify-center rounded-round active:bg-bg-inset"
    >
      <Icone nom="bell" taille={22} couleur="brand-blue-deep" />
      {nombre > 0 ? (
        <View className="absolute right-2 top-2 h-2.5 w-2.5 rounded-round border-2 border-bg-app bg-status-danger" />
      ) : null}
    </Pressable>
  );
}

/** Carte « Derniers imports » (maquette « Accueil · gestionnaire ») : les deux plus récents. */
function DerniersImports() {
  const tx = useTranslations("espaces");
  const { appeler } = useSession();
  const imports = useQuery({
    queryKey: ["imports"],
    queryFn: () => lireImports(appeler),
  });
  const derniers = (imports.data ?? []).slice(0, 2);
  if (derniers.length === 0) return null;
  return (
    <Carte>
      <View className="flex-row items-center justify-between">
        <Typo style="intertitre" accessibilityRole="header">
          {tx("derniersImports")}
        </Typo>
        <Pressable
          accessibilityRole="link"
          hitSlop={8}
          onPress={() => router.push("/imports")}
        >
          <Typo style="libelle" couleur="lien">
            {tx("toutVoir")}
          </Typo>
        </Pressable>
      </View>
      {derniers.map((i) => {
        const statut = STATUTS_IMPORT[i.statut];
        return (
          <View
            key={i.id}
            className="flex-row items-center gap-2 border-t border-border pt-2"
            accessible
            accessibilityLabel={`${TYPES_DONNEES[i.type]}, ${statut.libelle}. ${bilanImport(i)}`}
          >
            <View className="flex-1 gap-0.5">
              <Typo style="libelle" couleur="primaire">
                {TYPES_DONNEES[i.type]}
              </Typo>
              <Typo style="petit">
                {i.nomFichier} · {jourMois(i.dateImport)} · {bilanImport(i)}
              </Typo>
            </View>
            <Pastille libelle={statut.libelle} ton={statut.ton} />
          </View>
        );
      })}
    </Carte>
  );
}

/**
 * Accueil (maquette « Accueil ») : logo et nom de l'école, année, salutation, à faire, séance en
 * cours, autres délibérations de l'utilisateur. Pas de cloche : les notifications ne sont pas encore dans l'API.
 */
export default function Accueil() {
  const tx = useTranslations("espaces");
  const { appeler } = useSession();
  const moi = useMoi();
  const espaces = espacesVisibles(moi);

  const deliberations = useQuery({
    queryKey: ["deliberations"],
    queryFn: () => lireDeliberations(appeler),
    enabled: espaces.deliberations || espaces.jurys,
  });
  const liste = deliberations.data ?? [];
  // Séance et délibérations à venir : seulement avec l'espace Délibérations (dossiers lisibles).
  const suivies = espaces.deliberations ? liste : [];
  const enCours = suivies.find(
    (d) => d.statut === "EN_SEANCE" || d.statut === "ROUVERTE",
  );
  // À venir : celles où l'utilisateur siège d'abord, sinon celles de son périmètre.
  const aVenir = suivies.filter(
    (d) => d.statut === "EN_PREPARATION" || d.statut === "PRE_DELIBEREE",
  );
  const siennes = aVenir.filter((d) => qualiteDans(moi, d.id));
  const autres = (siennes.length > 0 ? siennes : aVenir).slice(0, 2);
  const annee = (enCours ?? liste[0])?.anneeCode;
  const tachesPresident = useTachesPresident(
    liste.filter((d) => qualiteDans(moi, d.id) === "PRESIDENT"),
  );
  const tachesGestion = useTachesGestion(liste);
  const tachesAdmin = useTachesAdmin(liste);
  const administration = espaces.comptes && !espaces.deliberations;
  // Auditeur : le journal est son seul espace de travail.
  const audit =
    espaces.journal &&
    !espaces.comptes &&
    !espaces.deliberations &&
    !espaces.imports;

  // Administrateur de la plateforme : pas d'école, la console tient lieu d'accueil.
  if (moi.administrateurPlateforme && espaces.ecoles)
    return (
      <Ecran bordsHaut>
        <Typo style="titre-ecran" accessibilityRole="header">
          {tx("consolePlateforme")}
        </Typo>
        <ConsolePlateforme />
      </Ecran>
    );

  return (
    <Ecran bordsHaut>
      <View className="flex-row items-center gap-2.5">
        {moi.ecole ? <LogoEcole sigle={moi.ecole.sigle} /> : null}
        <View className="flex-1 gap-0.5">
          <Typo style="libelle" couleur="primaire">
            {moi.ecole?.nom ?? tx("plateformeDelibera")}
          </Typo>
          {administration ? (
            <Typo style="petit">{tx("administrationEcole")}</Typo>
          ) : audit ? (
            <Typo style="petit">{tx("audit")}</Typo>
          ) : annee ? (
            <Typo style="petit">{tx("annee", { annee })}</Typo>
          ) : null}
        </View>
        {moi.ecole ? <Cloche /> : null}
      </View>
      <Typo style="titre-ecran" accessibilityRole="header">
        Bonjour {moi.prenom}
      </Typo>

      {espaces.comptes ? <CompteursComptes /> : null}
      {audit ? <ActiviteDuJour /> : null}
      <AFaire taches={[...tachesAdmin, ...tachesGestion, ...tachesPresident]} />
      {aUneDesPermissions(moi, ["PARAM_GERER"]) ? <CarteParametres /> : null}
      {espaces.imports ? <DerniersImports /> : null}
      {enCours ? <SeanceEnCours deliberation={enCours} /> : null}
      {autres.map((d) => (
        <AutreDeliberation key={d.id} deliberation={d} />
      ))}
      {espaces.deliberations &&
      deliberations.data &&
      !enCours &&
      autres.length === 0 ? (
        <Carte>
          <Typo style="intertitre">{tx("deliberations")}</Typo>
          <Typo style="corps">
            {tx("aucuneSeanceCoursNi")}
          </Typo>
        </Carte>
      ) : null}

      {!Object.values(espaces).some(Boolean) && moi.jurys.length === 0 ? (
        <Alerte ton="neutre">
          {tx("aucunEspaceOuvertVotre")}
        </Alerte>
      ) : null}
      {config.modeFictif ? (
        <Alerte ton="info">
          {tx("modeFictifAucuneDonnee")}
        </Alerte>
      ) : null}
    </Ecran>
  );
}
