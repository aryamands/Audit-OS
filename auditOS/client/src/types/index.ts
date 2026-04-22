export type GlobalRole = 'AUDITOR' | 'MANAGER' | 'PARTNER' | 'ADMIN'
export type PoolRole = 'AUDITOR' | 'MANAGER' | 'PARTNER' | 'CLIENT'
export type ControlStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLIANT' | 'PARTIAL' | 'NON_COMPLIANT' | 'NOT_APPLICABLE'
export type Severity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
export type EngagementStatus = 'ACTIVE' | 'UNDER_REVIEW' | 'CLOSED'

export interface User {
  id: string
  name: string
  email: string
  role: GlobalRole
}

export interface Engagement {
  id: string
  clientName: string
  engagementCode: string
  currentPhase: number
  frameworks: string[]
  startDate: string
  targetDate: string
  status: EngagementStatus
  myRole: PoolRole
  pools: { userId: string; role: PoolRole; user: { id: string; name: string; role: string } }[]
  _count: { controlResponses: number; evidence: number; flags: number }
}

export interface Control {
  id: string
  clauseRef: string
  section: string
  controlName: string
  description: string
  newIn2022: boolean
  hasDeepTest: boolean
  sortOrder: number
}

export interface ControlResponse {
  id: string
  engagementId: string
  controlId: string
  status: ControlStatus
  auditorRemarks?: string
  managerRemarks?: string
  severity?: Severity | null
  deepTestData?: Record<string, any> | null
  auditorRemarksAiAssisted: boolean
  auditorRemarksAiAt?: string | null
  auditorRemarksAiBy?: string | null
  managerRemarksAiAssisted: boolean
  managerRemarksAiAt?: string | null
  updatedAt: string
  control: Control
  updatedByUser?: { name: string }
}

export type CopilotIntent =
  | 'WRITE_OBSERVATION'
  | 'WRITE_FINDING'
  | 'DRAFT_RECOMMENDATION'
  | 'FILL_GAP_ANALYSIS'
  | 'WRITE_MANAGER_REMARK'
  | 'DRAFT_EXEC_SUMMARY'
  | 'GENERATE_SOA'
  | 'CREATE_RISK_ENTRY'
  | 'DRAFT_MRM'
  | 'TRAINING_AGENDA'

export type CopilotOutputFormat =
  | 'KPMG_OBSERVATION'
  | 'KPMG_FINDING'
  | 'KPMG_EXEC_SUMMARY'
  | 'KPMG_MANAGER_REMARK'
  | 'KPMG_POLICY_DRAFT'
  | 'MRM_SLIDE_TEXT'

export interface CopilotCommandPayload {
  engagementId: string
  intent: CopilotIntent
  outputFormat: CopilotOutputFormat
  targetField: string
  controlRef?: string
  controlName?: string
  controlStatus?: string
  severity?: string
  isoRequirementText?: string
  newIn2022?: boolean
  auditorRemarksText?: string
  gapType?: string
  controlStatusSummary?: { ref: string; name: string; status: string }[]
  ncrSummary?: { ncrNumber: string; controlName: string; severity: string }[]
  maturityScore?: number
  criticalCount?: number
  highCount?: number
}

export interface CopilotCommandResult {
  draft: string
  logId: string
}

export interface CopilotUsageSummary {
  totalCalls: number
  accepted: number
  byIntent: Record<string, number>
  aiResponses: Array<{
    controlId: string
    auditorRemarksAiAssisted: boolean
    auditorRemarksAiAt?: string | null
    auditorRemarksAiBy?: string | null
    control: { clauseRef: string; controlName: string }
    updatedByUser?: { name: string }
  }>
  logs: Array<{
    id: string
    intent: string
    controlRef?: string | null
    targetField: string
    accepted: boolean
    timestamp: string
  }>
}

export interface Flag {
  id: string
  controlId: string
  message: string
  resolved: boolean
  createdAt: string
  raisedByUser: { name: string; role: string }
}

export interface Evidence {
  id: string
  controlId: string
  fileName: string
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED'
  managerNote?: string
  createdAt: string
  control: { clauseRef: string; controlName: string }
  uploadedByUser: { name: string }
}

export interface Insight {
  id: string
  controlId: string
  gapType: string
  technique: string
  firstQuestion: string
  severity: Severity
  contributedByUser: { name: string }
  control?: { clauseRef: string; controlName: string; section: string }
}

export interface EngagementStats {
  total: number
  compliant: number
  partial: number
  nonCompliant: number
  inProgress: number
  notStarted: number
  openFlags: number
  evidenceCount: number
}
