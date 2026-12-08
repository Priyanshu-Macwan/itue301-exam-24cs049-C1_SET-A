import { Router } from 'express'
import Hub from '../models/Hub.js'
import authGuard from '../middleware/authGuard.js'
import authorize from '../middleware/authorize.js'
import hubCache, { ALL_HUBS_CACHE_KEY } from '../services/hubCache.js'

const router = Router()

router.get('/', async (req, res, next) => {
  try {
    const cachedHubs = hubCache.get(ALL_HUBS_CACHE_KEY)
    if (cachedHubs) {
      res.set('X-Cache', 'HIT')
      return res.status(200).json({ success: true, hubs: cachedHubs })
    }
    const hubs = await Hub.find().sort({ city: 1, name: 1 }).lean()
    hubCache.set(ALL_HUBS_CACHE_KEY, hubs)
    res.set('X-Cache', 'MISS')
    return res.status(200).json({ success: true, hubs })
  } catch (error) {
    next(error)
  }
})

router.patch('/:id', authGuard, authorize('agent'), async (req, res, next) => {
  try {
    const hub = await Hub.findById(req.params.id)
    if (!hub) return res.status(404).json({ success: false, message: 'Hub not found.' })
    hub.isOperational = !hub.isOperational
    await hub.save()
    hubCache.del(ALL_HUBS_CACHE_KEY)
    return res.status(200).json({ success: true, hub })
  } catch (error) {
    next(error)
  }
})

export default router
