/// <reference types="vite/client" />

declare module "*.svg?raw" {
  const content: string;
  export default content;
}

interface ImportMetaEnv {
  readonly VITE_SITE_URL: string;
  readonly VITE_YM_ID?: string;
  readonly VITE_GA_ID?: string;
  readonly VITE_YANDEX_VERIFICATION?: string;
  readonly VITE_GOOGLE_VERIFICATION?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
