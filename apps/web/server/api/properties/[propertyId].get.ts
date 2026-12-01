export default defineEventHandler((event) => {
  const propertyId = encodeURIComponent(getRouterParam(event, 'propertyId') ?? '');
  return handleFallbackRead(event, `/properties/${propertyId}`);
});
