import NodeCache from 'node-cache'

const hubCache = new NodeCache({ stdTTL: 60, checkperiod: 120 })
export const ALL_HUBS_CACHE_KEY = 'hubs:all'

export default hubCache
