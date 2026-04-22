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
const prismaAny = prisma_1.prisma;
// ── Rate limiter: 20 calls / user / hour / engagement ─────────────────────────
const rateLimitStore = new Map();
function checkRateLimit(userId, engagementId) {
    const key = `${userId}:${engagementId}`;
    const now = Date.now();
    const entry = rateLimitStore.get(key);
    if (!entry || now - entry.windowStart > 3600000) {
        rateLimitStore.set(key, { count: 1, windowStart: now });
        return true;
    }
    if (entry.count >= 20)
        return false;
    entry.count++;
    return true;
}
// ── POST /api/copilot/command ─────────────────────────────────────────────────
const CommandSchema = zod_1.z.object({
    engagementId: zod_1.z.string(),
    intent: zod_1.z.enum(['WRITE_OBSERVATION', 'WRITE_FINDING', 'DRAFT_RECOMMENDATION',
        'FILL_GAP_ANALYSIS', 'WRITE_MANAGER_REMARK', 'DRAFT_EXEC_SUMMARY',
        'GENERATE_SOA', 'CREATE_RISK_ENTRY', 'DRAFT_MRM', 'TRAINING_AGENDA']),
    outputFormat: zod_1.z.enum(['KPMG_OBSERVATION', 'KPMG_FINDING', 'KPMG_EXEC_SUMMARY',
        'KPMG_MANAGER_REMARK', 'KPMG_POLICY_DRAFT', 'MRM_SLIDE_TEXT']),
    targetField: zod_1.z.string(),
    controlRef: zod_1.z.string().optional(),
    controlName: zod_1.z.string().optional(),
    controlStatus: zod_1.z.string().optional(),
    severity: zod_1.z.string().optional(),
    isoRequirementText: zod_1.z.string().max(1000).optional(),
    newIn2022: zod_1.z.boolean().optional(),
    auditorRemarksText: zod_1.z.string().max(500).optional(),
    gapType: zod_1.z.string().optional(),
    controlStatusSummary: zod_1.z.array(zod_1.z.object({ ref: zod_1.z.string(), name: zod_1.z.string(), status: zod_1.z.string() })).optional(),
    ncrSummary: zod_1.z.array(zod_1.z.object({ ncrNumber: zod_1.z.string(), controlName: zod_1.z.string(), severity: zod_1.z.string() })).optional(),
    maturityScore: zod_1.z.number().optional(),
    criticalCount: zod_1.z.number().optional(),
    highCount: zod_1.z.number().optional(),
});
router.post('/command', engagementGuard_1.requireEngagementAccess, async (req, res) => {
    const parsed = CommandSchema.safeParse(req.body);
    if (!parsed.success)
        return res.status(400).json({ error: parsed.error.issues });
    const { engagementId, ...rest } = parsed.data;
    // Rate limit check
    if (!checkRateLimit(req.user.id, engagementId)) {
        return res.status(429).json({ error: 'Rate limit exceeded: 20 Copilot calls per hour per engagement' });
    }
    const payload = {
        ...rest,
        requestedBy: req.user.id,
        role: req.user.role,
    };
    try {
        const result = await (0, copilot_1.callCopilot)(payload);
        // Insert-only audit log — no update/delete routes
        const log = await prismaAny.copilotAuditLog.create({
            data: {
                engagementId,
                userId: req.user.id,
                role: req.user.role,
                intent: payload.intent,
                controlRef: payload.controlRef,
                targetField: payload.targetField,
                payloadHash: result.payloadHash,
                accepted: false,
                editedAfter: false,
            },
        });
        res.json({ draft: result.draft, logId: log.id });
    }
    catch (err) {
        console.error('[Copilot] command error:', err);
        res.status(500).json({ error: 'Copilot unavailable' });
    }
});
// ── POST /api/copilot/accept ──────────────────────────────────────────────────
const AcceptSchema = zod_1.z.object({
    logId: zod_1.z.string(),
    engagementId: zod_1.z.string(),
    controlId: zod_1.z.string().optional(),
    targetField: zod_1.z.string(),
    editedAfter: zod_1.z.boolean().optional().default(false),
});
router.post('/accept', engagementGuard_1.requireEngagementAccess, async (req, res) => {
    const parsed = AcceptSchema.safeParse(req.body);
    if (!parsed.success)
        return res.status(400).json({ error: parsed.error.issues });
    const { logId, engagementId, controlId, targetField, editedAfter } = parsed.data;
    // Update audit log (accepted only — never delete)
    await prismaAny.copilotAuditLog.update({
        where: { id: logId },
        data: { accepted: true, editedAfter },
    });
    // If targeting a ControlResponse field, mark as AI-assisted (permanent)
    if (controlId && (targetField === 'auditorRemarks' || targetField === 'managerRemarks')) {
        const isAuditorField = targetField === 'auditorRemarks';
        await prisma_1.prisma.controlResponse.updateMany({
            where: { engagementId, controlId },
            data: isAuditorField
                ? { auditorRemarksAiAssisted: true, auditorRemarksAiAt: new Date(), auditorRemarksAiBy: req.user.id }
                : { managerRemarksAiAssisted: true, managerRemarksAiAt: new Date() },
        });
    }
    res.json({ ok: true });
});
// ── GET /api/copilot/usage/:engagementId ─────────────────────────────────────
async function usageHandler(req, res) {
    const { engagementId } = req.params;
    const logs = await prismaAny.copilotAuditLog.findMany({
        where: { engagementId },
        orderBy: { timestamp: 'desc' },
    });
    // AI-assisted control responses
    const aiResponses = await prisma_1.prisma.controlResponse.findMany({
        where: { engagementId, auditorRemarksAiAssisted: true },
        select: {
            controlId: true,
            auditorRemarksAiAssisted: true,
            auditorRemarksAiAt: true,
            auditorRemarksAiBy: true,
            control: { select: { clauseRef: true, controlName: true } },
            updatedByUser: { select: { name: true } },
        },
    });
    const totalCalls = logs.length;
    const accepted = logs.filter((l) => l.accepted).length;
    const byIntent = logs.reduce((acc, l) => { acc[l.intent] = (acc[l.intent] || 0) + 1; return acc; }, {});
    res.json({ totalCalls, accepted, byIntent, aiResponses, logs: logs.slice(0, 50) });
}
router.get('/usage/:engagementId', (0, auth_1.requireRole)('MANAGER', 'PARTNER', 'ADMIN'), engagementGuard_1.requireEngagementAccess, usageHandler);
router.get('/engagements/:engagementId/copilot-usage', (0, auth_1.requireRole)('MANAGER', 'PARTNER', 'ADMIN'), engagementGuard_1.requireEngagementAccess, usageHandler);
exports.default = router;
