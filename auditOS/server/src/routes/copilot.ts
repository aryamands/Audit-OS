import { Router, Response } from 'express'
import { z } from 'zod'
import { prisma } from '../db/prisma'
import { AuthRequest, requireAuth, requireRole } from '../middleware/auth'
import { requireEngagementAccess } from '../middleware/engagementGuard'
import { callCopilot, CopilotPayload } from '../services/copilot'
import { processChat } from '../services/chatAgent'

const router = Router()
router.use(requireAuth)
const prismaAny = prisma as any

// ── Rate limiter: 20 calls / user / hour / engagement ─────────────────────────
const rateLimitStore = new Map<string, { count: number; windowStart: number }>()

function checkRateLimit(userId: string, engagementId: string): boolean {
  const key = `${userId}:${engagementId}`
  const now = Date.now()
  const entry = rateLimitStore.get(key)
  if (!entry || now - entry.windowStart > 3600_000) {
    rateLimitStore.set(key, { count: 1, windowStart: now })
    return true
  }
  if (entry.count >= 20) return false
  entry.count++
  return true
}

// ── POST /api/copilot/command ─────────────────────────────────────────────────
const CommandSchema = z.object({
  engagementId: z.string(),
  intent: z.enum(['WRITE_OBSERVATION', 'WRITE_FINDING', 'DRAFT_RECOMMENDATION',
    'FILL_GAP_ANALYSIS', 'WRITE_MANAGER_REMARK', 'DRAFT_EXEC_SUMMARY',
    'GENERATE_SOA', 'CREATE_RISK_ENTRY', 'DRAFT_MRM', 'TRAINING_AGENDA']),
  outputFormat: z.enum(['KPMG_OBSERVATION', 'KPMG_FINDING', 'KPMG_EXEC_SUMMARY',
    'KPMG_MANAGER_REMARK', 'KPMG_POLICY_DRAFT', 'MRM_SLIDE_TEXT']),
  targetField: z.string(),
  controlRef: z.string().optional(),
  controlName: z.string().optional(),
  controlStatus: z.string().optional(),
  severity: z.string().optional(),
  isoRequirementText: z.string().max(1000).optional(),
  newIn2022: z.boolean().optional(),
  auditorRemarksText: z.string().max(500).optional(),
  gapType: z.string().optional(),
  controlStatusSummary: z.array(z.object({ ref: z.string(), name: z.string(), status: z.string() })).optional(),
  ncrSummary: z.array(z.object({ ncrNumber: z.string(), controlName: z.string(), severity: z.string() })).optional(),
  maturityScore: z.number().optional(),
  criticalCount: z.number().optional(),
  highCount: z.number().optional(),
})

router.post('/command', requireEngagementAccess, async (req: AuthRequest, res: Response) => {
  const parsed = CommandSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues })

  const { engagementId, ...rest } = parsed.data

  // Rate limit check
  if (!checkRateLimit(req.user!.id, engagementId)) {
    return res.status(429).json({ error: 'Rate limit exceeded: 20 Copilot calls per hour per engagement' })
  }

  const payload: CopilotPayload = {
    ...rest,
    requestedBy: req.user!.id,
    role: req.user!.role as 'AUDITOR' | 'MANAGER' | 'PARTNER',
  }

  try {
    const result = await callCopilot(payload)

    // Insert-only audit log — no update/delete routes
    const log = await prismaAny.copilotAuditLog.create({
      data: {
        engagementId,
        userId: req.user!.id,
        role: req.user!.role,
        intent: payload.intent,
        controlRef: payload.controlRef,
        targetField: payload.targetField,
        payloadHash: result.payloadHash,
        accepted: false,
        editedAfter: false,
      },
    })

    res.json({ draft: result.draft, logId: log.id })
  } catch (err) {
    console.error('[Copilot] command error:', err)
    res.status(500).json({ error: 'Copilot unavailable' })
  }
})

// ── POST /api/copilot/accept ──────────────────────────────────────────────────
const AcceptSchema = z.object({
  logId: z.string(),
  engagementId: z.string(),
  controlId: z.string().optional(),
  targetField: z.string(),
  editedAfter: z.boolean().optional().default(false),
})

router.post('/accept', requireEngagementAccess, async (req: AuthRequest, res: Response) => {
  const parsed = AcceptSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues })

  const { logId, engagementId, controlId, targetField, editedAfter } = parsed.data

  // Update audit log (accepted only — never delete)
  await prismaAny.copilotAuditLog.update({
    where: { id: logId },
    data: { accepted: true, editedAfter },
  })

  // If targeting a ControlResponse field, mark as AI-assisted (permanent)
  if (controlId && (targetField === 'auditorRemarks' || targetField === 'managerRemarks')) {
    const isAuditorField = targetField === 'auditorRemarks'
    await prisma.controlResponse.updateMany({
      where: { engagementId, controlId },
      data: isAuditorField
        ? { auditorRemarksAiAssisted: true, auditorRemarksAiAt: new Date(), auditorRemarksAiBy: req.user!.id }
        : { managerRemarksAiAssisted: true, managerRemarksAiAt: new Date() },
    } as any)
  }

  res.json({ ok: true })
})

// ── GET /api/copilot/usage/:engagementId ─────────────────────────────────────
async function usageHandler(req: AuthRequest, res: Response) {
  const { engagementId } = req.params

  const logs = await prismaAny.copilotAuditLog.findMany({
    where: { engagementId },
    orderBy: { timestamp: 'desc' },
  })

  // AI-assisted control responses
  const aiResponses = await prisma.controlResponse.findMany({
    where: { engagementId, auditorRemarksAiAssisted: true } as any,
    select: {
      controlId: true,
      auditorRemarksAiAssisted: true,
      auditorRemarksAiAt: true,
      auditorRemarksAiBy: true,
      control: { select: { clauseRef: true, controlName: true } },
      updatedByUser: { select: { name: true } },
    } as any,
  })

  const totalCalls = logs.length
  const accepted = logs.filter((l: any) => l.accepted).length
  const byIntent = logs.reduce((acc: Record<string, number>, l: any) => { acc[l.intent] = (acc[l.intent] || 0) + 1; return acc }, {} as Record<string, number>)

  res.json({ totalCalls, accepted, byIntent, aiResponses, logs: logs.slice(0, 50) })
}

router.get('/usage/:engagementId', requireRole('MANAGER', 'PARTNER', 'ADMIN'), requireEngagementAccess, usageHandler)
router.get('/engagements/:engagementId/copilot-usage', requireRole('MANAGER', 'PARTNER', 'ADMIN'), requireEngagementAccess, usageHandler)

// ── POST /api/copilot/chat ────────────────────────────────────────────────────
const ChatSchema = z.object({
  engagementId: z.string(),
  message: z.string().min(1).max(2000),
  history: z.array(z.object({ role: z.enum(['user', 'assistant']), content: z.string() })).max(20).default([]),
})

router.post('/chat', async (req: AuthRequest, res: Response) => {
  const parsed = ChatSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues })

  const { engagementId, message, history } = parsed.data

  try {
    const result = await processChat(engagementId, req.user!.id, req.user!.role, message, history)
    res.json(result)
  } catch (err: any) {
    console.error('[Chat] error:', err)
    res.status(500).json({ error: err.message || 'Chat unavailable' })
  }
})

export default router
