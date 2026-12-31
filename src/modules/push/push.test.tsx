import { act, renderHook, waitFor } from "@testing-library/react-native";
import * as Notifications from "expo-notifications";

import { retirerALaDeconnexion } from "./deconnexion";
import { usePush, usePushAuDemarrage } from "./use-push";

const mockMagasin = new Map<string, string>();
jest.mock("expo-secure-store", () => ({
  getItemAsync: jest.fn(async (cle: string) => mockMagasin.get(cle) ?? null),
  setItemAsync: jest.fn(async (cle: string, valeur: string) => void mockMagasin.set(cle, valeur)),
  deleteItemAsync: jest.fn(async (cle: string) => void mockMagasin.delete(cle)),
}));
jest.mock("expo-constants", () => ({
  __esModule: true,
  default: { expoConfig: { extra: { eas: { projectId: "projet-test" } } } },
}));
jest.mock("expo-device", () => ({ isDevice: true, deviceName: "Pixel de test", modelName: "Pixel" }));
jest.mock("expo-router", () => ({ router: { push: jest.fn() } }));
jest.mock("@/lib/config", () => ({ config: { modeFictif: false } }));

const mockAppeler = jest.fn();
jest.mock("@/modules/securite/session", () => ({
  useSession: () => ({ appeler: mockAppeler }),
  useMoi: () => ({ id: 41 }),
}));


const JETON = "ExponentPushToken[test]";
const notif = Notifications as jest.Mocked<typeof Notifications>;

function permission(granted: boolean, canAskAgain = true) {
  return { granted, canAskAgain } as Notifications.NotificationPermissionsStatus;
}

beforeEach(() => {
  mockMagasin.clear();
  jest.clearAllMocks();
  mockAppeler.mockResolvedValue(undefined);
});

describe("notifications push", () => {
  it("demande la permission après la première connexion, puis inscrit le téléphone", async () => {
    notif.getPermissionsAsync.mockResolvedValue(permission(false));
    notif.requestPermissionsAsync.mockResolvedValue(permission(true));

    await renderHook(() => usePushAuDemarrage());

    await waitFor(() =>
      expect(mockAppeler).toHaveBeenCalledWith("/notifications/appareils", {
        methode: "PUT",
        corps: { canal: "EXPO", jeton: JETON, libelle: "Pixel de test" },
      }),
    );
    expect(mockMagasin.get("delibera.push.choix.41")).toBe("oui");
    expect(mockMagasin.get("delibera.push.demandee")).toBe("oui");
  });

  it("respecte un refus : rien n'est inscrit, ni redemandé à la connexion suivante", async () => {
    notif.getPermissionsAsync.mockResolvedValue(permission(false));
    notif.requestPermissionsAsync.mockResolvedValue(permission(false, false));

    const { unmount } = await renderHook(() => usePushAuDemarrage());
    await waitFor(() => expect(mockMagasin.get("delibera.push.choix.41")).toBe("non"));
    await unmount();
    const second = await renderHook(() => usePushAuDemarrage());
    await new Promise((r) => setTimeout(r, 20));
    await second.unmount();

    expect(notif.requestPermissionsAsync).toHaveBeenCalledTimes(1);
    expect(mockAppeler).not.toHaveBeenCalled();
  });

  it("coupe puis rallume l'interrupteur de « Mon compte »", async () => {
    mockMagasin.set("delibera.push.choix.41", "oui");
    mockMagasin.set("delibera.push.jeton", JETON);
    notif.getPermissionsAsync.mockResolvedValue(permission(true));
    const { result } = await renderHook(() => usePush());
    await waitFor(() => expect(result.current.actif).toBe(true));

    await act(() => result.current.basculer(false));
    expect(mockAppeler).toHaveBeenCalledWith("/notifications/appareils/retrait", {
      methode: "POST",
      corps: { jeton: JETON },
    });
    expect(result.current.actif).toBe(false);

    await act(() => result.current.basculer(true));
    expect(result.current.actif).toBe(true);
    expect(mockMagasin.get("delibera.push.choix.41")).toBe("oui");
  });

  it("retire le téléphone à la déconnexion, sans bloquer si l'API ne répond pas", async () => {
    mockMagasin.set("delibera.push.jeton", JETON);
    mockAppeler.mockRejectedValue(new Error("hors ligne"));

    await retirerALaDeconnexion(mockAppeler);

    expect(mockAppeler).toHaveBeenCalledWith("/notifications/appareils/retrait", expect.anything());
    expect(mockMagasin.has("delibera.push.jeton")).toBe(false);
  });
});

