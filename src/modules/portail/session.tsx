import { useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { creerAppelAuthentifie, type AppelAuthentifie } from "@/lib/api/client";
import { ErreurApi, messageErreur } from "@/lib/api/probleme";
import {
  effacerJetonEtudiant,
  enregistrerJetonEtudiant,
  lireJetonEtudiant,
} from "@/lib/session/stockage";
import { unSeulAppel } from "@/lib/session/un-seul-appel";
import { messageNonConforme } from "@/modules/securite/mot-de-passe";

import * as api from "./api";
import type { JetonsEtudiant, MoiEtudiant } from "./types";

/**
 * Session de l'espace étudiant (décision 0048 de l'API), à côté de celle du personnel : jeton
 * d'accès en mémoire, jeton de renouvellement dans le stockage sûr (clé distincte). Le
 * renouvellement remplace le jeton à chaque appel, sans délai de grâce.
 */

export type EtatSessionEtudiant =
  | { statut: "chargement" }
  | { statut: "deconnecte"; motif?: "expiree" }
  | { statut: "connecte"; moi: MoiEtudiant };

export type ResultatAcces = { ok: true } | { ok: false; message: string };

type ContexteEtudiant = {
  etat: EtatSessionEtudiant;
  appeler: AppelAuthentifie;
  connecter: (ecole: string, matricule: string, motDePasse: string) => Promise<ResultatAcces>;
  activer: (
    ecole: string,
    matricule: string,
    code: string,
    motDePasse: string,
  ) => Promise<ResultatAcces>;
  deconnecter: () => Promise<void>;
};

const Contexte = createContext<ContexteEtudiant | null>(null);

function messageRefus(erreur: unknown): string {
  if (erreur instanceof ErreurApi && erreur.code === "MOT_DE_PASSE_NON_CONFORME") {
    return messageNonConforme(erreur.probleme.reglesNonRespectees);
  }
  return messageErreur(erreur);
}

export function FournisseurSessionEtudiant({ children }: { children: ReactNode }) {
  const [etat, setEtat] = useState<EtatSessionEtudiant>({ statut: "chargement" });
  const [coffre] = useState(() => {
    let jeton: string | null = null;
    return {
      lire: () => jeton,
      ecrire: (v: string | null) => {
        jeton = v;
      },
    };
  });
  const client = useQueryClient();

  const perdre = useCallback(
    async (motif?: "expiree") => {
      coffre.ecrire(null);
      await effacerJetonEtudiant();
      client.removeQueries({ queryKey: ["etudiant"] });
      setEtat({ statut: "deconnecte", motif });
    },
    [client, coffre],
  );

  const ouvrir = useCallback(
    async (jetons: JetonsEtudiant) => {
      coffre.ecrire(jetons.jetonAcces);
      await enregistrerJetonEtudiant(jetons.jetonRenouvellement);
      setEtat({ statut: "connecte", moi: await api.lireMoiEtudiant(jetons.jetonAcces) });
    },
    [coffre],
  );

  const renouveler = useMemo(
    () =>
      unSeulAppel(async () => {
        const jeton = await lireJetonEtudiant();
        if (!jeton) throw new ErreurApi({ status: 401, code: "SESSION_EXPIREE" });
        try {
          const jetons = await api.renouvelerEtudiant(jeton);
          coffre.ecrire(jetons.jetonAcces);
          await enregistrerJetonEtudiant(jetons.jetonRenouvellement);
          return jetons;
        } catch (erreur) {
          await effacerJetonEtudiant();
          throw erreur;
        }
      }),
    [coffre],
  );

  // Au lancement : reprendre la session étudiant si un jeton est gardé.
  useEffect(() => {
    let actif = true;
    (async () => {
      if (!(await lireJetonEtudiant())) {
        if (actif) setEtat({ statut: "deconnecte" });
        return;
      }
      try {
        const jetons = await renouveler();
        const moi = await api.lireMoiEtudiant(jetons.jetonAcces);
        if (actif) setEtat({ statut: "connecte", moi });
      } catch {
        if (actif) setEtat({ statut: "deconnecte" });
      }
    })();
    return () => {
      actif = false;
    };
  }, [renouveler]);

  const appeler = useMemo(
    () =>
      creerAppelAuthentifie({
        lireJeton: coffre.lire,
        renouveler: async () => (await renouveler()).jetonAcces,
        surSessionPerdue: () => void perdre("expiree"),
      }),
    [coffre, renouveler, perdre],
  );

  const connecter = useCallback(
    async (ecole: string, matricule: string, motDePasse: string): Promise<ResultatAcces> => {
      try {
        await ouvrir(await api.connecterEtudiant(ecole.trim(), matricule.trim(), motDePasse));
        return { ok: true };
      } catch (erreur) {
        return { ok: false, message: messageRefus(erreur) };
      }
    },
    [ouvrir],
  );

  const activer = useCallback(
    async (
      ecole: string,
      matricule: string,
      code: string,
      motDePasse: string,
    ): Promise<ResultatAcces> => {
      try {
        await ouvrir(
          await api.activerEtudiant(ecole.trim(), matricule.trim(), code.trim(), motDePasse),
        );
        return { ok: true };
      } catch (erreur) {
        return { ok: false, message: messageRefus(erreur) };
      }
    },
    [ouvrir],
  );

  const deconnecter = useCallback(async () => {
    const jeton = await lireJetonEtudiant();
    if (jeton) {
      try {
        await api.deconnecterEtudiant(jeton);
      } catch {
        // Hors ligne : la session expirera seule ; le jeton est effacé du téléphone quand même.
      }
    }
    await perdre();
  }, [perdre]);

  const valeur = useMemo(
    () => ({ etat, appeler, connecter, activer, deconnecter }),
    [etat, appeler, connecter, activer, deconnecter],
  );
  return <Contexte.Provider value={valeur}>{children}</Contexte.Provider>;
}

export function useSessionEtudiant(): ContexteEtudiant {
  const contexte = useContext(Contexte);
  if (!contexte) {
    throw new Error("useSessionEtudiant doit être utilisé dans <FournisseurSessionEtudiant>.");
  }
  return contexte;
}

/** Étudiant connecté ; à utiliser seulement dans l'espace étudiant. */
export function useMoiEtudiant(): MoiEtudiant {
  const { etat } = useSessionEtudiant();
  if (etat.statut !== "connecte") throw new Error("useMoiEtudiant hors de l'espace étudiant.");
  return etat.moi;
}
