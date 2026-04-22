"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateEngagementReport = generateEngagementReport;
const docx_1 = require("docx");
const prisma_1 = require("../db/prisma");
const KPMG_BLUE = '00338D';
const WHITE = 'FFFFFF';
const RED = 'D0021B';
const AMBER = 'F5A623';
const GREEN = '00A36C';
function statusColor(status) {
    if (status === 'COMPLIANT')
        return GREEN;
    if (status === 'PARTIAL')
        return AMBER;
    if (status === 'NON_COMPLIANT')
        return RED;
    return '999999';
}
function statusLabel(status) {
    const map = {
        COMPLIANT: 'Compliant',
        PARTIAL: 'Partial',
        NON_COMPLIANT: 'Non-Compliant',
        IN_PROGRESS: 'In Progress',
        NOT_STARTED: 'Not Started',
    };
    return map[status] || status;
}
async function generateEngagementReport(engagementId) {
    const engagement = await prisma_1.prisma.engagement.findUniqueOrThrow({
        where: { id: engagementId },
        include: {
            controlResponses: {
                include: { control: true },
                orderBy: { control: { sortOrder: 'asc' } },
            },
            pools: { include: { user: { select: { name: true, role: true } } } },
            phaseApprovals: {
                where: { role: 'MANAGER' },
                include: { approvedByUser: { select: { name: true } } },
                orderBy: { approvedAt: 'desc' },
            },
        },
    });
    const managerApproval = engagement.phaseApprovals[0];
    const managerName = managerApproval?.approvedByUser?.name || 'Manager';
    const managerDate = managerApproval?.approvedAt
        ? managerApproval.approvedAt.toLocaleDateString('en-IN')
        : new Date().toLocaleDateString('en-IN');
    const total = engagement.controlResponses.length;
    const compliant = engagement.controlResponses.filter(r => r.status === 'COMPLIANT').length;
    const partial = engagement.controlResponses.filter(r => r.status === 'PARTIAL').length;
    const nonCompliant = engagement.controlResponses.filter(r => r.status === 'NON_COMPLIANT').length;
    const findings = engagement.controlResponses.filter(r => r.status === 'NON_COMPLIANT' || r.status === 'PARTIAL');
    const headerRow = (cells) => new docx_1.TableRow({
        tableHeader: true,
        children: cells.map(text => new docx_1.TableCell({
            shading: { fill: KPMG_BLUE, type: docx_1.ShadingType.CLEAR, color: KPMG_BLUE },
            children: [new docx_1.Paragraph({ children: [new docx_1.TextRun({ text, color: WHITE, bold: true, size: 20 })] })],
        })),
    });
    const findingsTable = new docx_1.Table({
        width: { size: 100, type: docx_1.WidthType.PERCENTAGE },
        rows: [
            headerRow(['Ref', 'Control', 'Status', 'Severity', 'Notes']),
            ...findings.map((r) => new docx_1.TableRow({
                children: [
                    new docx_1.TableCell({ children: [new docx_1.Paragraph({ children: [new docx_1.TextRun({ text: r.control.clauseRef, size: 18, color: KPMG_BLUE, bold: true })] })] }),
                    new docx_1.TableCell({ children: [new docx_1.Paragraph({ children: [new docx_1.TextRun({ text: r.control.controlName, size: 18 })] })] }),
                    new docx_1.TableCell({ children: [new docx_1.Paragraph({ children: [new docx_1.TextRun({ text: statusLabel(r.status), size: 18, color: statusColor(r.status), bold: true })] })] }),
                    new docx_1.TableCell({ children: [new docx_1.Paragraph({ children: [new docx_1.TextRun({ text: r.severity || '-', size: 18 })] })] }),
                    new docx_1.TableCell({
                        children: [
                            new docx_1.Paragraph({ children: [new docx_1.TextRun({ text: r.auditorRemarks?.slice(0, 200) || '-', size: 18 })] }),
                            ...(r.auditorRemarksAiAssisted
                                ? [new docx_1.Paragraph({ children: [new docx_1.TextRun({ text: `Observation drafted with Copilot assistance - reviewed and approved by ${managerName} on ${managerDate}.`, size: 16, color: '8A6D1A' })] })]
                                : []),
                        ],
                    }),
                ],
            })),
        ],
    });
    const doc = new docx_1.Document({
        sections: [{
                children: [
                    new docx_1.Paragraph({ heading: docx_1.HeadingLevel.TITLE, alignment: docx_1.AlignmentType.CENTER, children: [new docx_1.TextRun({ text: 'AuditOS', color: KPMG_BLUE, bold: true, size: 52 })] }),
                    new docx_1.Paragraph({ alignment: docx_1.AlignmentType.CENTER, children: [new docx_1.TextRun({ text: 'Information Security Audit Report', size: 28, color: KPMG_BLUE })] }),
                    new docx_1.Paragraph({ alignment: docx_1.AlignmentType.CENTER, children: [new docx_1.TextRun({ text: 'ISO 27001:2022', size: 24 })] }),
                    new docx_1.Paragraph({ children: [] }),
                    new docx_1.Paragraph({ children: [new docx_1.TextRun({ text: `Client: ${engagement.clientName}`, size: 22, bold: true })] }),
                    new docx_1.Paragraph({ children: [new docx_1.TextRun({ text: `Engagement: ${engagement.engagementCode}`, size: 22 })] }),
                    new docx_1.Paragraph({ children: [new docx_1.TextRun({ text: `Report Date: ${new Date().toLocaleDateString('en-IN')}`, size: 22 })] }),
                    new docx_1.Paragraph({ children: [] }),
                    new docx_1.Paragraph({ heading: docx_1.HeadingLevel.HEADING_1, children: [new docx_1.TextRun({ text: '1. Executive Summary', color: KPMG_BLUE, bold: true, size: 28 })] }),
                    new docx_1.Paragraph({ children: [new docx_1.TextRun({ text: `This report presents the findings of the ISO 27001:2022 information security audit conducted for ${engagement.clientName}. The assessment covered ${total} controls across all annexes and management clauses.`, size: 22 })] }),
                    new docx_1.Paragraph({ children: [] }),
                    new docx_1.Paragraph({ heading: docx_1.HeadingLevel.HEADING_2, children: [new docx_1.TextRun({ text: '2. Compliance Summary', color: KPMG_BLUE, bold: true, size: 24 })] }),
                    new docx_1.Table({
                        width: { size: 60, type: docx_1.WidthType.PERCENTAGE },
                        rows: [
                            headerRow(['Status', 'Count', 'Percentage']),
                            ...[
                                ['Compliant', compliant, ((compliant / Math.max(1, total)) * 100).toFixed(0) + '%'],
                                ['Partial', partial, ((partial / Math.max(1, total)) * 100).toFixed(0) + '%'],
                                ['Non-Compliant', nonCompliant, ((nonCompliant / Math.max(1, total)) * 100).toFixed(0) + '%'],
                            ].map(([label, count, pct]) => new docx_1.TableRow({
                                children: [String(label), String(count), String(pct)].map(t => new docx_1.TableCell({
                                    children: [new docx_1.Paragraph({ children: [new docx_1.TextRun({ text: t, size: 20 })] })],
                                })),
                            })),
                        ],
                    }),
                    new docx_1.Paragraph({ children: [] }),
                    new docx_1.Paragraph({ heading: docx_1.HeadingLevel.HEADING_2, children: [new docx_1.TextRun({ text: '3. Findings', color: KPMG_BLUE, bold: true, size: 24 })] }),
                    ...(findings.length ? [findingsTable] : [new docx_1.Paragraph({ children: [new docx_1.TextRun({ text: 'No findings identified.', size: 22 })] })]),
                    new docx_1.Paragraph({ children: [] }),
                    new docx_1.Paragraph({ alignment: docx_1.AlignmentType.CENTER, children: [new docx_1.TextRun({ text: 'KPMG India - GRC Practice | Internal Confidential', size: 18, color: '999999' })] }),
                ],
            }],
    });
    return await docx_1.Packer.toBuffer(doc);
}
