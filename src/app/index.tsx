import { Redirect } from "expo-router";

/** « / » : ouvert seulement avec une session (voir _layout.tsx) ; mène à l'accueil. */
export default function Entree() {
  return <Redirect href="/accueil" />;
}
