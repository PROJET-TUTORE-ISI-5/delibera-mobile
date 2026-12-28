import { parse, TYPE, type MessageFormatElement } from "@formatjs/icu-messageformat-parser";

import en from "@/messages/en.json";
import fr from "@/messages/fr.json";

/** Toutes les clés d'un catalogue, à plat (« commun.format.credits »). */
function cles(noeud: object, prefixe = ""): string[] {
  return Object.entries(noeud).flatMap(([cle, valeur]) =>
    typeof valeur === "object" && valeur !== null ? cles(valeur, `${prefixe}${cle}.`) : [`${prefixe}${cle}`],
  );
}

/** Variables ICU d'un message (« {n, plural, …} » -> n), lues par l'analyseur ICU de formatjs. */
function variables(message: string): string[] {
  const noms = new Set<string>();
  const parcourir = (elements: MessageFormatElement[]) => {
    for (const e of elements) {
      if (e.type !== TYPE.literal && e.type !== TYPE.pound && "value" in e) noms.add(String(e.value));
      if ("options" in e) Object.values(e.options).forEach((o) => parcourir(o.value));
    }
  };
  parcourir(parse(message));
  return [...noms].sort();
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
