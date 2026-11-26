import express from 'express'
import helmet from 'helmet'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import mongoose from 'mongoose'
import { rateLimit } from 'express-rate-limit'
import authRoutes from './routes/authRoutes.js'

const app = express()
app.use(helmet())
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173', credentials: true }))
app.use(express.json({ limit: '10kb' }))
app.use(cookieParser())
app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'verity-auth-api', database: mongoose.connection.readyState === 1 ? 'connected' : 'not connected', msg91: Boolean(process.env.MSG91_AUTH_KEY && process.env.MSG91_WIDGET_ID) ? 'configured' : 'needs configuration' }))
app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-8', legacyHeaders: false }), authRoutes)
app.use((error, _req, res, _next) => {
  console.error(error)
  const configurationError = error.message?.includes('Set MSG91_AUTH_KEY') || error.message?.includes('MSG91 rejected the backend Auth Key')
  const message = configurationError ? error.message : 'The server could not complete this request.'
  res.status(error.status || (configurationError ? 503 : 500)).json({ message })
})

export default app
