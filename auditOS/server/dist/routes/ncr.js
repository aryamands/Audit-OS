"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const zod_1 = require("zod");
const prisma_1 = require("../db/prisma");
const auth_1 = require("../middleware/auth");
const engagementGuard_1 = require("../middleware/engagementGuard");
const router = (0, express_1.Router)();
router.use(auth_1.requireAuth);
const NCRSchema = zod_1.z.object({
    controlId: zod_1.z.string().min(1),
    finding: zod_1.z.string().min(1).max(2000),
    severity: zod_1.z.enum(['MAJOR', 'MINOR', 'OBSERVATION']),
    evidence: zod_1.z.string().min(1).max(2000),
    rootCause: zod_1.z.string().max(2000).optional(),
    correctiveAction: zod_1.z.string().max(2000).optional(),
    preventiveAction: zod_1.z.string().max(2000).optional(),
    responsiblePerson: zod_1.z.string().max(200).optional(),
    targetDate: zod_1.z.string().datetime().optional().nullable(),
    status: zod_1.z.enum(['OPEN', 'IN_PROGRESS', 'CLOSED', 'VERIFIED']).optional(),
});
router.get('/engagement/:engagementId', engagementGuard_1.requireEngagementAccess, async (req, res) => {
    const ncrs = await prisma_1.prisma.nCR.findMany({
        where: { engagementId: req.params.engagementId },
        include: { raisedByUser: { select: { name: true } } },
        orderBy: { createdAt: 'desc' },
    });
    res.json(ncrs);
});
router.post('/engagement/:engagementId', engagementGuard_1.requireEngagementAccess, async (req, res) => {
    const parsed = NCRSchema.safeParse(req.body);
    if (!parsed.success)
        return res.status(400).json({ error: parsed.error.issues });
    const { engagementId } = req.params;
    const count = await prisma_1.prisma.nCR.count({ where: { engagementId } });
    const ncrNumber = `NCR-${String(count + 1).padStart(3, '0')}`;
    const d = parsed.data;
    try {
        const ncr = await prisma_1.prisma.nCR.create({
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
                raisedBy: req.user.id,
            },
            include: { raisedByUser: { select: { name: true } } },
        });
        res.status(201).json(ncr);
    }
    catch {
        res.status(500).json({ error: 'Failed to create NCR' });
    }
});
router.put('/engagement/:engagementId/:ncrId', engagementGuard_1.requireEngagementAccess, async (req, res) => {
    const parsed = NCRSchema.partial().safeParse(req.body);
    if (!parsed.success)
        return res.status(400).json({ error: parsed.error.issues });
    const d = parsed.data;
    const updateData = { ...d };
    if (d.targetDate)
        updateData.targetDate = new Date(d.targetDate);
    try {
        const ncr = await prisma_1.prisma.nCR.update({
            where: { id: req.params.ncrId },
            data: updateData,
            include: { raisedByUser: { select: { name: true } } },
        });
        res.json(ncr);
    }
    catch {
        res.status(500).json({ error: 'Failed to update NCR' });
    }
});
exports.default = router;
