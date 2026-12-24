import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { TextInput, View } from "react-native";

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
  const couleurs = useCouleurs();
  const [focus, setFocus] = useState(false);
  const lue = brouillon === undefined ? undefined : lireNote(brouillon);
  const invalide = lue === "invalide";
  const enAttente = brouillon !== undefined;
  const etat = invalide
    ? "Entre 0 et 20"
    : enAttente
      ? "Non enregistrée"
      : ligne.etat === "ABSENTE"
        ? "Absence"
        : ligne.etat === "SAISIE"
          ? "Enregistrée"
          : "À saisir";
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
            : "incomplète"}
        </Typo>
      </View>
      <View className="items-end gap-1">
        {saisissable ? (
          <TextInput
            accessibilityLabel={`Note de rattrapage de ${nomDe(ligne)}, ${ligne.codeEC}`}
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
  const confirmee = ligne.etat === "CONFIRMEE";
  return (
    <Carte>
      <View className="flex-row items-center justify-between gap-2">
        <Typo style="intertitre">{nomDe(ligne)}</Typo>
        <Pastille
          libelle={confirmee ? "Confirmée" : "Signalée"}
          ton={confirmee ? "bleu" : "orange"}
        />
      </View>
      <Typo style="petit">{ecDe(ligne)}</Typo>
      <View className="flex-row gap-6">
        <View className="gap-0.5">
          <Typo style="petit">Session normale</Typo>
          <Typo style="libelle-grand" couleur="primaire">
            {ligne.noteSessionNormale !== null
              ? `${note(ligne.noteSessionNormale)} (validé)`
              : "—"}
          </Typo>
        </View>
        <View className="gap-0.5">
          <Typo style="petit">Rattrapage</Typo>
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
                libelle="Confirmer"
                variante="secondaire"
                disabled={occupe}
                onPress={confirmer}
              />
            </View>
          ) : null}
          <View className="flex-1">
            <Bouton
              libelle="Exclure"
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
                ? "1 note non enregistrée"
                : `${enAttente} notes non enregistrées`}
            </Typo>
            <Typo style="petit">Toutes ou aucune : 500 au plus</Typo>
          </View>
          <Bouton
            libelle="Enregistrer"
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
        titre: "Résultats de rattrapage",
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
              Lancez la pré-délibération : les notes attendues en découlent.
            </Alerte>
          ) : null}
          {!r.modifiable ? (
            <Alerte ton="neutre">
              La séance est ouverte : le rattrapage se consulte seulement.
            </Alerte>
          ) : null}
          {vue !== "signalees" ? (
            <View className="gap-2">
              <View className="flex-row gap-2">
                <Compteur libelle="Attendues" nombre={c.attendues} />
                <Compteur libelle="Saisies" nombre={c.saisies} />
                <Compteur libelle="Absence" nombre={c.absences} />
              </View>
              <View className="flex-row gap-2">
                <Compteur libelle="À saisir" nombre={c.aSaisir} alerte />
                <Compteur libelle="Signalées" nombre={c.signalees} alerte />
                <View className="flex-1" />
              </View>
            </View>
          ) : null}
          <Segmente
            segments={[
              { valeur: "tous", libelle: "Tous", nombre: c.attendues },
              { valeur: "a-saisir", libelle: "À saisir", nombre: c.aSaisir },
              {
                valeur: "signalees",
                libelle: "Signalées",
                nombre: c.signalees,
              },
            ]}
            valeur={vue}
            onChange={setVue}
          />
          {vue === "signalees" && lignes.length > 0 ? (
            <Alerte ton="info">
              Note de rattrapage sur un EC déjà validé en session normale. Sans
              action, elle remplace la note de session normale.
            </Alerte>
          ) : null}
          {signalement.isError ? (
            <MessageErreur message={messageErreur(signalement.error)} />
          ) : null}
          {lignes.length === 0 ? (
            <EtatVide
              titre={
                vue === "signalees"
                  ? "Aucune note signalée"
                  : vue === "a-saisir"
                    ? "Rien à saisir"
                    : "Aucune note attendue"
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
              Exclure désactive la note sans la remplacer : le calcul reprend la
              session normale. Chaque choix est journalisé.
            </Typo>
          ) : null}
        </>
      ) : null}

      <Feuille
        visible={aExclure !== null}
        titre={aExclure ? `Exclure la note de ${nomDe(aExclure)} ?` : ""}
        onFermer={() => setAExclure(null)}
      >
        <Typo style="corps">
          La note de rattrapage est désactivée ; le calcul reprend la note de
          session normale.
        </Typo>
        <Bouton
          libelle="Exclure la note"
          variante="danger"
          chargement={signalement.isPending}
          onPress={() =>
            aExclure &&
            signalement.mutate({ ligne: aExclure, action: "exclure" })
          }
        />
        <Bouton
          libelle="Annuler"
          variante="secondaire"
          onPress={() => setAExclure(null)}
        />
      </Feuille>
    </Ecran>
  );
}
