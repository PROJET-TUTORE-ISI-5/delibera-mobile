import { useState } from "react";
import { View } from "react-native";

import { Bouton, Carte, Ecran, Pastille, SousTitre, Texte, Titre } from "@/composants/ui";
import { dateLongue } from "@/lib/format";
import { useMoi, useSession } from "@/modules/securite/session";

/** Mon compte : identité, rôles, jurys, déconnexion (POST /auth/mobile/deconnexion). */
export default function Compte() {
  const moi = useMoi();
  const { deconnecter } = useSession();
  const [envoi, setEnvoi] = useState(false);

  return (
    <Ecran bordsHaut>
      <View className="gap-1 pt-4">
        <Titre>
          {moi.prenom} {moi.nom}
        </Titre>
        <Texte secondaire>{moi.email}</Texte>
      </View>

      <Carte>
        <SousTitre>Rôles</SousTitre>
        {moi.roles.length === 0 ? <Texte secondaire>Aucun rôle.</Texte> : null}
        {moi.roles.map((r) => (
          <View key={`${r.code}-${r.perimetre.id ?? "ecole"}`} className="gap-0.5">
            <Texte>{r.libelle}</Texte>
            <Texte secondaire>
              {r.perimetre.libelle ?? "Périmètre supprimé"} · depuis le {dateLongue(r.dateDebut)}
            </Texte>
          </View>
        ))}
      </Carte>

      {moi.jurys.length > 0 ? (
        <Carte>
          <SousTitre>Jurys</SousTitre>
          {moi.jurys.map((j) => (
            <View key={j.deliberationId} className="flex-row items-center justify-between">
              <Texte>Délibération n° {j.deliberationId}</Texte>
              <Pastille libelle={j.qualite === "PRESIDENT" ? "Président" : "Membre"} ton="bleu" />
            </View>
          ))}
        </Carte>
      ) : null}

      <Texte secondaire>
        Mot de passe, application d’authentification et sessions ouvertes se gèrent sur le site web.
      </Texte>

      <Bouton
        libelle="Se déconnecter"
        variante="secondaire"
        chargement={envoi}
        onPress={async () => {
          setEnvoi(true);
          await deconnecter();
        }}
      />
    </Ecran>
  );
}
