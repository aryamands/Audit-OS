import { Router, Request, Response } from 'express'
import { DEMO_USERS, signToken } from '../middleware/auth'

const router = Router()

// Demo-mode login — picks user from dropdown, issues JWT
router.post('/demo-login', (req: Request, res: Response) => {
  const { userId } = req.body
  const user = DEMO_USERS.find(u => u.id === userId)
  if (!user) return res.status(400).json({ error: 'Unknown demo user' })
  const token = signToken(user)
  res.cookie('token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 8 * 60 * 60 * 1000,
  })
  res.json({ user })
})

router.post('/logout', (_req: Request, res: Response) => {
  res.clearCookie('token')
  res.json({ ok: true })
})

router.get('/me', (req: Request, res: Response) => {
  const token = req.cookies?.token
  if (!token) return res.status(401).json({ error: 'Not logged in' })
  try {
    const jwt = require('jsonwebtoken')
    const user = jwt.verify(token, process.env.JWT_SECRET || 'dev-secret-change-in-prod')
    res.json({ user })
  } catch {
    res.status(401).json({ error: 'Invalid token' })
  }
})

router.get('/demo-users', (_req: Request, res: Response) => {
  res.json(DEMO_USERS)
})

export default router
