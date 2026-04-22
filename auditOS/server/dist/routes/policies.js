"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const zod_1 = require("zod");
const prisma_1 = require("../db/prisma");
const auth_1 = require("../middleware/auth");
const engagementGuard_1 = require("../middleware/engagementGuard");
const copilot_1 = require("../services/copilot");
const router = (0, express_1.Router)();
router.use(auth_1.requireAuth);
const PolicySchema = zod_1.z.object({
    policyName: zod_1.z.string().min(1).max(300),
    mappedControls: zod_1.z.array(zod_1.z.string()).optional().default([]),
    owner: zod_1.z.string().min(1).max(200),
    status: zod_1.z.enum(['NOT_STARTED', 'DRAFT', 'UNDER_REVIEW', 'APPROVED', 'ISSUED']).optional(),
    version: zod_1.z.string().max(20).optional(),
    content: zod_1.z.string().max(50000).optional(),
    reviewCycle: zod_1.z.string().max(50).optional(),
    lastReviewed: zod_1.z.string().datetime().optional().nullable(),
    nextReview: zod_1.z.string().datetime().optional().nullable(),
    managerRemarks: zod_1.z.string().max(2000).optional(),
});
router.get('/engagement/:engagementId', engagementGuard_1.requireEngagementAccess, async (req, res) => {
    const policies = await prisma_1.prisma.policyDocument.findMany({
        where: { engagementId: req.params.engagementId },
        include: { createdByUser: { select: { name: true } } },
        orderBy: { policyName: 'asc' },
    });
    res.json(policies);
});
router.post('/engagement/:engagementId', engagementGuard_1.requireEngagementAccess, async (req, res) => {
    const parsed = PolicySchema.safeParse(req.body);
    if (!parsed.success)
        return res.status(400).json({ error: parsed.error.issues });
    const d = parsed.data;
    try {
        const policy = await prisma_1.prisma.policyDocument.create({
            data: {
                engagementId: req.params.engagementId,
                policyName: d.policyName,
                mappedControls: d.mappedControls,
                owner: d.owner,
                status: d.status ?? 'NOT_STARTED',
                version: d.version ?? '0.1',
                content: d.content,
                reviewCycle: d.reviewCycle ?? 'Annual',
                lastReviewed: d.lastReviewed ? new Date(d.lastReviewed) : null,
                nextReview: d.nextReview ? new Date(d.nextReview) : null,
                managerRemarks: d.managerRemarks,
                createdBy: req.user.id,
            },
            include: { createdByUser: { select: { name: true } } },
        });
        res.status(201).json(policy);
    }
    catch {
        res.status(500).json({ error: 'Failed to create policy' });
    }
});
router.put('/engagement/:engagementId/:policyId', engagementGuard_1.requireEngagementAccess, async (req, res) => {
    const parsed = PolicySchema.partial().safeParse(req.body);
    if (!parsed.success)
        return res.status(400).json({ error: parsed.error.issues });
    const d = parsed.data;
    const updateData = { ...d, updatedAt: new Date() };
    if (d.lastReviewed)
        updateData.lastReviewed = new Date(d.lastReviewed);
    if (d.nextReview)
        updateData.nextReview = new Date(d.nextReview);
    // Partner approval timestamp
    if (d.status === 'APPROVED' && req.user.role === 'PARTNER') {
        updateData.partnerApprovedAt = new Date();
    }
    try {
        const policy = await prisma_1.prisma.policyDocument.update({
            where: { id: req.params.policyId },
            data: updateData,
            include: { createdByUser: { select: { name: true } } },
        });
        res.json(policy);
    }
    catch {
        res.status(500).json({ error: 'Failed to update policy' });
    }
});
router.delete('/engagement/:engagementId/:policyId', engagementGuard_1.requireEngagementAccess, (0, auth_1.requireRole)('MANAGER', 'PARTNER', 'ADMIN'), async (req, res) => {
    try {
        await prisma_1.prisma.policyDocument.delete({ where: { id: req.params.policyId } });
        res.json({ ok: true });
    }
    catch {
        res.status(500).json({ error: 'Failed to delete policy' });
    }
});
// Copilot draft for a policy
router.post('/engagement/:engagementId/:policyId/draft', engagementGuard_1.requireEngagementAccess, (0, auth_1.requireRole)('MANAGER', 'PARTNER'), async (req, res) => {
    const policy = await prisma_1.prisma.policyDocument.findUnique({ where: { id: req.params.policyId } });
    if (!policy)
        return res.status(404).json({ error: 'Policy not found' });
    try {
        // Re-use copilot service with policy context (safe metadata only)
        const draft = await (0, copilot_1.draftFindingNarrative)({
            controlRef: policy.mappedControls.join(', ') || 'General',
            controlName: policy.policyName,
            status: 'PARTIAL',
            severity: 'MEDIUM',
            auditorConclusion: `Draft policy document for: ${policy.policyName}`,
        });
        res.json({ content: `**Policy: ${policy.policyName}**\n\n**Purpose:** ${draft.finding}\n\n**Scope and Applicability:** This policy applies to all personnel...\n\n**Policy Statement:** ${draft.recommendation}` });
    }
    catch {
        res.status(500).json({ error: 'Copilot unavailable' });
    }
});
exports.default = router;
