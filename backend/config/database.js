import mongoose from 'mongoose'

export async function connectDatabase() {
  if (!process.env.MONGODB_URI) {
    console.warn('MONGODB_URI is not configured; database-backed sign-in is unavailable.')
    return false
  }
  await mongoose.connect(process.env.MONGODB_URI)
  console.log('MongoDB connected')
  return true
}
