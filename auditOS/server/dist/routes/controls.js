"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const zod_1 = require("zod");
const prisma_1 = require("../db/prisma");
const auth_1 = require("../middleware/auth");
const engagementGuard_1 = require("../middleware/engagementGuard");
const router = (0, express_1.Router)();
router.use(auth_1.requireAuth);
const A88_DEEP_TEST_STEPS = [
    { step: 1, title: 'Understand the process', description: 'Review the vulnerability management policy and procedure. Confirm scope, SLA definitions, and ownership.' },
    { step: 2, title: 'Review evidence', description: 'Obtain latest vulnerability scan reports (Tenable, Qualys, or equivalent). Check scan coverage, frequency, and authentication.' },
    { step: 3, title: 'Test with a sample', description: 'Select 10 critical/high CVEs from the latest scan. VLOOKUP against remediation tracker to verify tickets exist and SLAs are met.' },
    { step: 4, title: 'Conduct interviews', description: 'Interview the vulnerability management owner. Ask: Who owns each CVE? What happens when a patch cannot be applied? How is exception risk-accepted?' },
    { step: 5, title: 'Identify gaps', description: 'Document findings: missing tickets, SLA breaches, unauthenticated scans, missing scope (cloud, OT), no formal exception process.' },
    { step: 6, title: 'Conclude and rate', description: 'Based on evidence and interviews, assign Compliant / Partial / Non-Compliant. Document severity and auditor conclusion.' },
];
// All controls for a framework
router.get('/framework/:framework', async (req, res) => {
    const controls = await prisma_1.prisma.control.findMany({
        where: { framework: req.params.framework },
        orderBy: { sortOrder: 'asc' },
    });
    res.json(controls);
});
// Control responses for an engagement
router.get('/engagement/:engagementId', engagementGuard_1.requireEngagementAccess, async (req, res) => {
    const responses = await prisma_1.prisma.controlResponse.findMany({
        where: { engagementId: req.params.engagementId },
        include: { control: true, updatedByUser: { select: { name: true } } },
        orderBy: { control: { sortOrder: 'asc' } },
    });
    res.json(responses);
});
// Get deep test steps for a control
router.get('/:controlId/deep-test-steps', async (req, res) => {
    const { controlId } = req.params;
    if (controlId === 'iso27001-A-8-8')
        return res.json(A88_DEEP_TEST_STEPS);
    const control = await prisma_1.prisma.control.findUnique({ where: { id: controlId } });
    if (!control?.hasDeepTest)
        return res.json([]);
    // Generic deep test steps for other controls
    res.json([
        { step: 1, title: 'Understand the process', description: `Review the policy and procedure for ${control.controlName}.` },
        { step: 2, title: 'Review evidence', description: 'Obtain documentary evidence of control implementation.' },
        { step: 3, title: 'Test with a sample', description: 'Select a sample and verify control effectiveness.' },
        { step: 4, title: 'Conduct interviews', description: 'Interview the control owner to understand day-to-day operation.' },
        { step: 5, title: 'Identify gaps', description: 'Document any gaps between policy and practice.' },
        { step: 6, title: 'Conclude and rate', description: 'Assign compliance rating based on evidence and interviews.' },
    ]);
});
const UpdateResponseSchema = zod_1.z.object({
    phase: zod_1.z.number().int().optional().default(3),
    status: zod_1.z.enum(['NOT_STARTED', 'IN_PROGRESS', 'COMPLIANT', 'PARTIAL', 'NON_COMPLIANT', 'NOT_APPLICABLE']),
    auditorRemarks: zod_1.z.string().max(5000).optional(),
    managerRemarks: zod_1.z.string().max(5000).optional(),
    partnerRemarks: zod_1.z.string().max(5000).optional(),
    severity: zod_1.z.enum(['ADVISORY', 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).optional().nullable(),
    notApplicableJustification: zod_1.z.string().max(2000).optional(),
    deepTestData: zod_1.z.record(zod_1.z.any()).optional(),
});
// Upsert control response
router.put('/engagement/:engagementId/control/:controlId', engagementGuard_1.requireEngagementAccess, async (req, res) => {
    const parsed = UpdateResponseSchema.safeParse(req.body);
    if (!parsed.success)
        return res.status(400).json({ error: parsed.error.issues });
    const { engagementId, controlId } = req.params;
    const phase = parsed.data.phase ?? 3;
    const userRole = req.user.role;
    // Partner private notes are never set via this route — use dedicated endpoint
    const updateData = { updatedBy: req.user.id };
    if (parsed.data.status)
        updateData.status = parsed.data.status;
    if (parsed.data.severity !== undefined)
        updateData.severity = parsed.data.severity;
    if (parsed.data.deepTestData)
        updateData.deepTestData = parsed.data.deepTestData;
    if (parsed.data.notApplicableJustification)
        updateData.notApplicableJustification = parsed.data.notApplicableJustification;
    if (userRole === 'AUDITOR')
        updateData.auditorRemarks = parsed.data.auditorRemarks;
    if (userRole === 'MANAGER' || userRole === 'ADMIN')
        updateData.managerRemarks = parsed.data.managerRemarks;
    if (userRole === 'PARTNER') {
        updateData.partnerRemarks = parsed.data.partnerRemarks;
        // auditorRemarks also editable by partner
        if (parsed.data.auditorRemarks !== undefined)
            updateData.auditorRemarks = parsed.data.auditorRemarks;
    }
    try {
        const response = await prisma_1.prisma.controlResponse.upsert({
            where: { engagementId_controlId_phase: { engagementId, controlId, phase } },
            update: updateData,
            create: { engagementId, controlId, phase, ...updateData },
            include: { control: { select: { clauseRef: true, controlName: true } } },
        });
        await prisma_1.prisma.auditLogEntry.create({
            data: { engagementId, userId: req.user.id, action: 'UPDATE_CONTROL', target: controlId },
        });
        res.json(response);
    }
    catch {
        res.status(500).json({ error: 'Failed to update response' });
    }
});
exports.default = router;
