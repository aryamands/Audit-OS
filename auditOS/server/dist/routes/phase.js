"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const zod_1 = require("zod");
const prisma_1 = require("../db/prisma");
const auth_1 = require("../middleware/auth");
const engagementGuard_1 = require("../middleware/engagementGuard");
const router = (0, express_1.Router)();
router.use(auth_1.requireAuth);
const PHASE_LABELS = {
    1: 'Kick-off & Scoping',
    2: 'Scope Definition',
    3: 'Gap Assessment',
    4: 'Risk Assessment',
    5: 'Treatment Planning',
    6: 'Policy Development',
    7: 'Control Implementation',
    8: 'Training & Awareness',
    9: 'Internal Audit',
    10: 'Management Review',
    11: 'Certification Readiness',
};
// Gate checks — what must be done before advancing to next phase
async function checkGate(engagementId, currentPhase) {
    switch (currentPhase) {
        case 3: {
            // Phase 3→4: At least 50% of controls must be assessed
            const [total, assessed] = await Promise.all([
                prisma_1.prisma.control.count({ where: { framework: 'ISO27001' } }),
                prisma_1.prisma.controlResponse.count({ where: { engagementId, phase: 3, status: { not: 'NOT_STARTED' } } }),
            ]);
            if (assessed < Math.ceil(total * 0.5)) {
                return `Gap assessment incomplete: ${assessed}/${total} controls assessed (need ≥50%)`;
            }
            return null;
        }
        case 4: {
            // Phase 4→5: At least 1 risk item must exist
            const riskCount = await prisma_1.prisma.riskItem.count({ where: { engagementId } });
            if (riskCount === 0)
                return 'Risk register is empty — add at least one risk before advancing';
            return null;
        }
        case 6: {
            // Phase 6→7: At least 5 policies must be non-NOT_STARTED
            const policyCount = await prisma_1.prisma.policyDocument.count({
                where: { engagementId, status: { not: 'NOT_STARTED' } },
            });
            if (policyCount < 5)
                return `Policy development incomplete: ${policyCount}/5 policies in progress`;
            return null;
        }
        case 9: {
            // Phase 9→10: Must have manager approval for phase 9
            const approval = await prisma_1.prisma.phaseApproval.findFirst({
                where: { engagementId, phase: 9, role: 'MANAGER' },
            });
            if (!approval)
                return 'Internal audit requires Manager approval before proceeding';
            return null;
        }
        default:
            return null;
    }
}
router.get('/engagement/:engagementId/phase', engagementGuard_1.requireEngagementAccess, async (req, res) => {
    const eng = await prisma_1.prisma.engagement.findUnique({
        where: { id: req.params.engagementId },
        select: { currentPhase: true, status: true },
    });
    if (!eng)
        return res.status(404).json({ error: 'Engagement not found' });
    const phaseLabels = Object.entries(PHASE_LABELS).map(([num, label]) => ({
        phase: Number(num),
        label,
        current: Number(num) === eng.currentPhase,
        completed: Number(num) < eng.currentPhase,
    }));
    res.json({ currentPhase: eng.currentPhase, label: PHASE_LABELS[eng.currentPhase], phases: phaseLabels });
});
router.patch('/engagement/:engagementId/phase', engagementGuard_1.requireEngagementAccess, (0, auth_1.requireRole)('MANAGER', 'PARTNER', 'ADMIN'), async (req, res) => {
    const Schema = zod_1.z.object({ action: zod_1.z.enum(['advance', 'set']), targetPhase: zod_1.z.number().int().min(1).max(11).optional() });
    const parsed = Schema.safeParse(req.body);
    if (!parsed.success)
        return res.status(400).json({ error: parsed.error.issues });
    const eng = await prisma_1.prisma.engagement.findUnique({
        where: { id: req.params.engagementId },
        select: { currentPhase: true },
    });
    if (!eng)
        return res.status(404).json({ error: 'Engagement not found' });
    const fromPhase = eng.currentPhase;
    const toPhase = parsed.data.action === 'advance' ? fromPhase + 1 : parsed.data.targetPhase;
    if (toPhase > 11)
        return res.status(400).json({ error: 'Already at final phase' });
    if (toPhase <= fromPhase && parsed.data.action === 'advance')
        return res.status(400).json({ error: 'Cannot go backwards with advance' });
    // Gate check
    const gateError = await checkGate(req.params.engagementId, fromPhase);
    if (gateError)
        return res.status(422).json({ error: gateError, gateBlocked: true });
    const updated = await prisma_1.prisma.engagement.update({
        where: { id: req.params.engagementId },
        data: { currentPhase: toPhase },
        select: { currentPhase: true },
    });
    await prisma_1.prisma.auditLogEntry.create({
        data: {
            engagementId: req.params.engagementId,
            userId: req.user.id,
            action: 'PHASE_ADVANCE',
            target: `Phase ${fromPhase} → Phase ${toPhase}`,
        },
    });
    res.json({ currentPhase: updated.currentPhase, label: PHASE_LABELS[updated.currentPhase] });
});
exports.default = router;
