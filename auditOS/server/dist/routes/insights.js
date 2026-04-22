"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const zod_1 = require("zod");
const prisma_1 = require("../db/prisma");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
router.use(auth_1.requireAuth);
router.get('/control/:controlId', async (req, res) => {
    const insights = await prisma_1.prisma.kBInsight.findMany({
        where: { controlId: req.params.controlId },
        include: { contributedByUser: { select: { name: true } } },
        orderBy: { createdAt: 'desc' },
    });
    res.json(insights);
});
router.get('/', async (req, res) => {
    const { section, severity, industry } = req.query;
    const insights = await prisma_1.prisma.kBInsight.findMany({
        where: {
            ...(severity ? { severity: severity } : {}),
            ...(industry ? { industry: industry } : {}),
            ...(section ? { control: { section: { contains: section } } } : {}),
        },
        include: {
            control: { select: { clauseRef: true, controlName: true, section: true } },
            contributedByUser: { select: { name: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 50,
    });
    res.json(insights);
});
const InsightSchema = zod_1.z.object({
    controlId: zod_1.z.string(),
    gapType: zod_1.z.string().min(1).max(100),
    technique: zod_1.z.string().min(1).max(2000),
    firstQuestion: zod_1.z.string().min(1).max(1000),
    severity: zod_1.z.enum(['ADVISORY', 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
    industry: zod_1.z.string().max(100).optional().default('General'),
});
router.post('/', async (req, res) => {
    const parsed = InsightSchema.safeParse(req.body);
    if (!parsed.success)
        return res.status(400).json({ error: parsed.error.issues });
    const insight = await prisma_1.prisma.kBInsight.create({
        data: { ...parsed.data, contributedBy: req.user.id },
        include: { control: { select: { clauseRef: true, controlName: true } } },
    });
    res.status(201).json(insight);
});
exports.default = router;
