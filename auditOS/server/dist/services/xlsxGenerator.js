"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateEngagementXlsx = generateEngagementXlsx;
const exceljs_1 = __importDefault(require("exceljs"));
const prisma_1 = require("../db/prisma");
const KPMG_BLUE = '00338D';
const WHITE = 'FFFFFFFF';
const GREEN = 'FF00A36C';
const AMBER = 'FFF5A623';
const RED = 'FFD0021B';
const LIGHT_BLUE = 'FFF5F8FF';
function statusFill(status) {
    if (status === 'COMPLIANT')
        return GREEN;
    if (status === 'PARTIAL')
        return AMBER;
    if (status === 'NON_COMPLIANT')
        return RED;
    return 'FF999999';
}
async function generateEngagementXlsx(engagementId) {
    const engagement = await prisma_1.prisma.engagement.findUniqueOrThrow({
        where: { id: engagementId },
        include: {
            controlResponses: { include: { control: true, updatedByUser: { select: { name: true } } }, orderBy: { control: { sortOrder: 'asc' } } },
            pools: { include: { user: { select: { name: true, role: true } } } },
        },
    });
    const wb = new exceljs_1.default.Workbook();
    wb.creator = 'AuditOS — KPMG India GRC';
    wb.created = new Date();
    // ── Sheet 1: Summary ──────────────────────────────────────────
    const summary = wb.addWorksheet('Summary');
    summary.columns = [{ width: 30 }, { width: 20 }];
    const addHeader = (ws, text) => {
        const row = ws.addRow([text]);
        row.getCell(1).font = { bold: true, color: { argb: WHITE }, size: 12 };
        row.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: `FF${KPMG_BLUE}` } };
        row.height = 20;
    };
    addHeader(summary, 'AuditOS — Engagement Summary');
    summary.addRow([]);
    summary.addRow(['Client', engagement.clientName]);
    summary.addRow(['Engagement Code', engagement.engagementCode]);
    summary.addRow(['Framework', engagement.frameworks.join(', ')]);
    summary.addRow(['Start Date', new Date(engagement.startDate).toLocaleDateString('en-IN')]);
    summary.addRow(['Target Date', new Date(engagement.targetDate).toLocaleDateString('en-IN')]);
    summary.addRow(['Report Generated', new Date().toLocaleDateString('en-IN')]);
    summary.addRow([]);
    const total = 100;
    const compliant = engagement.controlResponses.filter(r => r.status === 'COMPLIANT').length;
    const partial = engagement.controlResponses.filter(r => r.status === 'PARTIAL').length;
    const nonCompliant = engagement.controlResponses.filter(r => r.status === 'NON_COMPLIANT').length;
    addHeader(summary, 'Compliance Summary');
    [['Compliant', compliant, `${((compliant / total) * 100).toFixed(0)}%`],
        ['Partial', partial, `${((partial / total) * 100).toFixed(0)}%`],
        ['Non-Compliant', nonCompliant, `${((nonCompliant / total) * 100).toFixed(0)}%`],
        ['Not Assessed', total - compliant - partial - nonCompliant, `${(((total - compliant - partial - nonCompliant) / total) * 100).toFixed(0)}%`],
    ].forEach(([label, count, pct]) => summary.addRow([label, count, pct]));
    // ── Sheet 2: All Controls ──────────────────────────────────────
    const controls = wb.addWorksheet('All Controls');
    controls.columns = [
        { header: 'Ref', width: 12 }, { header: 'Section', width: 28 },
        { header: 'Control Name', width: 45 }, { header: 'Status', width: 18 },
        { header: 'Severity', width: 12 }, { header: 'Auditor Notes', width: 50 },
        { header: 'Updated By', width: 18 }, { header: 'New in 2022', width: 14 },
    ];
    // Style header row
    controls.getRow(1).eachCell(cell => {
        cell.font = { bold: true, color: { argb: WHITE } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: `FF${KPMG_BLUE}` } };
        cell.alignment = { vertical: 'middle' };
    });
    controls.getRow(1).height = 20;
    // Fill all 100 controls (seed data)
    const allControls = await prisma_1.prisma.control.findMany({ where: { framework: 'ISO27001:2022' }, orderBy: { sortOrder: 'asc' } });
    const responseMap = Object.fromEntries(engagement.controlResponses.map(r => [r.controlId, r]));
    allControls.forEach((ctrl, i) => {
        const resp = responseMap[ctrl.id];
        const row = controls.addRow([
            ctrl.clauseRef, ctrl.section, ctrl.controlName,
            resp?.status?.replace('_', ' ') || 'NOT STARTED',
            resp?.severity || '—',
            resp?.auditorRemarks || '',
            resp?.updatedByUser?.name || '—',
            ctrl.newIn2022 ? 'Yes' : 'No',
        ]);
        // Alternate row shading
        if (i % 2 === 1) {
            row.eachCell(cell => { cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: LIGHT_BLUE } }; });
        }
        // Status cell color
        const statusCell = row.getCell(4);
        const fill = statusFill(resp?.status || '');
        statusCell.font = { bold: true, color: { argb: WHITE } };
        statusCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fill } };
    });
    controls.autoFilter = { from: 'A1', to: 'H1' };
    controls.views = [{ state: 'frozen', ySplit: 1 }];
    // ── Sheet 3: Findings Only ────────────────────────────────────
    const findings = wb.addWorksheet('Findings');
    findings.columns = [
        { header: 'Ref', width: 12 }, { header: 'Control Name', width: 45 },
        { header: 'Status', width: 18 }, { header: 'Severity', width: 12 },
        { header: 'Auditor Notes', width: 60 }, { header: 'Updated By', width: 18 },
    ];
    findings.getRow(1).eachCell(cell => {
        cell.font = { bold: true, color: { argb: WHITE } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: `FF${KPMG_BLUE}` } };
    });
    engagement.controlResponses
        .filter(r => r.status === 'NON_COMPLIANT' || r.status === 'PARTIAL')
        .forEach(r => {
        const row = findings.addRow([r.control.clauseRef, r.control.controlName, r.status.replace('_', ' '), r.severity || '—', r.auditorRemarks || '', r.updatedByUser?.name || '—']);
        row.getCell(3).font = { bold: true, color: { argb: WHITE } };
        row.getCell(3).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: statusFill(r.status) } };
    });
    const buf = await wb.xlsx.writeBuffer();
    return Buffer.from(buf);
}
