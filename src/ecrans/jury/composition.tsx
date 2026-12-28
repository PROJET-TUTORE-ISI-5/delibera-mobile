import type { ReactNode } from "react";
import { View } from "react-native";
import { useTranslations } from "use-intl";

import { traducteurDe } from "@/i18n/traducteur";
import { Alerte, Carte, Pastille, Typo } from "@/composants/ui";
import { jourMois } from "@/lib/format";
import type { MembreJuryVue } from "@/modules/deliberation/types";

/** Nom affiché d'un membre ; l'API renvoie null pour un compte qu'elle ne sait plus nommer. */
export function nomMembre(m: MembreJuryVue): string {
  const t = traducteurDe("seance");
  return m.nomComplet ?? t("compte", { utilisateurId: m.utilisateurId });
}

/** Initiales de l'avatar : « Aline Abena » -> « AA ». */
export function initiales(nom: string): string {
  const mots = nom.split(/\s+/).filter((mot) => /\p{L}/u.test(mot));
  return mots
    .slice(0, 2)
    .map((mot) => mot[0].toUpperCase())
    .join("");
}

/**
 * Personne du jury (maquette « Jury d'une délibération ») : avatar à initiales, nom, date de
 * désignation, pastille (qualité ou compte inactif) et, en option, une action à droite.
 */
export function LignePersonne({
  membre,
  action,
  detail,
}: {
  membre: MembreJuryVue;
  action?: ReactNode;
  /** Remplace « Désignation le … » (personne ajoutée, pas encore enregistrée). */
  detail?: string;
}) {
  const t = useTranslations("seance");
  const nom = nomMembre(membre);
  return (
    <View className="flex-row items-center gap-3 border-t border-border py-2.5">
      <View
        className="h-9 w-9 items-center justify-center rounded-round bg-brand-blue-soft"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Typo style="legende" couleur="bleu">
          {initiales(nom) || "?"}
        </Typo>
      </View>
      <View className="flex-1 gap-0.5">
        <Typo style="libelle" couleur="primaire">
          {nom}
        </Typo>
        {/* « désigné(e) » : le genre n'est pas connu ; tournure neutre. */}
        <Typo style="petit">
          {detail ?? t("designation", { jourMois: jourMois(membre.dateDesignation) })}
        </Typo>
      </View>
      {!membre.compteActif ? (
        <Pastille libelle={t("compteInactif")} ton="rouge" />
      ) : membre.qualite === "PRESIDENT" ? (
        <Pastille libelle={t("president")} ton="bleu" />
      ) : null}
      {action}
    </View>
  );
}

/** Comptes inactifs du jury, à remplacer avant la séance. */
export function membresInactifs(jury: MembreJuryVue[]): MembreJuryVue[] {
  return jury.filter((m) => !m.compteActif);
}

/**
 * Composition du jury en lecture (onglet « Jury » de la délibération) : alerte des comptes
 * inactifs, président, membres. La modification se fait dans l'espace Jurys (JURY_CONSTITUER).
 */
export function CompositionJury({ jury }: { jury: MembreJuryVue[] }) {
  const t = useTranslations("seance");
  const president = jury.filter((m) => m.qualite === "PRESIDENT");
  const membres = jury.filter((m) => m.qualite === "MEMBRE");
  const inactifs = membresInactifs(jury);

  if (jury.length === 0) {
    return (
      <Alerte ton="neutre">
        {t("juryDeliberationEncoreConstitue")}
      </Alerte>
    );
  }

  return (
    <>
      {inactifs.length > 0 ? (
        <Alerte ton="avertissement">
          {inactifs.length === 1
            ? t("compteDesactiveRemplacerAvant", { nomMembre: nomMembre(inactifs[0]) })
            : t("membresOntCompteDesactive2", { length: inactifs.length })}
        </Alerte>
      ) : null}
      <Carte className="gap-0">
        <Typo style="intertitre" className="pb-1">
          {t("president")}
        </Typo>
        {president.map((m) => (
          <LignePersonne key={m.utilisateurId} membre={m} />
        ))}
      </Carte>
      <Carte className="gap-0">
        <Typo style="intertitre" className="pb-1">
          {t("membresNombre", { n: membres.length })}
        </Typo>
        {membres.map((m) => (
          <LignePersonne key={m.utilisateurId} membre={m} />
        ))}
      </Carte>
    </>
  );
}
