import mongoose from 'mongoose'

export default async function connectDB() {
  const uri = process.env.MONGO_URI
  if (!uri) throw new Error('MONGO_URI is missing from backend/.env')
  await mongoose.connect(uri)
  console.log(`[DB] Connected to ${mongoose.connection.name}`)
}
