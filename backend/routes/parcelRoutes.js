import { Router } from 'express'
import { randomInt } from 'node:crypto'
import authGuard from '../middleware/authGuard.js'
import authorize from '../middleware/authorize.js'
import validateParcel from '../middleware/validateParcel.js'
import Customer from '../models/Customer.js'
import Hub from '../models/Hub.js'
import Parcel from '../models/Parcel.js'
import parcelEvents from '../events/parcelEvents.js'

const router = Router()
const FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered']

async function makeTrackingId() {
  let trackingId
  do {
    trackingId = `SP${Date.now()}${randomInt(100000, 1000000)}`
  } while (await Parcel.exists({ trackingId }))
  return trackingId
}

router.post('/', authGuard, authorize('customer'), validateParcel, async (req, res, next) => {
  try {
    const { originHubId, destinationCity, weightKg, serviceType = 'standard' } = req.body
    if (!originHubId) return res.status(400).json({ success: false, message: 'originHubId is required.' })
    const originHub = await Hub.findById(originHubId)
    if (!originHub || !originHub.isOperational) {
      return res.status(400).json({ success: false, message: 'The selected pickup hub does not exist or is not operational.' })
    }
    const customer = await Customer.findById(req.user.id).select('email')
    if (!customer) return res.status(404).json({ success: false, message: 'Customer account not found.' })

    const multiplier = serviceType === 'express' ? 1.5 : 1
    const charge = Math.round((50 + 20 * weightKg) * multiplier)
    const parcel = await Parcel.create({
      trackingId: await makeTrackingId(),
      customerId: req.user.id,
      originHubId: originHub._id,
      destinationCity: destinationCity.trim(),
      weightKg,
      serviceType,
      charge,
      status: 'booked',
    })

    setImmediate(() => parcelEvents.emit('parcel-booked', {
      trackingId: parcel.trackingId,
      destinationCity: parcel.destinationCity,
      customerEmail: customer.email,
    }))
    return res.status(201).json({ success: true, message: 'Parcel booked.', parcel })
  } catch (error) {
    next(error)
  }
})

router.get('/my', authGuard, authorize('customer'), async (req, res, next) => {
  try {
    const parcels = await Parcel.find({ customerId: req.user.id })
      .populate('originHubId', 'name city')
      .sort({ createdAt: -1 })
      .lean()
    return res.status(200).json({ success: true, parcels })
  } catch (error) {
    next(error)
  }
})

router.patch('/:id/cancel', authGuard, async (req, res, next) => {
  try {
    const parcel = await Parcel.findById(req.params.id)
    if (!parcel) return res.status(404).json({ success: false, message: 'Parcel not found.' })
    if (String(parcel.customerId) !== req.user.id) {
      return res.status(403).json({ success: false, message: 'You can only cancel your own parcels.' })
    }
    if (parcel.status !== 'booked') {
      return res.status(400).json({ success: false, message: 'Only booked parcels can be cancelled.' })
    }
    parcel.status = 'cancelled'
    await parcel.save()
    return res.status(200).json({ success: true, message: 'Parcel cancelled.', parcel })
  } catch (error) {
    next(error)
  }
})

router.patch('/:id/status', authGuard, authorize('agent'), async (req, res, next) => {
  try {
    const parcel = await Parcel.findById(req.params.id)
    if (!parcel) return res.status(404).json({ success: false, message: 'Parcel not found.' })
    const currentIndex = FLOW.indexOf(parcel.status)
    const nextIndex = FLOW.indexOf(req.body?.status)
    if (currentIndex < 0 || nextIndex !== currentIndex + 1) {
      return res.status(400).json({ success: false, message: 'Parcel status can only move to the next step in the delivery flow.' })
    }
    parcel.status = FLOW[nextIndex]
    await parcel.save()
    return res.status(200).json({ success: true, message: 'Parcel status updated.', parcel })
  } catch (error) {
    next(error)
  }
})

export default router
