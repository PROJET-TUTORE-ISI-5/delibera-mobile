import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { Pressable, View } from "react-native";

import { Icone } from "@/composants/icone";
import { Alerte, Bouton, Carte, Ecran, Pastille, Typo } from "@/composants/ui";
import { config } from "@/lib/config";
import { aujourdhuiIso, jourEtMois } from "@/lib/format";
import { espacesVisibles } from "@/lib/permissions";
import { lireJournal } from "@/modules/audit/api";
import { lireDeliberations, lireSituations } from "@/modules/deliberation/api";
import { STATUTS_DELIBERATION } from "@/modules/deliberation/libelles";
import type { Deliberation } from "@/modules/deliberation/types";
import { useMoi, useSession } from "@/modules/securite/session";

/** « Vous présidez le jury », « Vous êtes membre du jury », ou rien hors du jury. */
function qualite(d: Deliberation): string | null {
  if (d.qualiteJury === "PRESIDENT") return "Vous présidez le jury";
  if (d.qualiteJury === "MEMBRE") return "Vous êtes membre du jury";
  return null;
}

function etudiants(n: number): string {
  return `${n} étudiant${n > 1 ? "s" : ""}`;
}

/** Carte « Séance en cours » : dossiers à délibérer, sous condition et tranchés, puis reprise. */
function SeanceEnCours({ deliberation }: { deliberation: Deliberation }) {
  const { appeler } = useSession();
  const situations = useQuery({
    queryKey: ["deliberation", deliberation.id, "situations"],
    queryFn: () => lireSituations(appeler, deliberation.id),
  });
  // Dénombrement des lignes renvoyées par l'API (aucun calcul de crédits ni d'état ici).
  const lignes = situations.data ?? [];
  const chiffres = [
    {
      libelle: "À délibérer",
      nombre: lignes.filter((l) => !l.decisionJury && l.proposition === "A_DELIBERER").length,
    },
    { libelle: "Sous condition", nombre: lignes.filter((l) => l.decisionJury === "SOUS_CONDITION").length },
    { libelle: "Tranchés", nombre: lignes.filter((l) => l.decisionJury !== null).length },
  ];
  const statut = STATUTS_DELIBERATION[deliberation.statut];

  return (
    <Carte accent>
      <View className="flex-row items-center justify-between">
        <Typo style="legende-forte" couleur="bleu">
          SÉANCE EN COURS
        </Typo>
        <Pastille libelle={statut.libelle} ton={statut.ton} />
      </View>
      <View className="gap-0.5">
        <Typo style="titre">{deliberation.libelle}</Typo>
        <Typo style="corps">
          {[qualite(deliberation), etudiants(deliberation.effectif)].filter(Boolean).join(" · ")}
        </Typo>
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

/** Carte « Prochaine délibération ». */
function ProchaineDeliberation({ deliberation }: { deliberation: Deliberation }) {
  const statut = STATUTS_DELIBERATION[deliberation.statut];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Prochaine délibération : ${deliberation.libelle}`}
      onPress={() => router.push(`/deliberations/${deliberation.id}`)}
      className="gap-2.5 rounded-card border border-border bg-bg-surface p-4 active:bg-bg-inset"
    >
      <View className="flex-row items-center justify-between gap-2">
        <Typo style="intertitre">Prochaine délibération</Typo>
        <Pastille libelle={statut.libelle} ton={statut.ton} />
      </View>
      <Typo style="corps">
        {deliberation.libelle} · {jourEtMois(deliberation.date)}
      </Typo>
      <Typo style="petit">
        {[qualite(deliberation), etudiants(deliberation.effectif)].filter(Boolean).join(" · ")}
      </Typo>
    </Pressable>
  );
}

/** Raccourci vers le journal d'audit, avec le nombre d'entrées du jour. */
function RaccourciJournal() {
  const { appeler } = useSession();
  const jour = aujourdhuiIso();
  const duJour = useQuery({
    queryKey: ["journal", "jour", jour],
    queryFn: () => lireJournal(appeler, 0, { du: jour, au: jour }),
  });
  const nombre = duJour.data?.totalElements;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Journal d’audit"
      onPress={() => router.navigate("/journal")}
      className="flex-row items-center gap-2.5 rounded-card border border-border bg-bg-surface p-4 active:bg-bg-inset"
    >
      <View className="h-10 w-10 items-center justify-center rounded-row bg-bg-inset">
        <Icone nom="history" taille={20} couleur="fg-secondary" />
      </View>
      <View className="flex-1 gap-0.5">
        <Typo style="libelle-grand">Journal d’audit</Typo>
        <Typo style="petit">
          {nombre === undefined ? "Actions enregistrées" : `${nombre} entrée${nombre > 1 ? "s" : ""} aujourd’hui`}
        </Typo>
      </View>
      <Icone nom="chevron" taille={20} couleur="fg-quaternary" />
    </Pressable>
  );
}

/** Accueil (maquette « Accueil ») : séance en cours, prochaine délibération, journal. */
export default function Accueil() {
  const { appeler } = useSession();
  const moi = useMoi();
  const espaces = espacesVisibles(moi);

  const deliberations = useQuery({
    queryKey: ["deliberations", "TOUTES", ""],
    queryFn: () => lireDeliberations(appeler, moi),
    enabled: espaces.deliberations,
  });
  const liste = deliberations.data ?? [];
  const enCours = liste.find((d) => d.statut === "EN_SEANCE" || d.statut === "ROUVERTE");
  const prochaine = liste
    .filter((d) => d.statut === "EN_PREPARATION" || d.statut === "PRE_DELIBEREE")
    .sort((a, b) => a.date.localeCompare(b.date))[0];

  return (
    <Ecran bordsHaut>
      <View className="flex-row items-start justify-between">
        <View className="flex-1 gap-0.5">
          <Typo style="petit">{moi.ecole ? `${moi.ecole.sigle} · ${moi.ecole.nom}` : "Plateforme"}</Typo>
          <Typo style="titre-ecran" accessibilityRole="header">
            Bonjour {moi.prenom}
          </Typo>
        </View>
        {/* Notifications : la liste arrivera avec la décision sur les notifications push. */}
        <View
          accessible
          accessibilityLabel="Notifications : bientôt disponibles"
          className="h-11 w-11 items-center justify-center rounded-round border border-border bg-bg-surface"
        >
          <Icone nom="bell" taille={20} couleur="fg-ink" />
        </View>
      </View>

      {enCours ? <SeanceEnCours deliberation={enCours} /> : null}
      {prochaine ? <ProchaineDeliberation deliberation={prochaine} /> : null}
      {espaces.deliberations && deliberations.data && !enCours && !prochaine ? (
        <Carte>
          <Typo style="intertitre">Délibérations</Typo>
          <Typo style="corps">Aucune séance en cours ni à venir dans votre périmètre.</Typo>
        </Carte>
      ) : null}
      {espaces.journal ? <RaccourciJournal /> : null}

      {!espaces.deliberations && !espaces.journal ? (
        <Alerte ton="neutre">Aucun espace n’est ouvert à votre compte sur mobile. Utilisez le site web de Délibéra.</Alerte>
      ) : null}
      {config.modeFictif ? <Alerte ton="info">Mode fictif : aucune donnée réelle, aucun appel à l’API.</Alerte> : null}
    </Ecran>
  );
}
