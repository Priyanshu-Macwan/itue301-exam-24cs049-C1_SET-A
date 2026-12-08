const SERVICE_TYPES = ['standard', 'express']

export default function validateParcel(req, res, next) {
  const { destinationCity, weightKg, serviceType } = req.body || {}
  const errors = []
  if (typeof destinationCity !== 'string' || !destinationCity.trim()) errors.push('destinationCity must be a non-empty string.')
  if (typeof weightKg !== 'number' || !Number.isFinite(weightKg)) errors.push('weightKg must be a number.')
  else if (weightKg < 0.1 || weightKg > 30) errors.push('weightKg must be between 0.1 and 30.')
  if (serviceType !== undefined && !SERVICE_TYPES.includes(serviceType)) errors.push('serviceType must be standard or express.')
  if (errors.length) return res.status(400).json({ success: false, message: 'Parcel details are invalid.', errors })
  next()
}
