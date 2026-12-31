import { useQuery } from "@tanstack/react-query";
import { View } from "react-native";
import { useTranslations } from "use-intl";

import { Icone } from "@/composants/icone";
import { TitreCarte } from "@/composants/seance";
import { Carte, Pastille, Typo } from "@/composants/ui";
import { lireControles } from "@/modules/deliberation/api";
import type { Controle } from "@/modules/deliberation/types";
import { useSession } from "@/modules/securite/session";

/**
 * « Prêt à clôturer ? » (décision 0046 de l'API) : contrôles de la prochaine étape. Un bloquant
 * non satisfait empêche l'étape ; un avertissement la laisse passer. Rien sans droit de lecture
 * (403) ni une fois les résultats publiés.
 */
export function CarteControles({ deliberationId }: { deliberationId: number }) {
  const t = useTranslations("seance.controles");
  const { appeler } = useSession();
  const controles = useQuery({
    queryKey: ["deliberation", deliberationId, "controles"],
    queryFn: () => lireControles(appeler, deliberationId),
    retry: false,
  });
  const c = controles.data;
  if (!c?.etape) return null;
  return (
    <Carte>
      <View className="flex-row items-center justify-between gap-2">
        <TitreCarte>{t(`titres.${c.etape}`)}</TitreCarte>
        <Pastille
          libelle={t(c.pret ? "pret" : "pasPret")}
          ton={c.pret ? "vert" : "rouge"}
        />
      </View>
      {c.controles.map((controle) => (
        <LigneControle key={controle.code} controle={controle} />
      ))}
    </Carte>
  );
}

function LigneControle({ controle }: { controle: Controle }) {
  const t = useTranslations("seance.controles");
  const bloquant = controle.gravite === "BLOQUANT";
  return (
    <View className="flex-row items-start gap-2" accessible>
      <Icone
        nom={controle.satisfait ? "check" : bloquant ? "x" : "alert"}
        taille={16}
        couleur={
          controle.satisfait
            ? "status-success"
            : bloquant
              ? "status-danger"
              : "status-warning"
        }
      />
      <View className="flex-1 gap-0.5">
        <Typo style={controle.satisfait ? "corps" : "libelle"}>
          {t(`libelles.${controle.code}`)}
          {!controle.satisfait && controle.nombre > 0
            ? ` (${controle.nombre})`
            : ""}
        </Typo>
        {!controle.satisfait ? (
          <Typo style="petit">
            {bloquant
              ? t(`aides.${controle.code}`)
              : `${t("avertissement")} · ${t(`aides.${controle.code}`)}`}
          </Typo>
        ) : null}
      </View>
    </View>
  );
}
