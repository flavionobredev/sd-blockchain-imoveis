// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },
  modules: ['@nuxt/ui'],
  css: ['~/assets/css/main.css'],
  // Spec 005: fonts are bundled from @fontsource (main.css), so @nuxt/fonts stays off and
  // the build never downloads anything. Color mode stays on (Q1): light by default for the
  // projector, dark on demand through the header toggle, ignoring the OS preference.
  ui: { fonts: false },
  colorMode: { preference: 'light', fallback: 'light' },
  // Icons come only from the local @iconify-json/lucide collection, never from the Iconify API.
  icon: { fallbackToApi: false },
  app: {
    head: {
      htmlAttrs: { lang: 'pt-BR' },
      meta: [{ name: 'description', content: 'Cluster de Alta Disponibilidade com Armazenamento em Blockchain' }],
    },
  },
  // Defaults only; overridden at runtime by NUXT_* env vars (never baked at build time):
  //   serverName          <- NUXT_SERVER_NAME
  //   nodeCoordinatorUrl  <- NUXT_NODE_COORDINATOR_URL
  //   nodeReplicaUrls     <- NUXT_NODE_REPLICA_URLS (comma-separated)
  //   nodeReadTimeoutMs   <- NUXT_NODE_READ_TIMEOUT_MS
  //   nodeWriteTimeoutMs  <- NUXT_NODE_WRITE_TIMEOUT_MS
  //   nodeStatusTimeoutMs <- NUXT_NODE_STATUS_TIMEOUT_MS
  // Nothing goes to `public`: the browser never talks to the nodes directly.
  runtimeConfig: {
    serverName: 'WEB-LOCAL',
    nodeCoordinatorUrl: 'http://node-coordinator:3000',
    nodeReplicaUrls: '',
    nodeReadTimeoutMs: 1500,
    nodeWriteTimeoutMs: 5000,
    nodeStatusTimeoutMs: 1000,
  },
  nitro: {
    preset: 'node-server',
  },
});
