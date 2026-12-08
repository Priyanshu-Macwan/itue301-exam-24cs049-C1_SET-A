import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'
import mongoose from 'mongoose'
import Hub from './models/Hub.js'

const directory = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.join(directory, '.env') })

const hubs = [
  { name: 'Ahmedabad Central', city: 'Ahmedabad', pincode: '380009', isOperational: true },
  { name: 'Vadodara Hub', city: 'Vadodara', pincode: '390001', isOperational: true },
  { name: 'Surat Hub', city: 'Surat', pincode: '395003', isOperational: false },
]

try {
  await mongoose.connect(process.env.MONGO_URI)
  for (const hub of hubs) {
    await Hub.updateOne({ name: hub.name }, { $set: hub }, { upsert: true, runValidators: true })
  }
  console.log(`[SEED] Upserted ${hubs.length} hubs into the Hub collection.`)
} catch (error) {
  console.error(`[SEED] Failed: ${error.message}`)
  process.exitCode = 1
} finally {
  await mongoose.disconnect()
}
