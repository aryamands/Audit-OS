import { Router, Response } from 'express'
import { z } from 'zod'
import { prisma } from '../db/prisma'
import { AuthRequest, requireAuth, requireRole } from '../middleware/auth'
import { requireEngagementAccess } from '../middleware/engagementGuard'

const router = Router()
router.use(requireAuth)

router.get('/engagement/:engagementId', requireEngagementAccess, async (req: AuthRequest, res: Response) => {
  const approvals = await prisma.phaseApproval.findMany({
    where: { engagementId: req.params.engagementId },
    include: { approvedByUser: { select: { name: true, role: true } } },
    orderBy: { approvedAt: 'desc' },
  })
  res.json(approvals)
})

const ApproveSchema = z.object({
  phase: z.number().int().min(1).max(11),
  remarks: z.string().max(2000).optional(),
})

router.post('/engagement/:engagementId', requireEngagementAccess, requireRole('MANAGER', 'PARTNER'), async (req: AuthRequest, res: Response) => {
  const parsed = ApproveSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues })

  const approval = await prisma.phaseApproval.create({
    data: {
      engagementId: req.params.engagementId,
      approvedBy: req.user!.id,
      role: req.user!.role as any,
      phase: parsed.data.phase,
      remarks: parsed.data.remarks,
    },
    include: { approvedByUser: { select: { name: true } } },
  })
  await prisma.auditLogEntry.create({
    data: { engagementId: req.params.engagementId, userId: req.user!.id, action: 'APPROVE_PHASE', target: `Phase ${parsed.data.phase}` },
  })
  res.status(201).json(approval)
})

export default router
