import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Switch, View } from "react-native";
import { useTranslations } from "use-intl";

import {
  Alerte,
  Bouton,
  Carte,
  Champ,
  Chargement,
  Ecran,
  Feuille,
  MessageErreur,
  Pastille,
  Typo,
} from "@/composants/ui";
import { messageErreur } from "@/lib/api/probleme";
import { aujourdhuiIso, dateNumerique, heure } from "@/lib/format";
import { STATUTS_COMPTE } from "@/modules/comptes/libelles";
import type { StatutCompte } from "@/modules/comptes/types";
import {
  lireFicheEcole,
  modifierEcole,
  reactiverEcole,
  suspendreEcole,
} from "@/modules/plateforme/api";
import {
  STATUTS_ECOLE,
  texteDeliberations,
  volume,
} from "@/modules/plateforme/libelles";
import type {
  EcoleCliente,
  ModificationEcole,
} from "@/modules/plateforme/types";
import { useSession } from "@/modules/securite/session";
import { useCouleurs } from "@/theme/use-couleurs";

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
        <View className="flex-shrink">
          <Typo style="libelle" couleur="primaire" className="text-right">
            {children}
          </Typo>
        </View>
      ) : (
        children
      )}
    </View>
  );
}

/** « 23/12/2026 · 11:40 », dans le fuseau du téléphone. */
const instant = (iso: string) =>
  `${dateNumerique(aujourdhuiIso(new Date(iso)))} · ${heure(iso)}`;

/** Feuille « Modifier l'école » : nom, fuseau horaire, double authentification (PATCH /ecoles/{id}). */
function FeuilleModification({
  ecole,
  visible,
  onFermer,
  onEnregistree,
}: {
  ecole: EcoleCliente;
  visible: boolean;
  onFermer: () => void;
  onEnregistree: (e: EcoleCliente) => void;
}) {
  const t = useTranslations("espaces");
  const { appeler } = useSession();
  const couleurs = useCouleurs();
  const [nom, setNom] = useState(ecole.nom);
  const [fuseau, setFuseau] = useState(ecole.fuseauHoraire);
  const [deuxFacteurs, setDeuxFacteurs] = useState(
    ecole.doubleAuthentification,
  );
  const modification: ModificationEcole = {
    ...(nom.trim() !== ecole.nom ? { nom: nom.trim() } : {}),
    ...(fuseau.trim() !== ecole.fuseauHoraire
      ? { fuseauHoraire: fuseau.trim() }
      : {}),
    ...(deuxFacteurs !== ecole.doubleAuthentification
      ? { doubleAuthentification: deuxFacteurs }
      : {}),
  };
  const enregistrement = useMutation({
    mutationFn: () => modifierEcole(appeler, ecole.id, modification),
    onSuccess: onEnregistree,
  });
  const invalide = !nom.trim() || !fuseau.trim();
  return (
    <Feuille visible={visible} titre={t("modifierEcole")} onFermer={onFermer}>
      <Champ
        libelle={t("nom")}
        obligatoire
        value={nom}
        onChangeText={setNom}
        maxLength={150}
      />
      <Champ
        libelle={t("fuseauHoraire")}
        obligatoire
        value={fuseau}
        onChangeText={setFuseau}
        autoCapitalize="none"
        maxLength={64}
      />
      <View className="flex-row items-center gap-3">
        <View className="flex-1">
          <Typo style="libelle" couleur="primaire">
            {t("doubleAuthentificationExigee")}
          </Typo>
        </View>
        <Switch
          accessibilityLabel={t("doubleAuthentificationExigee")}
          value={deuxFacteurs}
          onValueChange={setDeuxFacteurs}
          trackColor={{ true: couleurs["brand-blue"], false: couleurs.border }}
          thumbColor={couleurs["bg-surface"]}
        />
      </View>
      <Typo style="petit">{t("codeSigleSeModifient")}</Typo>
      {enregistrement.isError ? (
        <MessageErreur message={messageErreur(enregistrement.error)} />
      ) : null}
      <Bouton
        libelle={t("enregistrer")}
        disabled={invalide || Object.keys(modification).length === 0}
        chargement={enregistrement.isPending}
        onPress={() => enregistrement.mutate()}
      />
      <Bouton libelle={t("annuler")} variante="secondaire" onPress={onFermer} />
    </Feuille>
  );
}

/**
 * Fiche d'une école (maquettes « Fiche d'une école » et « École · suspension », ECOLE_GERER) :
 * statut et réglages, administrateur initial, utilisation (volumes seulement, BNF13) ; modifier,
 * suspendre (motif) ou réactiver. Chaque action est journalisée par l'API.
 */
export default function FicheEcoleEcran() {
  const t = useTranslations("espaces");
  const { id } = useLocalSearchParams<{ id: string }>();
  const ecoleId = Number(id);
  const { appeler } = useSession();
  const client = useQueryClient();
  const [feuille, setFeuille] = useState<"modifier" | "suspendre" | null>(null);
  const [motif, setMotif] = useState("");

  const cle = ["plateforme", "ecole", ecoleId];
  const fiche = useQuery({
    queryKey: cle,
    queryFn: () => lireFicheEcole(appeler, ecoleId),
  });
  const appliquer = () => {
    client.invalidateQueries({ queryKey: ["plateforme"] });
    setFeuille(null);
    setMotif("");
  };
  const suspension = useMutation({
    mutationFn: () => suspendreEcole(appeler, ecoleId, motif.trim()),
    onSuccess: appliquer,
  });
  const reactivation = useMutation({
    mutationFn: () => reactiverEcole(appeler, ecoleId),
    onSuccess: appliquer,
  });

  const f = fiche.data;
  const e = f?.ecole;
  const admin = f?.administrateur;
  const u = f?.utilisation;
  const statutAdmin = admin
    ? STATUTS_COMPTE[admin.statut as StatutCompte]
    : undefined;

  return (
    <Ecran
      entete={{
        titre: e?.nom ?? t("ecole"),
        sousTitre: e
          ? t("adhesion", { code: e.code, dateNumerique: dateNumerique(e.dateAdhesion) })
          : undefined,
      }}
    >
      {fiche.isPending ? <Chargement /> : null}
      {fiche.isError ? (
        <MessageErreur
          message={messageErreur(fiche.error)}
          reessayer={() => fiche.refetch()}
        />
      ) : null}
      {e && u ? (
        <>
          {e.statut === "SUSPENDUE" ? (
            <Alerte ton="avertissement">
              {t("ecoleSuspendueSesComptes")}
            </Alerte>
          ) : null}
          <Carte>
            <Ligne libelle={t("statut")}>
              <Pastille
                libelle={STATUTS_ECOLE[e.statut].libelle}
                ton={STATUTS_ECOLE[e.statut].ton}
              />
            </Ligne>
            <Ligne libelle={t("fuseauHoraire")}>{e.fuseauHoraire}</Ligne>
            <Ligne libelle={t("doubleAuthentification")}>
              {e.doubleAuthentification ? t("exigee") : "Facultative"}
            </Ligne>
            <Ligne libelle={t("logo")}>{e.logo ? t("depose") : "Aucun"}</Ligne>
          </Carte>

          <Carte>
            <Typo style="intertitre" accessibilityRole="header">
              {t("administrateurInitial")}
            </Typo>
            {admin ? (
              <>
                <Typo style="corps">
                  {admin.prenom} {admin.nom} · {admin.email}
                </Typo>
                <Ligne libelle={t("compte")}>
                  {statutAdmin ? (
                    <Pastille
                      libelle={statutAdmin.libelle}
                      ton={statutAdmin.ton}
                    />
                  ) : (
                    admin.statut
                  )}
                </Ligne>
                <Ligne libelle={t("derniereConnexion")}>
                  {admin.derniereConnexion
                    ? instant(admin.derniereConnexion)
                    : "Jamais"}
                </Ligne>
              </>
            ) : (
              <Typo style="corps">{t("aucunCompteDansEcole")}</Typo>
            )}
          </Carte>

          <Carte>
            <Typo style="intertitre" accessibilityRole="header">
              {t("utilisation")}
            </Typo>
            <Ligne libelle={t("comptes")}>{`${u.comptes.total} (${u.comptes.actifs} actif${u.comptes.actifs > 1 ? "s" : ""})`}</Ligne>
            <Ligne libelle={t("connexions30Jours")}>
              {u.connexions30Jours.toLocaleString("fr-FR")}
            </Ligne>
            <Ligne libelle={t("deliberations")}>
              {texteDeliberations(u.deliberationsParStatut)}
            </Ligne>
            <Ligne libelle={t("documentsStockes")}>
              {volume(u.volumeDocumentsOctets)}
            </Ligne>
          </Carte>

          {reactivation.isError ? (
            <MessageErreur message={messageErreur(reactivation.error)} />
          ) : null}
          <Bouton
            libelle={t("modifierEcole")}
            variante="secondaire"
            onPress={() => setFeuille("modifier")}
          />
          {e.statut === "ACTIVE" ? (
            <Bouton
              libelle={t("suspendreEcole")}
              variante="danger"
              onPress={() => setFeuille("suspendre")}
            />
          ) : (
            <Bouton
              libelle={t("reactiverEcole")}
              chargement={reactivation.isPending}
              onPress={() => reactivation.mutate()}
            />
          )}

          {feuille === "modifier" ? (
            <FeuilleModification
              ecole={e}
              visible
              onFermer={() => setFeuille(null)}
              onEnregistree={appliquer}
            />
          ) : null}
          <Feuille
            visible={feuille === "suspendre"}
            titre={t("suspendre", { sigle: e.sigle })}
            onFermer={() => setFeuille(null)}
          >
            <Typo style="corps">
              {t("sesComptesActifsPourront", { actifs: u.comptes.actifs })}
            </Typo>
            <Champ
              libelle={t("motif")}
              obligatoire
              value={motif}
              onChangeText={setMotif}
              maxLength={500}
              multiline
            />
            {suspension.isError ? (
              <MessageErreur message={messageErreur(suspension.error)} />
            ) : null}
            <Bouton
              libelle={t("suspendreEcole")}
              variante="danger"
              disabled={!motif.trim()}
              chargement={suspension.isPending}
              onPress={() => suspension.mutate()}
            />
            <Bouton
              libelle={t("annuler")}
              variante="secondaire"
              onPress={() => setFeuille(null)}
            />
          </Feuille>
        </>
      ) : null}
    </Ecran>
  );
}
