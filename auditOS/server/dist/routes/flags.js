"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const zod_1 = require("zod");
const prisma_1 = require("../db/prisma");
const auth_1 = require("../middleware/auth");
const engagementGuard_1 = require("../middleware/engagementGuard");
const notifications_1 = require("../services/notifications");
const router = (0, express_1.Router)();
router.use(auth_1.requireAuth);
const FlagSchema = zod_1.z.object({ controlId: zod_1.z.string(), message: zod_1.z.string().min(1).max(2000) });
router.get('/engagement/:engagementId', engagementGuard_1.requireEngagementAccess, async (req, res) => {
    const flags = await prisma_1.prisma.flag.findMany({
        where: { engagementId: req.params.engagementId },
        include: { raisedByUser: { select: { name: true, role: true } } },
        orderBy: { createdAt: 'desc' },
    });
    res.json(flags);
});
router.post('/engagement/:engagementId', engagementGuard_1.requireEngagementAccess, (0, auth_1.requireRole)('MANAGER', 'PARTNER'), async (req, res) => {
    const parsed = FlagSchema.safeParse(req.body);
    if (!parsed.success)
        return res.status(400).json({ error: parsed.error.issues });
    const flag = await prisma_1.prisma.flag.create({
        data: { engagementId: req.params.engagementId, raisedBy: req.user.id, ...parsed.data },
        include: { raisedByUser: { select: { name: true } } },
    });
    // Notify all auditors on this engagement in real-time
    const pools = await prisma_1.prisma.engagementPool.findMany({
        where: { engagementId: req.params.engagementId, role: 'AUDITOR' },
    });
    (0, notifications_1.notifyEngagement)(pools.map(p => p.userId), {
        type: 'NEW_FLAG',
        payload: { flagId: flag.id, message: flag.message, controlId: flag.controlId, raisedBy: flag.raisedByUser.name },
    });
    res.status(201).json(flag);
});
router.patch('/:flagId/resolve', async (req, res) => {
    const flag = await prisma_1.prisma.flag.update({
        where: { id: req.params.flagId },
        data: { resolved: true, resolvedBy: req.user.id },
    });
    res.json(flag);
});
exports.default = router;
