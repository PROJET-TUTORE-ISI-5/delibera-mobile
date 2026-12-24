import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";

import { Icone } from "@/composants/icone";
import {
  Alerte,
  Bouton,
  Champ,
  Chargement,
  Feuille,
  OptionRadio,
  Puce,
  Typo,
} from "@/composants/ui";
import { dateNumerique } from "@/lib/format";
import { lireActions } from "@/modules/audit/api";
import { FILTRES_CATEGORIE, lireDateSaisie } from "@/modules/audit/libelles";
import type { CategorieAction } from "@/modules/audit/types";
import type { DeliberationVue } from "@/modules/deliberation/types";
import { libelleDeliberation } from "@/modules/deliberation/reperes";
import { useSession } from "@/modules/securite/session";

/** Critères réglés dans la feuille « Filtres » (la recherche et l'auteur restent hors de la feuille). */
export type CriteresJournal = {
  du?: string;
  au?: string;
  categorie?: CategorieAction;
  action?: string;
  deliberationId?: number;
};

/** Champ qui déplie une liste de choix (Action, Délibération). */
function Selecteur({
  libelle,
  valeur,
  ouvert,
  basculer,
}: {
  libelle: string;
  valeur: string;
  ouvert: boolean;
  basculer: () => void;
}) {
  return (
    <View className="gap-1.5">
      <Typo style="libelle">{libelle}</Typo>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${libelle} : ${valeur}`}
        accessibilityState={{ expanded: ouvert }}
        onPress={basculer}
        className="h-12 flex-row items-center rounded-input border border-input bg-bg-surface px-3 active:bg-bg-inset"
      >
        <View className="flex-1">
          <Typo style="corps-grand" couleur="primaire" numberOfLines={1}>
            {valeur}
          </Typo>
        </View>
        <Icone nom="chevron" taille={18} couleur="fg-tertiary" />
      </Pressable>
    </View>
  );
}

/**
 * Feuille « Filtres » du journal (maquette « Journal · filtres ») : période, catégorie, action,
 * délibération. Les choix ne s'appliquent qu'avec « Appliquer ».
 */
export function FeuilleFiltres({
  visible,
  criteres,
  deliberations,
  onFermer,
  onAppliquer,
}: {
  visible: boolean;
  criteres: CriteresJournal;
  /** Délibérations lisibles par l'utilisateur ; vide : pas de filtre par délibération. */
  deliberations: DeliberationVue[];
  onFermer: () => void;
  onAppliquer: (c: CriteresJournal) => void;
}) {
  const { appeler } = useSession();
  const [du, setDu] = useState(criteres.du ? dateNumerique(criteres.du) : "");
  const [au, setAu] = useState(criteres.au ? dateNumerique(criteres.au) : "");
  const [categorie, setCategorie] = useState(criteres.categorie);
  const [action, setAction] = useState(criteres.action);
  const [deliberationId, setDeliberationId] = useState(criteres.deliberationId);
  const [liste, setListe] = useState<"action" | "deliberation" | null>(null);
  const actions = useQuery({
    queryKey: ["journal", "actions"],
    queryFn: () => lireActions(appeler),
    enabled: visible,
  });

  const duIso = du.trim() ? lireDateSaisie(du) : undefined;
  const auIso = au.trim() ? lireDateSaisie(au) : undefined;
  const erreurDu = duIso === null ? "Date attendue : jj/mm/aaaa." : undefined;
  const erreurAu =
    auIso === null
      ? "Date attendue : jj/mm/aaaa."
      : duIso && auIso && duIso > auIso
        ? "« Au » précède « Du »."
        : undefined;
  const proposees = (actions.data ?? []).filter(
    (a) => !categorie || a.categorie === categorie,
  );
  const actionChoisie = actions.data?.find((a) => a.code === action);
  const deliberation = deliberations.find((d) => d.id === deliberationId);

  function choisirCategorie(c: CategorieAction | undefined) {
    setCategorie(c);
    // Une action d'une autre catégorie ne donnerait aucune entrée.
    if (c && actionChoisie && actionChoisie.categorie !== c)
      setAction(undefined);
  }

  function effacer() {
    setDu("");
    setAu("");
    setCategorie(undefined);
    setAction(undefined);
    setDeliberationId(undefined);
    setListe(null);
  }

  return (
    <Feuille visible={visible} titre="Filtres" onFermer={onFermer}>
      <ScrollView
        style={{ maxHeight: 520 }}
        contentContainerClassName="gap-3"
        keyboardShouldPersistTaps="handled"
      >
        <View className="flex-row gap-2">
          <View className="flex-1">
            <Champ
              libelle="Du"
              value={du}
              onChangeText={setDu}
              placeholder="jj/mm/aaaa"
              keyboardType="numbers-and-punctuation"
              erreur={erreurDu}
              maxLength={10}
            />
          </View>
          <View className="flex-1">
            <Champ
              libelle="Au"
              value={au}
              onChangeText={setAu}
              placeholder="jj/mm/aaaa"
              keyboardType="numbers-and-punctuation"
              erreur={erreurAu}
              maxLength={10}
            />
          </View>
        </View>
        <Typo style="libelle">Catégorie</Typo>
        <View className="flex-row flex-wrap gap-2">
          {FILTRES_CATEGORIE.map((f) => (
            <Puce
              key={f.libelle}
              libelle={f.libelle}
              selectionnee={(categorie ?? null) === f.categorie}
              onPress={() => choisirCategorie(f.categorie ?? undefined)}
            />
          ))}
        </View>
        <Selecteur
          libelle="Action"
          valeur={actionChoisie?.libelle ?? "Toutes les actions"}
          ouvert={liste === "action"}
          basculer={() => setListe(liste === "action" ? null : "action")}
        />
        {liste === "action" ? (
          <View className="gap-2">
            {actions.isPending ? <Chargement /> : null}
            <OptionRadio
              libelle="Toutes les actions"
              choisie={!action}
              onPress={() => {
                setAction(undefined);
                setListe(null);
              }}
            />
            {proposees.map((a) => (
              <OptionRadio
                key={a.code}
                libelle={a.libelle}
                choisie={action === a.code}
                onPress={() => {
                  setAction(a.code);
                  setListe(null);
                }}
              />
            ))}
          </View>
        ) : null}
        {deliberations.length > 0 ? (
          <Selecteur
            libelle="Délibération"
            valeur={deliberation ? libelleDeliberation(deliberation) : "Toutes"}
            ouvert={liste === "deliberation"}
            basculer={() =>
              setListe(liste === "deliberation" ? null : "deliberation")
            }
          />
        ) : null}
        {liste === "deliberation" ? (
          <View className="gap-2">
            <OptionRadio
              libelle="Toutes"
              choisie={!deliberationId}
              onPress={() => {
                setDeliberationId(undefined);
                setListe(null);
              }}
            />
            {deliberations.map((d) => (
              <OptionRadio
                key={d.id}
                libelle={libelleDeliberation(d)}
                choisie={deliberationId === d.id}
                onPress={() => {
                  setDeliberationId(d.id);
                  setListe(null);
                }}
              />
            ))}
          </View>
        ) : null}
        <Typo style="petit">
          Pour filtrer par auteur, touchez son nom dans une entrée.
        </Typo>
      </ScrollView>
      <View className="flex-row gap-2">
        <View className="flex-1">
          <Bouton libelle="Effacer" variante="secondaire" onPress={effacer} />
        </View>
        <View className="flex-1">
          <Bouton
            libelle="Appliquer"
            disabled={Boolean(erreurDu || erreurAu)}
            onPress={() =>
              onAppliquer({
                du: duIso ?? undefined,
                au: auIso ?? undefined,
                categorie,
                action,
                deliberationId,
              })
            }
          />
        </View>
      </View>
    </Feuille>
  );
}

/** Feuille « Exporter N entrées ? » (maquette « Journal · export »). */
export function FeuilleExport({
  visible,
  nombre,
  description,
  nomFichier,
  enCours,
  erreur,
  onFermer,
  onExporter,
}: {
  visible: boolean;
  nombre: number;
  description: string;
  nomFichier: string;
  enCours: boolean;
  erreur?: string;
  onFermer: () => void;
  onExporter: () => void;
}) {
  return (
    <Feuille
      visible={visible}
      titre={`Exporter ${nombre} entrée${nombre > 1 ? "s" : ""} ?`}
      onFermer={onFermer}
    >
      <Typo style="corps">
        Classeur XLSX du résultat filtré : {description}.
      </Typo>
      <View className="flex-row items-center gap-2.5 rounded-row bg-bg-inset px-3 py-2.5">
        <Icone nom="download" taille={18} couleur="fg-secondary" />
        <View className="flex-1">
          <Typo style="petit" couleur="primaire">
            {nomFichier}
          </Typo>
        </View>
      </View>
      <Alerte ton="neutre">
        L’export est lui-même inscrit au journal (« Journal exporté »).
      </Alerte>
      {erreur ? <Alerte ton="avertissement">{erreur}</Alerte> : null}
      <Bouton
        libelle="Exporter"
        chargement={enCours}
        disabled={nombre === 0}
        onPress={onExporter}
      />
      <Bouton libelle="Annuler" variante="secondaire" onPress={onFermer} />
    </Feuille>
  );
}
