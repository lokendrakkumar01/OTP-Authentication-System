import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'
import User from '../models/User.js'
import { verifyMsg91AccessToken } from '../services/msg91.js'

const cookieOptions = () => ({
  httpOnly: true,
  secure: process.env.COOKIE_SECURE === 'true',
  sameSite: 'lax',
  path: '/',
  maxAge: 7 * 24 * 60 * 60 * 1000,
})

export async function verifyWidget(req, res, next) {
  try {
    if (mongoose.connection.readyState !== 1) return res.status(503).json({ message: 'Database is unavailable. Set MONGODB_URI in backend/.env and restart the API.' })
    const { accessToken } = req.body || {}
    if (typeof accessToken !== 'string' || accessToken.length < 20 || accessToken.length > 4096) return res.status(400).json({ message: 'A valid MSG91 access token is required.' })
    const verifiedIdentifier = await verifyMsg91AccessToken(accessToken)
    const phone = verifiedIdentifier.replace(/\D/g, '')
    if (!/^91[6-9]\d{9}$/.test(phone)) return res.status(400).json({ message: 'The verified contact is not a supported Indian mobile number.' })
    if (process.env.MSG91_WIDGET_ID && req.body.widgetId !== process.env.MSG91_WIDGET_ID) return res.status(403).json({ message: 'Unexpected MSG91 widget.' })
    const user = await User.findOneAndUpdate({ phone }, { $set: { lastLoginAt: new Date() } }, { new: true, upsert: true, runValidators: true })
    const session = jwt.sign({ sub: user.id, phone: user.phone }, process.env.JWT_SECRET, { expiresIn: '7d' })
    res.cookie('session', session, cookieOptions()).json({ user: { id: user.id, phone: user.phone } })
  } catch (error) { next(error) }
}

export function logout(_req, res) {
  res.clearCookie('session', { httpOnly: true, secure: process.env.COOKIE_SECURE === 'true', sameSite: 'lax', path: '/' })
  res.json({ message: 'Signed out.' })
}

export async function currentUser(req, res, next) {
  try {
    const user = await User.findById(req.auth.sub).select('phone')
    if (!user) return res.status(401).json({ message: 'Your account could not be found. Please sign in again.' })
    res.json({ user: { id: user.id, phone: user.phone } })
  } catch (error) { next(error) }
}
