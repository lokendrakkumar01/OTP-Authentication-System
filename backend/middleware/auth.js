import jwt from 'jsonwebtoken'

export function requireAuth(req, res, next) {
  const token = req.cookies?.session
  if (!token) return res.status(401).json({ message: 'Please sign in to continue.' })
  try {
    req.auth = jwt.verify(token, process.env.JWT_SECRET)
    return next()
  } catch {
    return res.status(401).json({ message: 'Your session expired. Please sign in again.' })
  }
}
