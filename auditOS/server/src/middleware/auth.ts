import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import { prisma } from '../db/prisma'

export interface AuthRequest extends Request {
  user?: { id: string; role: string; email: string; name: string }
}

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-in-prod'

// Demo mode: mock AD login — dropdown role switcher
export const DEMO_USERS = [
  { id: 'user-auditor-1', email: 'riya.sharma@kpmg.com', name: 'Riya Sharma', role: 'AUDITOR' },
  { id: 'user-auditor-2', email: 'arjun.mehta@kpmg.com', name: 'Arjun Mehta', role: 'AUDITOR' },
  { id: 'user-manager-1', email: 'priya.nair@kpmg.com', name: 'Priya Nair', role: 'MANAGER' },
  { id: 'user-partner-1', email: 'vikram.das@kpmg.com', name: 'Vikram Das', role: 'PARTNER' },
]

export function signToken(payload: object): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '8h' })
}

export function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const token = req.cookies?.token || req.headers.authorization?.split(' ')[1]
  if (!token) return res.status(401).json({ error: 'Unauthorised' })
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as AuthRequest['user']
    req.user = decoded
    next()
  } catch {
    res.status(401).json({ error: 'Invalid token' })
  }
}

export function requireRole(...roles: string[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Forbidden' })
    }
    next()
  }
}
