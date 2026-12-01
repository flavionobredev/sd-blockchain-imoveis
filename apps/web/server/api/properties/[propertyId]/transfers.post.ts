export default defineEventHandler((event) => {
  const propertyId = encodeURIComponent(getRouterParam(event, 'propertyId') ?? '');
  return handleCoordinatorWrite(event, `/properties/${propertyId}/transfers`);
});
