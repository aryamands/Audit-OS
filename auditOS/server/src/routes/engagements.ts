import { Router, Response } from 'express'
import { z } from 'zod'
import { prisma } from '../db/prisma'
import { AuthRequest, requireAuth, requireRole } from '../middleware/auth'
import { requireEngagementAccess } from '../middleware/engagementGuard'

const router = Router()

const CreateEngagementSchema = z.object({
  clientName: z.string().min(2).max(200),
  frameworks: z.array(z.string()).min(1),
  startDate: z.string().datetime(),
  targetDate: z.string().datetime(),
  teamMembers: z.array(z.object({ userId: z.string(), role: z.enum(['AUDITOR', 'MANAGER', 'PARTNER']) })).optional(),
})

router.use(requireAuth)

// List all engagements for current user
router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const pools = await prisma.engagementPool.findMany({
      where: { userId: req.user!.id },
      include: {
        engagement: {
          include: {
            pools: { include: { user: { select: { id: true, name: true, role: true } } } },
            _count: { select: { controlResponses: true, flags: true, evidence: true } },
          },
        },
      },
    })
    const engagements = pools.map(p => ({ ...p.engagement, myRole: p.role }))
    res.json(engagements)
  } catch (e) {
    res.status(500).json({ error: 'Failed to fetch engagements' })
  }
})

// Get single engagement
router.get('/:engagementId', requireEngagementAccess, async (req: AuthRequest, res: Response) => {
  try {
    const engagement = await prisma.engagement.findUnique({
      where: { id: req.params.engagementId },
      include: {
        pools: { include: { user: { select: { id: true, name: true, role: true, email: true } } } },
        _count: { select: { controlResponses: true, evidence: true, flags: true } },
      },
    })
    res.json(engagement)
  } catch {
    res.status(500).json({ error: 'Failed to fetch engagement' })
  }
})

// Create engagement (Manager/Partner only)
router.post('/', requireRole('MANAGER', 'PARTNER', 'ADMIN'), async (req: AuthRequest, res: Response) => {
  const parsed = CreateEngagementSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues })

  const { clientName, frameworks, startDate, targetDate, teamMembers = [] } = parsed.data
  const code = `${clientName.slice(0, 4).toUpperCase().replace(/\s/g, '')}-ISO-${new Date().getFullYear()}-${Date.now().toString().slice(-4)}`

  try {
    const engagement = await prisma.engagement.create({
      data: {
        clientName,
        engagementCode: code,
        frameworks,
        startDate: new Date(startDate),
        targetDate: new Date(targetDate),
        createdBy: req.user!.id,
        pools: {
          create: [
            { userId: req.user!.id, role: req.user!.role as any },
            ...teamMembers.map(m => ({ userId: m.userId, role: m.role })),
          ],
        },
      },
      include: { pools: { include: { user: { select: { id: true, name: true } } } } },
    })

    await prisma.auditLogEntry.create({
      data: { engagementId: engagement.id, userId: req.user!.id, action: 'CREATE_ENGAGEMENT', target: engagement.engagementCode },
    })

    res.status(201).json(engagement)
  } catch (e: any) {
    if (e.code === 'P2002') return res.status(409).json({ error: 'Engagement code already exists' })
    res.status(500).json({ error: 'Failed to create engagement' })
  }
})

// Stats for manager dashboard
router.get('/:engagementId/stats', requireEngagementAccess, async (req: AuthRequest, res: Response) => {
  const { engagementId } = req.params
  const [responses, flags, evidence] = await Promise.all([
    prisma.controlResponse.groupBy({ by: ['status'], where: { engagementId }, _count: true }),
    prisma.flag.count({ where: { engagementId, resolved: false } }),
    prisma.evidence.count({ where: { engagementId } }),
  ])
  const total = 100
  const statusMap = Object.fromEntries(responses.map(r => [r.status, r._count]))
  res.json({
    total,
    compliant: statusMap['COMPLIANT'] || 0,
    partial: statusMap['PARTIAL'] || 0,
    nonCompliant: statusMap['NON_COMPLIANT'] || 0,
    inProgress: statusMap['IN_PROGRESS'] || 0,
    notStarted: total - Object.values(statusMap).reduce((a, b) => a + b, 0),
    openFlags: flags,
    evidenceCount: evidence,
  })
})

export default router
