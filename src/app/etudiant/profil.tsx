import { useState } from "react";
import { useTranslations } from "use-intl";

import { Bouton, Carte, Ecran, Typo } from "@/composants/ui";
import { useMoiEtudiant, useSessionEtudiant } from "@/modules/portail/session";

/** Profil de l'étudiant connecté et déconnexion. */
export default function ProfilEtudiant() {
  const t = useTranslations("etudiant.profil");
  const moi = useMoiEtudiant();
  const { deconnecter } = useSessionEtudiant();
  const [envoi, setEnvoi] = useState(false);
  return (
    <Ecran bordsHaut>
      <Typo style="titre" accessibilityRole="header">
        {moi.prenom} {moi.nom}
      </Typo>
      <Carte className="gap-1">
        <Typo style="petit">{t("matricule")}</Typo>
        <Typo style="intertitre">{moi.matricule}</Typo>
        <Typo style="petit">{t("ecole")}</Typo>
        <Typo style="intertitre">{moi.ecole.nom}</Typo>
      </Carte>
      <Typo style="petit">{t("oubli")}</Typo>
      <Bouton
        libelle={t("deconnexion")}
        variante="danger"
        chargement={envoi}
        onPress={async () => {
          setEnvoi(true);
          await deconnecter();
        }}
      />
    </Ecran>
  );
}
