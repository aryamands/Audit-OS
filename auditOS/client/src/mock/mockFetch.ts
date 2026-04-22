import {
  MOCK_USERS, MOCK_ENGAGEMENTS, MOCK_STATS, MOCK_CONTROLS,
  MOCK_RESPONSES, MOCK_EVIDENCE, MOCK_INSIGHTS, A88_DEEP_TEST_STEPS
} from './mockData'

let currentUser = MOCK_USERS[0]
let responses = [...MOCK_RESPONSES]
let evidence = [...MOCK_EVIDENCE]
let flags = [
  { id: 'flag-1', controlId: 'iso27001-A-8-8', message: 'CVE count seems high — confirm scan scope includes cloud assets', resolved: false, createdAt: new Date().toISOString(), raisedByUser: { name: 'Priya Nair', role: 'MANAGER' } },
  { id: 'flag-2', controlId: 'iso27001-A-8-5', message: 'Please list the specific admin accounts missing MFA', resolved: false, createdAt: new Date().toISOString(), raisedByUser: { name: 'Priya Nair', role: 'MANAGER' } },
]

function delay(ms = 120) { return new Promise(r => setTimeout(r, ms)) }

export async function mockFetch(url: string, opts?: RequestInit): Promise<any> {
  await delay()
  const method = opts?.method?.toUpperCase() || 'GET'
  const body = opts?.body ? JSON.parse(opts.body as string) : {}

  // Auth
  if (url === '/api/auth/demo-users') return MOCK_USERS
  if (url === '/api/auth/me') return currentUser ? { user: currentUser } : null
  if (url === '/api/auth/demo-login' && method === 'POST') {
    currentUser = MOCK_USERS.find(u => u.id === body.userId) || MOCK_USERS[0]
    return { user: currentUser }
  }
  if (url === '/api/auth/logout') { currentUser = MOCK_USERS[0]; return { ok: true } }

  // Users
  if (url === '/api/users') return MOCK_USERS

  // Engagements
  if (url === '/api/engagements' && method === 'GET') return MOCK_ENGAGEMENTS
  if (url.match(/^\/api\/engagements\/[\w-]+$/) && method === 'GET') {
    const id = url.split('/')[3]
    return MOCK_ENGAGEMENTS.find(e => e.id === id) || null
  }
  if (url.match(/\/stats$/)) return MOCK_STATS
  if (url === '/api/engagements' && method === 'POST') {
    const newEng = { ...MOCK_ENGAGEMENTS[0], id: `eng-${Date.now()}`, clientName: body.clientName, engagementCode: `${body.clientName.slice(0,4).toUpperCase()}-ISO-2024-NEW`, myRole: 'MANAGER' as const }
    MOCK_ENGAGEMENTS.push(newEng); return newEng
  }

  // Controls
  if (url.includes('/framework/')) return MOCK_CONTROLS
  if (url.includes('/controls/engagement/')) return responses
  if (url.includes('/deep-test-steps')) {
    const controlId = url.split('/')[3]
    if (controlId === 'iso27001-A-8-8') return A88_DEEP_TEST_STEPS
    const ctrl = MOCK_CONTROLS.find(c => c.id === controlId)
    if (!ctrl?.hasDeepTest) return []
    return [
      { step: 1, title: 'Understand the process', description: `Review the policy and procedure for ${ctrl.controlName}.` },
      { step: 2, title: 'Review evidence', description: 'Obtain documentary evidence of control implementation.' },
      { step: 3, title: 'Test with a sample', description: 'Select a representative sample and verify control effectiveness.' },
      { step: 4, title: 'Conduct interviews', description: 'Interview the control owner to understand day-to-day operation.' },
      { step: 5, title: 'Identify gaps', description: 'Document any gaps between policy intent and operational practice.' },
      { step: 6, title: 'Conclude and rate', description: 'Assign Compliant / Partial / Non-Compliant based on evidence.' },
    ]
  }
  if (url.includes('/control/') && method === 'PUT') {
    const parts = url.split('/')
    const controlId = parts[parts.length - 1]
    const existing = responses.findIndex(r => r.controlId === controlId)
    const ctrl = MOCK_CONTROLS.find(c => c.id === controlId)
    const updated = { id: `r-${Date.now()}`, engagementId: 'eng-demo-1', controlId, ...body, updatedAt: new Date().toISOString(), control: ctrl!, updatedByUser: { name: currentUser.name } }
    if (existing >= 0) responses[existing] = updated; else responses.push(updated)
    return updated
  }

  // Evidence
  if (url.includes('/evidence/engagement/') && method === 'GET') return evidence
  if (url.includes('/evidence/engagement/') && method === 'POST') {
    const ctrl = MOCK_CONTROLS.find(c => c.id === body.controlId)
    const newEv = { id: `ev-${Date.now()}`, controlId: body.controlId, fileName: body.fileName, status: 'PENDING' as const, createdAt: new Date().toISOString(), control: { clauseRef: ctrl?.clauseRef || '—', controlName: ctrl?.controlName || '—' }, uploadedByUser: { name: currentUser.name } }
    evidence.push(newEv); return newEv
  }

  // Flags
  if (url.includes('/flags/engagement/') && method === 'GET') return flags
  if (url.includes('/flags/engagement/') && method === 'POST') {
    const newFlag = { id: `flag-${Date.now()}`, ...body, resolved: false, createdAt: new Date().toISOString(), raisedByUser: { name: currentUser.name, role: currentUser.role } }
    flags.push(newFlag); return newFlag
  }
  if (url.includes('/resolve') && method === 'PATCH') {
    const id = url.split('/')[3]
    const f = flags.find(fl => fl.id === id); if (f) f.resolved = true; return f
  }

  // Approvals
  if (url.includes('/approvals/engagement/') && method === 'GET') return []
  if (url.includes('/approvals/engagement/') && method === 'POST') return { id: `appr-${Date.now()}`, ...body, timestamp: new Date().toISOString(), approvedByUser: { name: currentUser.name } }

  // Insights
  if (url.startsWith('/api/insights')) return MOCK_INSIGHTS

  // Report
  if (url.includes('/draft-finding') && method === 'POST') {
    const r = responses.find(res => res.controlId === body.controlId)
    return {
      finding: `Control ${r?.control.clauseRef} — ${r?.control.controlName} was assessed as ${r?.status.toLowerCase().replace('_', ' ')}. ${r?.auditorRemarks?.slice(0, 150) || 'Gap identified during testing.'}`,
      recommendation: `The organisation should implement a structured remediation plan for ${r?.control.controlName} with defined ownership and target completion dates aligned to ISO 27001:2022 requirements.`
    }
  }
  if (url.includes('/docx')) {
    alert('DOCX download requires the backend server. Run npm run dev in the server folder to enable this.')
    return null
  }

  console.warn('Mock: unhandled', method, url)
  return null
}
