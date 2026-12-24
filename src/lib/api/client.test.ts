import { appelerApi, creerAppelAuthentifie, urlApi } from "./client";
import { ErreurApi } from "./probleme";

function reponse(status: number, corps?: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => {
      if (corps === undefined) throw new Error("pas de corps");
      return corps;
    },
    text: async () =>
      corps === undefined
        ? ""
        : typeof corps === "string"
          ? corps
          : JSON.stringify(corps),
  } as Response;
}

const fetchMock = jest.fn();

beforeEach(() => {
  fetchMock.mockReset();
  global.fetch = fetchMock as unknown as typeof fetch;
});

describe("urlApi", () => {
  it("ajoute /api/v1 et ignore les paramètres vides", () => {
    expect(
      urlApi("/journal-audit", { page: 0, action: "", auteur: undefined }),
    ).toMatch(/\/api\/v1\/journal-audit\?page=0$/);
  });
});

describe("appelerApi", () => {
  it("envoie le jeton et le corps JSON", async () => {
    fetchMock.mockResolvedValue(reponse(200, { ok: true }));

    await appelerApi("/auth/mobile/renouvellement", {
      methode: "POST",
      corps: { jetonRenouvellement: "r" },
      jeton: "a",
    });

    const [, init] = fetchMock.mock.calls[0];
    expect(init.method).toBe("POST");
    expect(init.headers.Authorization).toBe("Bearer a");
    expect(JSON.parse(init.body)).toEqual({ jetonRenouvellement: "r" });
  });

  it("envoie un formulaire multipart tel quel, sans type JSON (logo)", async () => {
    fetchMock.mockResolvedValue(reponse(200, { logo: true }));
    const formulaire = new FormData();
    formulaire.append("fichier", "contenu");

    await appelerApi("/ecoles/courante/logo", {
      methode: "PUT",
      corps: formulaire,
      jeton: "a",
    });

    const [, init] = fetchMock.mock.calls[0];
    expect(init.body).toBe(formulaire);
    expect(init.headers["Content-Type"]).toBeUndefined();
  });

  it("renvoie un fichier (PDF) en ArrayBuffer", async () => {
    const octets = new Uint8Array([37, 80, 68, 70]).buffer;
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      arrayBuffer: async () => octets,
    } as Response);

    const resultat = await appelerApi<ArrayBuffer>(
      "/proces-verbaux/42/fichier",
      { jeton: "a", reponse: "binaire" },
    );

    expect(resultat).toBe(octets);
    expect(fetchMock.mock.calls[0][1].headers.Accept).toBe("*/*");
  });

  it("lève ErreurApi avec le code du problème", async () => {
    fetchMock.mockResolvedValue(
      reponse(409, { code: "MODIFICATION_CONCURRENTE" }),
    );

    await expect(appelerApi("/x")).rejects.toMatchObject({
      status: 409,
      code: "MODIFICATION_CONCURRENTE",
    });
  });

  it("renvoie undefined pour une réponse acceptée sans corps (202)", async () => {
    fetchMock.mockResolvedValue(reponse(202));

    await expect(
      appelerApi("/auth/mot-de-passe-oublie", {
        methode: "POST",
        corps: { email: "a@ecole.test" },
      }),
    ).resolves.toBeUndefined();
  });

  it("signale une réponse qui n'est pas du JSON", async () => {
    fetchMock.mockResolvedValue(reponse(200, "<html>"));

    await expect(appelerApi("/x")).rejects.toMatchObject({
      code: "REPONSE_INVALIDE",
    });
  });

  it("signale un serveur injoignable", async () => {
    fetchMock.mockRejectedValue(new TypeError("Network request failed"));

    await expect(appelerApi("/x")).rejects.toMatchObject({
      status: 502,
      code: "API_INJOIGNABLE",
    });
  });
});

describe("creerAppelAuthentifie", () => {
  it("renouvelle la session une fois sur un 401, puis rejoue l'appel", async () => {
    fetchMock
      .mockResolvedValueOnce(reponse(401))
      .mockResolvedValueOnce(reponse(200, { valeur: 1 }));
    const renouveler = jest.fn().mockResolvedValue("nouveau");
    const surSessionPerdue = jest.fn();
    const appeler = creerAppelAuthentifie({
      lireJeton: () => "ancien",
      renouveler,
      surSessionPerdue,
    });

    await expect(appeler("/moi")).resolves.toEqual({ valeur: 1 });
    expect(renouveler).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[1][1].headers.Authorization).toBe(
      "Bearer nouveau",
    );
    expect(surSessionPerdue).not.toHaveBeenCalled();
  });

  it("signale la perte de session si le renouvellement est refusé", async () => {
    fetchMock.mockResolvedValue(reponse(401));
    const refus = new ErreurApi({ status: 401, code: "SESSION_REVOQUEE" });
    const surSessionPerdue = jest.fn();
    const appeler = creerAppelAuthentifie({
      lireJeton: () => "ancien",
      renouveler: jest.fn().mockRejectedValue(refus),
      surSessionPerdue,
    });

    await expect(appeler("/moi")).rejects.toBe(refus);
    expect(surSessionPerdue).toHaveBeenCalledWith(refus);
  });

  it("ne renouvelle pas sur une autre erreur", async () => {
    fetchMock.mockResolvedValue(reponse(403));
    const renouveler = jest.fn();
    const appeler = creerAppelAuthentifie({
      lireJeton: () => "a",
      renouveler,
      surSessionPerdue: jest.fn(),
    });

    await expect(appeler("/journal-audit")).rejects.toMatchObject({
      status: 403,
    });
    expect(renouveler).not.toHaveBeenCalled();
  });
});
