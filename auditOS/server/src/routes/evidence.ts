import { Router, Response } from 'express'
import { z } from 'zod'
import path from 'path'
import fs from 'fs'
import { prisma } from '../db/prisma'
import { AuthRequest, requireAuth } from '../middleware/auth'
import { requireEngagementAccess } from '../middleware/engagementGuard'

const router = Router()
router.use(requireAuth)

const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(process.cwd(), 'uploads')

function safePath(filename: string): string {
  // Prevent path traversal — strip all directory components
  return path.basename(filename).replace(/[^a-zA-Z0-9._\-]/g, '_')
}

router.get('/engagement/:engagementId', requireEngagementAccess, async (req: AuthRequest, res: Response) => {
  const evidence = await prisma.evidence.findMany({
    where: { engagementId: req.params.engagementId },
    include: { control: { select: { clauseRef: true, controlName: true } }, uploadedByUser: { select: { name: true } } },
    orderBy: { createdAt: 'desc' },
  })
  res.json(evidence)
})

// Upload evidence (multipart handled via raw body for demo — real impl needs multer)
router.post('/engagement/:engagementId', requireEngagementAccess, async (req: AuthRequest, res: Response) => {
  const Schema = z.object({ controlId: z.string(), fileName: z.string().min(1) })
  const parsed = Schema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues })

  const safeFileName = safePath(parsed.data.fileName)
  const engDir = path.join(UPLOAD_DIR, req.params.engagementId)
  if (!fs.existsSync(engDir)) fs.mkdirSync(engDir, { recursive: true })

  const filePath = path.join(engDir, `${Date.now()}_${safeFileName}`)

  // In demo mode accept base64 payload
  if (req.body.fileData) {
    const buffer = Buffer.from(req.body.fileData, 'base64')
    if (buffer.length > 20 * 1024 * 1024) return res.status(413).json({ error: 'File too large (max 20MB)' })
    fs.writeFileSync(filePath, buffer)
  }

  const evidence = await prisma.evidence.create({
    data: {
      engagementId: req.params.engagementId,
      controlId: parsed.data.controlId,
      fileName: safeFileName,
      filePath,
      uploadedBy: req.user!.id,
    },
    include: { control: { select: { clauseRef: true, controlName: true } } },
  })
  await prisma.auditLogEntry.create({
    data: { engagementId: req.params.engagementId, userId: req.user!.id, action: 'UPLOAD_EVIDENCE', target: safeFileName },
  })
  res.status(201).json(evidence)
})

router.patch('/:evidenceId/status', async (req: AuthRequest, res: Response) => {
  const Schema = z.object({ status: z.enum(['ACCEPTED', 'QUERIED', 'SUPERSEDED']), managerNote: z.string().optional() })
  const parsed = Schema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues })
  const evidence = await prisma.evidence.update({ where: { id: req.params.evidenceId }, data: parsed.data })
  res.json(evidence)
})

export default router
