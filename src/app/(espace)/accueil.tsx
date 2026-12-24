import { useQueries, useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { Pressable, View } from "react-native";

import { Icone } from "@/composants/icone";

import { Alerte, Bouton, Carte, Ecran, Pastille, Typo } from "@/composants/ui";
import { config } from "@/lib/config";
import { dateNumerique } from "@/lib/format";
import { espacesVisibles } from "@/lib/permissions";
import { cheminReclamation } from "@/ecrans/seance/reclamations";
import { demandeEnAttente, lireDeliberations, lireReclamations, lireSituations } from "@/modules/deliberation/api";
import { estCasCritique, estNonStatue } from "@/modules/deliberation/dossiers";
import { STATUTS_DELIBERATION } from "@/modules/deliberation/libelles";
import { libelleDeliberation, qualiteDans, texteQualite } from "@/modules/deliberation/reperes";
import type { DeliberationVue } from "@/modules/deliberation/types";
import { lireProcesVerbaux } from "@/modules/documents/api";
import { useMoi, useSession } from "@/modules/securite/session";

function etudiants(n: number): string {
  return `${n} étudiant${n > 1 ? "s" : ""}`;
}

/** Carte « Séance en cours » : cas critiques, non statués et tranchés, puis reprise. */
function SeanceEnCours({ deliberation }: { deliberation: DeliberationVue }) {
  const { appeler } = useSession();
  const moi = useMoi();
  const situations = useQuery({
    queryKey: ["deliberation", deliberation.id, "situations"],
    queryFn: () => lireSituations(appeler, deliberation.id),
  });
  // Dénombrement des dossiers renvoyés par l'API (aucun calcul de crédits ni d'état ici).
  const lignes = situations.data ?? [];
  const chiffres = [
    { libelle: "Cas critiques", nombre: lignes.filter(estCasCritique).length },
    { libelle: "Non statués", nombre: lignes.filter(estNonStatue).length },
    { libelle: "Tranchés", nombre: lignes.filter((l) => !estNonStatue(l)).length },
  ];
  const statut = STATUTS_DELIBERATION[deliberation.statut];
  const detail = [texteQualite(qualiteDans(moi, deliberation.id)), situations.data ? etudiants(lignes.length) : undefined]
    .filter(Boolean)
    .join(" · ");

  return (
    <Carte accent>
      <View className="flex-row items-center justify-between">
        <Typo style="legende-forte" couleur="bleu">
          SÉANCE EN COURS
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
      <Bouton libelle="Reprendre la séance" onPress={() => router.push(`/deliberations/${deliberation.id}`)} />
    </Carte>
  );
}

/** Autre délibération à venir de l'utilisateur (carte de la maquette, sous la séance). */
function AutreDeliberation({ deliberation }: { deliberation: DeliberationVue }) {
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
  const designation = deliberation.jury.find((j) => j.utilisateurId === moi.id)?.dateDesignation;
  const detail = [
    texteQualite(qualite),
    situations.data ? etudiants(situations.data.length) : undefined,
    designation ? `désigné(e) le ${dateNumerique(designation)}` : undefined,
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

type Tache = { cle: string; titre: string; detail: string; action: string; alerte: boolean; ouvrir: () => void };

/**
 * Bloc « À faire » (maquette « Accueil ») : pour les jurys que l'utilisateur préside, réouverture
 * demandée par le gestionnaire (après la clôture) et PV prêt à signer.
 */
function AFaire({ presidees }: { presidees: DeliberationVue[] }) {
  const { appeler } = useSession();
  const apresCloture = presidees.filter((d) => d.statut === "CLOTUREE");
  const avecPv = presidees.filter((d) => d.statut === "EN_SEANCE" || d.statut === "CLOTUREE");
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

  const taches: Tache[] = [
    ...apresCloture.flatMap((d, i) =>
      (reclamations[i]?.data ?? []).filter(demandeEnAttente).map((r) => ({
        cle: `rec-${r.id}`,
        titre: "Réouverture demandée",
        detail: `${libelleDeliberation(d)} · réclamation ${r.numero}`,
        action: "Examiner",
        alerte: true,
        ouvrir: () => router.push(cheminReclamation(r)),
      })),
    ),
    ...avecPv.flatMap((d, i) => {
      const dernier = pvs[i]?.data?.[0];
      if (!dernier || dernier.projet || dernier.dateSignature) return [];
      return [
        {
          cle: `pv-${dernier.id}`,
          titre: "PV prêt à signer",
          detail: `${libelleDeliberation(d)} · version ${dernier.version}, générée en séance`,
          action: "Signer",
          alerte: false,
          ouvrir: () => router.push(`/deliberations/${d.id}?onglet=proces-verbaux`),
        },
      ];
    }),
  ];
  if (taches.length === 0) return null;

  return (
    <View className="gap-2">
      <Typo style="section" accessibilityRole="header">
        À faire · {taches.length}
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
          <Icone nom={t.alerte ? "info" : "shield"} taille={18} couleur={t.alerte ? "badge-orange" : "badge-blue"} />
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

/** Sigle de l'école dans un carré (en-tête de la maquette « Accueil »). */
function SigleEcole({ sigle }: { sigle: string }) {
  return (
    <View
      className="h-10 w-10 items-center justify-center rounded-row border border-border bg-bg-surface"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Typo style="legende-forte" couleur="bleu">
        {sigle.slice(0, 4)}
      </Typo>
    </View>
  );
}

/**
 * Accueil (maquette « Accueil ») : école et année, salutation, à faire, séance en cours, autres
 * délibérations de l'utilisateur. Pas de cloche : les notifications ne sont pas encore dans l'API.
 */
export default function Accueil() {
  const { appeler } = useSession();
  const moi = useMoi();
  const espaces = espacesVisibles(moi);

  const deliberations = useQuery({
    queryKey: ["deliberations"],
    queryFn: () => lireDeliberations(appeler),
    enabled: espaces.deliberations,
  });
  const liste = deliberations.data ?? [];
  const enCours = liste.find((d) => d.statut === "EN_SEANCE" || d.statut === "ROUVERTE");
  // À venir : celles où l'utilisateur siège d'abord, sinon celles de son périmètre.
  const aVenir = liste.filter((d) => d.statut === "EN_PREPARATION" || d.statut === "PRE_DELIBEREE");
  const siennes = aVenir.filter((d) => qualiteDans(moi, d.id));
  const autres = (siennes.length > 0 ? siennes : aVenir).slice(0, 2);
  const annee = (enCours ?? liste[0])?.anneeCode;

  return (
    <Ecran bordsHaut>
      <View className="flex-row items-center gap-2.5">
        {moi.ecole ? <SigleEcole sigle={moi.ecole.sigle} /> : null}
        <View className="flex-1 gap-0.5">
          <Typo style="libelle" couleur="primaire">
            {moi.ecole?.nom ?? "Plateforme Délibéra"}
          </Typo>
          {annee ? <Typo style="petit">Année {annee}</Typo> : null}
        </View>
      </View>
      <Typo style="titre-ecran" accessibilityRole="header">
        Bonjour {moi.prenom}
      </Typo>

      <AFaire presidees={liste.filter((d) => qualiteDans(moi, d.id) === "PRESIDENT")} />
      {enCours ? <SeanceEnCours deliberation={enCours} /> : null}
      {autres.map((d) => (
        <AutreDeliberation key={d.id} deliberation={d} />
      ))}
      {espaces.deliberations && deliberations.data && !enCours && autres.length === 0 ? (
        <Carte>
          <Typo style="intertitre">Délibérations</Typo>
          <Typo style="corps">Aucune séance en cours ni à venir dans votre périmètre.</Typo>
        </Carte>
      ) : null}

      {!espaces.deliberations && !espaces.journal ? (
        <Alerte ton="neutre">Aucun espace n’est ouvert à votre compte sur mobile. Utilisez le site web de Délibéra.</Alerte>
      ) : null}
      {config.modeFictif ? <Alerte ton="info">Mode fictif : aucune donnée réelle, aucun appel à l’API.</Alerte> : null}
    </Ecran>
  );
}
