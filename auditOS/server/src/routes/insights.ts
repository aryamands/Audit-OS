import { Router, Response } from 'express'
import { z } from 'zod'
import { prisma } from '../db/prisma'
import { AuthRequest, requireAuth } from '../middleware/auth'

const router = Router()
router.use(requireAuth)

router.get('/control/:controlId', async (req: AuthRequest, res: Response) => {
  const insights = await prisma.kBInsight.findMany({
    where: { controlId: req.params.controlId },
    include: { contributedByUser: { select: { name: true } } },
    orderBy: { createdAt: 'desc' },
  })
  res.json(insights)
})

router.get('/', async (req: AuthRequest, res: Response) => {
  const { section, severity, industry } = req.query
  const insights = await prisma.kBInsight.findMany({
    where: {
      ...(severity ? { severity: severity as any } : {}),
      ...(industry ? { industry: industry as string } : {}),
      ...(section ? { control: { section: { contains: section as string } } } : {}),
    },
    include: {
      control: { select: { clauseRef: true, controlName: true, section: true } },
      contributedByUser: { select: { name: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
  })
  res.json(insights)
})

const InsightSchema = z.object({
  controlId: z.string(),
  gapType: z.string().min(1).max(100),
  technique: z.string().min(1).max(2000),
  firstQuestion: z.string().min(1).max(1000),
  severity: z.enum(['ADVISORY', 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
  industry: z.string().max(100).optional().default('General'),
})

router.post('/', async (req: AuthRequest, res: Response) => {
  const parsed = InsightSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues })
  const insight = await prisma.kBInsight.create({
    data: { ...parsed.data, contributedBy: req.user!.id },
    include: { control: { select: { clauseRef: true, controlName: true } } },
  })
  res.status(201).json(insight)
})

export default router
