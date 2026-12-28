import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { TextInput, View } from "react-native";
import { useTranslations } from "use-intl";

import {
  Alerte,
  Bouton,
  Carte,
  Chargement,
  classes,
  Ecran,
  EtatVide,
  Feuille,
  MessageErreur,
  Pastille,
  Segmente,
  Typo,
} from "@/composants/ui";
import { useCouleurs } from "@/theme/use-couleurs";
import { messageErreur } from "@/lib/api/probleme";
import { note } from "@/lib/format";
import {
  confirmerNoteSignalee,
  exclureNoteSignalee,
  lireDeliberation,
  lireRattrapage,
  saisirRattrapage,
} from "@/modules/deliberation/api";
import { STATUTS_DELIBERATION } from "@/modules/deliberation/libelles";
import {
  compteursRattrapage,
  estSaisissable,
  estSignalee,
  lireNote,
} from "@/modules/deliberation/rattrapage";
import { libelleDeliberation } from "@/modules/deliberation/reperes";
import type {
  LigneRattrapage,
  RattrapageVue,
} from "@/modules/deliberation/types";
import { useSession } from "@/modules/securite/session";

type Vue = "tous" | "a-saisir" | "signalees";

function Compteur({
  libelle,
  nombre,
  alerte,
}: {
  libelle: string;
  nombre: number;
  alerte?: boolean;
}) {
  return (
    <View
      className="flex-1 gap-1 rounded-card border border-border bg-bg-surface p-3"
      accessible
      accessibilityLabel={`${libelle} : ${nombre}`}
    >
      <Typo
        style="chiffre"
        couleur={alerte && nombre > 0 ? "orange" : "primaire"}
      >
        {nombre}
      </Typo>
      <Typo style="petit">{libelle}</Typo>
    </View>
  );
}

const nomDe = (l: LigneRattrapage) => `${l.prenom} ${l.nom}`;
const ecDe = (l: LigneRattrapage) =>
  `${l.codeEC} ${l.libelleEC} · ${l.matricule}`;

/** Ligne de saisie (maquette « Saisie du rattrapage ») : champ de note à droite, état dessous. */
function LigneSaisie({
  ligne,
  brouillon,
  modifiable,
  onChange,
}: {
  ligne: LigneRattrapage;
  brouillon: string | undefined;
  modifiable: boolean;
  onChange: (texte: string) => void;
}) {
  const tx = useTranslations("seance");
  const couleurs = useCouleurs();
  const [focus, setFocus] = useState(false);
  const lue = brouillon === undefined ? undefined : lireNote(brouillon);
  const invalide = lue === "invalide";
  const enAttente = brouillon !== undefined;
  const etat = invalide
    ? tx("entre020")
    : enAttente
      ? tx("nonEnregistree")
      : ligne.etat === "ABSENTE"
        ? "Absence"
        : ligne.etat === "SAISIE"
          ? tx("enregistreeQ2")
          : tx("saisir");
  const valeur =
    brouillon ??
    (ligne.noteRattrapage !== null ? note(ligne.noteRattrapage) : "");
  const saisissable = modifiable && estSaisissable(ligne);
  return (
    <View
      className={classes(
        "flex-row items-center gap-3 rounded-card bg-bg-surface p-4",
        enAttente
          ? "border-2 border-brand-blue p-[15px]"
          : "border border-border",
      )}
    >
      <View className="flex-1 gap-0.5">
        <Typo style="libelle-grand" couleur="primaire">
          {nomDe(ligne)}
        </Typo>
        <Typo style="petit">{ecDe(ligne)}</Typo>
        <Typo style="petit">
          Session normale :{" "}
          {ligne.noteSessionNormale !== null
            ? note(ligne.noteSessionNormale)
            : tx("incomplete")}
        </Typo>
      </View>
      <View className="items-end gap-1">
        {saisissable ? (
          <TextInput
            accessibilityLabel={tx("noteRattrapage", { nomDe: nomDe(ligne), codeEC: ligne.codeEC })}
            accessibilityHint={etat}
            value={valeur}
            onChangeText={onChange}
            placeholder="–"
            placeholderTextColor={couleurs["fg-tertiary"]}
            keyboardType="decimal-pad"
            maxLength={5}
            onFocus={() => setFocus(true)}
            onBlur={() => setFocus(false)}
            className={classes(
              "h-12 w-[76px] rounded-input bg-bg-surface text-center font-inter text-[17px] text-fg-primary",
              focus || enAttente
                ? "border-2 border-brand-blue"
                : invalide
                  ? "border border-destructive"
                  : "border border-input",
            )}
          />
        ) : (
          <Typo style="libelle-grand" couleur="primaire">
            {ligne.noteRattrapage !== null ? note(ligne.noteRattrapage) : "–"}
          </Typo>
        )}
        <Typo
          style="petit"
          couleur={invalide ? "erreur" : enAttente ? "orange" : "tertiaire"}
        >
          {etat}
        </Typo>
      </View>
    </View>
  );
}

/** Carte d'une note signalée (maquette « Notes signalées ») : confirmer ou exclure. */
function CarteSignalee({
  ligne,
  modifiable,
  occupe,
  confirmer,
  exclure,
}: {
  ligne: LigneRattrapage;
  modifiable: boolean;
  occupe: boolean;
  confirmer: () => void;
  exclure: () => void;
}) {
  const tx = useTranslations("seance");
  const confirmee = ligne.etat === "CONFIRMEE";
  return (
    <Carte>
      <View className="flex-row items-center justify-between gap-2">
        <Typo style="intertitre">{nomDe(ligne)}</Typo>
        <Pastille
          libelle={confirmee ? tx("confirmee") : tx("signalee")}
          ton={confirmee ? "bleu" : "orange"}
        />
      </View>
      <Typo style="petit">{ecDe(ligne)}</Typo>
      <View className="flex-row gap-6">
        <View className="gap-0.5">
          <Typo style="petit">{tx("sessionNormale")}</Typo>
          <Typo style="libelle-grand" couleur="primaire">
            {ligne.noteSessionNormale !== null
              ? tx("valide", { note: note(ligne.noteSessionNormale) })
              : "—"}
          </Typo>
        </View>
        <View className="gap-0.5">
          <Typo style="petit">{tx("rattrapage")}</Typo>
          <Typo style="libelle-grand" couleur="primaire">
            {ligne.noteRattrapage !== null
              ? note(ligne.noteRattrapage)
              : "Absence"}
          </Typo>
        </View>
      </View>
      {modifiable ? (
        <View className="flex-row gap-2">
          {!confirmee ? (
            <View className="flex-1">
              <Bouton
                libelle={tx("confirmer")}
                variante="secondaire"
                disabled={occupe}
                onPress={confirmer}
              />
            </View>
          ) : null}
          <View className="flex-1">
            <Bouton
              libelle={tx("exclure")}
              variante="danger"
              disabled={occupe}
              onPress={exclure}
            />
          </View>
        </View>
      ) : null}
    </Carte>
  );
}

/**
 * Résultats de rattrapage (maquettes « Saisie du rattrapage » et « Notes signalées », décision
 * 0032 de l'API) : compteurs, saisie groupée (toutes les notes ou aucune), notes signalées.
 */
export default function Rattrapage() {
  const tx = useTranslations("seance");
  const { id, vue: vueDemandee } = useLocalSearchParams<{
    id: string;
    vue?: string;
  }>();
  const deliberationId = Number(id);
  const { appeler } = useSession();
  const client = useQueryClient();
  const [vue, setVue] = useState<Vue>(
    vueDemandee === "signalees" || vueDemandee === "tous"
      ? vueDemandee
      : "a-saisir",
  );
  const [brouillons, setBrouillons] = useState<Record<number, string>>({});
  const [aExclure, setAExclure] = useState<LigneRattrapage | null>(null);

  const cle = ["deliberation", deliberationId, "rattrapage"];
  const deliberation = useQuery({
    queryKey: ["deliberation", deliberationId],
    queryFn: () => lireDeliberation(appeler, deliberationId),
  });
  const rattrapage = useQuery({
    queryKey: cle,
    queryFn: () => lireRattrapage(appeler, deliberationId),
  });

  const appliquer = (r: RattrapageVue) => {
    client.setQueryData(cle, r);
    client.invalidateQueries({
      queryKey: ["deliberation", deliberationId],
      exact: true,
    });
  };
  const saisie = useMutation({
    mutationFn: () =>
      saisirRattrapage(
        appeler,
        deliberationId,
        Object.entries(brouillons).map(([ip, texte]) => {
          const valeur = lireNote(texte);
          return {
            inscriptionPedagogiqueId: Number(ip),
            valeur: typeof valeur === "number" ? valeur : null,
            statut: "PRESENT" as const,
          };
        }),
      ),
    onSuccess: (r) => {
      appliquer(r);
      setBrouillons({});
    },
  });
  const signalement = useMutation({
    mutationFn: ({
      ligne,
      action,
    }: {
      ligne: LigneRattrapage;
      action: "confirmer" | "exclure";
    }) =>
      action === "confirmer"
        ? confirmerNoteSignalee(appeler, deliberationId, ligne.noteId!)
        : exclureNoteSignalee(appeler, deliberationId, ligne.noteId!),
    onSuccess: appliquer,
    onError: () => rattrapage.refetch(),
    onSettled: () => setAExclure(null),
  });

  const d = deliberation.data;
  const r = rattrapage.data;
  const c = r ? compteursRattrapage(r) : undefined;
  const enAttente = Object.keys(brouillons).length;
  // Une note vide ou invalide bloque l'envoi : toutes les notes ou aucune.
  const bloquee = Object.values(brouillons).some(
    (t) => typeof lireNote(t) !== "number",
  );
  const lignes = (r?.lignes ?? []).filter((l) =>
    vue === "tous"
      ? true
      : vue === "a-saisir"
        ? l.etat === "A_SAISIR" ||
          brouillons[l.inscriptionPedagogiqueId] !== undefined
        : estSignalee(l),
  );

  function changer(l: LigneRattrapage, texte: string) {
    setBrouillons((b) => {
      const suite = { ...b };
      const initiale = l.noteRattrapage !== null ? note(l.noteRattrapage) : "";
      if (texte === initiale) delete suite[l.inscriptionPedagogiqueId];
      else suite[l.inscriptionPedagogiqueId] = texte;
      return suite;
    });
  }

  const pied =
    r?.modifiable && enAttente > 0 ? (
      <>
        <View className="flex-row items-center gap-3">
          <View className="flex-1 gap-0.5">
            <Typo
              style="libelle"
              couleur="primaire"
              accessibilityLiveRegion="polite"
            >
              {enAttente === 1
                ? tx("t1NoteNonEnregistree")
                : tx("notesNonEnregistrees", { enAttente })}
            </Typo>
            <Typo style="petit">{tx("toutesOuAucune500")}</Typo>
          </View>
          <Bouton
            libelle={tx("enregistrer")}
            chargement={saisie.isPending}
            disabled={bloquee || enAttente > 500}
            onPress={() => saisie.mutate()}
          />
        </View>
        {saisie.isError ? (
          <Typo style="petit" couleur="erreur">
            {messageErreur(saisie.error)}
          </Typo>
        ) : null}
      </>
    ) : undefined;

  return (
    <Ecran
      entete={{
        titre: tx("resultatsRattrapage"),
        sousTitre: d
          ? `${libelleDeliberation(d)} · ${STATUTS_DELIBERATION[d.statut].libelle.toLowerCase()}`
          : undefined,
      }}
      pied={pied}
    >
      {rattrapage.isPending ? <Chargement /> : null}
      {rattrapage.isError ? (
        <MessageErreur
          message={messageErreur(rattrapage.error)}
          reessayer={() => rattrapage.refetch()}
        />
      ) : null}

      {r && c ? (
        <>
          {!r.calculDisponible ? (
            <Alerte ton="neutre">
              {tx("lancezPreDeliberationNotes")}
            </Alerte>
          ) : null}
          {!r.modifiable ? (
            <Alerte ton="neutre">
              {tx("seanceOuverteRattrapageSe")}
            </Alerte>
          ) : null}
          {vue !== "signalees" ? (
            <View className="gap-2">
              <View className="flex-row gap-2">
                <Compteur libelle={tx("attendues")} nombre={c.attendues} />
                <Compteur libelle={tx("saisies")} nombre={c.saisies} />
                <Compteur libelle={tx("absence")} nombre={c.absences} />
              </View>
              <View className="flex-row gap-2">
                <Compteur libelle={tx("saisir")} nombre={c.aSaisir} alerte />
                <Compteur libelle={tx("signalees")} nombre={c.signalees} alerte />
                <View className="flex-1" />
              </View>
            </View>
          ) : null}
          <Segmente
            segments={[
              { valeur: "tous", libelle: "Tous", nombre: c.attendues },
              { valeur: "a-saisir", libelle: tx("saisir"), nombre: c.aSaisir },
              {
                valeur: "signalees",
                libelle: tx("signalees"),
                nombre: c.signalees,
              },
            ]}
            valeur={vue}
            onChange={setVue}
          />
          {vue === "signalees" && lignes.length > 0 ? (
            <Alerte ton="info">
              {tx("noteRattrapageEcDeja")}
            </Alerte>
          ) : null}
          {signalement.isError ? (
            <MessageErreur message={messageErreur(signalement.error)} />
          ) : null}
          {lignes.length === 0 ? (
            <EtatVide
              titre={
                vue === "signalees"
                  ? tx("aucuneNoteSignalee")
                  : vue === "a-saisir"
                    ? tx("rienSaisir")
                    : tx("aucuneNoteAttendue")
              }
            />
          ) : null}
          {lignes.map((l) =>
            estSignalee(l) ? (
              <CarteSignalee
                key={l.inscriptionPedagogiqueId}
                ligne={l}
                modifiable={r.modifiable}
                occupe={signalement.isPending}
                confirmer={() =>
                  signalement.mutate({ ligne: l, action: "confirmer" })
                }
                exclure={() => setAExclure(l)}
              />
            ) : (
              <LigneSaisie
                key={l.inscriptionPedagogiqueId}
                ligne={l}
                brouillon={brouillons[l.inscriptionPedagogiqueId]}
                modifiable={r.modifiable}
                onChange={(t) => changer(l, t)}
              />
            ),
          )}
          {vue === "signalees" && lignes.length > 0 ? (
            <Typo style="petit">
              {tx("exclureDesactiveNoteSans")}
            </Typo>
          ) : null}
        </>
      ) : null}

      <Feuille
        visible={aExclure !== null}
        titre={aExclure ? tx("exclureNoteQ2", { nomDe: nomDe(aExclure) }) : ""}
        onFermer={() => setAExclure(null)}
      >
        <Typo style="corps">
          {tx("noteRattrapageDesactivee")}
        </Typo>
        <Bouton
          libelle={tx("exclureNote")}
          variante="danger"
          chargement={signalement.isPending}
          onPress={() =>
            aExclure &&
            signalement.mutate({ ligne: aExclure, action: "exclure" })
          }
        />
        <Bouton
          libelle={tx("annuler")}
          variante="secondaire"
          onPress={() => setAExclure(null)}
        />
      </Feuille>
    </Ecran>
  );
}
