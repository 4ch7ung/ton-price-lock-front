/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Optional toncenter.com API key (get one from @tonapibot). Without it toncenter allows ~1 request/second. */
  readonly VITE_TONCENTER_API_KEY?: string;
  readonly VITE_TONCENTER_TESTNET_API_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
