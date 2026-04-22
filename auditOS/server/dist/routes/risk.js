"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const zod_1 = require("zod");
const prisma_1 = require("../db/prisma");
const auth_1 = require("../middleware/auth");
const engagementGuard_1 = require("../middleware/engagementGuard");
const router = (0, express_1.Router)();
router.use(auth_1.requireAuth);
const RiskSchema = zod_1.z.object({
    riskType: zod_1.z.enum(['ASSET_BASED', 'PROCESS_BASED']),
    assetOrProcess: zod_1.z.string().min(1).max(300),
    assetType: zod_1.z.string().optional(),
    assetOwner: zod_1.z.string().min(1).max(200),
    assetValue: zod_1.z.number().int().min(1).max(5),
    threat: zod_1.z.string().min(1).max(500),
    threatCategory: zod_1.z.string().min(1).max(200),
    vulnerability: zod_1.z.string().min(1).max(500),
    existingControls: zod_1.z.string().min(1).max(500),
    likelihoodInherent: zod_1.z.number().int().min(1).max(5),
    impactInherent: zod_1.z.number().int().min(1).max(5),
    treatment: zod_1.z.enum(['MITIGATE', 'ACCEPT', 'TRANSFER', 'AVOID']),
    treatmentAction: zod_1.z.string().max(1000).optional(),
    responsiblePerson: zod_1.z.string().max(200).optional(),
    targetDate: zod_1.z.string().datetime().optional().nullable(),
    likelihoodResidual: zod_1.z.number().int().min(1).max(5).optional().nullable(),
    impactResidual: zod_1.z.number().int().min(1).max(5).optional().nullable(),
    linkedControls: zod_1.z.array(zod_1.z.string()).optional().default([]),
    status: zod_1.z.enum(['OPEN', 'IN_TREATMENT', 'CLOSED', 'ACCEPTED']).optional(),
});
router.get('/engagement/:engagementId', engagementGuard_1.requireEngagementAccess, async (req, res) => {
    const risks = await prisma_1.prisma.riskItem.findMany({
        where: { engagementId: req.params.engagementId },
        orderBy: { createdAt: 'desc' },
    });
    res.json(risks);
});
router.post('/engagement/:engagementId', engagementGuard_1.requireEngagementAccess, async (req, res) => {
    const parsed = RiskSchema.safeParse(req.body);
    if (!parsed.success)
        return res.status(400).json({ error: parsed.error.issues });
    const { engagementId } = req.params;
    const count = await prisma_1.prisma.riskItem.count({ where: { engagementId } });
    const riskId = `RSK-${String(count + 1).padStart(3, '0')}`;
    const d = parsed.data;
    const inherentScore = d.likelihoodInherent * d.impactInherent;
    const residualScore = d.likelihoodResidual && d.impactResidual ? d.likelihoodResidual * d.impactResidual : null;
    try {
        const risk = await prisma_1.prisma.riskItem.create({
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
        });
        res.status(201).json(risk);
    }
    catch {
        res.status(500).json({ error: 'Failed to create risk' });
    }
});
router.put('/engagement/:engagementId/:riskItemId', engagementGuard_1.requireEngagementAccess, async (req, res) => {
    const parsed = RiskSchema.partial().safeParse(req.body);
    if (!parsed.success)
        return res.status(400).json({ error: parsed.error.issues });
    const d = parsed.data;
    const updateData = { ...d };
    if (d.likelihoodInherent && d.impactInherent) {
        updateData.inherentScore = d.likelihoodInherent * d.impactInherent;
    }
    if (d.likelihoodResidual && d.impactResidual) {
        updateData.residualScore = d.likelihoodResidual * d.impactResidual;
    }
    if (d.targetDate)
        updateData.targetDate = new Date(d.targetDate);
    try {
        const risk = await prisma_1.prisma.riskItem.update({
            where: { id: req.params.riskItemId },
            data: updateData,
        });
        res.json(risk);
    }
    catch {
        res.status(500).json({ error: 'Failed to update risk' });
    }
});
router.delete('/engagement/:engagementId/:riskItemId', engagementGuard_1.requireEngagementAccess, async (req, res) => {
    try {
        await prisma_1.prisma.riskItem.delete({ where: { id: req.params.riskItemId } });
        res.json({ ok: true });
    }
    catch {
        res.status(500).json({ error: 'Failed to delete risk' });
    }
});
exports.default = router;
