import express from 'express'
import cors from 'cors'
import requestLogger from './middleware/requestLogger.js'
import authRoutes from './routes/authRoutes.js'
import hubRoutes from './routes/hubRoutes.js'
import parcelRoutes from './routes/parcelRoutes.js'

const app = express()

app.use(requestLogger)
app.use(express.json({ limit: '20kb' }))
app.use((req, res, next) => cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' })(req, res, next))

app.use('/api/v1/auth', authRoutes)
app.use('/api/v1/hubs', hubRoutes)
app.use('/api/v1/parcels', parcelRoutes)

app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found.' })
})

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error)

  if (error?.name === 'ValidationError') {
    const errors = Object.values(error.errors || {}).map(item => item.message)
    return res.status(400).json({ success: false, message: 'Validation failed.', errors })
  }
  if (error?.code === 11000) {
    const field = Object.keys(error.keyPattern || {})[0]
    return res.status(409).json({ success: false, message: field === 'email' ? 'That email is already registered.' : 'A record with that value already exists.' })
  }
  if (error?.name === 'CastError') {
    return res.status(400).json({ success: false, message: `Invalid value for ${error.path}.` })
  }
  if (error instanceof SyntaxError && 'body' in error) {
    return res.status(400).json({ success: false, message: 'Request body must contain valid JSON.' })
  }

  const status = [400, 401, 403, 404, 409].includes(error?.status) ? error.status : 500
  const message = status === 500 ? 'An internal server error occurred.' : (error.message || 'Request failed.')
  return res.status(status).json({ success: false, message })
})

export default app
