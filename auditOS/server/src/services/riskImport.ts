import * as XLSX from 'xlsx'

export interface ParsedExcel {
  headers: string[]
  rows: Record<string, any>[]
  totalRows: number
}

export interface FieldMapping {
  excelHeader: string
  auditosField: string | null
}

// All mappable AuditOS risk fields with display labels
export const AUDITOS_RISK_FIELDS: Record<string, string> = {
  assetOrProcess:       'Asset / Process Name',
  assetType:            'Asset Type',
  assetOwner:           'Asset Owner',
  assetValue:           'Asset Value (1–5)',
  threat:               'Threat Description',
  threatCategory:       'Threat Category',
  vulnerability:        'Vulnerability',
  existingControls:     'Existing Controls',
  likelihoodInherent:   'Likelihood (Inherent)',
  impactInherent:       'Impact (Inherent)',
  treatment:            'Treatment (MITIGATE/ACCEPT/TRANSFER/AVOID)',
  treatmentAction:      'Treatment Action',
  responsiblePerson:    'Responsible Person',
  targetDate:           'Target Date',
  likelihoodResidual:   'Likelihood (Residual)',
  impactResidual:       'Impact (Residual)',
  linkedControls:       'Linked ISO Controls',
  status:               'Risk Status',
  riskType:             'Risk Type (ASSET_BASED/PROCESS_BASED)',
}

// Keyword patterns for auto-mapping
const FIELD_KEYWORDS: Record<string, string[]> = {
  assetOrProcess:       ['asset', 'process', 'system', 'resource', 'component'],
  assetType:            ['asset type', 'type of asset', 'category of asset'],
  assetOwner:           ['owner', 'custodian', 'responsible owner', 'asset owner'],
  assetValue:           ['asset value', 'value', 'criticality', 'importance'],
  threat:               ['threat', 'threat description', 'threat scenario', 'attack'],
  threatCategory:       ['threat category', 'threat type', 'category'],
  vulnerability:        ['vulnerability', 'weakness', 'gap', 'exposure'],
  existingControls:     ['existing control', 'current control', 'control in place', 'mitigation'],
  likelihoodInherent:   ['likelihood', 'probability', 'inherent likelihood', 'gross likelihood', 'l(i)', 'likelihood (i)'],
  impactInherent:       ['impact', 'consequence', 'inherent impact', 'gross impact', 'i(i)', 'impact (i)'],
  treatment:            ['treatment', 'risk treatment', 'response', 'strategy'],
  treatmentAction:      ['treatment action', 'action', 'remediation', 'action plan', 'plan'],
  responsiblePerson:    ['responsible', 'person', 'owner', 'assignee', 'responsible party'],
  targetDate:           ['target date', 'due date', 'completion date', 'deadline', 'review date'],
  likelihoodResidual:   ['residual likelihood', 'likelihood (r)', 'l(r)', 'net likelihood'],
  impactResidual:       ['residual impact', 'impact (r)', 'i(r)', 'net impact'],
  linkedControls:       ['control ref', 'iso control', 'linked control', 'annex', 'clause'],
  status:               ['status', 'risk status', 'state'],
  riskType:             ['risk type', 'type'],
}

export function parseExcelBuffer(buffer: Buffer): ParsedExcel {
  const workbook = XLSX.read(buffer, { type: 'buffer', cellDates: true })
  const sheetName = workbook.SheetNames[0]
  const sheet = workbook.Sheets[sheetName]
  const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' }) as Record<string, any>[]

  if (!rows.length) return { headers: [], rows: [], totalRows: 0 }

  const headers = Object.keys(rows[0])
  return { headers, rows, totalRows: rows.length }
}

export function autoMapColumns(headers: string[]): FieldMapping[] {
  return headers.map(header => {
    const normalized = header.toLowerCase().trim()
    let bestField: string | null = null
    let bestScore = 0

    for (const [field, keywords] of Object.entries(FIELD_KEYWORDS)) {
      for (const keyword of keywords) {
        if (normalized === keyword) {
          // Exact match — highest priority
          bestField = field
          bestScore = 100
          break
        }
        if (normalized.includes(keyword) || keyword.includes(normalized)) {
          const score = keyword.length / Math.max(normalized.length, keyword.length) * 80
          if (score > bestScore) {
            bestScore = score
            bestField = field
          }
        }
      }
      if (bestScore === 100) break
    }

    return { excelHeader: header, auditosField: bestScore >= 30 ? bestField : null }
  })
}

export function transformRows(
  rows: Record<string, any>[],
  mapping: FieldMapping[],
  engagementId: string,
  userId: string,
): any[] {
  const activeMap = mapping.filter(m => m.auditosField)

  return rows.map((row, idx) => {
    const risk: any = {
      engagementId,
      riskType: 'ASSET_BASED',
      riskId: `RSK-IMP-${String(idx + 1).padStart(3, '0')}`,
      assetOrProcess: 'Imported Risk',
      assetOwner: 'To be assigned',
      assetValue: 3,
      threat: 'Imported',
      threatCategory: 'Other',
      vulnerability: 'Imported',
      existingControls: 'Imported',
      likelihoodInherent: 3,
      impactInherent: 3,
      inherentScore: 9,
      treatment: 'MITIGATE',
      linkedControls: [],
      status: 'OPEN',
    }

    for (const m of activeMap) {
      const raw = String(row[m.excelHeader] ?? '').trim()
      if (!raw) continue

      const f = m.auditosField!
      if (f === 'likelihoodInherent' || f === 'impactInherent' || f === 'likelihoodResidual' || f === 'impactResidual' || f === 'assetValue') {
        const n = parseInt(raw, 10)
        if (!isNaN(n)) risk[f] = Math.min(5, Math.max(1, n))
      } else if (f === 'targetDate') {
        const d = raw instanceof Date ? raw : new Date(raw)
        if (!isNaN(d.getTime())) risk[f] = d
      } else if (f === 'linkedControls') {
        risk[f] = raw.split(/[,;|]/).map((s: string) => s.trim()).filter(Boolean)
      } else if (f === 'treatment') {
        const val = raw.toUpperCase()
        risk[f] = ['MITIGATE', 'ACCEPT', 'TRANSFER', 'AVOID'].includes(val) ? val : 'MITIGATE'
      } else if (f === 'status') {
        const val = raw.toUpperCase().replace(/\s+/g, '_')
        risk[f] = ['OPEN', 'IN_TREATMENT', 'CLOSED', 'ACCEPTED'].includes(val) ? val : 'OPEN'
      } else if (f === 'riskType') {
        risk[f] = raw.toUpperCase().includes('PROCESS') ? 'PROCESS_BASED' : 'ASSET_BASED'
      } else {
        risk[f] = raw
      }
    }

    // Auto-calculate scores
    risk.inherentScore = (risk.likelihoodInherent || 3) * (risk.impactInherent || 3)
    if (risk.likelihoodResidual && risk.impactResidual) {
      risk.residualScore = risk.likelihoodResidual * risk.impactResidual
    }

    return risk
  })
}
