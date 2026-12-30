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
import { ErreurApi } from "@/lib/api/probleme";
import { espacesVisibles } from "@/lib/permissions";
import {
  effacerJetonRenouvellement,
  enregistrerJetonRenouvellement,
  lireJetonRenouvellement,
} from "@/lib/session/stockage";
import { unSeulAppel } from "@/lib/session/un-seul-appel";
import { retirerALaDeconnexion } from "@/modules/push/deconnexion";

import * as auth from "./api";
import type {
  ConnexionReponse,
  IdentiteConnexion,
  JetonsMobile,
  Moi,
} from "./types";
import { traduire } from "@/i18n/traducteur";

/**
 * Session du client mobile (décision 0008 de delibera-core-api) :
 * - jeton d'accès en mémoire seulement (useRef), jamais stocké ;
 * - jeton de renouvellement dans le stockage sûr du téléphone (lib/session/stockage.ts) ;
 * - un seul renouvellement à la fois ; jeton effacé à la déconnexion et après tout refus autre
 *   que RENOUVELLEMENT_CONCURRENT.
 */

export type EtapeEnCours = {
  /** Code de l'application (CODE_TOTP) ou code reçu par e-mail (CODE_EMAIL, décision 0038). */
  type: "CODE_TOTP" | "CODE_EMAIL";
  jetonEtape: string;
  identite?: IdentiteConnexion;
  tentativesRestantes?: number;
};

type EtatSession =
  | { statut: "chargement" }
  | { statut: "deconnecte"; motif?: "expiree" }
  | { statut: "etape"; etape: EtapeEnCours }
  | { statut: "connecte"; moi: Moi };

/** Résultat d'une étape de connexion, pour l'écran : suite, ou message à afficher. */
export type ResultatEtape =
  | { ok: true; suite: "code" | "espace" }
  | { ok: false; message: string; tentativesRestantes?: number };

type ContexteSession = {
  etat: EtatSession;
  appeler: AppelAuthentifie;
  connecter: (email: string, motDePasse: string) => Promise<ResultatEtape>;
  validerCode: (code: string) => Promise<ResultatEtape>;
  /** Étape CODE_EMAIL : nouveau code par e-mail ; message à afficher en cas de refus. */
  renvoyerCode: () => Promise<{ ok: true } | { ok: false; message: string }>;
  deconnecter: () => Promise<void>;
  /** Ouvre une autre école du compte dans la même session (décision 0044 de l'API). */
  changerEcole: (
    ecoleId: number,
  ) => Promise<{ ok: true } | { ok: false; message: string }>;
};

const Contexte = createContext<ContexteSession | null>(null);

/** Jeton d'accès, en mémoire seulement : jamais stocké, jamais rendu à l'écran. */
type CoffreJeton = {
  lire: () => string | null;
  ecrire: (jeton: string | null) => void;
};

function creerCoffreJeton(): CoffreJeton {
  let jeton: string | null = null;
  return {
    lire: () => jeton,
    ecrire: (valeur) => {
      jeton = valeur;
    },
  };
}

/** Message de l'étape à terminer sur le site, dans la langue courante. */
const messageEtapeWeb = () => traduire("auth.session.etapeWeb");

export function FournisseurSession({ children }: { children: ReactNode }) {
  const [etat, setEtat] = useState<EtatSession>({ statut: "chargement" });
  const [jetonAcces] = useState(creerCoffreJeton);
  const client = useQueryClient();

  const perdreSession = useCallback(
    async (motif?: "expiree") => {
      jetonAcces.ecrire(null);
      await effacerJetonRenouvellement();
      client.clear();
      setEtat({ statut: "deconnecte", motif });
    },
    [client, jetonAcces],
  );

  const ouvrir = useCallback(
    async (jetons: JetonsMobile) => {
      jetonAcces.ecrire(jetons.jetonAcces);
      await enregistrerJetonRenouvellement(jetons.jetonRenouvellement);
      const moi = await auth.lireMoi(jetons.jetonAcces);
      setEtat({ statut: "connecte", moi });
    },
    [jetonAcces],
  );

  const renouveler = useMemo(
    () =>
      unSeulAppel(async () => {
        const jeton = await lireJetonRenouvellement();
        if (!jeton)
          throw new ErreurApi({ status: 401, code: "SESSION_EXPIREE" });
        try {
          const jetons = await auth.renouveler(jeton);
          jetonAcces.ecrire(jetons.jetonAcces);
          await enregistrerJetonRenouvellement(jetons.jetonRenouvellement);
          return jetons;
        } catch (erreur) {
          // Concurrent : un autre renouvellement vient d'aboutir, le jeton stocké est déjà le bon.
          if (!(
            erreur instanceof ErreurApi &&
            erreur.code === "RENOUVELLEMENT_CONCURRENT"
          )) {
            await effacerJetonRenouvellement();
          }
          throw erreur;
        }
      }),
    [jetonAcces],
  );

  // Au lancement : reprendre la session si un jeton de renouvellement est gardé.
  useEffect(() => {
    let actif = true;
    (async () => {
      const jeton = await lireJetonRenouvellement();
      if (!jeton) {
        if (actif) setEtat({ statut: "deconnecte" });
        return;
      }
      try {
        const jetons = await renouveler();
        const moi = await auth.lireMoi(jetons.jetonAcces);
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
        lireJeton: jetonAcces.lire,
        renouveler: async () => (await renouveler()).jetonAcces,
        surSessionPerdue: () => void perdreSession("expiree"),
      }),
    [jetonAcces, renouveler, perdreSession],
  );

  const traiter = useCallback(
    async (reponse: ConnexionReponse): Promise<ResultatEtape> => {
      if (reponse.statut === "SESSION_OUVERTE" && reponse.session) {
        await ouvrir(reponse.session);
        return { ok: true, suite: "espace" };
      }
      const { etape: type, jetonEtape } = reponse;
      if ((type === "CODE_TOTP" || type === "CODE_EMAIL") && jetonEtape) {
        setEtat((avant) => ({
          statut: "etape",
          etape: {
            type,
            jetonEtape,
            // Le renvoi du code ne redonne pas toujours l'identité : on garde celle de la connexion.
            identite:
              reponse.identite ??
              (avant.statut === "etape" ? avant.etape.identite : undefined),
            tentativesRestantes: reponse.tentativesRestantes,
          },
        }));
        return { ok: true, suite: "code" };
      }
      // Changement de mot de passe imposé ou enrôlement TOTP : sur le site web (docs/perimetre.md).
      setEtat({ statut: "deconnecte" });
      return { ok: false, message: messageEtapeWeb() };
    },
    [ouvrir],
  );

  const connecter = useCallback(
    async (email: string, motDePasse: string): Promise<ResultatEtape> => {
      try {
        return await traiter(await auth.connecter(email.trim(), motDePasse));
      } catch (erreur) {
        return {
          ok: false,
          message:
            erreur instanceof ErreurApi
              ? erreur.messageUtilisateur
              : traduire("auth.session.connexionImpossible"),
        };
      }
    },
    [traiter],
  );

  const validerCode = useCallback(
    async (code: string): Promise<ResultatEtape> => {
      if (etat.statut !== "etape")
        return { ok: false, message: traduire("auth.session.reprendre") };
      try {
        return await traiter(
          await auth.verifierCode(etat.etape.jetonEtape, code),
        );
      } catch (erreur) {
        if (erreur instanceof ErreurApi) {
          const restantes = erreur.probleme.tentativesRestantes;
          return {
            ok: false,
            message: erreur.messageUtilisateur,
            tentativesRestantes:
              typeof restantes === "number" ? restantes : undefined,
          };
        }
        return { ok: false, message: traduire("auth.session.verificationImpossible") };
      }
    },
    [etat, traiter],
  );

  const renvoyerCode = useCallback(async (): Promise<
    { ok: true } | { ok: false; message: string }
  > => {
    if (etat.statut !== "etape")
      return { ok: false, message: traduire("auth.session.reprendre") };
    try {
      const resultat = await traiter(
        await auth.renvoyerCode(etat.etape.jetonEtape),
      );
      return resultat.ok
        ? { ok: true }
        : { ok: false, message: resultat.message };
    } catch (erreur) {
      return {
        ok: false,
        message:
          erreur instanceof ErreurApi
            ? erreur.messageUtilisateur
            : traduire("auth.session.codeNonRenvoye"),
      };
    }
  }, [etat, traiter]);

  const deconnecter = useCallback(async () => {
    // Tant que la session est valable : la personne suivante ne reçoit pas ses push.
    await retirerALaDeconnexion(appeler);
    const jeton = await lireJetonRenouvellement();
    if (jeton) {
      try {
        await auth.deconnecter(jeton);
      } catch {
        // Hors ligne : la session expirera seule ; le jeton est effacé du téléphone quand même.
      }
    }
    await perdreSession();
  }, [appeler, perdreSession]);

  const changerEcole = useCallback(
    async (
      ecoleId: number,
    ): Promise<{ ok: true } | { ok: false; message: string }> => {
      try {
        const jetons = await auth.changerEcole(appeler, ecoleId);
        jetonAcces.ecrire(jetons.jetonAcces);
        const moi = await auth.lireMoi(jetons.jetonAcces);
        // Les données en cache appartiennent à l'école quittée.
        client.clear();
        setEtat({ statut: "connecte", moi });
        return { ok: true };
      } catch (erreur) {
        return {
          ok: false,
          message:
            erreur instanceof ErreurApi
              ? erreur.messageUtilisateur
              : traduire("auth.session.ecoleImpossible"),
        };
      }
    },
    [appeler, client, jetonAcces],
  );

  const valeur = useMemo(
    () => ({
      etat,
      appeler,
      connecter,
      validerCode,
      renvoyerCode,
      deconnecter,
      changerEcole,
    }),
    [etat, appeler, connecter, validerCode, renvoyerCode, deconnecter, changerEcole],
  );

  return <Contexte.Provider value={valeur}>{children}</Contexte.Provider>;
}

export function useSession(): ContexteSession {
  const contexte = useContext(Contexte);
  if (!contexte)
    throw new Error("useSession doit être utilisé dans <FournisseurSession>.");
  return contexte;
}

/** Compte connecté ; à utiliser seulement dans l'espace connecté. */
export function useMoi(): Moi {
  const { etat } = useSession();
  if (etat.statut !== "connecte")
    throw new Error("useMoi hors de l'espace connecté.");
  return etat.moi;
}

export function useEspaces() {
  return espacesVisibles(useMoi());
}
