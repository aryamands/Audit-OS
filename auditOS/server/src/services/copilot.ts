import crypto from 'crypto'

// ── DLP boundary: only structured metadata ever reaches Copilot ──────────────
// FORBIDDEN fields: evidenceFileContent, clientDocumentText, uploadedFileNames,
// clientSystemNames. Log a security warning if auditorRemarksText > 500 chars.

export type CopilotIntent =
  | 'WRITE_OBSERVATION' | 'WRITE_FINDING' | 'DRAFT_RECOMMENDATION'
  | 'FILL_GAP_ANALYSIS' | 'WRITE_MANAGER_REMARK' | 'DRAFT_EXEC_SUMMARY'
  | 'GENERATE_SOA' | 'CREATE_RISK_ENTRY' | 'DRAFT_MRM' | 'TRAINING_AGENDA'

export type CopilotOutputFormat =
  | 'KPMG_OBSERVATION' | 'KPMG_FINDING' | 'KPMG_EXEC_SUMMARY'
  | 'KPMG_MANAGER_REMARK' | 'KPMG_POLICY_DRAFT' | 'MRM_SLIDE_TEXT'

export interface CopilotPayload {
  intent: CopilotIntent
  requestedBy: string
  role: 'AUDITOR' | 'MANAGER' | 'PARTNER'
  controlRef?: string
  controlName?: string
  controlStatus?: string
  severity?: string
  isoRequirementText?: string
  newIn2022?: boolean
  auditorRemarksText?: string        // Max 500 chars — user-typed only, never file content
  gapType?: string
  controlStatusSummary?: { ref: string; name: string; status: string }[]
  ncrSummary?: { ncrNumber: string; controlName: string; severity: string }[]
  phaseCompletionData?: { phase: number; name: string; percentComplete: number }[]
  maturityScore?: number
  criticalCount?: number
  highCount?: number
  outputFormat: CopilotOutputFormat
  targetField: string
}

export interface CopilotResult {
  draft: string
  payloadHash: string
}

const FORMAT_INSTRUCTIONS: Record<CopilotOutputFormat, string> = {
  KPMG_OBSERVATION: 'Format: ISO control reference header, then Observation paragraph (3–5 sentences describing the gap), then Recommendation (2–3 numbered action items). Formal British English. Under 300 words. No client names.',
  KPMG_FINDING: 'Format: Finding title, Background (1–2 sentences), Finding paragraph (3–4 sentences), Risk implication (1 sentence), Recommendation (2–3 numbered action items). Under 350 words.',
  KPMG_EXEC_SUMMARY: 'Format: Executive Summary heading, overall maturity assessment (2 sentences), key findings table summary (prose), top 3 critical risks by control name only, recommended next steps. Under 400 words.',
  KPMG_MANAGER_REMARK: 'Format: Brief review comment (2–3 sentences) noting whether the auditor finding is supported, any concerns about completeness, and whether you recommend approval or further evidence. Professional tone.',
  KPMG_POLICY_DRAFT: 'Format: Policy title, Purpose section, Scope section, Policy Statement (bullet points), Roles and Responsibilities, Review cycle. Formal British English.',
  MRM_SLIDE_TEXT: 'Format: Slide title, 3–5 bullet points (max 15 words each), one-line speaker note. Suitable for management presentation.',
}

export function buildSystemPrompt(payload: CopilotPayload): string {
  const formatInstr = FORMAT_INSTRUCTIONS[payload.outputFormat]

  let controlContext = ''
  if (payload.controlRef) {
    controlContext = `\nControl: ${payload.controlRef}${payload.controlName ? ` — ${payload.controlName}` : ''}`
    if (payload.isoRequirementText) controlContext += `\nISO requirement: ${payload.isoRequirementText}`
    if (payload.controlStatus) controlContext += `\nAssessment status: ${payload.controlStatus.replace('_', ' ')}`
    if (payload.severity) controlContext += `\nSeverity: ${payload.severity}`
    if (payload.newIn2022) controlContext += `\nNote: This is a new control introduced in ISO 27001:2022.`
  }

  let auditorInput = ''
  if (payload.auditorRemarksText) {
    auditorInput = `\nAuditor field notes: ${payload.auditorRemarksText}\nExpand these notes into a full KPMG-format observation.`
  }

  let aggregateContext = ''
  if (payload.controlStatusSummary?.length) {
    const nc = payload.controlStatusSummary.filter(c => c.status === 'NON_COMPLIANT').length
    const partial = payload.controlStatusSummary.filter(c => c.status === 'PARTIAL').length
    aggregateContext += `\nEngagement summary: ${payload.controlStatusSummary.length} controls assessed, ${nc} non-compliant, ${partial} partial.`
  }
  if (payload.ncrSummary?.length) {
    aggregateContext += `\nNCRs raised: ${payload.ncrSummary.map(n => `${n.ncrNumber} (${n.severity})`).join(', ')}.`
  }

  return [
    'You are a KPMG India GRC auditor writing an ISO 27001:2022 audit document in KPMG house style.',
    `Output format required: ${formatInstr}`,
    controlContext,
    aggregateContext,
    auditorInput,
    '\nConstraints: Do not include the client organisation name, specific tool product names, or any personally identifiable information. Do not invent facts not present in the provided notes. Output plain text only — no markdown headers or bullet symbols unless the format requires them.',
  ].filter(Boolean).join('\n')
}

export function hashPayload(payload: CopilotPayload): string {
  const safe = { ...payload, auditorRemarksText: payload.auditorRemarksText?.slice(0, 500) }
  return crypto.createHash('sha256').update(JSON.stringify(safe)).digest('hex').slice(0, 16)
}

export async function callCopilot(payload: CopilotPayload): Promise<CopilotResult> {
  // DLP: enforce 500 char limit on auditor text
  if (payload.auditorRemarksText && payload.auditorRemarksText.length > 500) {
    console.warn(`[Copilot DLP] auditorRemarksText truncated from ${payload.auditorRemarksText.length} to 500 chars for user ${payload.requestedBy}`)
    payload.auditorRemarksText = payload.auditorRemarksText.slice(0, 500)
  }

  const payloadHash = hashPayload(payload)
  const systemPrompt = buildSystemPrompt(payload)

  const endpoint = process.env.COPILOT_ENDPOINT
  const key = process.env.COPILOT_API_KEY

  if (!endpoint || !key) {
    return { draft: buildTemplateFallback(payload), payloadHash }
  }

  try {
    const response = await fetch(`${endpoint}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'api-key': key },
      body: JSON.stringify({
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Please write the ${payload.intent.replace('_', ' ').toLowerCase()} now.` },
        ],
        max_tokens: 500,
        temperature: 0.3,
      }),
    })
    if (!response.ok) throw new Error(`Copilot API error: ${response.status}`)
    const data = await response.json() as any
    return { draft: data.choices[0].message.content.trim(), payloadHash }
  } catch (err) {
    console.error('[Copilot] API call failed, using template fallback:', err)
    return { draft: buildTemplateFallback(payload), payloadHash }
  }
}

function buildTemplateFallback(payload: CopilotPayload): string {
  const ref = payload.controlRef || 'the control'
  const name = payload.controlName || 'Information Security Control'
  const status = payload.controlStatus?.replace('_', ' ').toLowerCase() || 'non-compliant'
  const sev = payload.severity || 'HIGH'
  const notes = payload.auditorRemarksText || ''

  switch (payload.intent) {
    case 'WRITE_OBSERVATION':
    case 'WRITE_FINDING':
      return `${ref} — ${name}\n\nObservation: During the assessment of ${ref} (${name}), the organisation was found to be ${status}. ${notes ? `The auditor observed: ${notes}` : 'Evidence reviewed during fieldwork indicated gaps in the current control implementation.'} This represents a ${sev.toLowerCase()} severity finding that requires management attention.\n\nRecommendation:\n1. Develop and implement a remediation plan for ${name} with clear ownership and target dates.\n2. Conduct a root cause analysis to identify systemic weaknesses.\n3. Establish monitoring controls to track progress and prevent recurrence.`

    case 'DRAFT_RECOMMENDATION':
      return `Recommendation for ${ref} — ${name}:\n1. The organisation should establish a formal process for ${name.toLowerCase()} aligned with ISO 27001:2022 requirements.\n2. Assign clear ownership and accountability with defined review intervals.\n3. Document evidence of implementation and test effectiveness within 90 days.`

    case 'WRITE_MANAGER_REMARK':
      return `Reviewed the auditor's finding for ${ref}. The observation is supported by the evidence reviewed during fieldwork. The ${sev.toLowerCase()} severity rating appears appropriate given the nature of the gap identified. I recommend this finding be included in the final report and escalated to the relevant control owner for remediation planning.`

    case 'DRAFT_EXEC_SUMMARY':
      return `Executive Summary\n\nThis ISO 27001:2022 gap assessment has identified areas requiring management attention across the organisation's information security management system. ${payload.criticalCount || 0} critical and ${payload.highCount || 0} high severity findings were identified during fieldwork. The organisation demonstrates a foundational information security posture; however, targeted improvements are required before certification readiness can be confirmed. Management is advised to prioritise remediation of critical findings and establish a formal ISMS governance structure.`

    case 'GENERATE_SOA':
      return `Statement of Applicability — ISO 27001:2022\n\nThis Statement of Applicability documents the controls selected from ISO 27001:2022 Annex A, their applicability status, and justification based on the risk assessment and gap analysis conducted for this engagement. Controls marked as applicable have been assessed against current implementation evidence.`

    default:
      return `Copilot draft for ${payload.intent.replace(/_/g, ' ').toLowerCase()} — ${ref} ${name}.\n\n${notes ? `Based on auditor notes: ${notes}` : 'Template draft — please add specific details.'}`
  }
}

// Legacy export for backward compatibility with existing report route
export async function draftFindingNarrative(metadata: {
  controlRef: string; controlName: string; status: 'PARTIAL' | 'NON_COMPLIANT'; severity: string; auditorConclusion: string
}): Promise<{ finding: string; recommendation: string }> {
  const result = await callCopilot({
    intent: 'WRITE_FINDING',
    requestedBy: 'system',
    role: 'AUDITOR',
    controlRef: metadata.controlRef,
    controlName: metadata.controlName,
    controlStatus: metadata.status,
    severity: metadata.severity,
    auditorRemarksText: metadata.auditorConclusion,
    outputFormat: 'KPMG_FINDING',
    targetField: 'auditorRemarks',
  })
  const lines = result.draft.split('\n\n')
  return {
    finding: lines[0] || result.draft,
    recommendation: lines[lines.length - 1] || 'See full observation above.',
  }
}
