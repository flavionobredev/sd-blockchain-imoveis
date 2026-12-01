export default defineEventHandler(async (event) => {
  const status = await fetchClusterStatus(getNodeTargets(event), { timeoutMs: getNodeTimeouts(event).statusTimeoutMs });
  return sendBffData(event, status, buildMeta(getServerName(event)));
});
