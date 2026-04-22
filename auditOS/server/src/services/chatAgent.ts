import { prisma } from '../db/prisma'
import { callCopilot } from './copilot'

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

export interface ChatAction {
  type: 'UPDATE_CONTROL_REMARKS' | 'UPDATE_CONTROL_STATUS' | 'CREATE_NCR' | 'RESOLVE_FLAG' | 'NAVIGATE' | 'NONE'
  label: string
  params: Record<string, any>
}

export interface ChatResponse {
  message: string
  action?: ChatAction
  data?: any
}

// Build a rich context snapshot of the engagement for the AI
export async function buildEngagementContext(engagementId: string, userRole: string) {
  const prismaAny = prisma as any

  const [engagement, responses, risks, ncrs, flags, policies] = await Promise.all([
    prisma.engagement.findUnique({ where: { id: engagementId } }),
    prisma.controlResponse.findMany({
      where: { engagementId },
      include: { control: true },
      orderBy: { control: { sortOrder: 'asc' } },
    }),
    prisma.riskItem.findMany({ where: { engagementId }, orderBy: { inherentScore: 'desc' } }),
    prismaAny.nCR.findMany({ where: { engagementId }, orderBy: { createdAt: 'desc' } }),
    prisma.flag.findMany({ where: { engagementId, resolved: false }, include: { control: true } }),
    prismaAny.policyDocument.findMany({ where: { engagementId } }),
  ])

  if (!engagement) throw new Error('Engagement not found')

  const compliant = responses.filter((r: any) => r.status === 'COMPLIANT').length
  const partial = responses.filter((r: any) => r.status === 'PARTIAL').length
  const nonCompliant = responses.filter((r: any) => r.status === 'NON_COMPLIANT').length
  const notStarted = responses.filter((r: any) => r.status === 'NOT_STARTED').length
  const total = responses.length

  const criticalRisks = risks.filter((r: any) => r.inherentScore >= 20)
  const openNCRs = ncrs.filter((n: any) => n.status === 'OPEN' || n.status === 'IN_PROGRESS')
  const majorNCRs = ncrs.filter((n: any) => n.severity === 'MAJOR' && n.status !== 'CLOSED')

  const nonCompliantList = responses
    .filter((r: any) => r.status === 'NON_COMPLIANT')
    .map((r: any) => `${r.control.clauseRef} (${r.severity || 'severity not set'}): ${r.control.controlName}`)
    .join('\n')

  const partialList = responses
    .filter((r: any) => r.status === 'PARTIAL')
    .map((r: any) => `${r.control.clauseRef}: ${r.control.controlName}`)
    .join('\n')

  const flagList = flags
    .map((f: any) => `- ${f.control?.clauseRef || 'General'}: "${f.message}"`)
    .join('\n')

  const riskList = criticalRisks
    .map((r: any) => `- ${r.riskId}: ${r.assetOrProcess} | Inherent: ${r.inherentScore} | ${r.treatment}`)
    .join('\n')

  const policyIssued = policies.filter((p: any) => p.status === 'ISSUED').length
  const policyDraft = policies.filter((p: any) => p.status === 'DRAFT' || p.status === 'NOT_STARTED').length

  return {
    engagement,
    stats: { compliant, partial, nonCompliant, notStarted, total },
    risks,
    ncrs,
    flags,
    policies,
    context: `
ENGAGEMENT: ${engagement.clientName} (${engagement.engagementCode})
PHASE: ${engagement.currentPhase} | STATUS: ${engagement.status}
YOUR ROLE: ${userRole}

COMPLIANCE SNAPSHOT (${total} controls assessed):
- Compliant: ${compliant} (${total ? Math.round(compliant/total*100) : 0}%)
- Partial: ${partial} (${total ? Math.round(partial/total*100) : 0}%)
- Non-Compliant: ${nonCompliant} (${total ? Math.round(nonCompliant/total*100) : 0}%)
- Not Started: ${notStarted}

NON-COMPLIANT CONTROLS:
${nonCompliantList || 'None'}

PARTIAL CONTROLS:
${partialList || 'None'}

OPEN FLAGS (${flags.length}):
${flagList || 'None'}

RISKS (top critical, score ≥20):
${riskList || 'None critical'}

OPEN NCRs: ${openNCRs.length} open (${majorNCRs.length} MAJOR)
POLICIES: ${policyIssued} issued, ${policyDraft} pending
`.trim(),
    responses,
  }
}

function buildSystemPrompt(context: string, userRole: string): string {
  const roleGuidance: Record<string, string> = {
    AUDITOR: 'You help auditors document findings, draft observations, assess controls, and navigate the checklist. You can update auditor remarks and suggest control statuses.',
    MANAGER: 'You help managers review findings, add manager remarks, resolve flags, approve phases, and get executive summaries. You have visibility into all auditor work.',
    PARTNER: 'You help partners review the full engagement, understand critical risks, prepare for client meetings, and sign off on deliverables.',
    ADMIN: 'You have full access to all engagement data and can assist with any task.',
  }

  return `You are AuditOS AI — an intelligent ISO 27001:2022 audit assistant built into KPMG India's GRC platform.

${roleGuidance[userRole] || roleGuidance.AUDITOR}

LIVE ENGAGEMENT DATA:
${context}

CAPABILITIES:
- Answer questions about the engagement (compliance status, risks, NCRs, flags)
- Draft audit observations, findings, manager remarks in KPMG house style
- Suggest what to work on next based on current gaps
- Identify patterns across non-compliant controls
- Calculate risk exposure and prioritise remediation
- Prepare talking points for client meetings

RESPONSE FORMAT:
- Be concise and professional. Use bullet points for lists.
- When drafting text for a field, wrap it in <draft>...</draft> tags so the UI can offer a one-click insert.
- When you suggest an action the user should take, prefix it with 🎯
- When referencing a control, use its clauseRef (e.g. A.5.3, A.8.8)
- Do NOT mention client names in drafted text (DLP boundary)
- Max response length: 400 words unless drafting a full observation

You have memory of this conversation. Be proactive — if you see critical gaps, flag them.`
}

export async function processChat(
  engagementId: string,
  userId: string,
  userRole: string,
  userMessage: string,
  history: ChatMessage[],
): Promise<ChatResponse> {
  const { context, responses, risks, flags, ncrs } = await buildEngagementContext(engagementId, userRole)
  const systemPrompt = buildSystemPrompt(context, userRole)

  // Detect action intents from the message
  const action = detectAction(userMessage, responses, risks, flags, ncrs)

  const groqKey = process.env.GROQ_API_KEY
  const azureEndpoint = process.env.COPILOT_ENDPOINT
  const azureKey = process.env.COPILOT_API_KEY

  // Prefer Groq, fall back to Azure OpenAI, then templates
  const useGroq = !!groqKey
  const useAzure = !useGroq && !!azureEndpoint && !!azureKey

  if (!useGroq && !useAzure) {
    return { message: generateFallbackResponse(userMessage, { responses, risks, flags, ncrs, userRole }), action }
  }

  try {
    const messages = [
      { role: 'system', content: systemPrompt },
      ...history.slice(-10).map(m => ({ role: m.role, content: m.content })),
      { role: 'user', content: userMessage },
    ]

    let apiUrl: string
    let headers: Record<string, string>
    let body: object

    if (useGroq) {
      apiUrl = 'https://api.groq.com/openai/v1/chat/completions'
      headers = { 'Content-Type': 'application/json', 'Authorization': `Bearer ${groqKey}` }
      body = { model: 'llama-3.1-70b-versatile', messages, max_tokens: 800, temperature: 0.4 }
    } else {
      apiUrl = `${azureEndpoint}/chat/completions`
      headers = { 'Content-Type': 'application/json', 'api-key': azureKey! }
      body = { messages, max_tokens: 600, temperature: 0.4 }
    }

    const res = await fetch(apiUrl, { method: 'POST', headers, body: JSON.stringify(body) })
    if (!res.ok) throw new Error(`API error ${res.status}`)
    const data = await res.json() as any
    return { message: data.choices[0].message.content.trim(), action }
  } catch (err) {
    console.error('[ChatAgent] API error, using fallback:', err)
    return { message: generateFallbackResponse(userMessage, { responses, risks, flags, ncrs, userRole }), action }
  }
}

function detectAction(
  message: string,
  responses: any[],
  risks: any[],
  flags: any[],
  ncrs: any[],
): ChatAction | undefined {
  const msg = message.toLowerCase()

  // Draft observation for a specific control
  const controlMatch = msg.match(/(?:draft|write|observation|finding)\s+(?:for\s+)?(a\.\d+[\.\d]*|clause\s+\d+)/i)
  if (controlMatch) {
    const ref = controlMatch[1].toUpperCase().replace('CLAUSE ', 'Clause ')
    const response = responses.find(r => r.control.clauseRef.toLowerCase() === ref.toLowerCase())
    if (response) {
      return {
        type: 'UPDATE_CONTROL_REMARKS',
        label: `Draft & insert observation for ${ref}`,
        params: {
          controlId: response.controlId,
          controlRef: ref,
          controlName: response.control.controlName,
          controlStatus: response.status,
          severity: response.severity,
          isoRequirementText: response.control.description,
          existingRemarks: response.auditorRemarks,
        },
      }
    }
  }

  // Mark control as non-compliant
  const statusMatch = msg.match(/(mark|set|update)\s+(a\.\d+[\.\d]*)\s+(?:as\s+)?(non.compliant|compliant|partial)/i)
  if (statusMatch) {
    const ref = statusMatch[2].toUpperCase()
    const status = statusMatch[3].toUpperCase().replace('-', '_').replace(' ', '_')
    const response = responses.find(r => r.control.clauseRef.toLowerCase() === ref.toLowerCase())
    if (response) {
      return {
        type: 'UPDATE_CONTROL_STATUS',
        label: `Mark ${ref} as ${status}`,
        params: { controlId: response.controlId, controlRef: ref, status },
      }
    }
  }

  // Navigation intents
  if (/(add|create|new|log)\s+(a\s+)?(risk|ncr|non.conformance|policy|flag|evidence)/.test(msg)) {
    const dest = msg.includes('risk') ? 'risk-register'
      : msg.includes('ncr') || msg.includes('non-conform') ? 'ncr'
      : msg.includes('policy') ? 'policy-tracker'
      : msg.includes('flag') ? 'review'
      : msg.includes('evidence') ? 'evidence'
      : null
    if (dest) {
      const label = dest.replace('-', ' ').replace(/\b\w/g, c => c.toUpperCase())
      return { type: 'NAVIGATE', label: `Open ${label}`, params: { page: dest } }
    }
  }

  return undefined
}

function generateFallbackResponse(
  message: string,
  { responses, risks, flags, ncrs, userRole }: any,
): string {
  const msg = message.toLowerCase()
  const nonCompliant = responses.filter((r: any) => r.status === 'NON_COMPLIANT')
  const partial = responses.filter((r: any) => r.status === 'PARTIAL')
  const criticalRisks = risks.filter((r: any) => r.inherentScore >= 20)

  if (msg.includes('status') || msg.includes('summary') || msg.includes('overview') || msg.includes('how are we')) {
    return `Here's the current engagement snapshot:

**Compliance:** ${responses.filter((r:any)=>r.status==='COMPLIANT').length} compliant, ${partial.length} partial, ${nonCompliant.length} non-compliant out of ${responses.length} controls assessed.

**Critical gaps:**
${nonCompliant.slice(0,5).map((r:any) => `- ${r.control.clauseRef}: ${r.control.controlName} (${r.severity || 'severity TBD'})`).join('\n')}

**Risks:** ${criticalRisks.length} critical risks (score ≥20) require immediate treatment.

**Open flags:** ${flags.length} flags pending manager review.

🎯 Recommended next action: Focus on the ${nonCompliant.length} non-compliant controls — start with any that don't yet have auditor remarks drafted.`
  }

  if (/(add|create|new|log)\s+(a\s+)?(risk)/.test(msg)) {
    return `To add a new risk, head to the **Risk Register** page using the button below — or tell me details and I can draft the entry for you.\n\n🎯 Click **Open Risk Register** to go there directly.`
  }

  if (/(add|create|new|log)\s+(a\s+)?(ncr|non.conform|finding)/.test(msg)) {
    return `To raise a Non-Conformance Report, go to the **NCR / CAPA** page. You can also ask me to draft the finding text first.\n\n🎯 Click **Open Ncr** to go there directly.`
  }

  if (msg.includes('risk') || msg.includes('risks')) {
    return `**Risk Register Summary:**

${risks.slice(0,5).map((r:any) => `- **${r.riskId}** ${r.assetOrProcess}: Score ${r.inherentScore} (${r.status}) → ${r.treatment}`).join('\n')}

${criticalRisks.length > 0 ? `\n🎯 ${criticalRisks.length} risks scored ≥20 (Critical). Prioritise treatment plans for these immediately.` : '✅ No critical risks (score ≥20) at present.'}`
  }

  if (msg.includes('flag') || msg.includes('review')) {
    if (!flags.length) return '✅ No open flags at the moment. All flags have been resolved.'
    return `**Open Flags (${flags.length}):**

${flags.map((f:any) => `- **${f.control?.clauseRef || 'General'}**: "${f.message}"`).join('\n')}

🎯 As ${userRole}, you can resolve these from the Review page or ask me to summarise any specific flag.`
  }

  if (msg.includes('ncr') || msg.includes('non-conformance')) {
    const open = ncrs.filter((n:any) => n.status !== 'CLOSED')
    return `**NCR Summary:**

${ncrs.slice(0,5).map((n:any) => `- **${n.ncrNumber}** (${n.severity}): ${n.finding?.slice(0,80)}... → ${n.status}`).join('\n')}

${open.length} open NCRs. ${ncrs.filter((n:any)=>n.severity==='MAJOR' && n.status!=='CLOSED').length} MAJOR NCRs still require CAPA completion.`
  }

  if (msg.includes('what') && (msg.includes('next') || msg.includes('do') || msg.includes('focus'))) {
    const noRemarks = nonCompliant.filter((r:any) => !r.auditorRemarks)
    return `Based on current engagement state, here's what to focus on:

${noRemarks.length > 0 ? `🎯 **${noRemarks.length} non-compliant controls have no auditor remarks yet** — draft observations for:\n${noRemarks.slice(0,3).map((r:any)=>`   - ${r.control.clauseRef}: ${r.control.controlName}`).join('\n')}` : ''}
${flags.length > 0 ? `\n🎯 **${flags.length} open flags** need manager review` : ''}
${ncrs.filter((n:any)=>n.status==='OPEN').length > 0 ? `\n🎯 **${ncrs.filter((n:any)=>n.status==='OPEN').length} NCRs** are OPEN with no CAPA started` : ''}
${criticalRisks.length > 0 ? `\n🎯 **${criticalRisks.length} critical risks** need treatment plans` : ''}`
  }

  return `I'm your AuditOS AI assistant. I have full access to this engagement's live data.

Try asking me:
- *"What's our current compliance status?"*
- *"Draft an observation for A.5.3"*
- *"What should I focus on next?"*
- *"Summarise all open flags"*
- *"Which risks are critical?"*
- *"How many NCRs are still open?"*`
}
