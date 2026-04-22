import { Document, Packer, Paragraph, Table, TableRow, TableCell, TextRun, HeadingLevel, AlignmentType, WidthType, ShadingType, BorderStyle } from 'docx'
import { prisma } from '../db/prisma'

const KPMG_BLUE = '00338D'
const WHITE = 'FFFFFF'
const GREEN = '00A36C'
const AMBER = 'F5A623'
const RED = 'D0021B'

function statusColor(status: string) {
  if (status === 'COMPLIANT') return GREEN
  if (status === 'PARTIAL') return AMBER
  if (status === 'NON_COMPLIANT') return RED
  return '999999'
}

export async function generateWeeklyDeck(engagementId: string): Promise<Buffer> {
  const engagement = await prisma.engagement.findUniqueOrThrow({
    where: { id: engagementId },
    include: {
      controlResponses: { include: { control: true }, orderBy: { updatedAt: 'desc' } },
      pools: { include: { user: { select: { name: true, role: true } } } },
      _count: { select: { evidence: true, flags: true } },
    },
  })

  const total = 100
  const compliant = engagement.controlResponses.filter(r => r.status === 'COMPLIANT').length
  const partial = engagement.controlResponses.filter(r => r.status === 'PARTIAL').length
  const nonCompliant = engagement.controlResponses.filter(r => r.status === 'NON_COMPLIANT').length
  const assessed = compliant + partial + nonCompliant
  const pct = Math.round((assessed / total) * 100)
  const daysLeft = Math.ceil((new Date(engagement.targetDate).getTime() - Date.now()) / 86400000)

  const recentFindings = engagement.controlResponses
    .filter(r => r.status === 'NON_COMPLIANT' || r.status === 'PARTIAL')
    .slice(0, 5)

  const headerRow = (cells: string[]) => new TableRow({
    tableHeader: true,
    children: cells.map(text => new TableCell({
      shading: { fill: KPMG_BLUE, type: ShadingType.CLEAR, color: KPMG_BLUE },
      children: [new Paragraph({ children: [new TextRun({ text, color: WHITE, bold: true, size: 18 })] })],
    })),
  })

  const doc = new Document({
    sections: [{
      children: [
        // Cover
        new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'AuditOS', color: KPMG_BLUE, bold: true, size: 56 })] }),
        new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Weekly Status Update', color: KPMG_BLUE, size: 32 })] }),
        new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: engagement.clientName, bold: true, size: 28 })] }),
        new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: `Week of ${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}`, size: 22, color: '666666' })] }),
        new Paragraph({ children: [] }),

        // Progress snapshot
        new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text: 'Assessment Progress', color: KPMG_BLUE, bold: true, size: 26 })] }),
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            headerRow(['Metric', 'This Week']),
            ...([
              ['Controls Assessed', `${assessed} / ${total} (${pct}%)`],
              ['Compliant', String(compliant)],
              ['Partial Compliance', String(partial)],
              ['Non-Compliant', String(nonCompliant)],
              ['Evidence Files', String(engagement._count.evidence)],
              ['Open Flags', String(engagement._count.flags)],
              ['Days to Target', String(daysLeft)],
            ].map(([label, value]) => new TableRow({
              children: [label, value].map(t => new TableCell({
                children: [new Paragraph({ children: [new TextRun({ text: t, size: 20 })] })],
              })),
            }))),
          ],
        }),
        new Paragraph({ children: [] }),

        // Key findings this week
        new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text: 'Key Findings This Week', color: KPMG_BLUE, bold: true, size: 26 })] }),
        ...(recentFindings.length ? [
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              headerRow(['Control', 'Finding', 'Status', 'Severity']),
              ...recentFindings.map(r => new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: r.control.clauseRef, size: 18, color: KPMG_BLUE, bold: true })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: r.control.controlName, size: 18 })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: r.status.replace('_', ' '), size: 18, color: statusColor(r.status), bold: true })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: r.severity || '—', size: 18 })] })] }),
                ],
              })),
            ],
          }),
        ] : [new Paragraph({ children: [new TextRun({ text: 'No findings this week.', size: 22 })] })]),
        new Paragraph({ children: [] }),

        // Next steps
        new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text: 'Next Steps', color: KPMG_BLUE, bold: true, size: 26 })] }),
        ...[
          `Complete assessment of remaining ${total - assessed} controls`,
          'Obtain outstanding evidence for flagged controls',
          'Manager review of completed sections',
          'Client follow-up on open evidence requests',
        ].map(text => new Paragraph({ bullet: { level: 0 }, children: [new TextRun({ text, size: 22 })] })),

        new Paragraph({ children: [] }),
        new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'KPMG India — GRC Practice | Confidential | Generated by AuditOS', size: 16, color: '999999' })] }),
      ],
    }],
  })

  return await Packer.toBuffer(doc)
}
