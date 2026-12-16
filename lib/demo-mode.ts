export const isDemoDataEnabled = () =>
  process.env.DOJO_DEMO_DATA === 'true' ||
  (process.env.NODE_ENV === 'development' && process.env.DOJO_DEMO_DATA !== 'false')
