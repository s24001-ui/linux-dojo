export const isDemoDataEnabled = () =>
  process.env.NODE_ENV === 'development' && process.env.DOJO_DEMO_DATA !== 'false'
