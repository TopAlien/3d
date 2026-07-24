/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** 天地图访问令牌（tk）。可在 https://console.tianditu.gov.cn 免费申请获取。 */
  readonly VITE_TIANDITU_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
