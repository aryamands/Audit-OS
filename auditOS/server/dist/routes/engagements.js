"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const zod_1 = require("zod");
const prisma_1 = require("../db/prisma");
const auth_1 = require("../middleware/auth");
const engagementGuard_1 = require("../middleware/engagementGuard");
const router = (0, express_1.Router)();
const CreateEngagementSchema = zod_1.z.object({
    clientName: zod_1.z.string().min(2).max(200),
    frameworks: zod_1.z.array(zod_1.z.string()).min(1),
    startDate: zod_1.z.string().datetime(),
    targetDate: zod_1.z.string().datetime(),
    teamMembers: zod_1.z.array(zod_1.z.object({ userId: zod_1.z.string(), role: zod_1.z.enum(['AUDITOR', 'MANAGER', 'PARTNER']) })).optional(),
});
router.use(auth_1.requireAuth);
// List all engagements for current user
router.get('/', async (req, res) => {
    try {
        const pools = await prisma_1.prisma.engagementPool.findMany({
            where: { userId: req.user.id },
            include: {
                engagement: {
                    include: {
                        pools: { include: { user: { select: { id: true, name: true, role: true } } } },
                        _count: { select: { controlResponses: true, flags: true, evidence: true } },
                    },
                },
            },
        });
        const engagements = pools.map(p => ({ ...p.engagement, myRole: p.role }));
        res.json(engagements);
    }
    catch (e) {
        res.status(500).json({ error: 'Failed to fetch engagements' });
    }
});
// Get single engagement
router.get('/:engagementId', engagementGuard_1.requireEngagementAccess, async (req, res) => {
    try {
        const engagement = await prisma_1.prisma.engagement.findUnique({
            where: { id: req.params.engagementId },
            include: {
                pools: { include: { user: { select: { id: true, name: true, role: true, email: true } } } },
                _count: { select: { controlResponses: true, evidence: true, flags: true } },
            },
        });
        res.json(engagement);
    }
    catch {
        res.status(500).json({ error: 'Failed to fetch engagement' });
    }
});
// Create engagement (Manager/Partner only)
router.post('/', (0, auth_1.requireRole)('MANAGER', 'PARTNER', 'ADMIN'), async (req, res) => {
    const parsed = CreateEngagementSchema.safeParse(req.body);
    if (!parsed.success)
        return res.status(400).json({ error: parsed.error.issues });
    const { clientName, frameworks, startDate, targetDate, teamMembers = [] } = parsed.data;
    const code = `${clientName.slice(0, 4).toUpperCase().replace(/\s/g, '')}-ISO-${new Date().getFullYear()}-${Date.now().toString().slice(-4)}`;
    try {
        const engagement = await prisma_1.prisma.engagement.create({
            data: {
                clientName,
                engagementCode: code,
                frameworks,
                startDate: new Date(startDate),
                targetDate: new Date(targetDate),
                createdBy: req.user.id,
                pools: {
                    create: [
                        { userId: req.user.id, role: req.user.role },
                        ...teamMembers.map(m => ({ userId: m.userId, role: m.role })),
                    ],
                },
            },
            include: { pools: { include: { user: { select: { id: true, name: true } } } } },
        });
        await prisma_1.prisma.auditLogEntry.create({
            data: { engagementId: engagement.id, userId: req.user.id, action: 'CREATE_ENGAGEMENT', target: engagement.engagementCode },
        });
        res.status(201).json(engagement);
    }
    catch (e) {
        if (e.code === 'P2002')
            return res.status(409).json({ error: 'Engagement code already exists' });
        res.status(500).json({ error: 'Failed to create engagement' });
    }
});
// Stats for manager dashboard
router.get('/:engagementId/stats', engagementGuard_1.requireEngagementAccess, async (req, res) => {
    const { engagementId } = req.params;
    const [responses, flags, evidence] = await Promise.all([
        prisma_1.prisma.controlResponse.groupBy({ by: ['status'], where: { engagementId }, _count: true }),
        prisma_1.prisma.flag.count({ where: { engagementId, resolved: false } }),
        prisma_1.prisma.evidence.count({ where: { engagementId } }),
    ]);
    const total = 100;
    const statusMap = Object.fromEntries(responses.map(r => [r.status, r._count]));
    res.json({
        total,
        compliant: statusMap['COMPLIANT'] || 0,
        partial: statusMap['PARTIAL'] || 0,
        nonCompliant: statusMap['NON_COMPLIANT'] || 0,
        inProgress: statusMap['IN_PROGRESS'] || 0,
        notStarted: total - Object.values(statusMap).reduce((a, b) => a + b, 0),
        openFlags: flags,
        evidenceCount: evidence,
    });
});
exports.default = router;
