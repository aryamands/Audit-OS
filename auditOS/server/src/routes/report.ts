import { Router, Response } from 'express'
import { prisma } from '../db/prisma'
import { AuthRequest, requireAuth, requireRole } from '../middleware/auth'
import { requireEngagementAccess } from '../middleware/engagementGuard'
import { generateEngagementReport } from '../services/docxGenerator'
import { generateEngagementXlsx } from '../services/xlsxGenerator'
import { generateWeeklyDeck } from '../services/weeklyDeck'
import { draftFindingNarrative } from '../services/copilot'

const router = Router()
router.use(requireAuth)

// Generate DOCX report
router.get('/engagement/:engagementId/docx', requireEngagementAccess, async (req: AuthRequest, res: Response) => {
  try {
    const buffer = await generateEngagementReport(req.params.engagementId)
    const eng = await prisma.engagement.findUnique({ where: { id: req.params.engagementId }, select: { engagementCode: true } })
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document')
    res.setHeader('Content-Disposition', `attachment; filename="${eng?.engagementCode}-Report.docx"`)
    res.send(buffer)
    await prisma.auditLogEntry.create({
      data: { engagementId: req.params.engagementId, userId: req.user!.id, action: 'GENERATE_REPORT', target: 'DOCX' },
    })
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'Failed to generate report' })
  }
})

// Draft one finding narrative via Copilot (metadata only)
router.post('/engagement/:engagementId/draft-finding', requireEngagementAccess, requireRole('MANAGER', 'PARTNER'), async (req: AuthRequest, res: Response) => {
  const { controlId } = req.body
  if (!controlId) return res.status(400).json({ error: 'controlId required' })

  const response = await prisma.controlResponse.findUnique({
    where: { engagementId_controlId_phase: { engagementId: req.params.engagementId, controlId, phase: 3 } },
    include: { control: { select: { clauseRef: true, controlName: true } } },
  })
  if (!response) return res.status(404).json({ error: 'Response not found' })
  if (response.status !== 'PARTIAL' && response.status !== 'NON_COMPLIANT') {
    return res.status(400).json({ error: 'Findings can only be drafted for partial or non-compliant controls' })
  }

  try {
    // DLP: only pass structured metadata — never auditorNotes verbatim (could contain PII)
    const draft = await draftFindingNarrative({
      controlRef: response.control.clauseRef,
      controlName: response.control.controlName,
      status: response.status as 'PARTIAL' | 'NON_COMPLIANT',
      severity: response.severity || 'MEDIUM',
      auditorConclusion: (response.auditorRemarks || '').slice(0, 200),
    })
    res.json(draft)
  } catch {
    res.status(500).json({ error: 'Copilot unavailable — using template fallback' })
  }
})

// Generate XLSX report
router.get('/engagement/:engagementId/xlsx', requireEngagementAccess, async (req: AuthRequest, res: Response) => {
  try {
    const buffer = await generateEngagementXlsx(req.params.engagementId)
    const eng = await prisma.engagement.findUnique({ where: { id: req.params.engagementId }, select: { engagementCode: true } })
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    res.setHeader('Content-Disposition', `attachment; filename="${eng?.engagementCode}-Checklist.xlsx"`)
    res.send(buffer)
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'Failed to generate XLSX' })
  }
})

// Weekly status deck
router.get('/engagement/:engagementId/weekly-deck', requireEngagementAccess, requireRole('MANAGER', 'PARTNER'), async (req: AuthRequest, res: Response) => {
  try {
    const buffer = await generateWeeklyDeck(req.params.engagementId)
    const eng = await prisma.engagement.findUnique({ where: { id: req.params.engagementId }, select: { engagementCode: true, clientName: true } })
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document')
    res.setHeader('Content-Disposition', `attachment; filename="${eng?.clientName}-WeeklyDeck-${new Date().toISOString().slice(0,10)}.docx"`)
    res.send(buffer)
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'Failed to generate weekly deck' })
  }
})

export default router
