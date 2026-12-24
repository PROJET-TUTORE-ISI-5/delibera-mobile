import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { Icone } from "@/composants/icone";
import {
  Alerte,
  Bouton,
  Carte,
  Champ,
  Chargement,
  Ecran,
  MessageErreur,
  OptionRadio,
  Recherche,
  Typo,
} from "@/composants/ui";
import { cheminReclamation } from "@/ecrans/seance/reclamations";
import { messageErreur } from "@/lib/api/probleme";
import { dateNumerique, note } from "@/lib/format";
import {
  enregistrerReclamation,
  filtrerSituations,
  lireDeliberation,
  lireDossier,
  lireSituations,
} from "@/modules/deliberation/api";
import { libelleDeliberation } from "@/modules/deliberation/reperes";
import type { ECVue, SituationVue } from "@/modules/deliberation/types";
import { useSession } from "@/modules/securite/session";

type Objet = "decision" | "ec";

function Obligatoire({ children }: { children: string }) {
  return (
    <Typo style="libelle">
      {children}
      <Text className="text-destructive"> *</Text>
    </Typo>
  );
}

/**
 * Nouvelle réclamation (maquette « Nouvelle réclamation », RECLAMATION_TRAITER) : étudiant,
 * objet contesté (décision du jury ou note d'un EC), motif. L'API date le dépôt et clôt « hors
 * délai » une réclamation déposée après la fin du délai.
 */
export default function NouvelleReclamation() {
  const { deliberation: param } = useLocalSearchParams<{
    deliberation: string;
  }>();
  const deliberationId = Number(param);
  const { appeler } = useSession();
  const client = useQueryClient();
  const [texte, setTexte] = useState("");
  const [etudiant, setEtudiant] = useState<SituationVue | null>(null);
  const [objet, setObjet] = useState<Objet | null>(null);
  const [ec, setEc] = useState<ECVue | null>(null);
  const [motif, setMotif] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);

  const deliberation = useQuery({
    queryKey: ["deliberation", deliberationId],
    queryFn: () => lireDeliberation(appeler, deliberationId),
  });
  const situations = useQuery({
    queryKey: ["deliberation", deliberationId, "situations"],
    queryFn: () => lireSituations(appeler, deliberationId),
  });
  const dossier = useQuery({
    queryKey: ["dossier", etudiant?.id],
    queryFn: () => lireDossier(appeler, etudiant!.id),
    enabled: etudiant !== null && objet === "ec",
  });
  const ecs = (dossier.data?.ues ?? []).flatMap((u) => u.ecs);

  const envoi = useMutation({
    mutationFn: () =>
      enregistrerReclamation(appeler, deliberationId, {
        inscriptionAnnuelleId: etudiant!.inscriptionAnnuelleId,
        ...(objet === "ec" && ec ? { resultatEcId: ec.resultatEcId } : {}),
        objet:
          objet === "ec" && ec
            ? `${ec.code} ${ec.libelle}${ec.noteRetenue !== null ? ` : note de ${note(ec.noteRetenue)} contestée` : ""}`
            : "Décision du jury",
        motif: motif.trim(),
      }),
    onSuccess: (r) => {
      client.invalidateQueries({
        queryKey: ["deliberation", deliberationId, "reclamations"],
      });
      router.replace(cheminReclamation(r));
    },
  });

  function enregistrer() {
    if (!etudiant) return setErreur("Choisissez l’étudiant.");
    if (!objet || (objet === "ec" && !ec))
      return setErreur("Choisissez l’objet contesté.");
    if (!motif.trim())
      return setErreur("Le motif de l’étudiant est obligatoire.");
    setErreur(null);
    envoi.mutate();
  }

  const d = deliberation.data;
  const resultats = etudiant
    ? []
    : filtrerSituations(situations.data ?? [], texte).slice(
        0,
        texte.trim() ? 6 : 0,
      );

  return (
    <Ecran
      entete={{
        titre: "Nouvelle réclamation",
        sousTitre: d
          ? [
              libelleDeliberation(d),
              d.finDelaiReclamation
                ? `délai jusqu’au ${dateNumerique(d.finDelaiReclamation)}`
                : null,
            ]
              .filter(Boolean)
              .join(" · ")
          : undefined,
      }}
    >
      <View className="gap-1.5">
        <Obligatoire>Étudiant</Obligatoire>
        {etudiant ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Étudiant : ${etudiant.prenom} ${etudiant.nom}, ${etudiant.matricule}. Changer`}
            onPress={() => {
              setEtudiant(null);
              setEc(null);
            }}
            className="h-12 flex-row items-center justify-between rounded-input border border-input bg-bg-surface px-3"
          >
            <Typo style="corps-grand">
              {etudiant.prenom} {etudiant.nom} · {etudiant.matricule}
            </Typo>
            <Icone nom="x" taille={18} couleur="fg-tertiary" />
          </Pressable>
        ) : (
          <>
            <Recherche
              indication="Matricule ou nom"
              value={texte}
              onChangeText={setTexte}
            />
            {situations.isPending ? <Chargement /> : null}
            {resultats.map((s) => (
              <Pressable
                key={s.id}
                accessibilityRole="button"
                accessibilityLabel={`${s.prenom} ${s.nom}, ${s.matricule}`}
                onPress={() => {
                  setEtudiant(s);
                  setTexte("");
                }}
                className="min-h-12 justify-center rounded-row border border-border bg-bg-surface px-3 py-2.5 active:bg-bg-inset"
              >
                <Typo style="libelle" couleur="primaire">
                  {s.prenom} {s.nom}
                </Typo>
                <Typo style="petit">{s.matricule}</Typo>
              </Pressable>
            ))}
          </>
        )}
      </View>

      <Carte>
        <Obligatoire>Objet contesté</Obligatoire>
        <OptionRadio
          libelle="Décision du jury"
          description="Le résultat retenu"
          choisie={objet === "decision"}
          onPress={() => setObjet("decision")}
        />
        <OptionRadio
          libelle="Note d’un EC"
          description={
            ec
              ? `${ec.code} ${ec.libelle}${ec.noteRetenue !== null ? ` · ${note(ec.noteRetenue)}` : ""}`
              : "Choisissez l’EC"
          }
          choisie={objet === "ec"}
          onPress={() => setObjet("ec")}
        />
        {objet === "ec" && !etudiant ? (
          <Typo style="petit">Choisissez d’abord l’étudiant.</Typo>
        ) : null}
        {objet === "ec" && etudiant && dossier.isPending ? (
          <Chargement />
        ) : null}
        {objet === "ec" && dossier.isError ? (
          <MessageErreur message={messageErreur(dossier.error)} />
        ) : null}
        {objet === "ec" && etudiant && !ec
          ? ecs.map((e) => (
              <OptionRadio
                key={e.resultatEcId}
                libelle={`${e.code} ${e.libelle}`}
                description={
                  e.noteRetenue !== null
                    ? `Note retenue : ${note(e.noteRetenue)}`
                    : "Note incomplète"
                }
                choisie={false}
                onPress={() => setEc(e)}
              />
            ))
          : null}
        {objet === "ec" && ec ? (
          <Pressable
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => setEc(null)}
          >
            <Typo style="libelle" couleur="lien">
              Changer d’EC
            </Typo>
          </Pressable>
        ) : null}
      </Carte>

      <Champ
        libelle="Motif de l’étudiant"
        obligatoire
        value={motif}
        onChangeText={setMotif}
      />

      <Alerte ton="neutre">
        Le dépôt est daté du jour par le serveur. Déposée après le délai, la
        réclamation est enregistrée puis close « hors délai ».
      </Alerte>
      {erreur ? (
        <Typo style="petit" couleur="erreur" accessibilityLiveRegion="polite">
          {erreur}
        </Typo>
      ) : null}
      {envoi.isError ? (
        <MessageErreur message={messageErreur(envoi.error)} />
      ) : null}
      <Bouton
        libelle="Enregistrer la réclamation"
        chargement={envoi.isPending}
        onPress={enregistrer}
      />
    </Ecran>
  );
}
