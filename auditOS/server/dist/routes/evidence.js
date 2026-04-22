"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const zod_1 = require("zod");
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const prisma_1 = require("../db/prisma");
const auth_1 = require("../middleware/auth");
const engagementGuard_1 = require("../middleware/engagementGuard");
const router = (0, express_1.Router)();
router.use(auth_1.requireAuth);
const UPLOAD_DIR = process.env.UPLOAD_DIR || path_1.default.join(process.cwd(), 'uploads');
function safePath(filename) {
    // Prevent path traversal — strip all directory components
    return path_1.default.basename(filename).replace(/[^a-zA-Z0-9._\-]/g, '_');
}
router.get('/engagement/:engagementId', engagementGuard_1.requireEngagementAccess, async (req, res) => {
    const evidence = await prisma_1.prisma.evidence.findMany({
        where: { engagementId: req.params.engagementId },
        include: { control: { select: { clauseRef: true, controlName: true } }, uploadedByUser: { select: { name: true } } },
        orderBy: { createdAt: 'desc' },
    });
    res.json(evidence);
});
// Upload evidence (multipart handled via raw body for demo — real impl needs multer)
router.post('/engagement/:engagementId', engagementGuard_1.requireEngagementAccess, async (req, res) => {
    const Schema = zod_1.z.object({ controlId: zod_1.z.string(), fileName: zod_1.z.string().min(1) });
    const parsed = Schema.safeParse(req.body);
    if (!parsed.success)
        return res.status(400).json({ error: parsed.error.issues });
    const safeFileName = safePath(parsed.data.fileName);
    const engDir = path_1.default.join(UPLOAD_DIR, req.params.engagementId);
    if (!fs_1.default.existsSync(engDir))
        fs_1.default.mkdirSync(engDir, { recursive: true });
    const filePath = path_1.default.join(engDir, `${Date.now()}_${safeFileName}`);
    // In demo mode accept base64 payload
    if (req.body.fileData) {
        const buffer = Buffer.from(req.body.fileData, 'base64');
        if (buffer.length > 20 * 1024 * 1024)
            return res.status(413).json({ error: 'File too large (max 20MB)' });
        fs_1.default.writeFileSync(filePath, buffer);
    }
    const evidence = await prisma_1.prisma.evidence.create({
        data: {
            engagementId: req.params.engagementId,
            controlId: parsed.data.controlId,
            fileName: safeFileName,
            filePath,
            uploadedBy: req.user.id,
        },
        include: { control: { select: { clauseRef: true, controlName: true } } },
    });
    await prisma_1.prisma.auditLogEntry.create({
        data: { engagementId: req.params.engagementId, userId: req.user.id, action: 'UPLOAD_EVIDENCE', target: safeFileName },
    });
    res.status(201).json(evidence);
});
router.patch('/:evidenceId/status', async (req, res) => {
    const Schema = zod_1.z.object({ status: zod_1.z.enum(['ACCEPTED', 'QUERIED', 'SUPERSEDED']), managerNote: zod_1.z.string().optional() });
    const parsed = Schema.safeParse(req.body);
    if (!parsed.success)
        return res.status(400).json({ error: parsed.error.issues });
    const evidence = await prisma_1.prisma.evidence.update({ where: { id: req.params.evidenceId }, data: parsed.data });
    res.json(evidence);
});
exports.default = router;
