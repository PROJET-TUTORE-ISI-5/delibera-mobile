import { router } from "expo-router";
import { useState, type ReactNode } from "react";
import { Linking, View } from "react-native";
import { useTranslations } from "use-intl";

import { Alerte, Bouton, Carte, Ecran, OptionCase, OptionRadio, Pastille, Typo, type Ton } from "@/composants/ui";
import { LANGUES, NOMS_LANGUES } from "@/i18n/langues";
import { useLangue } from "@/i18n/use-langue";
import { aujourdhuiIso, dateCourte } from "@/lib/format";
import type { Theme } from "@/lib/theme/theme";
import { useTheme } from "@/lib/theme/use-theme";
import { QUALITES_JURY, STATUTS_DELIBERATION } from "@/modules/deliberation/libelles";
import type { StatutDeliberation } from "@/modules/deliberation/types";
import { usePush } from "@/modules/push/use-push";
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

/** Statut connu de la délibération d'un jury (GET /moi), sinon `undefined`. */
function statutDe(statut: string | undefined): string | undefined {
  return statut && statut in STATUTS_DELIBERATION ? STATUTS_DELIBERATION[statut as StatutDeliberation].libelle : undefined;
}

const THEMES: Theme[] = ["clair", "sombre", "systeme"];

/**
 * Notifications push sur ce téléphone (décision 0051 de l'API) : au choix de chacun. Les
 * nouvelles notifications de la cloche arrivent même application fermée.
 */
function CartePush() {
  const tx = useTranslations("compte.push");
  const push = usePush();
  return (
    <Carte className="gap-2">
      <Typo style="intertitre">{tx("titre")}</Typo>
      {push.disponible ? (
        <OptionCase
          libelle={tx("recevoir")}
          description={push.enCours ? tx("enCours") : push.actif ? tx("actives") : tx("coupees")}
          choisie={push.actif}
          onPress={() => {
            if (!push.enCours) void push.basculer(!push.actif);
          }}
        />
      ) : (
        <Typo style="corps">{tx("indisponible")}</Typo>
      )}
      {push.permission === "refusee" && !push.actif ? (
        <Alerte ton="avertissement">{tx("refusees")}</Alerte>
      ) : null}
      {push.permission === "refusee" && !push.actif ? (
        <Bouton variante="secondaire" libelle={tx("reglages")} onPress={() => void Linking.openSettings()} />
      ) : null}
      {push.erreur ? <Alerte ton="avertissement">{push.erreur}</Alerte> : null}
      <Typo style="petit">{tx("detail")}</Typo>
    </Carte>
  );
}

/** Choix du thème (fiche 0018 du site) : appliqué aussitôt, gardé sur ce téléphone. */
function CarteApparence() {
  const tx = useTranslations("compte");
  const [theme, choisir] = useTheme();
  return (
    <Carte className="gap-2">
      <Typo style="intertitre">{tx("apparence")}</Typo>
      <View accessibilityRole="radiogroup" accessibilityLabel={tx("theme")} className="gap-2">
        {THEMES.map((valeur) => (
          <OptionRadio
            key={valeur}
            libelle={tx(`themes.${valeur}`)}
            description={tx(`themes.${valeur}Detail`)}
            choisie={theme === valeur}
            onPress={() => void choisir(valeur)}
          />
        ))}
      </View>
      <Typo style="petit">{tx("gardeeTelephoneSeulement")}</Typo>
    </Carte>
  );
}

/**
 * Choix de la langue de l'interface (fiche 0019 du site) : appliqué aussitôt, gardé sur ce
 * téléphone. Chaque langue est écrite dans sa propre langue.
 */
function CarteLangue() {
  const tx = useTranslations("compte");
  const [langue, choisir] = useLangue();
  return (
    <Carte className="gap-2">
      <Typo style="intertitre">{tx("langue")}</Typo>
      <View accessibilityRole="radiogroup" accessibilityLabel={tx("langue")} className="gap-2">
        {LANGUES.map((valeur) => (
          <OptionRadio
            key={valeur}
            libelle={NOMS_LANGUES[valeur]}
            choisie={langue === valeur}
            onPress={() => void choisir(valeur)}
          />
        ))}
      </View>
      <Typo style="petit">{tx("langueDetail")}</Typo>
    </Carte>
  );
}

/**
 * Écoles du compte (décision 0044 de l'API) : visible seulement pour un compte rattaché à plusieurs
 * écoles. Le choix ouvre l'autre école dans la même session, puis l'accueil ; la connexion
 * suivante s'y ouvrira aussi.
 */
function CarteEcoles() {
  const tx = useTranslations("compte");
  const moi = useMoi();
  const { changerEcole } = useSession();
  const [enCours, setEnCours] = useState<number | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const autres = moi.autresEcoles ?? [];
  if (!moi.ecole || autres.length === 0) return null;
  const ecoles = [moi.ecole, ...autres];

  async function choisir(id: number) {
    if (id === moi.ecole?.id || enCours !== null) return;
    setErreur(null);
    setEnCours(id);
    const resultat = await changerEcole(id);
    setEnCours(null);
    if (resultat.ok) router.replace("/accueil");
    else setErreur(resultat.message);
  }

  return (
    <Carte className="gap-2">
      <Typo style="intertitre">{tx("mesEcoles")}</Typo>
      <View accessibilityRole="radiogroup" accessibilityLabel={tx("ecoleActive")} className="gap-2">
        {ecoles.map((e) => (
          <OptionRadio
            key={e.id}
            libelle={`${e.sigle} · ${e.nom}`}
            description={
              e.id === moi.ecole?.id ? tx("ecoleOuverte") : enCours === e.id ? tx("ouverture") : tx("ouvrirEcole")
            }
            choisie={e.id === moi.ecole?.id}
            onPress={() => void choisir(e.id)}
          />
        ))}
      </View>
      {erreur ? <Alerte ton="avertissement">{erreur}</Alerte> : null}
      <Typo style="petit">{tx("vosRolesVosJurys")}</Typo>
    </Carte>
  );
}

/** Mon compte (maquette « Mon compte ») : identité, rôles, jurys, apparence, déconnexion. */
export default function Compte() {
  const tx = useTranslations("compte");
  const moi = useMoi();
  const { deconnecter } = useSession();
  const [envoi, setEnvoi] = useState(false);
  const jour = aujourdhuiIso();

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

      <CarteEcoles />

      <Carte className="gap-1">
        <Typo style="intertitre">{tx("roles")}</Typo>
        {moi.roles.length === 0 ? <Typo style="corps">{tx("aucunRole")}</Typo> : null}
        {moi.roles.map((r) => {
          const actif = !r.dateFin || r.dateFin >= jour;
          const ton: Ton = actif ? "vert" : "neutre";
          return (
            <LigneCarte
              key={`${r.code}-${r.perimetre.id ?? "ecole"}`}
              libelle={r.libelle}
              detail={tx("depuisLe", { perimetre: r.perimetre.libelle ?? tx("perimetreSupprime"), date: dateCourte(r.dateDebut) })}
              pastille={<Pastille libelle={actif ? tx("actif") : tx("termine")} ton={ton} />}
            />
          );
        })}
        <Typo style="petit">
          {tx("membrePresidentJuryRoles")}
        </Typo>
      </Carte>

      {moi.jurys.length > 0 ? (
        <Carte className="gap-1">
          <Typo style="intertitre">{tx("mesJurys")}</Typo>
          {moi.jurys.map((j) => {
            const qualite = QUALITES_JURY[j.qualite];
            return (
              <LigneCarte
                key={j.deliberationId}
                libelle={j.niveau && j.annee ? `${j.niveau} · ${j.annee}` : tx("deliberation", { deliberationId: j.deliberationId })}
                detail={statutDe(j.statut) ?? "—"}
                pastille={<Pastille libelle={qualite.libelle} ton={qualite.ton} />}
              />
            );
          })}
        </Carte>
      ) : null}

      <CartePush />
      <CarteApparence />
      <CarteLangue />

      <Alerte ton="neutre">
        {tx("motPasseApplicationAuthentification")}
      </Alerte>
      <Bouton
        libelle={tx("seDeconnecter")}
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
