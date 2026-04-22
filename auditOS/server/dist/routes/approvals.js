"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const zod_1 = require("zod");
const prisma_1 = require("../db/prisma");
const auth_1 = require("../middleware/auth");
const engagementGuard_1 = require("../middleware/engagementGuard");
const router = (0, express_1.Router)();
router.use(auth_1.requireAuth);
router.get('/engagement/:engagementId', engagementGuard_1.requireEngagementAccess, async (req, res) => {
    const approvals = await prisma_1.prisma.phaseApproval.findMany({
        where: { engagementId: req.params.engagementId },
        include: { approvedByUser: { select: { name: true, role: true } } },
        orderBy: { approvedAt: 'desc' },
    });
    res.json(approvals);
});
const ApproveSchema = zod_1.z.object({
    phase: zod_1.z.number().int().min(1).max(11),
    remarks: zod_1.z.string().max(2000).optional(),
});
router.post('/engagement/:engagementId', engagementGuard_1.requireEngagementAccess, (0, auth_1.requireRole)('MANAGER', 'PARTNER'), async (req, res) => {
    const parsed = ApproveSchema.safeParse(req.body);
    if (!parsed.success)
        return res.status(400).json({ error: parsed.error.issues });
    const approval = await prisma_1.prisma.phaseApproval.create({
        data: {
            engagementId: req.params.engagementId,
            approvedBy: req.user.id,
            role: req.user.role,
            phase: parsed.data.phase,
            remarks: parsed.data.remarks,
        },
        include: { approvedByUser: { select: { name: true } } },
    });
    await prisma_1.prisma.auditLogEntry.create({
        data: { engagementId: req.params.engagementId, userId: req.user.id, action: 'APPROVE_PHASE', target: `Phase ${parsed.data.phase}` },
    });
    res.status(201).json(approval);
});
exports.default = router;
