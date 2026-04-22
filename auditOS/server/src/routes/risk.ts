import { Router, Response } from 'express'
import { z } from 'zod'
import multer from 'multer'
import { prisma } from '../db/prisma'
import { AuthRequest, requireAuth } from '../middleware/auth'
import { requireEngagementAccess } from '../middleware/engagementGuard'
import { parseExcelBuffer, autoMapColumns, transformRows, AUDITOS_RISK_FIELDS } from '../services/riskImport'

const router = Router()
router.use(requireAuth)
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } })

const RiskSchema = z.object({
  riskType: z.enum(['ASSET_BASED', 'PROCESS_BASED']),
  assetOrProcess: z.string().min(1).max(300),
  assetType: z.string().optional(),
  assetOwner: z.string().min(1).max(200),
  assetValue: z.number().int().min(1).max(5),
  threat: z.string().min(1).max(500),
  threatCategory: z.string().min(1).max(200),
  vulnerability: z.string().min(1).max(500),
  existingControls: z.string().min(1).max(500),
  likelihoodInherent: z.number().int().min(1).max(5),
  impactInherent: z.number().int().min(1).max(5),
  treatment: z.enum(['MITIGATE', 'ACCEPT', 'TRANSFER', 'AVOID']),
  treatmentAction: z.string().max(1000).optional(),
  responsiblePerson: z.string().max(200).optional(),
  targetDate: z.string().datetime().optional().nullable(),
  likelihoodResidual: z.number().int().min(1).max(5).optional().nullable(),
  impactResidual: z.number().int().min(1).max(5).optional().nullable(),
  linkedControls: z.array(z.string()).optional().default([]),
  status: z.enum(['OPEN', 'IN_TREATMENT', 'CLOSED', 'ACCEPTED']).optional(),
})

router.get('/engagement/:engagementId', requireEngagementAccess, async (req: AuthRequest, res: Response) => {
  const risks = await prisma.riskItem.findMany({
    where: { engagementId: req.params.engagementId },
    orderBy: { createdAt: 'desc' },
  })
  res.json(risks)
})

router.post('/engagement/:engagementId', requireEngagementAccess, async (req: AuthRequest, res: Response) => {
  const parsed = RiskSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues })

  const { engagementId } = req.params
  const count = await prisma.riskItem.count({ where: { engagementId } })
  const riskId = `RSK-${String(count + 1).padStart(3, '0')}`

  const d = parsed.data
  const inherentScore = d.likelihoodInherent * d.impactInherent
  const residualScore = d.likelihoodResidual && d.impactResidual ? d.likelihoodResidual * d.impactResidual : null

  try {
    const risk = await prisma.riskItem.create({
      data: {
        engagementId,
        riskId,
        riskType: d.riskType,
        assetOrProcess: d.assetOrProcess,
        assetType: d.assetType,
        assetOwner: d.assetOwner,
        assetValue: d.assetValue,
        threat: d.threat,
        threatCategory: d.threatCategory,
        vulnerability: d.vulnerability,
        existingControls: d.existingControls,
        likelihoodInherent: d.likelihoodInherent,
        impactInherent: d.impactInherent,
        inherentScore,
        treatment: d.treatment,
        treatmentAction: d.treatmentAction,
        responsiblePerson: d.responsiblePerson,
        targetDate: d.targetDate ? new Date(d.targetDate) : null,
        likelihoodResidual: d.likelihoodResidual ?? null,
        impactResidual: d.impactResidual ?? null,
        residualScore,
        linkedControls: d.linkedControls,
        status: d.status ?? 'OPEN',
      },
    })
    res.status(201).json(risk)
  } catch {
    res.status(500).json({ error: 'Failed to create risk' })
  }
})

router.put('/engagement/:engagementId/:riskItemId', requireEngagementAccess, async (req: AuthRequest, res: Response) => {
  const parsed = RiskSchema.partial().safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues })

  const d = parsed.data
  const updateData: any = { ...d }
  if (d.likelihoodInherent && d.impactInherent) {
    updateData.inherentScore = d.likelihoodInherent * d.impactInherent
  }
  if (d.likelihoodResidual && d.impactResidual) {
    updateData.residualScore = d.likelihoodResidual * d.impactResidual
  }
  if (d.targetDate) updateData.targetDate = new Date(d.targetDate)

  try {
    const risk = await prisma.riskItem.update({
      where: { id: req.params.riskItemId },
      data: updateData,
    })
    res.json(risk)
  } catch {
    res.status(500).json({ error: 'Failed to update risk' })
  }
})

router.delete('/engagement/:engagementId/:riskItemId', requireEngagementAccess, async (req: AuthRequest, res: Response) => {
  try {
    await prisma.riskItem.delete({ where: { id: req.params.riskItemId } })
    res.json({ ok: true })
  } catch {
    res.status(500).json({ error: 'Failed to delete risk' })
  }
})

// ── POST /api/risk/engagement/:engagementId/import-preview ───────────────────
// Step 1: Upload Excel, get back headers + auto-mapping + preview rows
router.post('/engagement/:engagementId/import-preview', requireEngagementAccess, upload.single('file'), async (req: AuthRequest, res: Response) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' })

  try {
    const parsed = parseExcelBuffer(req.file.buffer)
    if (!parsed.headers.length) return res.status(400).json({ error: 'Excel file has no headers or is empty' })

    const mapping = autoMapColumns(parsed.headers)

    // Check if we have a saved template for this engagement
    const prismaAny = prisma as any
    const saved = await prismaAny.riskImportTemplate.findUnique({
      where: { engagementId: req.params.engagementId },
    })

    // Override auto-mapping with saved template if available
    if (saved?.columnMap) {
      const savedMap = saved.columnMap as Record<string, string>
      mapping.forEach(m => {
        if (savedMap[m.excelHeader] !== undefined) {
          m.auditosField = savedMap[m.excelHeader] || null
        }
      })
    }

    res.json({
      headers: parsed.headers,
      totalRows: parsed.totalRows,
      previewRows: parsed.rows.slice(0, 3),
      mapping,
      availableFields: AUDITOS_RISK_FIELDS,
      hasSavedTemplate: !!saved,
      templateLastUsed: saved?.lastUsed ?? null,
    })
  } catch (err) {
    console.error('[RiskImport] preview error:', err)
    res.status(500).json({ error: 'Failed to parse Excel file' })
  }
})

// ── POST /api/risk/engagement/:engagementId/import-confirm ───────────────────
// Step 2: Confirm mapping → import rows + save template
const ImportConfirmSchema = z.object({
  mapping: z.array(z.object({
    excelHeader: z.string(),
    auditosField: z.string().nullable(),
  })),
  saveTemplate: z.boolean().default(true),
})

router.post('/engagement/:engagementId/import-confirm', requireEngagementAccess, upload.single('file'), async (req: AuthRequest, res: Response) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' })

  const bodyParsed = ImportConfirmSchema.safeParse(JSON.parse(req.body.meta || '{}'))
  if (!bodyParsed.success) return res.status(400).json({ error: bodyParsed.error.issues })

  const { mapping, saveTemplate } = bodyParsed.data
  const { engagementId } = req.params
  const prismaAny = prisma as any

  try {
    const parsed = parseExcelBuffer(req.file.buffer)
    const risks = transformRows(parsed.rows, mapping, engagementId, req.user!.id)

    // Get current count for sequential riskId
    const existing = await prisma.riskItem.count({ where: { engagementId } })
    const created = []

    for (let i = 0; i < risks.length; i++) {
      const risk = risks[i]
      risk.riskId = `RSK-${String(existing + i + 1).padStart(3, '0')}`
      try {
        const r = await prisma.riskItem.create({ data: risk })
        created.push(r)
      } catch (e) {
        console.warn(`[RiskImport] skipped row ${i + 1}:`, e)
      }
    }

    // Save / update the column mapping template
    if (saveTemplate) {
      const columnMap = Object.fromEntries(mapping.map(m => [m.excelHeader, m.auditosField ?? '']))
      await prismaAny.riskImportTemplate.upsert({
        where: { engagementId },
        update: { columnMap, lastUsed: new Date(), uploadCount: { increment: 1 } },
        create: { engagementId, columnMap },
      })
    }

    res.json({ imported: created.length, skipped: risks.length - created.length, risks: created })
  } catch (err) {
    console.error('[RiskImport] confirm error:', err)
    res.status(500).json({ error: 'Import failed' })
  }
})

// ── GET /api/risk/engagement/:engagementId/import-template ───────────────────
router.get('/engagement/:engagementId/import-template', requireEngagementAccess, async (req: AuthRequest, res: Response) => {
  const prismaAny = prisma as any
  const template = await prismaAny.riskImportTemplate.findUnique({
    where: { engagementId: req.params.engagementId },
  })
  res.json(template ?? null)
})

export default router
