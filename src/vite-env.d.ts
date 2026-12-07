/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE?: string;
}

/** Changes with every production build (see vite.config.ts). */
declare const __BUILD_ID__: string;
