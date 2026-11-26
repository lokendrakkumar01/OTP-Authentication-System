import 'dotenv/config'
import app from './app.js'
import { connectDatabase } from './config/database.js'

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error('Set JWT_SECRET to at least 32 characters in backend/.env')
  process.exit(1)
}

try {
  await connectDatabase()
  const port = Number(process.env.PORT || 5000)
  app.listen(port, () => console.log(`API listening at http://localhost:${port}`))
} catch (error) {
  console.error('Could not start the API:', error.message)
  process.exit(1)
}
