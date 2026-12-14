import { useQuery } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { View } from "react-native";

import { Alerte, Bouton, Carte, Ecran, Pastille, Typo, type Ton } from "@/composants/ui";
import { aujourdhuiIso, dateCourte } from "@/lib/format";
import { espacesVisibles } from "@/lib/permissions";
import { lireDeliberations } from "@/modules/deliberation/api";
import { QUALITES_JURY, STATUTS_DELIBERATION } from "@/modules/deliberation/libelles";
import { useMoi, useSession } from "@/modules/securite/session";

/** Ligne d'une carte de la maquette : trait au-dessus, libellé, détail et pastille à droite. */
function LigneCarte({ libelle, detail, pastille }: { libelle: string; detail: string; pastille: ReactNode }) {
  return (
    <View className="flex-row items-center justify-between gap-2 border-t border-border py-2">
      <View className="flex-1 gap-0.5">
        <Typo style="libelle" couleur="primaire">
          {libelle}
        </Typo>
        <Typo style="petit">{detail}</Typo>
      </View>
      {pastille}
    </View>
  );
}

/** Initiales sur un disque de 56 px (maquette « Mon compte »). */
function Avatar({ prenom, nom }: { prenom: string; nom: string }) {
  const initiales = `${prenom.charAt(0)}${nom.charAt(0)}`.toUpperCase();
  return (
    <View
      className="h-14 w-14 items-center justify-center rounded-round bg-brand-blue-soft"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Typo style="titre" couleur="bleu">
        {initiales}
      </Typo>
    </View>
  );
}

/** Mon compte (maquette « Mon compte ») : identité, rôles, jurys, déconnexion. */
export default function Compte() {
  const moi = useMoi();
  const { appeler, deconnecter } = useSession();
  const [envoi, setEnvoi] = useState(false);
  const jour = aujourdhuiIso();

  // Libellé et statut de chaque délibération où l'utilisateur siège.
  const deliberations = useQuery({
    queryKey: ["deliberations", "TOUTES", ""],
    queryFn: () => lireDeliberations(appeler, moi),
    enabled: moi.jurys.length > 0 && espacesVisibles(moi).deliberations,
  });

  return (
    <Ecran bordsHaut>
      <View className="flex-row items-center gap-3.5">
        <Avatar prenom={moi.prenom} nom={moi.nom} />
        <View className="flex-1 gap-0.5">
          <Typo style="titre" accessibilityRole="header">
            {moi.prenom} {moi.nom}
          </Typo>
          <Typo style="petit">{moi.email}</Typo>
        </View>
      </View>

      <Carte className="gap-1">
        <Typo style="intertitre">Rôles</Typo>
        {moi.roles.length === 0 ? <Typo style="corps">Aucun rôle.</Typo> : null}
        {moi.roles.map((r) => {
          const actif = !r.dateFin || r.dateFin >= jour;
          const ton: Ton = actif ? "vert" : "neutre";
          return (
            <LigneCarte
              key={`${r.code}-${r.perimetre.id ?? "ecole"}`}
              libelle={r.libelle}
              detail={`${r.perimetre.libelle ?? "Périmètre supprimé"} · depuis le ${dateCourte(r.dateDebut)}`}
              pastille={<Pastille libelle={actif ? "Actif" : "Terminé"} ton={ton} />}
            />
          );
        })}
      </Carte>

      {moi.jurys.length > 0 ? (
        <Carte className="gap-1">
          <Typo style="intertitre">Jurys</Typo>
          {moi.jurys.map((j) => {
            const d = deliberations.data?.find((x) => x.id === j.deliberationId);
            const qualite = QUALITES_JURY[j.qualite];
            return (
              <LigneCarte
                key={j.deliberationId}
                libelle={d?.libelle ?? `Délibération n° ${j.deliberationId}`}
                detail={d ? STATUTS_DELIBERATION[d.statut].libelle : "—"}
                pastille={<Pastille libelle={qualite.libelle} ton={qualite.ton} />}
              />
            );
          })}
        </Carte>
      ) : null}

      <Alerte ton="neutre">
        Mot de passe, application d’authentification et sessions ouvertes se gèrent sur le site web.
      </Alerte>
      <Bouton
        libelle="Se déconnecter"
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
