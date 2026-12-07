import fs from "node:fs/promises";
import path from "node:path";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { viteStaticCopy } from "vite-plugin-static-copy";

const DEFAULT_SITE_URL = "https://katrinanov.github.io/school-portal/";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const siteUrl = env.VITE_SITE_URL || DEFAULT_SITE_URL;
  const base = new URL(siteUrl).pathname.replace(/\/?$/, "/");

  return {
    base,
    define: {
      "import.meta.env.VITE_SITE_URL": JSON.stringify(siteUrl),
    },
    plugins: [
      react(),
      viteStaticCopy({
        targets: [{ src: "data/*/*/media/*", dest: "data", rename: { stripBase: 1 } }],
      }),
    ],
    build: {
      outDir: "dist",
      emptyOutDir: true,
    },
    server: {
      port: 5173,
    },
    ssgOptions: {
      entry: "src/main.tsx",
      dirStyle: "nested",
      script: "async",
      async onFinished(dir: string) {
        await fs.copyFile(path.join(dir, "404", "index.html"), path.join(dir, "404.html"));
      },
    },
  };
});
