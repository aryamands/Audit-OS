import { Router, Response } from 'express'
import { z } from 'zod'
import { prisma } from '../db/prisma'
import { AuthRequest, requireAuth } from '../middleware/auth'
import { requireEngagementAccess } from '../middleware/engagementGuard'

const router = Router()
router.use(requireAuth)

const NCRSchema = z.object({
  controlId: z.string().min(1),
  finding: z.string().min(1).max(2000),
  severity: z.enum(['MAJOR', 'MINOR', 'OBSERVATION']),
  evidence: z.string().min(1).max(2000),
  rootCause: z.string().max(2000).optional(),
  correctiveAction: z.string().max(2000).optional(),
  preventiveAction: z.string().max(2000).optional(),
  responsiblePerson: z.string().max(200).optional(),
  targetDate: z.string().datetime().optional().nullable(),
  status: z.enum(['OPEN', 'IN_PROGRESS', 'CLOSED', 'VERIFIED']).optional(),
})

router.get('/engagement/:engagementId', requireEngagementAccess, async (req: AuthRequest, res: Response) => {
  const ncrs = await prisma.nCR.findMany({
    where: { engagementId: req.params.engagementId },
    include: { raisedByUser: { select: { name: true } } },
    orderBy: { createdAt: 'desc' },
  })
  res.json(ncrs)
})

router.post('/engagement/:engagementId', requireEngagementAccess, async (req: AuthRequest, res: Response) => {
  const parsed = NCRSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues })

  const { engagementId } = req.params
  const count = await prisma.nCR.count({ where: { engagementId } })
  const ncrNumber = `NCR-${String(count + 1).padStart(3, '0')}`

  const d = parsed.data
  try {
    const ncr = await prisma.nCR.create({
      data: {
        engagementId,
        ncrNumber,
        controlId: d.controlId,
        finding: d.finding,
        severity: d.severity,
        evidence: d.evidence,
        rootCause: d.rootCause,
        correctiveAction: d.correctiveAction,
        preventiveAction: d.preventiveAction,
        responsiblePerson: d.responsiblePerson,
        targetDate: d.targetDate ? new Date(d.targetDate) : null,
        status: d.status ?? 'OPEN',
        raisedBy: req.user!.id,
      },
      include: { raisedByUser: { select: { name: true } } },
    })
    res.status(201).json(ncr)
  } catch {
    res.status(500).json({ error: 'Failed to create NCR' })
  }
})

router.put('/engagement/:engagementId/:ncrId', requireEngagementAccess, async (req: AuthRequest, res: Response) => {
  const parsed = NCRSchema.partial().safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues })

  const d = parsed.data
  const updateData: any = { ...d }
  if (d.targetDate) updateData.targetDate = new Date(d.targetDate)

  try {
    const ncr = await prisma.nCR.update({
      where: { id: req.params.ncrId },
      data: updateData,
      include: { raisedByUser: { select: { name: true } } },
    })
    res.json(ncr)
  } catch {
    res.status(500).json({ error: 'Failed to update NCR' })
  }
})

export default router
