import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { Pressable, View } from "react-native";

import { Icone, type NomIcone } from "@/composants/icone";
import { Typo } from "@/composants/ui";
import { aUneDesPermissions } from "@/lib/permissions";
import { compterComptes, lireComptes } from "@/modules/comptes/api";
import { ORDRE_STATUTS, STATUTS_COMPTE } from "@/modules/comptes/libelles";
import { etatJury } from "@/modules/deliberation/jurys";
import { libelleDeliberation } from "@/modules/deliberation/reperes";
import type { DeliberationVue } from "@/modules/deliberation/types";
import { useMoi, useSession } from "@/modules/securite/session";

/** Tâche du bloc « À faire » de l'accueil. */
export type Tache = {
  cle: string;
  titre: string;
  detail: string;
  action: string;
  alerte: boolean;
  icone: NomIcone;
  ouvrir: () => void;
};

const COMPTEURS: Record<(typeof ORDRE_STATUTS)[number], string> = {
  ACTIF: "Actifs",
  EN_ATTENTE_ACTIVATION: "En attente",
  VERROUILLE: "Verrouillés",
  DESACTIVE: "Désactivés",
};

/** Nombres de comptes par état (maquette « Accueil · administrateur d'école ») ; ouvre la liste filtrée. */
export function CompteursComptes() {
  const { appeler } = useSession();
  const nombres = useQuery({
    queryKey: ["comptes", "nombres"],
    queryFn: () => compterComptes(appeler),
  });
  if (!nombres.data) return null;
  return (
    <View className="flex-row gap-2">
      {ORDRE_STATUTS.map((s) => {
        const n = nombres.data[s];
        const libelle = n === 1 ? STATUTS_COMPTE[s].libelle : COMPTEURS[s];
        return (
          <Pressable
            key={s}
            accessibilityRole="button"
            accessibilityLabel={`${libelle} : ${n}`}
            onPress={() => router.push(`/comptes?statut=${s}`)}
            className="flex-1 gap-0.5 rounded-card border border-border bg-bg-surface p-2.5 active:bg-bg-inset"
          >
            <Typo
              style="chiffre"
              couleur={s === "VERROUILLE" && n > 0 ? "rouge" : "primaire"}
            >
              {n}
            </Typo>
            <Typo style="petit" numberOfLines={1}>
              {libelle}
            </Typo>
          </Pressable>
        );
      })}
    </View>
  );
}

/**
 * Tâches de l'administrateur d'école : comptes verrouillés (UTILISATEUR_GERER), jurys à
 * constituer et comptes inactifs dans un jury (JURY_CONSTITUER).
 */
export function useTachesAdmin(deliberations: DeliberationVue[]): Tache[] {
  const { appeler } = useSession();
  const moi = useMoi();
  const comptes = aUneDesPermissions(moi, ["UTILISATEUR_GERER"]);
  const jurys = aUneDesPermissions(moi, ["JURY_CONSTITUER"]);
  const verrouilles = useQuery({
    queryKey: ["comptes", "liste", "", "VERROUILLE", "accueil"],
    queryFn: () => lireComptes(appeler, { statut: "VERROUILLE", taille: 3 }),
    enabled: comptes,
  });
  const aConstituer = jurys
    ? deliberations.filter((d) => etatJury(d) === "a-constituer")
    : [];
  const aCorriger = jurys
    ? deliberations.filter((d) => etatJury(d) === "a-corriger")
    : [];
  const niveaux = (liste: DeliberationVue[]) => {
    const noms = liste.map((d) => d.niveauCode);
    const annees = [...new Set(liste.map((d) => d.anneeCode))].join(", ");
    return `${noms.length > 1 ? `${noms.slice(0, -1).join(", ")} et ${noms[noms.length - 1]}` : noms[0]} · ${annees}`;
  };

  return [
    ...(verrouilles.data?.content ?? []).map((c) => ({
      cle: `verrou-${c.id}`,
      titre: "Compte verrouillé",
      detail: `${c.prenom} ${c.nom} · trop d’échecs de connexion`,
      action: "Débloquer",
      alerte: true,
      icone: "key" as const,
      ouvrir: () => router.push(`/comptes/${c.id}`),
    })),
    ...(aConstituer.length > 0
      ? [
          {
            cle: "jurys-a-constituer",
            titre:
              aConstituer.length > 1
                ? `${aConstituer.length} jurys à constituer`
                : "1 jury à constituer",
            detail: niveaux(aConstituer),
            action: "Constituer",
            alerte: false,
            icone: "gavel" as const,
            ouvrir: () =>
              aConstituer.length === 1
                ? router.push(`/jurys/${aConstituer[0]!.id}`)
                : router.push("/jurys"),
          },
        ]
      : []),
    ...aCorriger.map((d) => {
      const n = d.jury.filter((m) => !m.compteActif).length;
      return {
        cle: `jury-inactif-${d.id}`,
        titre: "Compte inactif dans un jury",
        detail: `${libelleDeliberation(d)} · ${n} membre${n > 1 ? "s" : ""} désactivé${n > 1 ? "s" : ""}`,
        action: "Corriger",
        alerte: false,
        icone: "alert" as const,
        ouvrir: () => router.push(`/jurys/${d.id}`),
      };
    }),
  ];
}

/** Carte « Paramètres de l'école » (PARAM_GERER). */
export function CarteParametres() {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Paramètres de l’école : logo, nom, sigle, double authentification"
      onPress={() => router.push("/parametres-ecole")}
      className="flex-row items-center gap-3 rounded-card border border-border bg-bg-surface p-4 active:bg-bg-inset"
    >
      <Icone nom="building" taille={22} couleur="badge-blue" />
      <View className="flex-1 gap-0.5">
        <Typo style="libelle" couleur="primaire">
          Paramètres de l’école
        </Typo>
        <Typo style="petit">Logo, nom, sigle, double authentification</Typo>
      </View>
      <Icone nom="chevron" taille={20} couleur="fg-quaternary" />
    </Pressable>
  );
}
