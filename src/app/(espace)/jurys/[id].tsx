import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable } from "react-native";
import { useTranslations } from "use-intl";

import { Icone } from "@/composants/icone";
import {
  Alerte,
  Bouton,
  Carte,
  Chargement,
  Ecran,
  Feuille,
  MessageErreur,
  OptionRadio,
  Recherche,
  Segmente,
  Typo,
} from "@/composants/ui";
import {
  LignePersonne,
  membresInactifs,
  nomMembre,
} from "@/ecrans/jury/composition";
import { messageErreur } from "@/lib/api/probleme";
import { aujourdhuiIso } from "@/lib/format";
import {
  lireComptesDesignables,
  lireDeliberation,
  modifierJury,
} from "@/modules/deliberation/api";
import { STATUTS_DELIBERATION } from "@/modules/deliberation/libelles";
import { libelleDeliberation } from "@/modules/deliberation/reperes";
import type {
  CompteDesignable,
  MembreJuryVue,
} from "@/modules/deliberation/types";
import { useSession } from "@/modules/securite/session";

type Qualite = MembreJuryVue["qualite"];

/**
 * Jury d'une délibération (maquettes « Jury d'une délibération » et « Jury · ajouter un
 * membre », JURY_CONSTITUER) : retirer, ajouter un compte actif comme membre ou président, puis
 * enregistrer toute la composition (PUT /jury). L'API refuse un jury figé (clôture) ou invalide.
 */
export default function JuryDeliberation() {
  const tx = useTranslations("seance");
  const { id } = useLocalSearchParams<{ id: string }>();
  const deliberationId = Number(id);
  const { appeler } = useSession();
  const client = useQueryClient();
  const [brouillon, setBrouillon] = useState<MembreJuryVue[] | null>(null);
  const [emails, setEmails] = useState<Record<number, string>>({});
  const [ajout, setAjout] = useState(false);
  const [texte, setTexte] = useState("");
  const [choisi, setChoisi] = useState<CompteDesignable | null>(null);
  const [qualite, setQualite] = useState<Qualite>("MEMBRE");

  const deliberation = useQuery({
    queryKey: ["deliberation", deliberationId],
    queryFn: () => lireDeliberation(appeler, deliberationId),
  });
  const d = deliberation.data;
  const modifiable = d !== undefined && d.statut !== "CLOTUREE";
  const designables = useQuery({
    queryKey: ["deliberation", deliberationId, "comptes-designables"],
    queryFn: () => lireComptesDesignables(appeler, deliberationId),
    enabled: ajout,
  });

  const jury = brouillon ?? d?.jury ?? [];
  const president = jury.find((m) => m.qualite === "PRESIDENT");
  const membres = jury.filter((m) => m.qualite === "MEMBRE");
  const inactifs = membresInactifs(jury);
  const valide = president !== undefined && membres.length > 0;

  const enregistrement = useMutation({
    mutationFn: () =>
      modifierJury(appeler, deliberationId, {
        presidentId: president!.utilisateurId,
        membreIds: membres.map((m) => m.utilisateurId),
      }),
    onSuccess: (nouvelle) => {
      client.setQueryData(["deliberation", deliberationId], nouvelle);
      client.invalidateQueries({ queryKey: ["deliberations"] });
      setBrouillon(null);
      setEmails({});
    },
  });

  function retirer(m: MembreJuryVue) {
    enregistrement.reset();
    setBrouillon(jury.filter((x) => x.utilisateurId !== m.utilisateurId));
  }

  function ajouter() {
    if (!choisi) return;
    const nouveau: MembreJuryVue = {
      utilisateurId: choisi.id,
      nomComplet: choisi.nomComplet,
      qualite,
      dateDesignation: aujourdhuiIso(),
      compteActif: true,
    };
    // Un seul président : l'ancien devient membre.
    const autres = jury
      .filter((x) => x.utilisateurId !== choisi.id)
      .map((x) =>
        qualite === "PRESIDENT" && x.qualite === "PRESIDENT"
          ? { ...x, qualite: "MEMBRE" as const }
          : x,
      );
    enregistrement.reset();
    setBrouillon(
      qualite === "PRESIDENT" ? [nouveau, ...autres] : [...autres, nouveau],
    );
    setEmails((e) => ({ ...e, [choisi.id]: choisi.email }));
    setAjout(false);
    setChoisi(null);
    setTexte("");
    setQualite("MEMBRE");
  }

  const t = texte.trim().toLowerCase();
  const candidats = (designables.data ?? [])
    .filter((c) => !jury.some((m) => m.utilisateurId === c.id))
    .filter((c) => !t || `${c.nomComplet} ${c.email}`.toLowerCase().includes(t))
    .slice(0, 6);

  const detail = (m: MembreJuryVue) =>
    emails[m.utilisateurId]
      ? tx("enregistrerQ2", { utilisateurId: emails[m.utilisateurId] })
      : undefined;
  const action = (m: MembreJuryVue) =>
    modifiable ? (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={tx("retirerJury", { nomMembre: nomMembre(m) })}
        hitSlop={8}
        onPress={() => retirer(m)}
        className="h-9 w-9 items-center justify-center rounded-round active:bg-bg-inset"
      >
        <Icone nom="x" taille={18} couleur="fg-tertiary" />
      </Pressable>
    ) : undefined;

  return (
    <Ecran
      entete={{
        titre: d ? tx("jury", { libelleDeliberation: libelleDeliberation(d) }) : "Jury",
        sousTitre: d
          ? `${STATUTS_DELIBERATION[d.statut].libelle} · ${modifiable ? tx("modifiableJusquCloture") : tx("compositionFigee2")}`
          : undefined,
      }}
    >
      {deliberation.isPending ? <Chargement /> : null}
      {deliberation.isError ? (
        <MessageErreur
          message={messageErreur(deliberation.error)}
          reessayer={() => deliberation.refetch()}
        />
      ) : null}
      {d ? (
        <>
          {inactifs.length > 0 && modifiable ? (
            <Alerte ton="avertissement">
              {inactifs.length === 1
                ? tx("compteDesactiveRemplacezMembre", { nomMembre: nomMembre(inactifs[0]!) })
                : tx("membresOntCompteDesactive", { length: inactifs.length })}
            </Alerte>
          ) : null}
          {enregistrement.isSuccess ? (
            <Alerte ton="info">{tx("compositionEnregistree")}</Alerte>
          ) : null}
          <Carte className="gap-0">
            <Typo
              style="intertitre"
              className="pb-1"
              accessibilityRole="header"
            >
              {tx("president")}
            </Typo>
            {president ? (
              <LignePersonne membre={president} detail={detail(president)} />
            ) : (
              <Typo style="corps" className="pt-1">
                {tx("aucunPresidentAjoutezCompte")}
              </Typo>
            )}
          </Carte>
          <Carte className="gap-0">
            <Typo
              style="intertitre"
              className="pb-1"
              accessibilityRole="header"
            >
              {tx("membresNombre", { n: membres.length })}
            </Typo>
            {membres.length === 0 ? (
              <Typo style="corps" className="pt-1">
                {tx("aucunMembre")}
              </Typo>
            ) : null}
            {membres.map((m) => (
              <LignePersonne
                key={m.utilisateurId}
                membre={m}
                detail={detail(m)}
                action={action(m)}
              />
            ))}
          </Carte>
          {enregistrement.isError ? (
            <MessageErreur message={messageErreur(enregistrement.error)} />
          ) : null}
          {modifiable ? (
            <>
              <Bouton
                libelle={tx("ajouterMembre")}
                variante="secondaire"
                onPress={() => setAjout(true)}
              />
              <Bouton
                libelle={tx("enregistrerComposition")}
                disabled={brouillon === null || !valide}
                chargement={enregistrement.isPending}
                onPress={() => enregistrement.mutate()}
              />
              <Typo style="petit">
                {tx("presidentMoinsMembrePersonnes")}
              </Typo>
            </>
          ) : (
            <Alerte ton="neutre">
              {tx("deliberationClotureeSonJury")}
            </Alerte>
          )}
        </>
      ) : null}

      <Feuille
        visible={ajout}
        titre={tx("ajouterMembre")}
        onFermer={() => setAjout(false)}
      >
        <Recherche
          indication={tx("rechercherCompteActif")}
          value={texte}
          onChangeText={setTexte}
        />
        <Typo style="petit">
          {tx("comptesActifsEcoleDesignables")}
        </Typo>
        {designables.isPending ? <Chargement /> : null}
        {designables.isError ? (
          <MessageErreur message={messageErreur(designables.error)} />
        ) : null}
        {designables.data && candidats.length === 0 ? (
          <Typo style="corps">{tx("aucunCompteCorrespond")}</Typo>
        ) : null}
        {candidats.map((c) => (
          <OptionRadio
            key={c.id}
            libelle={c.nomComplet}
            description={c.email}
            choisie={choisi?.id === c.id}
            onPress={() => setChoisi(c)}
          />
        ))}
        <Segmente
          segments={[
            { valeur: "MEMBRE", libelle: "Membre" },
            { valeur: "PRESIDENT", libelle: tx("president") },
          ]}
          valeur={qualite}
          onChange={setQualite}
        />
        <Bouton
          libelle={tx("ajouterJury")}
          disabled={!choisi}
          onPress={ajouter}
        />
      </Feuille>
    </Ecran>
  );
}
