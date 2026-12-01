// Without ?node= the read falls back across nodes; with ?node= only that node is asked,
// with no fallback, so a tampered replica can be inspected (T08).
export default defineEventHandler(async (event) => {
  const { node } = getQuery(event);
  if (typeof node !== 'string' || node === '') return handleFallbackRead(event, '/blocks');
  const servedBy = getServerName(event);
  const target = findNodeTarget(getNodeTargets(event), node);
  if (!target) return sendBffError(event, 'UNKNOWN_NODE', buildMeta(servedBy), node);
  const result = await callNode(target, '/blocks', { timeoutMs: getNodeTimeouts(event).readTimeoutMs });
  if (!result.ok) return sendBffError(event, 'NO_NODE_AVAILABLE', buildMeta(servedBy));
  return sendNodeResponse(event, result, buildMeta(servedBy, result.nodeId, false));
});
