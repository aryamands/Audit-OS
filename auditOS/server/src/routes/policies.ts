import { Router, Response } from 'express'
import { z } from 'zod'
import { prisma } from '../db/prisma'
import { AuthRequest, requireAuth, requireRole } from '../middleware/auth'
import { requireEngagementAccess } from '../middleware/engagementGuard'
import { draftFindingNarrative } from '../services/copilot'

const router = Router()
router.use(requireAuth)

const PolicySchema = z.object({
  policyName: z.string().min(1).max(300),
  mappedControls: z.array(z.string()).optional().default([]),
  owner: z.string().min(1).max(200),
  status: z.enum(['NOT_STARTED', 'DRAFT', 'UNDER_REVIEW', 'APPROVED', 'ISSUED']).optional(),
  version: z.string().max(20).optional(),
  content: z.string().max(50000).optional(),
  reviewCycle: z.string().max(50).optional(),
  lastReviewed: z.string().datetime().optional().nullable(),
  nextReview: z.string().datetime().optional().nullable(),
  managerRemarks: z.string().max(2000).optional(),
})

router.get('/engagement/:engagementId', requireEngagementAccess, async (req: AuthRequest, res: Response) => {
  const policies = await prisma.policyDocument.findMany({
    where: { engagementId: req.params.engagementId },
    include: { createdByUser: { select: { name: true } } },
    orderBy: { policyName: 'asc' },
  })
  res.json(policies)
})

router.post('/engagement/:engagementId', requireEngagementAccess, async (req: AuthRequest, res: Response) => {
  const parsed = PolicySchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues })

  const d = parsed.data
  try {
    const policy = await prisma.policyDocument.create({
      data: {
        engagementId: req.params.engagementId,
        policyName: d.policyName,
        mappedControls: d.mappedControls,
        owner: d.owner,
        status: d.status ?? 'NOT_STARTED',
        version: d.version ?? '0.1',
        content: d.content,
        reviewCycle: d.reviewCycle ?? 'Annual',
        lastReviewed: d.lastReviewed ? new Date(d.lastReviewed) : null,
        nextReview: d.nextReview ? new Date(d.nextReview) : null,
        managerRemarks: d.managerRemarks,
        createdBy: req.user!.id,
      },
      include: { createdByUser: { select: { name: true } } },
    })
    res.status(201).json(policy)
  } catch {
    res.status(500).json({ error: 'Failed to create policy' })
  }
})

router.put('/engagement/:engagementId/:policyId', requireEngagementAccess, async (req: AuthRequest, res: Response) => {
  const parsed = PolicySchema.partial().safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues })

  const d = parsed.data
  const updateData: any = { ...d, updatedAt: new Date() }
  if (d.lastReviewed) updateData.lastReviewed = new Date(d.lastReviewed)
  if (d.nextReview) updateData.nextReview = new Date(d.nextReview)

  // Partner approval timestamp
  if (d.status === 'APPROVED' && req.user!.role === 'PARTNER') {
    updateData.partnerApprovedAt = new Date()
  }

  try {
    const policy = await prisma.policyDocument.update({
      where: { id: req.params.policyId },
      data: updateData,
      include: { createdByUser: { select: { name: true } } },
    })
    res.json(policy)
  } catch {
    res.status(500).json({ error: 'Failed to update policy' })
  }
})

router.delete('/engagement/:engagementId/:policyId', requireEngagementAccess, requireRole('MANAGER', 'PARTNER', 'ADMIN'), async (req: AuthRequest, res: Response) => {
  try {
    await prisma.policyDocument.delete({ where: { id: req.params.policyId } })
    res.json({ ok: true })
  } catch {
    res.status(500).json({ error: 'Failed to delete policy' })
  }
})

// Copilot draft for a policy
router.post('/engagement/:engagementId/:policyId/draft', requireEngagementAccess, requireRole('MANAGER', 'PARTNER'), async (req: AuthRequest, res: Response) => {
  const policy = await prisma.policyDocument.findUnique({ where: { id: req.params.policyId } })
  if (!policy) return res.status(404).json({ error: 'Policy not found' })

  try {
    // Re-use copilot service with policy context (safe metadata only)
    const draft = await draftFindingNarrative({
      controlRef: policy.mappedControls.join(', ') || 'General',
      controlName: policy.policyName,
      status: 'PARTIAL',
      severity: 'MEDIUM',
      auditorConclusion: `Draft policy document for: ${policy.policyName}`,
    })
    res.json({ content: `**Policy: ${policy.policyName}**\n\n**Purpose:** ${draft.finding}\n\n**Scope and Applicability:** This policy applies to all personnel...\n\n**Policy Statement:** ${draft.recommendation}` })
  } catch {
    res.status(500).json({ error: 'Copilot unavailable' })
  }
})

export default router
