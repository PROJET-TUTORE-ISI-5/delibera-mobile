import en from "@/messages/en.json";
import fr from "@/messages/fr.json";

/** Toutes les clés d'un catalogue, à plat (« commun.format.credits »). */
function cles(noeud: object, prefixe = ""): string[] {
  return Object.entries(noeud).flatMap(([cle, valeur]) =>
    typeof valeur === "object" && valeur !== null ? cles(valeur, `${prefixe}${cle}.`) : [`${prefixe}${cle}`],
  );
}

/**
 * Variables ICU d'un message (« {n, plural, …} » -> n), pour comparer les deux langues. Les
 * branches d'un select ou d'un pluriel (« {Saisissez} ») ne sont pas des variables : on écarte les
 * mots à majuscule initiale.
 */
function variables(message: string): string[] {
  return [...new Set([...message.matchAll(/\{([a-z_]\w*)[,}]/g)].map((m) => m[1]))].sort();
}

function valeur(noeud: object, cle: string): string {
  return cle.split(".").reduce<unknown>((n, partie) => (n as Record<string, unknown>)[partie], noeud) as string;
}

describe("catalogues de l'interface", () => {
  it("l'anglais a exactement les clés du français", () => {
    expect(cles(en).sort()).toEqual(cles(fr).sort());
  });

  it("chaque message anglais garde les variables du français", () => {
    const ecarts = cles(fr).filter(
      (cle) => JSON.stringify(variables(valeur(fr, cle))) !== JSON.stringify(variables(valeur(en, cle))),
    );
    expect(ecarts).toEqual([]);
  });
});
