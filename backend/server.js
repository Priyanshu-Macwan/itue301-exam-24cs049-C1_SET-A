import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import dotenv from 'dotenv'
import app from './app.js'
import connectDB from './db/connect.js'
import './listeners/notificationListener.js'

const directory = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.join(directory, '.env') })

export async function startServer() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 24) {
    throw new Error('Set JWT_SECRET to a random secret of at least 24 characters in backend/.env')
  }
  await connectDB()
  const port = Number(process.env.PORT) || 5000
  return app.listen(port, '0.0.0.0', () => console.log(`[API] SwiftParcel listening on port ${port}`))
}

const invokedPath = process.argv[1] ? pathToFileURL(path.resolve(process.argv[1])).href : ''
if (invokedPath === import.meta.url) {
  startServer().catch(error => {
    console.error(`[API] Startup failed: ${error.message}`)
    process.exitCode = 1
  })
}
