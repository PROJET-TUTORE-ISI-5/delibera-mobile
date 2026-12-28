import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { ScrollView } from "react-native";
import { useTranslations } from "use-intl";

import { LigneDeliberation } from "@/composants/lignes";
import {
  Chargement,
  Ecran,
  EtatVide,
  MessageErreur,
  Pastille,
  Puce,
  Recherche,
  Titre,
  Typo,
} from "@/composants/ui";
import { messageErreur } from "@/lib/api/probleme";
import { filtrerDeliberations, lireDeliberations, lireSituations } from "@/modules/deliberation/api";
import { FILTRES_DELIBERATIONS, STATUTS_DELIBERATION, type FiltreDeliberations } from "@/modules/deliberation/libelles";
import { etapeDatee, qualiteDans, texteQualite } from "@/modules/deliberation/reperes";
import type { DeliberationVue } from "@/modules/deliberation/types";
import { useMoi, useSession } from "@/modules/securite/session";

/**
 * Ligne d'une délibération : cycle, étape datée et effectif. L'effectif n'est pas dans la liste
 * de l'API : il vient des dossiers de la délibération (une requête par ligne, mise en cache et
 * partagée avec le tableau de bord ; écart noté dans docs/perimetre.md).
 */
function Ligne({ deliberation }: { deliberation: DeliberationVue }) {
  const t = useTranslations("seance");
  const { appeler } = useSession();
  const moi = useMoi();
  const statut = STATUTS_DELIBERATION[deliberation.statut];
  const avecDossiers = deliberation.statut !== "EN_PREPARATION";
  const situations = useQuery({
    queryKey: ["deliberation", deliberation.id, "situations"],
    queryFn: () => lireSituations(appeler, deliberation.id),
    enabled: avecDossiers,
    staleTime: 60_000,
  });
  const n = situations.data?.length;
  // Maquette : le cycle, puis l'étape ; une délibération clôturée commence par sa publication.
  const cloturee = deliberation.statut === "CLOTUREE";
  const etape = etapeDatee(deliberation);
  const meta = [
    cloturee ? undefined : deliberation.cycleLibelle,
    cloturee ? etape.charAt(0).toUpperCase() + etape.slice(1) : etape,
    n !== undefined ? t("nEtudiants", { n }) : undefined,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <LigneDeliberation
      // L'année est l'intitulé du groupe : la ligne ne porte que le niveau.
      titre={deliberation.niveauCode}
      statut={<Pastille libelle={statut.libelle} ton={statut.ton} />}
      meta={meta}
      role={texteQualite(qualiteDans(moi, deliberation.id))}
      onPress={() => router.push(`/deliberations/${deliberation.id}`)}
    />
  );
}

/** Regroupe par année, dans l'ordre renvoyé par l'API (la plus récente d'abord). */
function parAnnee(liste: readonly DeliberationVue[]): [string, DeliberationVue[]][] {
  const groupes = new Map<string, DeliberationVue[]>();
  for (const d of liste) groupes.set(d.anneeCode, [...(groupes.get(d.anneeCode) ?? []), d]);
  return [...groupes.entries()];
}

/**
 * CU04 – Délibérations (maquette « Délibérations ») : recherche et puces, regroupement par année.
 * L'API ne renvoie que les délibérations du périmètre et des jurys de l'utilisateur.
 */
export default function ListeDeliberations() {
  const t = useTranslations("seance");
  const { appeler } = useSession();
  const moi = useMoi();
  const [filtre, setFiltre] = useState<FiltreDeliberations>("TOUTES");
  const [texte, setTexte] = useState("");

  const requete = useQuery({ queryKey: ["deliberations"], queryFn: () => lireDeliberations(appeler) });
  const liste = requete.data ? filtrerDeliberations(requete.data, filtre, texte) : undefined;
  const nombre = liste?.length ?? 0;
  // Sans permission de consultation, l'utilisateur ne voit que ses jurys : on le lui dit.
  const seulementSesJurys = !moi.permissions.includes("DOSSIER_CONSULTER");

  return (
    <Ecran bordsHaut>
      <Titre>{t("deliberations")}</Titre>
      <Recherche indication={t("niveauAnnee")} value={texte} onChangeText={setTexte} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
        {FILTRES_DELIBERATIONS.map((f) => (
          <Puce key={f.valeur} libelle={f.libelle} selectionnee={filtre === f.valeur} onPress={() => setFiltre(f.valeur)} />
        ))}
      </ScrollView>

      {liste ? (
        <Typo style="petit" accessibilityLiveRegion="polite">
          {t("nDeliberations", { n: nombre })}
          {seulementSesJurys ? t("vousVoyezCellesVos") : ""}
        </Typo>
      ) : null}

      {requete.isPending ? <Chargement /> : null}
      {requete.isError ? <MessageErreur message={messageErreur(requete.error)} reessayer={() => requete.refetch()} /> : null}
      {liste?.length === 0 ? (
        <EtatVide
          titre={t("aucuneDeliberation")}
          description={
            filtre === "TOUTES" && !texte.trim()
              ? t("vousVerrezIciDeliberations")
              : t("aucuneDeliberationCorrespondFiltre")
          }
        />
      ) : null}

      {liste
        ? parAnnee(liste).map(([annee, groupe]) => [
            <Typo key={`annee-${annee}`} style="section" accessibilityRole="header">
              {annee}
            </Typo>,
            ...groupe.map((d) => <Ligne key={d.id} deliberation={d} />),
          ])
        : null}
    </Ecran>
  );
}
