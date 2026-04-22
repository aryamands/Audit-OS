import type { Engagement, Control, ControlResponse, Evidence, Insight, EngagementStats } from '../types'

export const MOCK_USERS = [
  { id: 'user-auditor-1', email: 'riya.sharma@kpmg.com', name: 'Riya Sharma', role: 'AUDITOR' as const },
  { id: 'user-auditor-2', email: 'arjun.mehta@kpmg.com', name: 'Arjun Mehta', role: 'AUDITOR' as const },
  { id: 'user-manager-1', email: 'priya.nair@kpmg.com', name: 'Priya Nair', role: 'MANAGER' as const },
  { id: 'user-partner-1', email: 'vikram.das@kpmg.com', name: 'Vikram Das', role: 'PARTNER' as const },
]

export const MOCK_ENGAGEMENTS: Engagement[] = [
  {
    id: 'eng-demo-1',
    clientName: 'Axis Bank Ltd',
    engagementCode: 'AXIS-ISO-2024-001',
    currentPhase: 3,
    frameworks: ['ISO27001:2022'],
    startDate: '2024-10-01T00:00:00.000Z',
    targetDate: '2024-12-31T00:00:00.000Z',
    status: 'ACTIVE',
    myRole: 'AUDITOR',
    pools: [
      { userId: 'user-auditor-1', role: 'AUDITOR', user: { id: 'user-auditor-1', name: 'Riya Sharma', role: 'AUDITOR' } },
      { userId: 'user-manager-1', role: 'MANAGER', user: { id: 'user-manager-1', name: 'Priya Nair', role: 'MANAGER' } },
      { userId: 'user-partner-1', role: 'PARTNER', user: { id: 'user-partner-1', name: 'Vikram Das', role: 'PARTNER' } },
    ],
    _count: { controlResponses: 18, evidence: 7, flags: 2 },
  },
  {
    id: 'eng-demo-2',
    clientName: 'HDFC Life Insurance',
    engagementCode: 'HDFC-ISO-2024-002',
    currentPhase: 3,
    frameworks: ['ISO27001:2022'],
    startDate: '2024-11-01T00:00:00.000Z',
    targetDate: '2025-01-31T00:00:00.000Z',
    status: 'ACTIVE',
    myRole: 'AUDITOR',
    pools: [
      { userId: 'user-auditor-2', role: 'AUDITOR', user: { id: 'user-auditor-2', name: 'Arjun Mehta', role: 'AUDITOR' } },
      { userId: 'user-manager-1', role: 'MANAGER', user: { id: 'user-manager-1', name: 'Priya Nair', role: 'MANAGER' } },
    ],
    _count: { controlResponses: 5, evidence: 2, flags: 0 },
  },
]

export const MOCK_STATS: EngagementStats = {
  total: 100, compliant: 22, partial: 8, nonCompliant: 5, inProgress: 12, notStarted: 53, openFlags: 2, evidenceCount: 7,
}

export const MOCK_CONTROLS: Control[] = [
  { id: 'iso27001-Clause-4', clauseRef: 'Clause 4', section: 'Clauses 4-10', controlName: 'Understanding the organisation and its context', description: 'Determine external and internal issues relevant to the ISMS purpose and that affect its ability to achieve intended outcomes.', newIn2022: false, hasDeepTest: false, sortOrder: 1 },
  { id: 'iso27001-Clause-5', clauseRef: 'Clause 5', section: 'Clauses 4-10', controlName: 'Leadership and commitment', description: 'Top management shall demonstrate leadership and commitment with respect to the ISMS.', newIn2022: false, hasDeepTest: false, sortOrder: 2 },
  { id: 'iso27001-Clause-6', clauseRef: 'Clause 6', section: 'Clauses 4-10', controlName: 'Planning â€” risk assessment', description: 'Define and apply an information security risk assessment process.', newIn2022: false, hasDeepTest: true, sortOrder: 3 },
  { id: 'iso27001-A-5-1', clauseRef: 'A.5.1', section: 'Annex A.5 â€” Organisational', controlName: 'Policies for information security', description: 'Information security policy and topic-specific policies shall be defined, approved, published, communicated, and reviewed.', newIn2022: false, hasDeepTest: false, sortOrder: 8 },
  { id: 'iso27001-A-5-7', clauseRef: 'A.5.7', section: 'Annex A.5 â€” Organisational', controlName: 'Threat intelligence', description: 'Information relating to information security threats shall be collected, analysed, and produced to generate threat intelligence.', newIn2022: true, hasDeepTest: true, sortOrder: 14 },
  { id: 'iso27001-A-5-23', clauseRef: 'A.5.23', section: 'Annex A.5 â€” Organisational', controlName: 'Information security for use of cloud services', description: 'Processes for acquisition, use, management, and exit from cloud services shall be established.', newIn2022: true, hasDeepTest: true, sortOrder: 30 },
  { id: 'iso27001-A-6-7', clauseRef: 'A.6.7', section: 'Annex A.6 â€” People', controlName: 'Remote working', description: 'Security measures shall be implemented when personnel are working remotely.', newIn2022: false, hasDeepTest: true, sortOrder: 51 },
  { id: 'iso27001-A-7-1', clauseRef: 'A.7.1', section: 'Annex A.7 â€” Physical', controlName: 'Physical security perimeters', description: 'Security perimeters shall be defined and used to protect areas that contain information and other associated assets.', newIn2022: false, hasDeepTest: true, sortOrder: 53 },
  { id: 'iso27001-A-8-2', clauseRef: 'A.8.2', section: 'Annex A.8 â€” Technological', controlName: 'Privileged access rights', description: 'The allocation and use of privileged access rights shall be restricted and managed.', newIn2022: false, hasDeepTest: true, sortOrder: 68 },
  { id: 'iso27001-A-8-5', clauseRef: 'A.8.5', section: 'Annex A.8 â€” Technological', controlName: 'Secure authentication', description: 'Secure authentication technologies and procedures shall be implemented based on information access restrictions.', newIn2022: false, hasDeepTest: true, sortOrder: 71 },
  { id: 'iso27001-A-8-8', clauseRef: 'A.8.8', section: 'Annex A.8 â€” Technological', controlName: 'Management of technical vulnerabilities', description: 'Information about technical vulnerabilities of information systems in use shall be obtained in a timely fashion, the organisation\'s exposure to such vulnerabilities evaluated, and appropriate measures taken.', newIn2022: true, hasDeepTest: true, sortOrder: 74 },
  { id: 'iso27001-A-8-9', clauseRef: 'A.8.9', section: 'Annex A.8 â€” Technological', controlName: 'Configuration management', description: 'Configurations, including security configurations, of hardware, software, services, and networks shall be established, documented, implemented, monitored, and reviewed.', newIn2022: true, hasDeepTest: true, sortOrder: 75 },
  { id: 'iso27001-A-8-12', clauseRef: 'A.8.12', section: 'Annex A.8 â€” Technological', controlName: 'Data leakage prevention', description: 'Data leakage prevention measures shall be applied to systems, networks, and any other devices that process, store, or transmit sensitive information.', newIn2022: true, hasDeepTest: true, sortOrder: 78 },
  { id: 'iso27001-A-8-15', clauseRef: 'A.8.15', section: 'Annex A.8 â€” Technological', controlName: 'Logging', description: 'Logs that record activities, exceptions, faults, and other relevant events shall be produced, stored, protected, and analysed.', newIn2022: false, hasDeepTest: true, sortOrder: 81 },
  { id: 'iso27001-A-8-16', clauseRef: 'A.8.16', section: 'Annex A.8 â€” Technological', controlName: 'Monitoring activities', description: 'Networks, systems, and applications shall be monitored for anomalous behaviour.', newIn2022: true, hasDeepTest: true, sortOrder: 82 },
]

export const MOCK_RESPONSES: ControlResponse[] = [
  { id: 'r1', engagementId: 'eng-demo-1', controlId: 'iso27001-Clause-4', status: 'COMPLIANT', auditorRemarks: 'ISMS scope document reviewed and approved by top management. Context analysis documented.', severity: null, auditorRemarksAiAssisted: false, managerRemarksAiAssisted: false, updatedAt: '2024-11-15T10:00:00Z', control: MOCK_CONTROLS[0], updatedByUser: { name: 'Riya Sharma' } },
  { id: 'r2', engagementId: 'eng-demo-1', controlId: 'iso27001-Clause-5', status: 'COMPLIANT', auditorRemarks: 'Leadership commitment evidenced by signed IS policy and management review minutes.', severity: null, auditorRemarksAiAssisted: false, managerRemarksAiAssisted: false, updatedAt: '2024-11-15T11:00:00Z', control: MOCK_CONTROLS[1], updatedByUser: { name: 'Riya Sharma' } },
  { id: 'r3', engagementId: 'eng-demo-1', controlId: 'iso27001-A-8-8', status: 'NON_COMPLIANT', auditorRemarks: 'Vulnerability scans run quarterly â€” policy requires monthly. 47 critical CVEs with no remediation ticket. SLA tracking not in place.', severity: 'CRITICAL', auditorRemarksAiAssisted: false, managerRemarksAiAssisted: false, updatedAt: '2024-11-18T14:00:00Z', control: MOCK_CONTROLS[10], updatedByUser: { name: 'Riya Sharma' } },
  { id: 'r4', engagementId: 'eng-demo-1', controlId: 'iso27001-A-8-5', status: 'PARTIAL', auditorRemarks: 'MFA enforced for external access but not for internal admin consoles. 3 privileged accounts found without MFA.', severity: 'HIGH', auditorRemarksAiAssisted: false, managerRemarksAiAssisted: false, updatedAt: '2024-11-18T15:00:00Z', control: MOCK_CONTROLS[9], updatedByUser: { name: 'Arjun Mehta' } },
  { id: 'r5', engagementId: 'eng-demo-1', controlId: 'iso27001-A-5-23', status: 'PARTIAL', auditorRemarks: 'No formal cloud exit strategy documented. AWS Security Hub enabled but alerts not actioned within SLA.', severity: 'HIGH', auditorRemarksAiAssisted: false, managerRemarksAiAssisted: false, updatedAt: '2024-11-19T09:00:00Z', control: MOCK_CONTROLS[5], updatedByUser: { name: 'Riya Sharma' } },
  { id: 'r6', engagementId: 'eng-demo-1', controlId: 'iso27001-A-8-15', status: 'NON_COMPLIANT', auditorRemarks: 'Log retention is 30 days vs policy requirement of 90 days. SIEM not integrated with all critical systems.', severity: 'HIGH', auditorRemarksAiAssisted: false, managerRemarksAiAssisted: false, updatedAt: '2024-11-19T10:00:00Z', control: MOCK_CONTROLS[13], updatedByUser: { name: 'Arjun Mehta' } },
]

export const MOCK_EVIDENCE: Evidence[] = [
  { id: 'ev1', controlId: 'iso27001-Clause-4', fileName: 'ISMS_Scope_Document_v3.pdf', status: 'ACCEPTED', createdAt: '2024-11-14T10:00:00Z', control: { clauseRef: 'Clause 4', controlName: 'Understanding the organisation and its context' }, uploadedByUser: { name: 'Riya Sharma' } },
  { id: 'ev2', controlId: 'iso27001-A-8-8', fileName: 'Tenable_Scan_Report_Oct2024.pdf', status: 'ACCEPTED', createdAt: '2024-11-17T14:00:00Z', control: { clauseRef: 'A.8.8', controlName: 'Management of technical vulnerabilities' }, uploadedByUser: { name: 'Riya Sharma' } },
  { id: 'ev3', controlId: 'iso27001-A-8-8', fileName: 'Remediation_Tracker_Nov2024.xlsx', status: 'PENDING', createdAt: '2024-11-18T09:00:00Z', control: { clauseRef: 'A.8.8', controlName: 'Management of technical vulnerabilities' }, uploadedByUser: { name: 'Arjun Mehta' } },
  { id: 'ev4', controlId: 'iso27001-A-8-5', fileName: 'MFA_Policy_v2.pdf', status: 'ACCEPTED', createdAt: '2024-11-18T11:00:00Z', control: { clauseRef: 'A.8.5', controlName: 'Secure authentication' }, uploadedByUser: { name: 'Riya Sharma' }, managerNote: 'Confirm which systems are excluded from MFA policy' },
]

export const MOCK_INSIGHTS: Insight[] = [
  { id: 'i1', controlId: 'iso27001-A-8-8', gapType: 'Process Gap', technique: 'VLOOKUP between Tenable scan CSV and JIRA remediation tracker to find CVEs with no ticket raised within SLA.', firstQuestion: 'Can you show me your vulnerability scan results from the last quarter and the corresponding remediation tickets?', severity: 'HIGH', contributedByUser: { name: 'Riya Sharma' }, control: { clauseRef: 'A.8.8', controlName: 'Management of technical vulnerabilities', section: 'Annex A.8 â€” Technological' } },
  { id: 'i2', controlId: 'iso27001-A-5-18', gapType: 'Access Control Gap', technique: 'Export AD group membership and cross-reference with HR leavers list to find orphaned accounts still active.', firstQuestion: 'What is your process for revoking access when an employee leaves? Can you walk me through the last 5 offboardings?', severity: 'CRITICAL', contributedByUser: { name: 'Riya Sharma' }, control: { clauseRef: 'A.5.18', controlName: 'Access rights', section: 'Annex A.5 â€” Organisational' } },
  { id: 'i3', controlId: 'iso27001-A-8-5', gapType: 'MFA Gap', technique: 'Check MFA enforcement policy vs actual â€” test by attempting login to critical systems without second factor.', firstQuestion: 'Is MFA enforced for all users accessing critical systems, including internal admin portals?', severity: 'CRITICAL', contributedByUser: { name: 'Arjun Mehta' }, control: { clauseRef: 'A.8.5', controlName: 'Secure authentication', section: 'Annex A.8 â€” Technological' } },
  { id: 'i4', controlId: 'iso27001-A-8-13', gapType: 'Backup Testing Gap', technique: 'Ask for last backup restoration test evidence â€” most orgs run backups but never test restoration.', firstQuestion: 'When did you last perform a full backup restoration test? Can I see the test report?', severity: 'HIGH', contributedByUser: { name: 'Riya Sharma' }, control: { clauseRef: 'A.8.13', controlName: 'Information backup', section: 'Annex A.8 â€” Technological' } },
]

export const A88_DEEP_TEST_STEPS = [
  { step: 1, title: 'Understand the process', description: 'Review the vulnerability management policy and procedure. Confirm scope, SLA definitions, and ownership.' },
  { step: 2, title: 'Review evidence', description: 'Obtain latest vulnerability scan reports (Tenable, Qualys, or equivalent). Check scan coverage, frequency, and authentication.' },
  { step: 3, title: 'Test with a sample', description: 'Select 10 critical/high CVEs from the latest scan. VLOOKUP against remediation tracker to verify tickets exist and SLAs are met.' },
  { step: 4, title: 'Conduct interviews', description: 'Interview the vulnerability management owner. Ask: Who owns each CVE? What happens when a patch cannot be applied? How is exception risk-accepted?' },
  { step: 5, title: 'Identify gaps', description: 'Document findings: missing tickets, SLA breaches, unauthenticated scans, missing scope (cloud, OT), no formal exception process.' },
  { step: 6, title: 'Conclude and rate', description: 'Based on evidence and interviews, assign Compliant / Partial / Non-Compliant. Document severity and auditor conclusion.' },
]

