import { Router } from 'express'
import { currentUser, logout, verifyWidget } from '../controllers/authController.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()
router.post('/verify-widget', verifyWidget)
router.post('/logout', logout)
router.get('/me', requireAuth, currentUser)
export default router
