import {
  cheminNotification,
  dateRelative,
  lireNombreNonLues,
  lireNotifications,
  marquerLue,
  marquerToutesLues,
} from "./api";

jest.mock("@/lib/config", () => ({ config: { modeFictif: false } }));

describe("api des notifications", () => {
  it("lit la première page et rend son contenu", async () => {
    const appeler = jest
      .fn()
      .mockResolvedValue({ content: [{ id: 1 }], totalElements: 1 });
    await expect(lireNotifications(appeler as never)).resolves.toEqual([
      { id: 1 },
    ]);
    expect(appeler).toHaveBeenCalledWith("/notifications", {
      parametres: { page: 0, size: 30 },
    });
  });

  it("lit le nombre de non lues", async () => {
    const appeler = jest.fn().mockResolvedValue({ nombre: 3 });
    await expect(lireNombreNonLues(appeler as never)).resolves.toBe(3);
    expect(appeler).toHaveBeenCalledWith("/notifications/non-lues");
  });

  it("marque une notification, puis toutes, comme lues", async () => {
    const appeler = jest.fn().mockResolvedValue({ nombre: 2 });
    await marquerLue(appeler as never, 42);
    expect(appeler).toHaveBeenCalledWith("/notifications/42/lue", {
      methode: "POST",
    });
    await expect(marquerToutesLues(appeler as never)).resolves.toBe(2);
    expect(appeler).toHaveBeenCalledWith("/notifications/lues", {
      methode: "POST",
    });
  });

  it("ouvre la délibération concernée, ou rien", () => {
    expect(cheminNotification({ deliberationId: 12 })).toBe(
      "/deliberations/12",
    );
    expect(cheminNotification({ deliberationId: null })).toBeNull();
  });

  it("donne une date relative courte, puis la date", () => {
    const maintenant = new Date("2027-12-15T10:00:00");
    expect(dateRelative("2027-12-15T09:59:40", maintenant)).toBe("à l’instant");
    expect(dateRelative("2027-12-15T09:55:00", maintenant)).toBe(
      "il y a 5 min",
    );
    expect(dateRelative("2027-12-15T07:00:00", maintenant)).toBe("il y a 3 h");
    expect(dateRelative("2027-12-14T08:00:00", maintenant)).toBe("hier");
    expect(dateRelative("2027-12-01T08:00:00", maintenant)).toBe("01/12/2027");
  });
});
