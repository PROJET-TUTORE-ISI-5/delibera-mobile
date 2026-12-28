import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { useTranslations } from "use-intl";

import { traducteurDe } from "@/i18n/traducteur";
import {
  Alerte,
  Bouton,
  Carte,
  Chargement,
  Ecran,
  Feuille,
  MessageErreur,
  Pastille,
  Typo,
} from "@/composants/ui";
import { messageErreur } from "@/lib/api/probleme";
import { dateHeure, dateNumerique, heure, jourMois } from "@/lib/format";
import { aUneDesPermissions } from "@/lib/permissions";
import {
  agirSurCompte,
  lireFiche,
  renvoyerLienActivation,
  type ActionCompte,
} from "@/modules/comptes/api";
import { STATUTS_COMPTE } from "@/modules/comptes/libelles";
import type { AffectationVue, FicheCompte } from "@/modules/comptes/types";
import {
  QUALITES_JURY,
  STATUTS_DELIBERATION,
} from "@/modules/deliberation/libelles";
import type { StatutDeliberation } from "@/modules/deliberation/types";
import { useMoi, useSession } from "@/modules/securite/session";

function Ligne({
  libelle,
  children,
}: {
  libelle: string;
  children: React.ReactNode;
}) {
  return (
    <View className="min-h-7 flex-row items-center justify-between gap-3">
      <Typo style="corps">{libelle}</Typo>
      {typeof children === "string" ? (
        <Typo style="libelle" couleur="primaire">
          {children}
        </Typo>
      ) : (
        children
      )}
    </View>
  );
}

/** « Niveau ING2 · Cycle ingénieur · depuis le 01/09/2025, sans fin ». */
function periode(a: AffectationVue): string {
  const t = traducteurDe("espaces");
  const ou =
    a.typePerimetre === "ECOLE"
      ? t("touteEcole")
      : t(a.typePerimetre === "CYCLE" ? "perimetreCycle" : "perimetreNiveau", {
          libelle: a.perimetreLibelle ?? t("supprime"),
        });
  const fin = a.dateFin ? t("jusqu", { dateNumerique: dateNumerique(a.dateFin) }) : t("sansFin");
  return t("periodeAffectation", { ou, date: dateNumerique(a.dateDebut), fin });
}

function alerteCompte(
  f: FicheCompte,
): { ton: "avertissement" | "neutre"; texte: string } | null {
  const t = traducteurDe("espaces");
  switch (f.statut) {
    case "VERROUILLE":
      return {
        ton: "avertissement",
        texte: t("verrouilleApres", {
          jusqua: f.verrouilleJusqua ? heure(f.verrouilleJusqua) : "aucun",
          n: f.nbEchecs,
        }),
      };
    case "EN_ATTENTE_ACTIVATION":
      return {
        ton: "neutre",
        texte:
          t("compteAttendSonActivation"),
      };
    case "DESACTIVE":
      return {
        ton: "neutre",
        texte:
          t("compteDesactiveConnexionImpossible"),
      };
    case "INVITATION_ENVOYEE":
      return {
        ton: "neutre",
        texte:
          t("compteAutreEcoleInvite"),
      };
    default:
      return null;
  }
}

type Confirmation = {
  action: ActionCompte;
  titre: string;
  texte: string;
  bouton: string;
  danger?: boolean;
};

/**
 * Fiche d'un compte (maquettes « Fiche d'un compte » et « Fiche · désactivation ») : état,
 * rôles, jurys ; déverrouiller, réinitialiser la double authentification, renvoyer le lien
 * d'activation, désactiver ou réactiver. Chaque action est journalisée par l'API.
 */
export default function FicheCompteEcran() {
  const t = useTranslations("espaces");
  const { id } = useLocalSearchParams<{ id: string }>();
  const compteId = Number(id);
  const { appeler } = useSession();
  const moi = useMoi();
  const client = useQueryClient();
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);

  const cle = ["compte", compteId];
  const fiche = useQuery({
    queryKey: cle,
    queryFn: () => lireFiche(appeler, compteId),
  });
  const action = useMutation({
    mutationFn: (a: ActionCompte) => agirSurCompte(appeler, compteId, a),
    onSuccess: (f) => {
      client.setQueryData(cle, f);
      client.invalidateQueries({ queryKey: ["comptes"] });
    },
    onError: () => fiche.refetch(),
    onSettled: () => setConfirmation(null),
  });
  const lien = useMutation({
    mutationFn: () => renvoyerLienActivation(appeler, compteId),
  });

  const f = fiche.data;
  const nom = f ? `${f.prenom} ${f.nom}` : "Compte";
  const alerte = f ? alerteCompte(f) : null;
  const roles = f?.affectations.filter((a) => a.valide) ?? [];
  const sessions = f?.sessionsOuvertes ?? 0;
  const lesSessions =
    sessions === 0
      ? t("sesSessionsFermees")
      : t("sessionsFermees", { n: sessions });

  return (
    <Ecran entete={{ titre: nom, sousTitre: f?.email }}>
      {fiche.isPending ? <Chargement /> : null}
      {fiche.isError ? (
        <MessageErreur
          message={messageErreur(fiche.error)}
          reessayer={() => fiche.refetch()}
        />
      ) : null}
      {f ? (
        <>
          {alerte ? <Alerte ton={alerte.ton}>{alerte.texte}</Alerte> : null}
          <Carte>
            <Ligne libelle={t("statut")}>
              <Pastille
                libelle={STATUTS_COMPTE[f.statut].libelle}
                ton={STATUTS_COMPTE[f.statut].ton}
              />
            </Ligne>
            <Ligne libelle={t("derniereConnexion")}>
              {f.derniereConnexion ? dateHeure(f.derniereConnexion) : "Jamais"}
            </Ligne>
            <Ligne libelle={t("sessionsOuvertes")}>
              {String(f.sessionsOuvertes)}
            </Ligne>
            <Ligne libelle={t("doubleAuthentification")}>
              {f.totpEnregistreLe
                ? t("application", { jourMois: jourMois(f.totpEnregistreLe) })
                : t("codeEMail")}
            </Ligne>
          </Carte>

          <Carte>
            <Typo style="intertitre" accessibilityRole="header">
              {t("roles")}
            </Typo>
            {roles.length === 0 ? (
              <Typo style="corps">{t("aucunRoleCours")}</Typo>
            ) : null}
            {roles.map((a) => (
              <View key={a.id} className="gap-0.5">
                <Typo style="libelle" couleur="primaire">
                  {a.roleLibelle}
                </Typo>
                <Typo style="petit">{periode(a)}</Typo>
              </View>
            ))}
          </Carte>

          {f.jurys.length > 0 ? (
            <Carte>
              <Typo style="intertitre" accessibilityRole="header">
                {t("jurys")}
              </Typo>
              {f.jurys.map((j) => {
                const statut =
                  STATUTS_DELIBERATION[j.statut as StatutDeliberation];
                return (
                  <View
                    key={`${j.deliberationId}-${j.qualite}`}
                    className="flex-row items-center justify-between gap-2"
                  >
                    <Typo style="petit">
                      {j.niveau} · {j.annee}
                      {statut ? ` · ${statut.libelle.toLowerCase()}` : ""}
                    </Typo>
                    <Pastille
                      libelle={QUALITES_JURY[j.qualite].libelle}
                      ton={j.qualite === "PRESIDENT" ? "bleu" : "neutre"}
                    />
                  </View>
                );
              })}
            </Carte>
          ) : null}

          {action.isError ? (
            <MessageErreur message={messageErreur(action.error)} />
          ) : null}
          {lien.isSuccess ? (
            <Alerte ton="info">
              {t("lienActivationRenvoye", { email: f.email })}
            </Alerte>
          ) : null}
          {lien.isError ? (
            <MessageErreur message={messageErreur(lien.error)} />
          ) : null}

          {f.statut === "VERROUILLE" ? (
            <Bouton
              libelle={t("deverrouillerCompte")}
              chargement={action.isPending}
              onPress={() => action.mutate("deverrouillage")}
            />
          ) : null}
          {f.statut === "EN_ATTENTE_ACTIVATION" ||
          f.statut === "INVITATION_ENVOYEE" ? (
            <Bouton
              libelle={
                f.statut === "INVITATION_ENVOYEE"
                  ? t("renvoyerInvitation")
                  : t("renvoyerLienActivation")
              }
              chargement={lien.isPending}
              onPress={() => lien.mutate()}
            />
          ) : null}
          {f.totpEnregistreLe && f.statut !== "DESACTIVE" ? (
            <Bouton
              libelle={t("reinitialiserDoubleAuthentification")}
              variante="secondaire"
              onPress={() =>
                setConfirmation({
                  action: "reinitialisation-double-authentification",
                  titre: t("reinitialiserDoubleAuthentificationQ2"),
                  texte: t("saProchaineConnexionEnregistrera", { lesSessions, nom }),
                  bouton: t("reinitialiser"),
                })
              }
            />
          ) : null}
          {aUneDesPermissions(moi, ["AUDIT_CONSULTER"]) ? (
            <Bouton
              libelle={t("voirJournalCompte")}
              variante="lien"
              onPress={() =>
                router.push(
                  `/journal?utilisateur=${f.id}&nom=${encodeURIComponent(nom)}`,
                )
              }
            />
          ) : null}
          {f.statut === "DESACTIVE" ? (
            <Bouton
              libelle={t("reactiverCompte")}
              variante="secondaire"
              chargement={action.isPending}
              onPress={() => action.mutate("reactivation")}
            />
          ) : f.id !== moi.id && f.statut !== "INVITATION_ENVOYEE" ? (
            <Bouton
              libelle={t("desactiverCompte")}
              variante="danger"
              onPress={() =>
                setConfirmation({
                  action: "desactivation",
                  titre: t("desactiverCompteQ2", { nom }),
                  texte: t("connexionDevientImpossibleRoles", { lesSessions }),
                  bouton: t("desactiverCompte2"),
                  danger: true,
                })
              }
            />
          ) : null}
        </>
      ) : null}

      <Feuille
        visible={confirmation !== null}
        titre={confirmation?.titre ?? ""}
        onFermer={() => setConfirmation(null)}
      >
        <Typo style="corps">{confirmation?.texte}</Typo>
        <Bouton
          libelle={confirmation?.bouton ?? ""}
          variante={confirmation?.danger ? "danger" : "primaire"}
          chargement={action.isPending}
          onPress={() => confirmation && action.mutate(confirmation.action)}
        />
        <Bouton
          libelle={t("annuler")}
          variante="secondaire"
          onPress={() => setConfirmation(null)}
        />
      </Feuille>
    </Ecran>
  );
}
