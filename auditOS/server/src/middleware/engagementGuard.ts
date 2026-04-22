import { Response, NextFunction } from 'express'
import { AuthRequest } from './auth'
import { prisma } from '../db/prisma'

export function requireEngagementAccess(req: AuthRequest, res: Response, next: NextFunction) {
  const engagementId = req.params.engagementId || req.body.engagementId
  if (!engagementId || !req.user) return res.status(400).json({ error: 'Missing engagement' })

  prisma.engagementPool.findFirst({
    where: { engagementId, userId: req.user.id },
  }).then(pool => {
    if (!pool) return res.status(403).json({ error: 'Not assigned to this engagement' })
    next()
  }).catch(() => res.status(500).json({ error: 'Server error' }))
}
