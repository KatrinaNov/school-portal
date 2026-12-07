import { ViteReactSSG } from "vite-react-ssg";
import { mapLegacyHash } from "./content/legacyRedirect";
import { routes } from "./routes";
import "./styles/index.css";

if (typeof window !== "undefined") {
  const target = mapLegacyHash(window.location.hash);
  if (target) {
    const base = import.meta.env.BASE_URL.replace(/\/?$/, "/");
    window.history.replaceState(null, "", `${base}${target.replace(/^\//, "")}`);
  }
}

export const createRoot = ViteReactSSG({
  routes,
  basename: import.meta.env.BASE_URL,
});
