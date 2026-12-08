import assert from 'node:assert/strict'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'
import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'
import Customer from './models/Customer.js'
import Parcel from './models/Parcel.js'

const directory = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.join(directory, '.env') })
const base = `http://127.0.0.1:${process.env.PORT || 5000}/api/v1`
const suffix = `${Date.now()}${Math.floor(Math.random() * 10000)}`
const email = `codex-task-check-${suffix}@example.invalid`
let customerId
const checks = []

async function request(route, { method = 'GET', token, body } = {}) {
  const response = await fetch(`${base}${route}`, {
    method,
    headers: {
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  return { status: response.status, body: await response.json(), headers: response.headers }
}

function expectStatus(name, response, status) {
  assert.equal(response.status, status, `${name} expected ${status}, got ${response.status}: ${JSON.stringify(response.body)}`)
  checks.push(name)
}

try {
  const health = await fetch(base.replace('/api/v1', '/api/v1/hubs'))
  assert.equal(health.status, 200)
  const hubResult = await health.json()
  assert.equal(hubResult.success, true)
  assert.ok(Array.isArray(hubResult.hubs) && hubResult.hubs.length >= 3)
  assert.equal(health.headers.get('x-cache'), 'MISS')
  const warmHubList = await fetch(`${base}/hubs`)
  assert.equal(warmHubList.headers.get('x-cache'), 'HIT')
  const activeHub = hubResult.hubs.find(hub => hub.isOperational)
  assert.ok(activeHub, 'At least one seeded hub must be operational')
  checks.push('public hub list')

  const register = await request('/auth/register', {
    method: 'POST',
    body: { name: 'Task Verification', email, password: 'SwiftParcel-Check-2026', role: 'agent' },
  })
  expectStatus('register ignores client role', register, 201)
  assert.equal(register.body.customer.role, 'customer')
  assert.equal(Object.hasOwn(register.body.customer, 'password'), false)
  customerId = register.body.customer.id

  const duplicate = await request('/auth/register', {
    method: 'POST',
    body: { name: 'Task Verification', email, password: 'SwiftParcel-Check-2026' },
  })
  expectStatus('duplicate registration returns 409', duplicate, 409)

  const badLogin = await request('/auth/login', { method: 'POST', body: { email, password: 'incorrect' } })
  expectStatus('bad credentials return 401', badLogin, 401)
  const login = await request('/auth/login', { method: 'POST', body: { email, password: 'SwiftParcel-Check-2026' } })
  expectStatus('login returns token', login, 200)
  assert.ok(login.body.token)
  assert.equal(Object.hasOwn(login.body.customer, 'password'), false)
  const customerToken = login.body.token

  const noAuth = await request('/parcels/my')
  expectStatus('protected route returns 401', noAuth, 401)
  const invalidBody = await request('/parcels', { method: 'POST', token: customerToken, body: { originHubId: activeHub._id, weightKg: '2' } })
  expectStatus('parcel validation returns 400', invalidBody, 400)

  const create = async () => request('/parcels', {
    method: 'POST', token: customerToken,
    body: { originHubId: activeHub._id, destinationCity: 'Mumbai', weightKg: 2, serviceType: 'express', charge: 1 },
  })
  const firstBooking = await create()
  expectStatus('booking returns 201', firstBooking, 201)
  assert.equal(firstBooking.body.parcel.charge, 135)
  assert.match(firstBooking.body.parcel.trackingId, /^SP\d+$/)
  const firstId = firstBooking.body.parcel._id

  const myParcels = await request('/parcels/my', { token: customerToken })
  expectStatus('customer parcel list returns 200', myParcels, 200)
  assert.ok(myParcels.body.parcels.some(parcel => parcel._id === firstId))

  const otherCustomerToken = jwt.sign({ id: new mongoose.Types.ObjectId().toString(), role: 'customer' }, process.env.JWT_SECRET, { expiresIn: '1h' })
  const ownerCheck = await request(`/parcels/${firstId}/cancel`, { method: 'PATCH', token: otherCustomerToken })
  expectStatus('non-owner cancel returns 403', ownerCheck, 403)

  const customerHubPatch = await request(`/hubs/${activeHub._id}`, { method: 'PATCH', token: customerToken })
  expectStatus('customer is blocked from agent route', customerHubPatch, 403)

  await mongoose.connect(process.env.MONGO_URI)
  await Customer.updateOne({ _id: customerId }, { $set: { role: 'agent' } })
  await mongoose.disconnect()
  const agentLogin = await request('/auth/login', { method: 'POST', body: { email, password: 'SwiftParcel-Check-2026' } })
  expectStatus('agent login reflects the MongoDB role', agentLogin, 200)
  assert.equal(agentLogin.body.customer.role, 'agent')
  const agentToken = agentLogin.body.token
  const cacheSamples = { miss: [], hit: [] }
  for (let sample = 0; sample < 3; sample += 1) {
    const hubToggle = await request(`/hubs/${activeHub._id}`, { method: 'PATCH', token: agentToken })
    expectStatus(`agent invalidates hub cache (${sample + 1})`, hubToggle, 200)
    const startMiss = performance.now()
    const miss = await fetch(`${base}/hubs`)
    const missBody = await miss.json()
    cacheSamples.miss.push(performance.now() - startMiss)
    assert.equal(miss.headers.get('x-cache'), 'MISS')
    assert.equal(missBody.hubs.find(hub => hub._id === activeHub._id).isOperational, hubToggle.body.hub.isOperational)
    const startHit = performance.now()
    const hit = await fetch(`${base}/hubs`)
    await hit.json()
    cacheSamples.hit.push(performance.now() - startHit)
    assert.equal(hit.headers.get('x-cache'), 'HIT')
    const hubRestore = await request(`/hubs/${activeHub._id}`, { method: 'PATCH', token: agentToken })
    expectStatus(`agent restores hub and invalidates cache (${sample + 1})`, hubRestore, 200)
    assert.equal(hubRestore.body.hub.isOperational, activeHub.isOperational)
  }

  const secondBooking = await create()
  expectStatus('second booking returns 201', secondBooking, 201)
  const secondId = secondBooking.body.parcel._id
  const skipped = await request(`/parcels/${secondId}/status`, { method: 'PATCH', token: agentToken, body: { status: 'out-for-delivery' } })
  expectStatus('skipped status returns 400', skipped, 400)
  const forward = await request(`/parcels/${secondId}/status`, { method: 'PATCH', token: agentToken, body: { status: 'in-transit' } })
  expectStatus('agent advances status', forward, 200)
  const transitCancel = await request(`/parcels/${secondId}/cancel`, { method: 'PATCH', token: customerToken })
  expectStatus('in-transit parcel cannot be cancelled', transitCancel, 400)

  const cancel = await request(`/parcels/${firstId}/cancel`, { method: 'PATCH', token: customerToken })
  expectStatus('owner cancels booked parcel', cancel, 200)
  assert.equal(cancel.body.parcel.status, 'cancelled')
  const repeatCancel = await request(`/parcels/${firstId}/cancel`, { method: 'PATCH', token: customerToken })
  expectStatus('repeat cancellation returns 400', repeatCancel, 400)
  const missing = await request('/route-that-does-not-exist')
  expectStatus('unknown route returns 404', missing, 404)

  await new Promise(resolve => setTimeout(resolve, 2200))
  console.log(`[SMOKE] Passed ${checks.length} API checks.`)
  const average = values => (values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(2)
  console.log(`[CACHE] MISS ${cacheSamples.miss.map(value => value.toFixed(2)).join(', ')} ms (avg ${average(cacheSamples.miss)} ms)`)
  console.log(`[CACHE] HIT  ${cacheSamples.hit.map(value => value.toFixed(2)).join(', ')} ms (avg ${average(cacheSamples.hit)} ms)`)
} catch (error) {
  console.error(`[SMOKE] Failed: ${error.message}`)
  process.exitCode = 1
} finally {
  if (customerId) {
    await mongoose.connect(process.env.MONGO_URI)
    await Parcel.deleteMany({ customerId })
    await Customer.deleteOne({ _id: customerId })
    await mongoose.disconnect()
  }
}
