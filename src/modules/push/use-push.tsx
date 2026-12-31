import * as Notifications from "expo-notifications";
import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";

import { traduire } from "@/i18n/traducteur";
import type { AppelAuthentifie } from "@/lib/api/client";
import { ErreurApi } from "@/lib/api/probleme";
import { useMoi, useSession } from "@/modules/securite/session";

import { inscrireAppareil, retirerAppareil } from "./api";
import {
  demanderPermission,
  jetonExpo,
  libelleAppareil,
  permission,
  pushDisponible,
  type Permission,
} from "./appareil";
import {
  enregistrerChoix,
  enregistrerJetonInscrit,
  lireChoix,
  lireJetonInscrit,
  noterPermissionDemandee,
  permissionDejaDemandee,
} from "./stockage";

/** Inscrit ce téléphone pour le compte connecté ; rend faux si les push y sont indisponibles. */
async function inscrire(appeler: AppelAuthentifie): Promise<boolean> {
  const jeton = await jetonExpo();
  if (!jeton) return false;
  await inscrireAppareil(appeler, jeton, libelleAppareil());
  await enregistrerJetonInscrit(jeton);
  return true;
}

/**
 * À l'entrée dans l'espace connecté :
 * - première connexion sur ce téléphone : demande la permission une fois, et respecte un refus ;
 * - choix déjà fait : réinscrit le téléphone (jeton renouvelé, autre compte entre-temps) ;
 * - toucher une notification ouvre la délibération concernée, ou la cloche.
 */
export function usePushAuDemarrage(): void {
  const { appeler } = useSession();
  const moi = useMoi();

  useEffect(() => {
    if (!pushDisponible()) return;
    let actif = true;
    void (async () => {
      try {
        const choix = await lireChoix(moi.id);
        if (choix === true) {
          if ((await permission()) === "accordee" && actif) await inscrire(appeler);
          return;
        }
        if (choix !== null || (await permissionDejaDemandee()) || !actif) return;
        await noterPermissionDemandee();
        const accordee = (await demanderPermission()) === "accordee";
        await enregistrerChoix(moi.id, accordee && actif && (await inscrire(appeler)));
      } catch {
        // Le push n'est qu'un confort : une erreur ne gêne pas l'espace.
      }
    })();
    return () => {
      actif = false;
    };
  }, [appeler, moi.id]);

  useEffect(() => {
    function ouvrir(reponse: Notifications.NotificationResponse | null) {
      if (!reponse) return;
      const donnees = reponse.notification.request.content.data as { deliberationId?: unknown };
      const id = Number(donnees?.deliberationId);
      if (Number.isInteger(id) && id > 0) router.push(`/deliberations/${id}`);
      else router.push("/notifications");
    }
    if (!pushDisponible()) return;
    void Notifications.getLastNotificationResponseAsync().then(ouvrir);
    const abonnement = Notifications.addNotificationResponseReceivedListener(ouvrir);
    return () => abonnement.remove();
  }, []);
}

export type EtatPush = {
  /** Faux sur un simulateur, sur le web ou sans projet EAS. */
  disponible: boolean;
  actif: boolean;
  /** Null tant qu'elle n'est pas lue. */
  permission: Permission | null;
  enCours: boolean;
  erreur: string | null;
};

/** Interrupteur « Notifications push » de « Mon compte », pour ce téléphone. */
export function usePush(): EtatPush & { basculer: (actif: boolean) => Promise<void> } {
  const { appeler } = useSession();
  const moi = useMoi();
  const disponible = pushDisponible();
  const [etat, setEtat] = useState<Omit<EtatPush, "disponible">>({
    actif: false,
    permission: null,
    enCours: disponible,
    erreur: null,
  });

  useEffect(() => {
    if (!disponible) return;
    let actif = true;
    void Promise.all([lireChoix(moi.id), permission()]).then(([choix, p]) => {
      if (actif)
        setEtat({ actif: choix === true && p === "accordee", permission: p, enCours: false, erreur: null });
    });
    return () => {
      actif = false;
    };
  }, [disponible, moi.id]);

  const basculer = useCallback(
    async (voulu: boolean) => {
      setEtat((e) => ({ ...e, enCours: true, erreur: null }));
      try {
        if (!voulu) {
          const jeton = await lireJetonInscrit();
          if (jeton) await retirerAppareil(appeler, jeton);
          await enregistrerJetonInscrit(null);
          await enregistrerChoix(moi.id, false);
          setEtat((e) => ({ ...e, actif: false, enCours: false }));
          return;
        }
        const p = await demanderPermission();
        if (p !== "accordee") {
          await enregistrerChoix(moi.id, false);
          setEtat({ actif: false, permission: p, enCours: false, erreur: null });
          return;
        }
        const inscrit = await inscrire(appeler);
        await enregistrerChoix(moi.id, inscrit);
        setEtat({
          actif: inscrit,
          permission: p,
          enCours: false,
          erreur: inscrit ? null : traduire("compte.push.indisponible"),
        });
      } catch (erreur) {
        setEtat((e) => ({
          ...e,
          enCours: false,
          erreur: erreur instanceof ErreurApi ? erreur.messageUtilisateur : traduire("compte.push.echec"),
        }));
      }
    },
    [appeler, moi.id],
  );

  return { disponible, ...etat, basculer };
}
