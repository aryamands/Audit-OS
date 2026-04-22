import { Router, Response } from 'express'
import { z } from 'zod'
import { prisma } from '../db/prisma'
import { AuthRequest, requireAuth, requireRole } from '../middleware/auth'
import { requireEngagementAccess } from '../middleware/engagementGuard'
import { notifyEngagement } from '../services/notifications'

const router = Router()
router.use(requireAuth)

const FlagSchema = z.object({ controlId: z.string(), message: z.string().min(1).max(2000) })

router.get('/engagement/:engagementId', requireEngagementAccess, async (req: AuthRequest, res: Response) => {
  const flags = await prisma.flag.findMany({
    where: { engagementId: req.params.engagementId },
    include: { raisedByUser: { select: { name: true, role: true } } },
    orderBy: { createdAt: 'desc' },
  })
  res.json(flags)
})

router.post('/engagement/:engagementId', requireEngagementAccess, requireRole('MANAGER', 'PARTNER'), async (req: AuthRequest, res: Response) => {
  const parsed = FlagSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues })

  const flag = await prisma.flag.create({
    data: { engagementId: req.params.engagementId, raisedBy: req.user!.id, ...parsed.data },
    include: { raisedByUser: { select: { name: true } } },
  })

  // Notify all auditors on this engagement in real-time
  const pools = await prisma.engagementPool.findMany({
    where: { engagementId: req.params.engagementId, role: 'AUDITOR' },
  })
  notifyEngagement(pools.map(p => p.userId), {
    type: 'NEW_FLAG',
    payload: { flagId: flag.id, message: flag.message, controlId: flag.controlId, raisedBy: flag.raisedByUser.name },
  })

  res.status(201).json(flag)
})

router.patch('/:flagId/resolve', async (req: AuthRequest, res: Response) => {
  const flag = await prisma.flag.update({
    where: { id: req.params.flagId },
    data: { resolved: true, resolvedBy: req.user!.id },
  })
  res.json(flag)
})

export default router
