// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },
  modules: ['@nuxt/ui'],
  css: ['~/assets/css/main.css'],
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
