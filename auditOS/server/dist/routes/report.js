"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const prisma_1 = require("../db/prisma");
const auth_1 = require("../middleware/auth");
const engagementGuard_1 = require("../middleware/engagementGuard");
const docxGenerator_1 = require("../services/docxGenerator");
const xlsxGenerator_1 = require("../services/xlsxGenerator");
const weeklyDeck_1 = require("../services/weeklyDeck");
const copilot_1 = require("../services/copilot");
const router = (0, express_1.Router)();
router.use(auth_1.requireAuth);
// Generate DOCX report
router.get('/engagement/:engagementId/docx', engagementGuard_1.requireEngagementAccess, async (req, res) => {
    try {
        const buffer = await (0, docxGenerator_1.generateEngagementReport)(req.params.engagementId);
        const eng = await prisma_1.prisma.engagement.findUnique({ where: { id: req.params.engagementId }, select: { engagementCode: true } });
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
        res.setHeader('Content-Disposition', `attachment; filename="${eng?.engagementCode}-Report.docx"`);
        res.send(buffer);
        await prisma_1.prisma.auditLogEntry.create({
            data: { engagementId: req.params.engagementId, userId: req.user.id, action: 'GENERATE_REPORT', target: 'DOCX' },
        });
    }
    catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Failed to generate report' });
    }
});
// Draft one finding narrative via Copilot (metadata only)
router.post('/engagement/:engagementId/draft-finding', engagementGuard_1.requireEngagementAccess, (0, auth_1.requireRole)('MANAGER', 'PARTNER'), async (req, res) => {
    const { controlId } = req.body;
    if (!controlId)
        return res.status(400).json({ error: 'controlId required' });
    const response = await prisma_1.prisma.controlResponse.findUnique({
        where: { engagementId_controlId_phase: { engagementId: req.params.engagementId, controlId, phase: 3 } },
        include: { control: { select: { clauseRef: true, controlName: true } } },
    });
    if (!response)
        return res.status(404).json({ error: 'Response not found' });
    if (response.status !== 'PARTIAL' && response.status !== 'NON_COMPLIANT') {
        return res.status(400).json({ error: 'Findings can only be drafted for partial or non-compliant controls' });
    }
    try {
        // DLP: only pass structured metadata — never auditorNotes verbatim (could contain PII)
        const draft = await (0, copilot_1.draftFindingNarrative)({
            controlRef: response.control.clauseRef,
            controlName: response.control.controlName,
            status: response.status,
            severity: response.severity || 'MEDIUM',
            auditorConclusion: (response.auditorRemarks || '').slice(0, 200),
        });
        res.json(draft);
    }
    catch {
        res.status(500).json({ error: 'Copilot unavailable — using template fallback' });
    }
});
// Generate XLSX report
router.get('/engagement/:engagementId/xlsx', engagementGuard_1.requireEngagementAccess, async (req, res) => {
    try {
        const buffer = await (0, xlsxGenerator_1.generateEngagementXlsx)(req.params.engagementId);
        const eng = await prisma_1.prisma.engagement.findUnique({ where: { id: req.params.engagementId }, select: { engagementCode: true } });
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', `attachment; filename="${eng?.engagementCode}-Checklist.xlsx"`);
        res.send(buffer);
    }
    catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Failed to generate XLSX' });
    }
});
// Weekly status deck
router.get('/engagement/:engagementId/weekly-deck', engagementGuard_1.requireEngagementAccess, (0, auth_1.requireRole)('MANAGER', 'PARTNER'), async (req, res) => {
    try {
        const buffer = await (0, weeklyDeck_1.generateWeeklyDeck)(req.params.engagementId);
        const eng = await prisma_1.prisma.engagement.findUnique({ where: { id: req.params.engagementId }, select: { engagementCode: true, clientName: true } });
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
        res.setHeader('Content-Disposition', `attachment; filename="${eng?.clientName}-WeeklyDeck-${new Date().toISOString().slice(0, 10)}.docx"`);
        res.send(buffer);
    }
    catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Failed to generate weekly deck' });
    }
});
exports.default = router;
