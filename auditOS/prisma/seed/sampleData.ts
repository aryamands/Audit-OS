import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

const ENG = 'eng-demo-1'
const AUDITOR1 = 'user-auditor-1'
const AUDITOR2 = 'user-auditor-2'
const MANAGER = 'user-manager-1'
const PARTNER = 'user-partner-1'

function cid(ref: string) {
  return `iso27001-${ref.replace(/\./g, '-')}`
}

// ── Control Responses ─────────────────────────────────────────────────────────
const RESPONSES = [
  // Clauses
  { controlId: cid('Clause 4'), status: 'COMPLIANT', updatedBy: AUDITOR1, auditorRemarks: 'Organisation context documented in ISMS scope document v2.1. Internal and external issues identified via PESTLE analysis. Evidence: ISMS-SCOPE-2024.pdf accepted.' },
  { controlId: cid('Clause 5'), status: 'COMPLIANT', updatedBy: AUDITOR1, auditorRemarks: 'Information security policy signed by CISO and distributed to all staff via intranet. Management review minutes confirm leadership commitment.' },
  { controlId: cid('Clause 6'), status: 'PARTIAL', severity: 'HIGH', updatedBy: AUDITOR1, auditorRemarks: 'Risk assessment process defined but not applied consistently across all business units. Mumbai office completed risk register; Pune and Bangalore units have not initiated assessment. Risk appetite statement exists but was last reviewed in 2022.', managerRemarks: 'Agreed — partial only. Auditor has correctly identified that two BUs are non-compliant. Escalate to CISO for timeline.' },
  { controlId: cid('Clause 7'), status: 'COMPLIANT', updatedBy: AUDITOR2, auditorRemarks: 'Competence framework documented. All GRC staff have completed ISO 27001 Foundation. CISO holds Lead Auditor certification.' },
  { controlId: cid('Clause 8'), status: 'IN_PROGRESS', updatedBy: AUDITOR1, auditorRemarks: 'Operational procedures under review. SOPs for 7 of 12 critical processes documented. Remaining 5 targeted for Q1 2025.' },
  { controlId: cid('Clause 9'), status: 'PARTIAL', severity: 'MEDIUM', updatedBy: AUDITOR2, auditorRemarks: 'Internal audit programme exists and was executed in July 2024. However, management review meeting has not taken place in 2024 — last recorded was December 2023. KPI monitoring dashboard is in place but metrics not formally reported to board.' },
  { controlId: cid('Clause 10'), status: 'COMPLIANT', updatedBy: AUDITOR1, auditorRemarks: 'NCR process documented and operational. 3 NCRs raised and closed in FY2024. Continual improvement log maintained.' },

  // A.5 Organisational
  { controlId: cid('A.5.1'), status: 'COMPLIANT', updatedBy: AUDITOR1, auditorRemarks: 'Information security policy v3.2 approved by Board in March 2024. 14 topic-specific policies exist. Annual review cycle in place. All policies published on intranet.' },
  { controlId: cid('A.5.2'), status: 'COMPLIANT', updatedBy: AUDITOR1, auditorRemarks: 'RACI matrix for IS roles maintained. CISO, DPO, and business unit IS leads appointed. Job descriptions include IS responsibilities.' },
  { controlId: cid('A.5.3'), status: 'NON_COMPLIANT', severity: 'CRITICAL', updatedBy: AUDITOR2, auditorRemarks: 'Segregation of duties violations identified in the core banking system. Single user account (SVC_FINOPS_ADMIN) has both "Maker" and "Checker" privileges for fund transfer authorisation. Additionally, the DBA account has both application access and production deployment rights. This represents a critical finding — potential for undetected fraud and unauthorised changes.', managerRemarks: 'Critical finding confirmed. SoD violation in core banking is a significant risk. Recommend immediate access review and implementation of compensating controls pending full remediation.', auditorRemarksAiAssisted: true, auditorRemarksAiAt: new Date('2024-11-15T09:30:00'), auditorRemarksAiBy: AUDITOR2 },
  { controlId: cid('A.5.4'), status: 'COMPLIANT', updatedBy: AUDITOR1, auditorRemarks: 'Acceptable use policy signed by all employees at onboarding. Annual policy acknowledgement process in place. HR confirms 98% compliance rate.' },
  { controlId: cid('A.5.5'), status: 'COMPLIANT', updatedBy: AUDITOR2, auditorRemarks: 'RBI, CERT-In, and SEBI reporting contacts maintained. Incident escalation matrix includes regulatory contact details.' },
  { controlId: cid('A.5.7'), status: 'NON_COMPLIANT', severity: 'HIGH', updatedBy: AUDITOR1, auditorRemarks: 'No formal threat intelligence programme in place. Organisation subscribes to CERT-In advisories but does not aggregate, analyse, or disseminate threat intelligence to relevant teams. No threat intel feed integrated into SIEM. New in ISO 27001:2022 — requires immediate attention for certification readiness.', auditorRemarksAiAssisted: true, auditorRemarksAiAt: new Date('2024-11-18T14:15:00'), auditorRemarksAiBy: AUDITOR1 },
  { controlId: cid('A.5.9'), status: 'PARTIAL', severity: 'MEDIUM', updatedBy: AUDITOR2, auditorRemarks: 'Asset inventory maintained in ServiceNow CMDB. Hardware and software assets catalogued. However, information assets (data flows, data stores) not inventoried. Shadow IT assessment not performed. 34 unmanaged cloud accounts identified during discovery.' },
  { controlId: cid('A.5.15'), status: 'PARTIAL', severity: 'HIGH', updatedBy: AUDITOR1, auditorRemarks: 'Access control policy exists. Role-based access implemented for core banking. However, privileged access management (PAM) solution not deployed — local admin accounts on 847 endpoints. Access review for third-party vendors overdue by 6 months.' },
  { controlId: cid('A.5.16'), status: 'NON_COMPLIANT', severity: 'HIGH', updatedBy: AUDITOR2, auditorRemarks: 'Identity lifecycle management not fully automated. Joiners/movers/leavers process relies on manual HR email notifications to IT. Audit identified 23 active accounts for employees who left in 2024. Average time to disable account after departure: 12 days. PAM not in scope currently.' },
  { controlId: cid('A.5.17'), status: 'PARTIAL', severity: 'MEDIUM', updatedBy: AUDITOR1, auditorRemarks: 'Password policy enforced via Active Directory. Minimum 12 characters, complexity required. However, service accounts exempt from rotation policy — 34 service accounts have passwords unchanged for 3+ years. MFA not enforced on VPN for all users (only executives).' },
  { controlId: cid('A.5.18'), status: 'PARTIAL', severity: 'HIGH', updatedBy: AUDITOR2, auditorRemarks: 'Access rights provisioning process documented. New joiner access provisioning SLA is 2 business days — met in 94% of cases. Access revocation: 89% of leavers have access removed within policy timeline. Access review conducted annually for internal users but quarterly review for privileged access not performed.' },
  { controlId: cid('A.5.19'), status: 'COMPLIANT', updatedBy: AUDITOR1, auditorRemarks: 'Supplier security assessment process in place. All Tier 1 suppliers (14) have completed security questionnaire in 2024. Data processing agreements executed with all suppliers processing PII.' },
  { controlId: cid('A.5.23'), status: 'NON_COMPLIANT', severity: 'CRITICAL', updatedBy: AUDITOR1, auditorRemarks: 'Cloud security governance framework not established. AWS accounts (47 accounts across 3 OUs) managed without central CSPM tool. Azure Defender not enabled on 12 of 18 production subscriptions. No cloud exit strategy documented. S3 bucket inventory shows 3 buckets with public-read ACL in non-production accounts. This is a new 2022 control and a critical gap for certification.', auditorRemarksAiAssisted: true, auditorRemarksAiAt: new Date('2024-11-20T11:00:00'), auditorRemarksAiBy: AUDITOR1, managerRemarks: 'Critical — cloud governance is a major gap. CISO to present remediation roadmap at next steering committee.' },
  { controlId: cid('A.5.24'), status: 'COMPLIANT', updatedBy: AUDITOR2, auditorRemarks: 'Incident response plan documented (IRP v2.0). Tabletop exercise conducted in September 2024. Roles and responsibilities defined. CSIRT operational.' },
  { controlId: cid('A.5.25'), status: 'COMPLIANT', updatedBy: AUDITOR1, auditorRemarks: 'Security event triage process in place. SIEM rules trigger Level 1 review. Escalation criteria documented — P1/P2 incidents escalated to CISO within 2 hours.' },
  { controlId: cid('A.5.34'), status: 'PARTIAL', severity: 'HIGH', updatedBy: AUDITOR2, auditorRemarks: 'PII register maintained for 28 systems. However, 3 recently onboarded SaaS platforms not yet assessed for PII handling. DPDPA 2023 mapping exercise initiated but not completed. Data flow diagrams not updated for cloud migrations in 2024.' },

  // A.6 People
  { controlId: cid('A.6.1'), status: 'COMPLIANT', updatedBy: AUDITOR1, auditorRemarks: 'Background verification process documented. All employees undergo police verification, education check, and employment reference check. Third-party staff: background check performed by vendor with attestation.' },
  { controlId: cid('A.6.2'), status: 'COMPLIANT', updatedBy: AUDITOR2, auditorRemarks: 'Employment contracts include confidentiality obligations, acceptable use, and IS responsibilities. NDCA signed by all staff and contractors.' },
  { controlId: cid('A.6.3'), status: 'PARTIAL', severity: 'MEDIUM', updatedBy: AUDITOR1, auditorRemarks: 'Annual security awareness training completed by 91% of staff (target 100%). New joiners complete training within 30 days — compliance rate 87%. Phishing simulation conducted quarterly. Role-specific training for developers and IT staff not yet formalised.' },
  { controlId: cid('A.6.5'), status: 'NON_COMPLIANT', severity: 'MEDIUM', updatedBy: AUDITOR2, auditorRemarks: 'Termination checklist exists but not consistently followed. Spot check of 10 recent leavers: 3 cases where access revocation was delayed beyond policy timeline. Exit interview IS reminders not documented. Physical access badges returned in only 7 of 10 cases reviewed.' },
  { controlId: cid('A.6.7'), status: 'PARTIAL', severity: 'MEDIUM', updatedBy: AUDITOR1, auditorRemarks: 'Remote working policy updated in 2023. VPN mandatory for accessing internal resources. However, BYOD policy allows personal devices with no MDM enforcement. Screen lock policy not enforced on non-managed devices. Clear desk/screen lock compliance at remote locations not audited.' },

  // A.7 Physical
  { controlId: cid('A.7.1'), status: 'COMPLIANT', updatedBy: AUDITOR2, auditorRemarks: 'Physical security perimeters defined. Mumbai HQ: 3-zone security with badge access, CCTV, and security guards 24x7. All data centre areas require dual-factor physical access.' },
  { controlId: cid('A.7.2'), status: 'COMPLIANT', updatedBy: AUDITOR1, auditorRemarks: 'Physical entry controls operational. Badge access logs reviewed — no anomalies in last 90 days. Visitor register maintained. Tailgating prevention awareness campaign conducted.' },
  { controlId: cid('A.7.4'), status: 'PARTIAL', severity: 'LOW', updatedBy: AUDITOR2, auditorRemarks: 'Physical security monitoring in place at data centres. CCTV retention: 30 days (meets policy requirement). Branch offices: CCTV coverage incomplete — 3 branches have blind spots in server room areas as identified during site visit.' },
  { controlId: cid('A.7.8'), status: 'COMPLIANT', updatedBy: AUDITOR1, auditorRemarks: 'Equipment siting and protection procedures followed. UPS and generator backup in all data centres. Last generator test: October 2024 — passed. Temperature and humidity monitoring operational.' },

  // A.8 Technological
  { controlId: cid('A.8.2'), status: 'NON_COMPLIANT', severity: 'CRITICAL', updatedBy: AUDITOR2, auditorRemarks: 'Privileged access management controls inadequate. Local administrator accounts active on 847 endpoints — not centrally managed. Domain admin accounts used for day-to-day activities by 4 IT staff. No just-in-time (JIT) access mechanism. Shared administrator credentials in use for 12 legacy systems documented in a plaintext file on a shared drive.', managerRemarks: 'Agreed this is critical. Shared credentials in plaintext is an immediate risk. IT Security to rotate all affected credentials within 48 hours as compensating control.' },
  { controlId: cid('A.8.5'), status: 'PARTIAL', severity: 'HIGH', updatedBy: AUDITOR1, auditorRemarks: 'MFA enforced for Office 365 and VPN for executive and senior management (400 users). MFA not enforced for 2,400 standard users on email. TOTP-based MFA available but not mandated. No MFA on legacy ERP system. Rollout plan for universal MFA exists but completion date pushed to Q2 2025.' },
  { controlId: cid('A.8.7'), status: 'COMPLIANT', updatedBy: AUDITOR2, auditorRemarks: 'Endpoint protection deployed on 98.7% of managed endpoints (CrowdStrike Falcon). Daily signature updates confirmed. EDR alerts reviewed by SOC. Unmanaged endpoints (BYOD): not in scope per written exclusion.' },
  { controlId: cid('A.8.8'), status: 'NON_COMPLIANT', severity: 'CRITICAL', updatedBy: AUDITOR1, auditorRemarks: 'Vulnerability management programme inadequate. Tenable scan runs monthly but remediation SLAs not met: 47 Critical CVEs open beyond 30-day SLA, 134 High CVEs open beyond 90-day SLA. No formal exception management process. Patch management for third-party software (Adobe, Java) fragmented across teams. Internet-facing systems not scanned since August 2024.' },
  { controlId: cid('A.8.9'), status: 'PARTIAL', severity: 'HIGH', updatedBy: AUDITOR2, auditorRemarks: 'CIS benchmark hardening applied to new server builds. However, 340 legacy servers built before hardening baseline implementation have not been remediated. Configuration compliance scan shows 67% compliance against CIS L1 baseline. No automated drift detection in place.' },
  { controlId: cid('A.8.13'), status: 'PARTIAL', severity: 'HIGH', updatedBy: AUDITOR1, auditorRemarks: 'Backup procedures documented and executed daily. Backup coverage: 94% of critical systems. However, backup restoration testing last performed in February 2024 (policy requires quarterly). 2 systems (legacy payroll and archival DB) not included in backup scope — documented exception with no risk acceptance sign-off.' },
  { controlId: cid('A.8.15'), status: 'PARTIAL', severity: 'MEDIUM', updatedBy: AUDITOR2, auditorRemarks: 'SIEM deployed (IBM QRadar). Log sources: 68% of in-scope systems forwarding to SIEM. Missing: 12 branch routers, 3 cloud accounts, and the HR system. Log retention: 90 days hot, 1 year archive — meets policy. SIEM rules: 247 active correlation rules. Alert backlog: 340 unreviewed alerts older than 7 days.' },
  { controlId: cid('A.8.20'), status: 'COMPLIANT', updatedBy: AUDITOR1, auditorRemarks: 'Network security architecture reviewed. Firewall rules reviewed quarterly. Network segmentation between production, development, and DMZ zones. IPS/IDS operational. Last penetration test: June 2024 — all critical findings remediated.' },
  { controlId: cid('A.8.24'), status: 'PARTIAL', severity: 'MEDIUM', updatedBy: AUDITOR2, auditorRemarks: 'Cryptography policy in place. TLS 1.2/1.3 enforced on all external-facing services. However, 3 internal APIs still using TLS 1.0. Encryption key management: no formal KMS in place — keys stored in application configuration files (encrypted at rest but not in a dedicated key vault).' },
  { controlId: cid('A.8.28'), status: 'NOT_STARTED', updatedBy: AUDITOR1 },
  { controlId: cid('A.8.32'), status: 'PARTIAL', severity: 'MEDIUM', updatedBy: AUDITOR2, auditorRemarks: 'Change management process documented (ServiceNow CAB). Emergency change rate: 18% of all changes (target: <10%). Post-implementation review not performed for 34% of changes in Q3 2024. Cloud infrastructure changes (Terraform deployments) bypass CAB in dev/staging — risk of drift into production.' },
]

async function seedControlResponses() {
  console.log('Seeding control responses...')
  let count = 0
  for (const r of RESPONSES) {
    const data: any = {
      engagementId: ENG,
      controlId: r.controlId,
      phase: 3,
      status: r.status,
      updatedBy: r.updatedBy,
      severity: r.severity || null,
      auditorRemarks: r.auditorRemarks || null,
      managerRemarks: (r as any).managerRemarks || null,
      auditorRemarksAiAssisted: (r as any).auditorRemarksAiAssisted || false,
      auditorRemarksAiAt: (r as any).auditorRemarksAiAt || null,
      auditorRemarksAiBy: (r as any).auditorRemarksAiBy || null,
    }
    await (prisma as any).controlResponse.upsert({
      where: { engagementId_controlId_phase: { engagementId: ENG, controlId: r.controlId, phase: 3 } },
      update: data,
      create: data,
    })
    count++
  }
  console.log(`Seeded ${count} control responses.`)
}

// ── Risk Items ────────────────────────────────────────────────────────────────
async function seedRiskItems() {
  console.log('Seeding risk register...')
  const risks = [
    {
      id: 'risk-001', riskId: 'RSK-001', riskType: 'ASSET_BASED',
      assetOrProcess: 'Core Banking System (Finacle)', assetType: 'Application', assetOwner: 'Head - Core Banking',
      assetValue: 5, threat: 'Unauthorised access via compromised privileged account', threatCategory: 'Insider Threat',
      vulnerability: 'Shared admin credentials; no PAM solution; MFA not enforced on privileged accounts',
      existingControls: 'Password policy; quarterly access review; audit logging',
      likelihoodInherent: 4, impactInherent: 5, inherentScore: 20,
      treatment: 'MITIGATE', treatmentAction: 'Deploy CyberArk PAM; enforce MFA on all privileged accounts; remove shared credentials',
      responsiblePerson: 'CISO', targetDate: new Date('2025-03-31'),
      likelihoodResidual: 2, impactResidual: 5, residualScore: 10,
      linkedControls: ['A.5.16', 'A.5.18', 'A.8.2', 'A.8.5'], status: 'IN_TREATMENT',
    },
    {
      id: 'risk-002', riskId: 'RSK-002', riskType: 'ASSET_BASED',
      assetOrProcess: 'Customer PII Database (AWS RDS)', assetType: 'Data', assetOwner: 'DPO',
      assetValue: 5, threat: 'Data breach via unpatched vulnerability in internet-facing application', threatCategory: 'External Attack',
      vulnerability: '47 Critical CVEs unpatched beyond SLA; public-facing APIs not WAF-protected',
      existingControls: 'Monthly Tenable scans; WAF on primary portal; DLP tool',
      likelihoodInherent: 4, impactInherent: 5, inherentScore: 20,
      treatment: 'MITIGATE', treatmentAction: 'Emergency patch deployment for Critical CVEs; WAF extension; cloud CSPM deployment',
      responsiblePerson: 'Head - Infra Security', targetDate: new Date('2025-01-31'),
      likelihoodResidual: 2, impactResidual: 5, residualScore: 10,
      linkedControls: ['A.8.8', 'A.5.23'], status: 'IN_TREATMENT',
    },
    {
      id: 'risk-003', riskId: 'RSK-003', riskType: 'PROCESS_BASED',
      assetOrProcess: 'Fund Transfer Authorisation Process', assetType: 'Process', assetOwner: 'CFO',
      assetValue: 5, threat: 'Fraudulent fund transfer via SoD violation', threatCategory: 'Insider Threat',
      vulnerability: 'Single user holds Maker and Checker roles in core banking (SVC_FINOPS_ADMIN)',
      existingControls: 'Transaction monitoring system; daily reconciliation; CCTV in operations floor',
      likelihoodInherent: 3, impactInherent: 5, inherentScore: 15,
      treatment: 'MITIGATE', treatmentAction: 'Immediate role separation; implement mandatory 4-eyes principle; review all SoD violations',
      responsiblePerson: 'Head - Operations', targetDate: new Date('2025-01-15'),
      likelihoodResidual: 1, impactResidual: 5, residualScore: 5,
      linkedControls: ['A.5.3'], status: 'OPEN',
    },
    {
      id: 'risk-004', riskId: 'RSK-004', riskType: 'ASSET_BASED',
      assetOrProcess: 'AWS Cloud Infrastructure (47 accounts)', assetType: 'Infrastructure', assetOwner: 'Head - Cloud',
      assetValue: 4, threat: 'Data exfiltration via misconfigured S3 buckets or public-facing storage', threatCategory: 'External Attack',
      vulnerability: '3 S3 buckets with public-read ACL; no CSPM tool; IAM misconfigurations not monitored',
      existingControls: 'AWS CloudTrail enabled; basic AWS Config rules',
      likelihoodInherent: 3, impactInherent: 4, inherentScore: 12,
      treatment: 'MITIGATE', treatmentAction: 'Deploy Prisma Cloud CSPM; remediate all public buckets; implement AWS Security Hub centrally',
      responsiblePerson: 'Cloud Security Lead', targetDate: new Date('2025-02-28'),
      likelihoodResidual: 1, impactResidual: 4, residualScore: 4,
      linkedControls: ['A.5.23', 'A.8.9'], status: 'OPEN',
    },
    {
      id: 'risk-005', riskId: 'RSK-005', riskType: 'ASSET_BASED',
      assetOrProcess: 'SIEM Platform (IBM QRadar)', assetType: 'Application', assetOwner: 'SOC Manager',
      assetValue: 4, threat: 'Undetected security incident due to incomplete log coverage', threatCategory: 'Malware',
      vulnerability: '32% of in-scope systems not sending logs to SIEM; 340 unreviewed SIEM alerts',
      existingControls: 'QRadar SIEM; SOC team (6 analysts); SOAR playbooks for common alert types',
      likelihoodInherent: 3, impactInherent: 4, inherentScore: 12,
      treatment: 'MITIGATE', treatmentAction: 'Onboard missing log sources; hire 2 additional SOC analysts; implement SOAR for alert triage',
      responsiblePerson: 'SOC Manager', targetDate: new Date('2025-03-31'),
      linkedControls: ['A.8.15'], status: 'IN_TREATMENT',
    },
    {
      id: 'risk-006', riskId: 'RSK-006', riskType: 'PROCESS_BASED',
      assetOrProcess: 'Employee Offboarding Process', assetType: 'Process', assetOwner: 'CHRO',
      assetValue: 3, threat: 'Data theft by departing employee with active access', threatCategory: 'Insider Threat',
      vulnerability: 'Average 12-day delay in account deactivation; 23 orphaned accounts identified',
      existingControls: 'Offboarding checklist; HR notification process; DLP on email',
      likelihoodInherent: 3, impactInherent: 4, inherentScore: 12,
      treatment: 'MITIGATE', treatmentAction: 'Automate HR-to-AD integration via IGA tool; target same-day deactivation; monthly orphan account review',
      responsiblePerson: 'Head - IAM', targetDate: new Date('2025-04-30'),
      linkedControls: ['A.5.16', 'A.6.5'], status: 'OPEN',
    },
    {
      id: 'risk-007', riskId: 'RSK-007', riskType: 'ASSET_BASED',
      assetOrProcess: 'Backup and Recovery Systems', assetType: 'Infrastructure', assetOwner: 'Head - Infra',
      assetValue: 4, threat: 'Ransomware attack rendering backups unusable', threatCategory: 'Ransomware',
      vulnerability: 'Backup systems on same network segment; restoration testing overdue; 2 systems not in backup scope',
      existingControls: 'Daily backups to Veeam; offsite tape backup; immutable backup storage',
      likelihoodInherent: 3, impactInherent: 5, inherentScore: 15,
      treatment: 'MITIGATE', treatmentAction: 'Network-isolate backup infrastructure; quarterly restoration testing; enrol missing systems',
      responsiblePerson: 'Head - Infra', targetDate: new Date('2025-03-31'),
      linkedControls: ['A.8.13'], status: 'OPEN',
    },
    {
      id: 'risk-008', riskId: 'RSK-008', riskType: 'PROCESS_BASED',
      assetOrProcess: 'Third-party Software Supply Chain', assetType: 'Process', assetOwner: 'Head - Procurement',
      assetValue: 3, threat: 'Compromised software update introducing malware (supply chain attack)', threatCategory: 'Supply Chain Attack',
      vulnerability: 'No software composition analysis; 47 third-party libraries not patched in 12 months',
      existingControls: 'Supplier security questionnaire; contract security clauses; code review for custom development',
      likelihoodInherent: 2, impactInherent: 5, inherentScore: 10,
      treatment: 'MITIGATE', treatmentAction: 'Implement SCA tool (Snyk/Checkmarx); establish software bill of materials (SBOM) process',
      responsiblePerson: 'Head - DevSecOps', targetDate: new Date('2025-06-30'),
      linkedControls: ['A.5.19', 'A.5.21'], status: 'OPEN',
    },
    {
      id: 'risk-009', riskId: 'RSK-009', riskType: 'PROCESS_BASED',
      assetOrProcess: 'DPDPA 2023 Compliance Programme', assetType: 'Process', assetOwner: 'DPO',
      assetValue: 3, threat: 'Regulatory penalty for non-compliance with Data Protection obligations', threatCategory: 'Regulatory',
      vulnerability: 'PII mapping incomplete; consent management not implemented for digital channels; DPA not updated',
      existingControls: 'Privacy policy published; DPO appointed; GDPR programme (partial overlap)',
      likelihoodInherent: 3, impactInherent: 3, inherentScore: 9,
      treatment: 'MITIGATE', treatmentAction: 'Complete PII inventory; implement consent management platform; update DPA agreements; staff training',
      responsiblePerson: 'DPO', targetDate: new Date('2025-03-31'),
      linkedControls: ['A.5.34'], status: 'IN_TREATMENT',
    },
    {
      id: 'risk-010', riskId: 'RSK-010', riskType: 'ASSET_BASED',
      assetOrProcess: 'Branch Network Infrastructure (34 branches)', assetType: 'Infrastructure', assetOwner: 'Head - Network',
      assetValue: 3, threat: 'Network intrusion via unmonitored branch connectivity', threatCategory: 'External Attack',
      vulnerability: '12 branch routers not sending logs to SIEM; CCTV blind spots in 3 branches',
      existingControls: 'SD-WAN with centralised management; branch firewalls; MPLS connectivity',
      likelihoodInherent: 2, impactInherent: 3, inherentScore: 6,
      treatment: 'MITIGATE', treatmentAction: 'Onboard branch network devices to SIEM; remediate CCTV blind spots; quarterly branch IS reviews',
      responsiblePerson: 'Head - Network', targetDate: new Date('2025-04-30'),
      linkedControls: ['A.8.15', 'A.8.20'], status: 'OPEN',
    },
  ]

  for (const risk of risks) {
    await (prisma as any).riskItem.upsert({
      where: { id: risk.id },
      update: risk,
      create: { ...risk, engagementId: ENG },
    })
  }
  console.log(`Seeded ${risks.length} risk items.`)
}

// ── Policies ──────────────────────────────────────────────────────────────────
async function seedPolicies() {
  console.log('Seeding policies...')
  const policies = [
    { id: 'pol-001', policyName: 'Information Security Policy', mappedControls: ['A.5.1', 'Clause 5'], owner: 'CISO', status: 'ISSUED', version: '3.2', reviewCycle: 'Annual', lastReviewed: new Date('2024-03-15'), nextReview: new Date('2025-03-15'), content: 'This policy establishes the framework for information security management across the organisation, aligned to ISO 27001:2022 and RBI cyber security guidelines. Approved by Board of Directors, March 2024.', partnerApprovedAt: new Date('2024-03-20') },
    { id: 'pol-002', policyName: 'Access Control Policy', mappedControls: ['A.5.15', 'A.5.16', 'A.5.17', 'A.5.18'], owner: 'Head - IAM', status: 'APPROVED', version: '2.1', reviewCycle: 'Annual', lastReviewed: new Date('2024-06-01'), nextReview: new Date('2025-06-01'), managerRemarks: 'Policy approved. Requires update to include PAM requirements once CyberArk is deployed.' },
    { id: 'pol-003', policyName: 'Vulnerability Management Policy', mappedControls: ['A.8.8', 'A.8.9'], owner: 'Head - Infra Security', status: 'UNDER_REVIEW', version: '1.3', reviewCycle: 'Annual', content: 'Draft updated to include cloud vulnerability scanning requirements and CSPM integration. SLA table revised: Critical CVEs patched within 15 days (reduced from 30).' },
    { id: 'pol-004', policyName: 'Incident Management Policy', mappedControls: ['A.5.24', 'A.5.25', 'A.5.26'], owner: 'CISO', status: 'ISSUED', version: '2.0', reviewCycle: 'Annual', lastReviewed: new Date('2024-09-01'), nextReview: new Date('2025-09-01'), partnerApprovedAt: new Date('2024-09-10') },
    { id: 'pol-005', policyName: 'Cryptography Policy', mappedControls: ['A.8.24'], owner: 'Head - Architecture', status: 'APPROVED', version: '1.1', reviewCycle: 'Annual', content: 'Defines approved algorithms (AES-256, RSA-2048, SHA-256), key management requirements, and prohibited protocols (TLS 1.0, MD5, DES).' },
    { id: 'pol-006', policyName: 'Cloud Security Policy', mappedControls: ['A.5.23', 'A.8.9'], owner: 'Head - Cloud', status: 'DRAFT', version: '0.1', reviewCycle: 'Annual', content: 'Draft policy establishing security requirements for AWS, Azure, and GCP usage including CSPM requirements, IAM controls, data residency, and exit procedures. Aligned to CSA CCM v4.' },
    { id: 'pol-007', policyName: 'Remote Working and BYOD Policy', mappedControls: ['A.6.7', 'A.8.1'], owner: 'Head - HR', status: 'ISSUED', version: '2.3', reviewCycle: 'Annual', lastReviewed: new Date('2023-11-01'), nextReview: new Date('2024-11-01'), content: 'Policy governing secure remote work practices, BYOD requirements, and VPN usage.' },
    { id: 'pol-008', policyName: 'Supplier Security Policy', mappedControls: ['A.5.19', 'A.5.20', 'A.5.21', 'A.5.22'], owner: 'Head - Procurement', status: 'ISSUED', version: '1.5', reviewCycle: 'Annual', lastReviewed: new Date('2024-04-01'), nextReview: new Date('2025-04-01'), partnerApprovedAt: new Date('2024-04-10') },
    { id: 'pol-009', policyName: 'Data Classification and Handling Policy', mappedControls: ['A.5.12', 'A.5.13', 'A.5.14'], owner: 'DPO', status: 'APPROVED', version: '2.0', reviewCycle: 'Annual', content: '4-tier classification: Restricted, Confidential, Internal, Public. Handling requirements for each tier including encryption, transmission, storage, and disposal.' },
    { id: 'pol-010', policyName: 'Business Continuity and DR Policy', mappedControls: ['A.5.29', 'A.5.30', 'A.8.13'], owner: 'Head - BCM', status: 'ISSUED', version: '3.1', reviewCycle: 'Annual', lastReviewed: new Date('2024-07-01'), nextReview: new Date('2025-07-01'), partnerApprovedAt: new Date('2024-07-15') },
    { id: 'pol-011', policyName: 'Secure Development Policy', mappedControls: ['A.8.25', 'A.8.26', 'A.8.28', 'A.8.29'], owner: 'Head - DevSecOps', status: 'DRAFT', version: '0.2', reviewCycle: 'Annual', content: 'Establishes security requirements for the SDLC including threat modelling, SAST/DAST requirements, code review, and secure coding standards (OWASP Top 10).' },
    { id: 'pol-012', policyName: 'Physical and Environmental Security Policy', mappedControls: ['A.7.1', 'A.7.2', 'A.7.4', 'A.7.8'], owner: 'Head - Facilities', status: 'ISSUED', version: '2.0', reviewCycle: 'Annual', lastReviewed: new Date('2024-05-01'), nextReview: new Date('2025-05-01'), partnerApprovedAt: new Date('2024-05-12') },
    { id: 'pol-013', policyName: 'Privilege Access Management Policy', mappedControls: ['A.8.2', 'A.5.15', 'A.5.17'], owner: 'Head - IAM', status: 'NOT_STARTED', version: '0.1', reviewCycle: 'Annual', content: null },
    { id: 'pol-014', policyName: 'Threat Intelligence Policy', mappedControls: ['A.5.7'], owner: 'SOC Manager', status: 'NOT_STARTED', version: '0.1', reviewCycle: 'Annual', content: null },
  ]

  for (const pol of policies) {
    await (prisma as any).policyDocument.upsert({
      where: { id: pol.id },
      update: pol,
      create: { ...pol, engagementId: ENG, createdBy: MANAGER },
    })
  }
  console.log(`Seeded ${policies.length} policies.`)
}

// ── NCRs ──────────────────────────────────────────────────────────────────────
async function seedNCRs() {
  console.log('Seeding NCRs...')
  const ncrs = [
    {
      id: 'ncr-001', ncrNumber: 'NCR-001', controlId: cid('A.5.3'), severity: 'MAJOR',
      finding: 'Segregation of duties violation: User account SVC_FINOPS_ADMIN has both Maker and Checker roles in core banking (Finacle). This allows a single individual to initiate and approve fund transfers without independent review, violating ISO 27001:2022 A.5.3 and RBI internal control requirements.',
      evidence: 'User access rights report from Finacle (dated 12-Nov-2024) showing dual role assignment. Screenshot of SVC_FINOPS_ADMIN role matrix attached.',
      rootCause: 'Legacy configuration from system migration in 2019. Access review did not flag SoD violations as specific criteria were not included in the annual access review checklist.',
      correctiveAction: 'Immediately separate Maker and Checker roles to distinct user accounts. Implement SoD matrix in access review process. Conduct full SoD analysis across all financial systems.',
      preventiveAction: 'Integrate SoD matrix into the IGA tool provisioning workflow. Automated SoD conflict detection to be implemented in Q1 2025.',
      responsiblePerson: 'Head - Operations', targetDate: new Date('2025-01-15'), status: 'IN_PROGRESS', raisedBy: AUDITOR2,
    },
    {
      id: 'ncr-002', ncrNumber: 'NCR-002', controlId: cid('A.8.8'),
      severity: 'MAJOR',
      finding: 'Vulnerability management SLAs not met. As at 20-Nov-2024: 47 Critical CVEs open beyond 30-day remediation SLA (oldest: 127 days) and 134 High CVEs open beyond 90-day SLA. This breaches the Vulnerability Management Policy v1.3 and represents a material control failure.',
      evidence: 'Tenable vulnerability scan report dated 20-Nov-2024. Remediation tracker export showing CVE age distribution. Comparison with Vulnerability Management Policy SLA table.',
      rootCause: 'Insufficient resource allocation in the patch management team. No escalation mechanism when SLAs are breached. Legacy systems (3 identified) cannot be patched without vendor support — no exception process in place.',
      correctiveAction: 'Emergency patching sprint for all Critical CVEs by 15-Dec-2024. Formal exception management process for unpatchable legacy systems. Resource augmentation for patch management team.',
      preventiveAction: 'Automated SLA breach notifications to CISO. Monthly vulnerability posture report to steering committee. Contractual SLA with legacy vendors for security patching.',
      responsiblePerson: 'Head - Infra Security', targetDate: new Date('2024-12-31'), status: 'OPEN', raisedBy: AUDITOR1,
    },
    {
      id: 'ncr-003', ncrNumber: 'NCR-003', controlId: cid('A.5.16'),
      severity: 'MAJOR',
      finding: '23 active user accounts identified for employees who have left the organisation in 2024. Average account deactivation time after departure is 12 days against a policy requirement of same-day deactivation. This represents a significant identity management control failure.',
      evidence: 'Active Directory export dated 18-Nov-2024 cross-referenced with HR leavers list for 2024. 23 accounts confirmed active for ex-employees. Oldest account active for 67 days post-departure.',
      rootCause: 'Manual HR-to-IT notification process relies on HR emailing the IT helpdesk. Notification sometimes delayed or missed during peak periods. No automated integration between HR system (Darwinbox) and Active Directory.',
      correctiveAction: 'Immediate deactivation of all 23 orphaned accounts. Review activity logs for orphaned accounts for suspicious access. Implement weekly automated orphan account report.',
      preventiveAction: 'Integrate Darwinbox with Active Directory via IGA tool (SailPoint) — project initiated Q4 2024, completion Q1 2025. Same-day deactivation SLA to be enforced via automated workflow.',
      responsiblePerson: 'Head - IAM', targetDate: new Date('2025-01-31'), status: 'IN_PROGRESS', raisedBy: AUDITOR2,
    },
    {
      id: 'ncr-004', ncrNumber: 'NCR-004', controlId: cid('A.5.23'),
      severity: 'MAJOR',
      finding: 'Cloud security governance framework absent. 47 AWS accounts operated without a central cloud security posture management (CSPM) tool. Azure Defender not enabled on 12 of 18 production subscriptions. 3 S3 buckets have public-read ACL. This is a new control in ISO 27001:2022 and a prerequisite for certification.',
      evidence: 'AWS account inventory (47 accounts across 3 OUs). Azure subscription Defender status report. AWS S3 bucket ACL report showing 3 public-read buckets (bucket names redacted in evidence). No CSPM tool subscription found in procurement records.',
      rootCause: 'Cloud adoption grew organically without a security governance framework. Centralised cloud security function not established until Q3 2024. CSPM tool procurement in budget process — not yet approved.',
      correctiveAction: 'Immediate remediation of 3 public S3 buckets. Enable Azure Defender on all production subscriptions. Deploy AWS Security Hub centrally. Prioritise CSPM tool procurement.',
      preventiveAction: 'Establish Cloud Security CoE. Implement cloud landing zone with security guardrails. CSPM tool to be procured and deployed by Q1 2025.',
      responsiblePerson: 'Head - Cloud', targetDate: new Date('2025-02-28'), status: 'OPEN', raisedBy: AUDITOR1,
    },
    {
      id: 'ncr-005', ncrNumber: 'NCR-005', controlId: cid('A.8.2'),
      severity: 'MINOR',
      finding: 'Shared administrator credentials found stored in plaintext in a shared network drive accessible to 14 IT staff. Affects 12 legacy systems. While these are non-production systems, the practice violates the Authentication Information standard (A.5.17) and poses residual risk.',
      evidence: 'File: \\\\fileshare01\\IT-Admin\\Legacy_Creds.xlsx found during document review. File contains credentials for 12 legacy systems. Access log shows 14 unique users have accessed this file in the past 90 days.',
      rootCause: 'Informal practice established when PAM was not available. No offboarding of the practice when PAM was scoped for production systems.',
      correctiveAction: 'Immediate deletion of the credentials file. All affected credentials to be rotated within 48 hours. Temporary password vault (KeePass with restricted access) as interim measure.',
      preventiveAction: 'Extend CyberArk PAM scope to include legacy systems. DLP rule to detect plaintext credential files on network shares.',
      responsiblePerson: 'Head - Infra', targetDate: new Date('2024-12-15'), status: 'CLOSED', raisedBy: AUDITOR2,
    },
  ]

  for (const ncr of ncrs) {
    await (prisma as any).nCR.upsert({
      where: { id: ncr.id },
      update: ncr,
      create: { ...ncr, engagementId: ENG },
    })
  }
  console.log(`Seeded ${ncrs.length} NCRs.`)
}

// ── Flags ─────────────────────────────────────────────────────────────────────
async function seedFlags() {
  console.log('Seeding flags...')
  const flags = [
    { id: 'flag-001', controlId: cid('A.5.3'), raisedBy: AUDITOR2, message: 'URGENT: SoD violation in Finacle confirmed. SVC_FINOPS_ADMIN account has dual Maker/Checker role. Needs immediate management escalation — this could be a critical audit finding.', resolved: true, resolvedBy: MANAGER, resolvedAt: new Date('2024-11-16T10:00:00') },
    { id: 'flag-002', controlId: cid('A.8.8'), raisedBy: AUDITOR1, message: 'Client\'s patch management team says they need another 30 days for the Critical CVE remediation. Are we comfortable with this timeline given the severity? Recommend escalation to partner.', resolved: true, resolvedBy: MANAGER, resolvedAt: new Date('2024-11-22T15:30:00') },
    { id: 'flag-003', controlId: cid('A.5.23'), raisedBy: AUDITOR1, message: 'Found 3 public S3 buckets during cloud discovery. Client claims these are "test buckets with no sensitive data" but one of them appears to contain application config files. Need manager review before we close this.', resolved: false },
    { id: 'flag-004', controlId: cid('A.5.16'), raisedBy: AUDITOR2, message: 'Client has provided the AD export but is pushing back on sharing the full HR leavers list, citing HRMS data privacy. How should we proceed? Can we request a redacted version?', resolved: false },
    { id: 'flag-005', controlId: cid('Clause 6'), raisedBy: AUDITOR1, message: 'Risk assessment for Pune and Bangalore BUs still not initiated. Client has requested 2-week extension. Target date now 15-Dec-2024. Updated in remarks — flagging for visibility.', resolved: true, resolvedBy: MANAGER, resolvedAt: new Date('2024-11-25T09:00:00') },
  ]

  for (const flag of flags) {
    await (prisma as any).flag.upsert({
      where: { id: flag.id },
      update: flag,
      create: { ...flag, engagementId: ENG },
    })
  }
  console.log(`Seeded ${flags.length} flags.`)
}

// ── Tech Stack ────────────────────────────────────────────────────────────────
async function seedTechStack() {
  console.log('Seeding tech stack...')
  const stack = [
    { id: 'tech-001', category: 'IAM', toolName: 'Microsoft Active Directory', version: 'Windows Server 2019', notes: 'Primary identity provider. 2,800 user objects, 340 service accounts.' },
    { id: 'tech-002', category: 'SIEM', toolName: 'IBM QRadar SIEM', version: '7.5.0 UP4', notes: '247 active correlation rules. 68% log source coverage of in-scope systems.' },
    { id: 'tech-003', category: 'Endpoint', toolName: 'CrowdStrike Falcon', version: 'Sensor 7.15', notes: '98.7% deployment coverage on managed endpoints (3,240 of 3,280 devices).' },
    { id: 'tech-004', category: 'Cloud', toolName: 'Amazon Web Services (AWS)', version: 'Multiple accounts (47)', notes: 'Primary cloud provider. 3 OUs: Production, Non-Prod, Sandbox. CloudTrail enabled globally.' },
    { id: 'tech-005', category: 'Cloud', toolName: 'Microsoft Azure', version: '18 subscriptions', notes: 'Secondary cloud for O365 and dev workloads. Azure Defender partially enabled.' },
    { id: 'tech-006', category: 'Network', toolName: 'Palo Alto NGFW', version: 'PAN-OS 10.2', notes: 'Perimeter firewall. Rule review last performed Q2 2024. Threat Prevention enabled.' },
    { id: 'tech-007', category: 'Backup', toolName: 'Veeam Backup & Replication', version: '12.1', notes: '94% critical system coverage. Offsite replication to DR site (Navi Mumbai). Restoration test overdue.' },
    { id: 'tech-008', category: 'Other', toolName: 'ServiceNow ITSM', version: 'Washington DC', notes: 'CMDB, ITSM, and CAB processes. Asset inventory (hardware/software). 847 active CIs.' },
  ]

  for (const tech of stack) {
    await (prisma as any).techStackEntry.upsert({
      where: { id: tech.id },
      update: tech,
      create: { ...tech, engagementId: ENG },
    })
  }
  console.log(`Seeded ${stack.length} tech stack entries.`)
}

// ── Phase Approval ────────────────────────────────────────────────────────────
async function seedPhaseApproval() {
  console.log('Seeding phase approval...')
  await (prisma as any).phaseApproval.upsert({
    where: { id: 'approval-phase3-manager' },
    update: {},
    create: {
      id: 'approval-phase3-manager',
      engagementId: ENG,
      phase: 3,
      role: 'MANAGER',
      approvedBy: MANAGER,
      approvedAt: new Date('2024-11-22T16:00:00'),
      remarks: 'Phase 3 Gap Assessment complete. All critical controls assessed. 5 major NCRs raised. Remediation tracking initiated. Approved for Phase 4 Remediation Tracking.',
    },
  })
  console.log('Seeded phase 3 approval.')
}

// ── Copilot Audit Log ─────────────────────────────────────────────────────────
async function seedCopilotLogs() {
  console.log('Seeding Copilot audit logs...')
  const logs = [
    { id: 'clog-001', engagementId: ENG, userId: AUDITOR2, role: 'AUDITOR', intent: 'WRITE_OBSERVATION', controlRef: 'A.5.3', targetField: 'auditorRemarks', payloadHash: 'a1b2c3d4e5f6a7b8', accepted: true, editedAfter: false, timestamp: new Date('2024-11-15T09:28:00') },
    { id: 'clog-002', engagementId: ENG, userId: AUDITOR1, role: 'AUDITOR', intent: 'WRITE_FINDING', controlRef: 'A.5.7', targetField: 'auditorRemarks', payloadHash: 'b2c3d4e5f6a7b8c9', accepted: true, editedAfter: true, timestamp: new Date('2024-11-18T14:12:00') },
    { id: 'clog-003', engagementId: ENG, userId: AUDITOR1, role: 'AUDITOR', intent: 'WRITE_OBSERVATION', controlRef: 'A.5.23', targetField: 'auditorRemarks', payloadHash: 'c3d4e5f6a7b8c9d0', accepted: true, editedAfter: false, timestamp: new Date('2024-11-20T10:58:00') },
    { id: 'clog-004', engagementId: ENG, userId: MANAGER, role: 'MANAGER', intent: 'DRAFT_EXEC_SUMMARY', controlRef: null, targetField: 'executiveSummary', payloadHash: 'd4e5f6a7b8c9d0e1', accepted: false, editedAfter: false, timestamp: new Date('2024-11-22T11:30:00') },
  ]
  for (const log of logs) {
    await (prisma as any).copilotAuditLog.upsert({
      where: { id: log.id },
      update: log,
      create: log,
    })
  }
  console.log(`Seeded ${logs.length} Copilot audit log entries.`)
}

// ── Update engagement phase ───────────────────────────────────────────────────
async function updateEngagement() {
  await prisma.engagement.update({
    where: { id: ENG },
    data: { currentPhase: 4, status: 'ACTIVE' },
  })
  console.log('Updated engagement to Phase 4.')
}

export async function seedSampleData() {
  await seedControlResponses()
  await seedRiskItems()
  await seedPolicies()
  await seedNCRs()
  await seedFlags()
  await seedTechStack()
  await seedPhaseApproval()
  await seedCopilotLogs()
  await updateEngagement()
}

seedSampleData().catch(console.error).finally(() => prisma.$disconnect())
