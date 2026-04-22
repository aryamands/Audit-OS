import { PrismaClient, Severity } from '@prisma/client'

const prisma = new PrismaClient()

const controls = [
  // Clauses 4–10
  { clauseRef: 'Clause 4', section: 'Clauses 4-10', controlName: 'Understanding the organisation and its context', description: 'Determine external and internal issues relevant to the ISMS purpose and that affect its ability to achieve intended outcomes.', newIn2022: false, hasDeepTest: false, sortOrder: 1 },
  { clauseRef: 'Clause 5', section: 'Clauses 4-10', controlName: 'Leadership and commitment', description: 'Top management shall demonstrate leadership and commitment with respect to the ISMS.', newIn2022: false, hasDeepTest: false, sortOrder: 2 },
  { clauseRef: 'Clause 6', section: 'Clauses 4-10', controlName: 'Planning — risk assessment', description: 'Define and apply an information security risk assessment process including risk identification, analysis, and evaluation criteria.', newIn2022: false, hasDeepTest: true, sortOrder: 3 },
  { clauseRef: 'Clause 7', section: 'Clauses 4-10', controlName: 'Support — resources and competence', description: 'Determine and provide resources; ensure persons are competent based on education, training, or experience.', newIn2022: false, hasDeepTest: false, sortOrder: 4 },
  { clauseRef: 'Clause 8', section: 'Clauses 4-10', controlName: 'Operation — operational planning and control', description: 'Plan, implement, control, and review processes needed to meet IS requirements and implement risk treatment plans.', newIn2022: false, hasDeepTest: false, sortOrder: 5 },
  { clauseRef: 'Clause 9', section: 'Clauses 4-10', controlName: 'Performance evaluation', description: 'Monitor, measure, analyse, and evaluate the ISMS. Conduct internal audits and management reviews.', newIn2022: false, hasDeepTest: false, sortOrder: 6 },
  { clauseRef: 'Clause 10', section: 'Clauses 4-10', controlName: 'Improvement — nonconformity and corrective action', description: 'React to nonconformities, take corrective action, and continually improve the ISMS.', newIn2022: false, hasDeepTest: false, sortOrder: 7 },

  // Annex A.5 — Organisational (37 controls)
  { clauseRef: 'A.5.1', section: 'Annex A.5 — Organisational', controlName: 'Policies for information security', description: 'Information security policy and topic-specific policies shall be defined, approved, published, communicated, and reviewed.', newIn2022: false, hasDeepTest: false, sortOrder: 8 },
  { clauseRef: 'A.5.2', section: 'Annex A.5 — Organisational', controlName: 'Information security roles and responsibilities', description: 'Information security roles and responsibilities shall be defined and allocated.', newIn2022: false, hasDeepTest: false, sortOrder: 9 },
  { clauseRef: 'A.5.3', section: 'Annex A.5 — Organisational', controlName: 'Segregation of duties', description: 'Conflicting duties and conflicting areas of responsibility shall be segregated.', newIn2022: false, hasDeepTest: true, sortOrder: 10 },
  { clauseRef: 'A.5.4', section: 'Annex A.5 — Organisational', controlName: 'Management responsibilities', description: 'Management shall require all personnel to apply information security in accordance with the established policy.', newIn2022: false, hasDeepTest: false, sortOrder: 11 },
  { clauseRef: 'A.5.5', section: 'Annex A.5 — Organisational', controlName: 'Contact with authorities', description: 'Appropriate contacts with relevant authorities shall be established and maintained.', newIn2022: false, hasDeepTest: false, sortOrder: 12 },
  { clauseRef: 'A.5.6', section: 'Annex A.5 — Organisational', controlName: 'Contact with special interest groups', description: 'Appropriate contacts with special interest groups or specialist security forums shall be established and maintained.', newIn2022: false, hasDeepTest: false, sortOrder: 13 },
  { clauseRef: 'A.5.7', section: 'Annex A.5 — Organisational', controlName: 'Threat intelligence', description: 'Information relating to information security threats shall be collected, analysed, and produced to generate threat intelligence.', newIn2022: true, hasDeepTest: true, sortOrder: 14 },
  { clauseRef: 'A.5.8', section: 'Annex A.5 — Organisational', controlName: 'Information security in project management', description: 'Information security shall be integrated into project management.', newIn2022: false, hasDeepTest: false, sortOrder: 15 },
  { clauseRef: 'A.5.9', section: 'Annex A.5 — Organisational', controlName: 'Inventory of information and other associated assets', description: 'An inventory of information and other associated assets shall be developed and maintained.', newIn2022: false, hasDeepTest: true, sortOrder: 16 },
  { clauseRef: 'A.5.10', section: 'Annex A.5 — Organisational', controlName: 'Acceptable use of information and other associated assets', description: 'Rules for the acceptable use and procedures for handling information and other associated assets shall be identified, documented, and implemented.', newIn2022: false, hasDeepTest: false, sortOrder: 17 },
  { clauseRef: 'A.5.11', section: 'Annex A.5 — Organisational', controlName: 'Return of assets', description: 'Personnel and other interested parties shall return all the organisation assets upon change or termination of employment.', newIn2022: false, hasDeepTest: false, sortOrder: 18 },
  { clauseRef: 'A.5.12', section: 'Annex A.5 — Organisational', controlName: 'Classification of information', description: 'Information shall be classified according to the information security needs of the organisation.', newIn2022: false, hasDeepTest: false, sortOrder: 19 },
  { clauseRef: 'A.5.13', section: 'Annex A.5 — Organisational', controlName: 'Labelling of information', description: 'An appropriate set of procedures for information labelling shall be developed and implemented.', newIn2022: false, hasDeepTest: false, sortOrder: 20 },
  { clauseRef: 'A.5.14', section: 'Annex A.5 — Organisational', controlName: 'Information transfer', description: 'Information transfer rules, procedures, or agreements shall be in place for all types of transfer facilities.', newIn2022: false, hasDeepTest: false, sortOrder: 21 },
  { clauseRef: 'A.5.15', section: 'Annex A.5 — Organisational', controlName: 'Access control', description: 'Rules to control physical and logical access to information and other associated assets shall be established and implemented.', newIn2022: false, hasDeepTest: true, sortOrder: 22 },
  { clauseRef: 'A.5.16', section: 'Annex A.5 — Organisational', controlName: 'Identity management', description: 'The full life cycle of identities shall be managed.', newIn2022: false, hasDeepTest: true, sortOrder: 23 },
  { clauseRef: 'A.5.17', section: 'Annex A.5 — Organisational', controlName: 'Authentication information', description: 'Allocation and management of authentication information shall be controlled by a management process.', newIn2022: false, hasDeepTest: true, sortOrder: 24 },
  { clauseRef: 'A.5.18', section: 'Annex A.5 — Organisational', controlName: 'Access rights', description: 'Access rights to information and other associated assets shall be provisioned, reviewed, modified, and removed.', newIn2022: false, hasDeepTest: true, sortOrder: 25 },
  { clauseRef: 'A.5.19', section: 'Annex A.5 — Organisational', controlName: 'Information security in supplier relationships', description: 'Processes and procedures shall be defined and implemented to manage the information security risks associated with the use of supplier products or services.', newIn2022: false, hasDeepTest: false, sortOrder: 26 },
  { clauseRef: 'A.5.20', section: 'Annex A.5 — Organisational', controlName: 'Addressing information security within supplier agreements', description: 'Relevant IS requirements shall be established and agreed with each supplier based on the type of supplier relationship.', newIn2022: false, hasDeepTest: false, sortOrder: 27 },
  { clauseRef: 'A.5.21', section: 'Annex A.5 — Organisational', controlName: 'Managing information security in the ICT supply chain', description: 'Processes and procedures shall be defined and implemented to manage IS risks associated with the ICT products and services supply chain.', newIn2022: false, hasDeepTest: false, sortOrder: 28 },
  { clauseRef: 'A.5.22', section: 'Annex A.5 — Organisational', controlName: 'Monitoring, review and change management of supplier services', description: 'The organisation shall regularly monitor, review, evaluate, and manage change in supplier IS practices and service delivery.', newIn2022: false, hasDeepTest: false, sortOrder: 29 },
  { clauseRef: 'A.5.23', section: 'Annex A.5 — Organisational', controlName: 'Information security for use of cloud services', description: 'Processes for acquisition, use, management, and exit from cloud services shall be established in accordance with IS requirements.', newIn2022: true, hasDeepTest: true, sortOrder: 30 },
  { clauseRef: 'A.5.24', section: 'Annex A.5 — Organisational', controlName: 'Information security incident management planning and preparation', description: 'The organisation shall plan and prepare for managing IS incidents by defining, establishing, and communicating processes.', newIn2022: false, hasDeepTest: false, sortOrder: 31 },
  { clauseRef: 'A.5.25', section: 'Annex A.5 — Organisational', controlName: 'Assessment and decision on information security events', description: 'The organisation shall assess IS events and decide if they are to be categorised as IS incidents.', newIn2022: false, hasDeepTest: false, sortOrder: 32 },
  { clauseRef: 'A.5.26', section: 'Annex A.5 — Organisational', controlName: 'Response to information security incidents', description: 'IS incidents shall be responded to in accordance with the documented procedures.', newIn2022: false, hasDeepTest: false, sortOrder: 33 },
  { clauseRef: 'A.5.27', section: 'Annex A.5 — Organisational', controlName: 'Learning from information security incidents', description: 'Knowledge gained from IS incidents shall be used to strengthen and improve IS controls.', newIn2022: false, hasDeepTest: false, sortOrder: 34 },
  { clauseRef: 'A.5.28', section: 'Annex A.5 — Organisational', controlName: 'Collection of evidence', description: 'The organisation shall establish and implement procedures for the identification, collection, acquisition, and preservation of evidence.', newIn2022: false, hasDeepTest: false, sortOrder: 35 },
  { clauseRef: 'A.5.29', section: 'Annex A.5 — Organisational', controlName: 'Information security during disruption', description: 'The organisation shall plan how to maintain IS at an appropriate level during disruption.', newIn2022: false, hasDeepTest: false, sortOrder: 36 },
  { clauseRef: 'A.5.30', section: 'Annex A.5 — Organisational', controlName: 'ICT readiness for business continuity', description: 'ICT readiness shall be planned, implemented, maintained, and tested based on business continuity objectives and ICT continuity requirements.', newIn2022: true, hasDeepTest: false, sortOrder: 37 },
  { clauseRef: 'A.5.31', section: 'Annex A.5 — Organisational', controlName: 'Legal, statutory, regulatory and contractual requirements', description: 'Legal, statutory, regulatory, and contractual requirements relevant to IS shall be identified, documented, and kept up to date.', newIn2022: false, hasDeepTest: false, sortOrder: 38 },
  { clauseRef: 'A.5.32', section: 'Annex A.5 — Organisational', controlName: 'Intellectual property rights', description: 'The organisation shall implement appropriate procedures to protect intellectual property rights.', newIn2022: false, hasDeepTest: false, sortOrder: 39 },
  { clauseRef: 'A.5.33', section: 'Annex A.5 — Organisational', controlName: 'Protection of records', description: 'Records shall be protected from loss, destruction, falsification, unauthorised access, and unauthorised release.', newIn2022: false, hasDeepTest: false, sortOrder: 40 },
  { clauseRef: 'A.5.34', section: 'Annex A.5 — Organisational', controlName: 'Privacy and protection of PII', description: 'The organisation shall identify and meet the requirements regarding the preservation of privacy and protection of PII according to applicable laws and regulations.', newIn2022: false, hasDeepTest: true, sortOrder: 41 },
  { clauseRef: 'A.5.35', section: 'Annex A.5 — Organisational', controlName: 'Independent review of information security', description: 'The organisation\'s approach to managing IS shall be reviewed independently at planned intervals.', newIn2022: false, hasDeepTest: false, sortOrder: 42 },
  { clauseRef: 'A.5.36', section: 'Annex A.5 — Organisational', controlName: 'Compliance with policies, rules, and standards for information security', description: 'Compliance with the organisation\'s IS policy, topic-specific policies, rules, and standards shall be regularly reviewed.', newIn2022: false, hasDeepTest: false, sortOrder: 43 },
  { clauseRef: 'A.5.37', section: 'Annex A.5 — Organisational', controlName: 'Documented operating procedures', description: 'Operating procedures for information processing facilities shall be documented and made available to personnel who need them.', newIn2022: false, hasDeepTest: false, sortOrder: 44 },

  // Annex A.6 — People (8 controls)
  { clauseRef: 'A.6.1', section: 'Annex A.6 — People', controlName: 'Screening', description: 'Background verification checks on all candidates for employment shall be carried out prior to joining the organisation.', newIn2022: false, hasDeepTest: false, sortOrder: 45 },
  { clauseRef: 'A.6.2', section: 'Annex A.6 — People', controlName: 'Terms and conditions of employment', description: 'Employment contractual agreements shall state the personnel\'s and the organisation\'s responsibilities for IS.', newIn2022: false, hasDeepTest: false, sortOrder: 46 },
  { clauseRef: 'A.6.3', section: 'Annex A.6 — People', controlName: 'Information security awareness, education, and training', description: 'Personnel and relevant interested parties shall receive appropriate IS awareness, education, and training.', newIn2022: false, hasDeepTest: false, sortOrder: 47 },
  { clauseRef: 'A.6.4', section: 'Annex A.6 — People', controlName: 'Disciplinary process', description: 'A disciplinary process shall be formalised and communicated to take actions against personnel who have committed an IS policy violation.', newIn2022: false, hasDeepTest: false, sortOrder: 48 },
  { clauseRef: 'A.6.5', section: 'Annex A.6 — People', controlName: 'Responsibilities after termination or change of employment', description: 'IS responsibilities and duties that remain valid after termination or change of employment shall be defined, enforced, and communicated.', newIn2022: false, hasDeepTest: false, sortOrder: 49 },
  { clauseRef: 'A.6.6', section: 'Annex A.6 — People', controlName: 'Confidentiality or non-disclosure agreements', description: 'Confidentiality or non-disclosure agreements reflecting the organisation\'s needs for the protection of information shall be identified, documented, regularly reviewed, and signed by personnel.', newIn2022: false, hasDeepTest: false, sortOrder: 50 },
  { clauseRef: 'A.6.7', section: 'Annex A.6 — People', controlName: 'Remote working', description: 'Security measures shall be implemented when personnel are working remotely to protect information accessed, processed, or stored outside the organisation\'s premises.', newIn2022: false, hasDeepTest: true, sortOrder: 51 },
  { clauseRef: 'A.6.8', section: 'Annex A.6 — People', controlName: 'Information security event reporting', description: 'The organisation shall provide a mechanism for personnel to report observed or suspected IS events through appropriate channels in a timely manner.', newIn2022: false, hasDeepTest: false, sortOrder: 52 },

  // Annex A.7 — Physical (14 controls)
  { clauseRef: 'A.7.1', section: 'Annex A.7 — Physical', controlName: 'Physical security perimeters', description: 'Security perimeters shall be defined and used to protect areas that contain information and other associated assets.', newIn2022: false, hasDeepTest: true, sortOrder: 53 },
  { clauseRef: 'A.7.2', section: 'Annex A.7 — Physical', controlName: 'Physical entry', description: 'Secure areas shall be protected by appropriate entry controls and access points.', newIn2022: false, hasDeepTest: true, sortOrder: 54 },
  { clauseRef: 'A.7.3', section: 'Annex A.7 — Physical', controlName: 'Securing offices, rooms, and facilities', description: 'Physical security for offices, rooms, and facilities shall be designed and implemented.', newIn2022: false, hasDeepTest: false, sortOrder: 55 },
  { clauseRef: 'A.7.4', section: 'Annex A.7 — Physical', controlName: 'Physical security monitoring', description: 'Premises shall be continuously monitored for unauthorised physical access.', newIn2022: true, hasDeepTest: false, sortOrder: 56 },
  { clauseRef: 'A.7.5', section: 'Annex A.7 — Physical', controlName: 'Protecting against physical and environmental threats', description: 'Protection against physical and environmental threats shall be designed and implemented.', newIn2022: false, hasDeepTest: false, sortOrder: 57 },
  { clauseRef: 'A.7.6', section: 'Annex A.7 — Physical', controlName: 'Working in secure areas', description: 'Security measures for working in secure areas shall be designed and implemented.', newIn2022: false, hasDeepTest: false, sortOrder: 58 },
  { clauseRef: 'A.7.7', section: 'Annex A.7 — Physical', controlName: 'Clear desk and clear screen', description: 'Clear desk rules for papers and removable storage media and clear screen rules for information processing facilities shall be defined and appropriately enforced.', newIn2022: false, hasDeepTest: false, sortOrder: 59 },
  { clauseRef: 'A.7.8', section: 'Annex A.7 — Physical', controlName: 'Equipment siting and protection', description: 'Equipment shall be sited securely and protected.', newIn2022: false, hasDeepTest: false, sortOrder: 60 },
  { clauseRef: 'A.7.9', section: 'Annex A.7 — Physical', controlName: 'Security of assets off-premises', description: 'Off-site assets shall be protected.', newIn2022: false, hasDeepTest: false, sortOrder: 61 },
  { clauseRef: 'A.7.10', section: 'Annex A.7 — Physical', controlName: 'Storage media', description: 'Storage media shall be managed through their life cycle of acquisition, use, transportation, and disposal in accordance with the organisation\'s classification scheme.', newIn2022: false, hasDeepTest: false, sortOrder: 62 },
  { clauseRef: 'A.7.11', section: 'Annex A.7 — Physical', controlName: 'Supporting utilities', description: 'Information processing facilities shall be protected from power failures and other disruptions caused by failures in supporting utilities.', newIn2022: false, hasDeepTest: false, sortOrder: 63 },
  { clauseRef: 'A.7.12', section: 'Annex A.7 — Physical', controlName: 'Cabling security', description: 'Cables carrying power, data, or supporting information services shall be protected from interception, interference, or damage.', newIn2022: false, hasDeepTest: false, sortOrder: 64 },
  { clauseRef: 'A.7.13', section: 'Annex A.7 — Physical', controlName: 'Equipment maintenance', description: 'Equipment shall be maintained correctly to ensure availability, integrity, and confidentiality of information.', newIn2022: false, hasDeepTest: false, sortOrder: 65 },
  { clauseRef: 'A.7.14', section: 'Annex A.7 — Physical', controlName: 'Secure disposal or re-use of equipment', description: 'Items of equipment containing storage media shall be verified to ensure that any sensitive data and licensed software has been removed or securely overwritten prior to disposal or re-use.', newIn2022: false, hasDeepTest: false, sortOrder: 66 },

  // Annex A.8 — Technological (34 controls)
  { clauseRef: 'A.8.1', section: 'Annex A.8 — Technological', controlName: 'User endpoint devices', description: 'Information stored on, processed by, or accessible via user endpoint devices shall be protected.', newIn2022: false, hasDeepTest: true, sortOrder: 67 },
  { clauseRef: 'A.8.2', section: 'Annex A.8 — Technological', controlName: 'Privileged access rights', description: 'The allocation and use of privileged access rights shall be restricted and managed.', newIn2022: false, hasDeepTest: true, sortOrder: 68 },
  { clauseRef: 'A.8.3', section: 'Annex A.8 — Technological', controlName: 'Information access restriction', description: 'Access to information and other associated assets shall be restricted in accordance with the established topic-specific policy on access control.', newIn2022: false, hasDeepTest: true, sortOrder: 69 },
  { clauseRef: 'A.8.4', section: 'Annex A.8 — Technological', controlName: 'Access to source code', description: 'Read and write access to source code, development tools, and software libraries shall be appropriately managed.', newIn2022: false, hasDeepTest: false, sortOrder: 70 },
  { clauseRef: 'A.8.5', section: 'Annex A.8 — Technological', controlName: 'Secure authentication', description: 'Secure authentication technologies and procedures shall be implemented based on information access restrictions.', newIn2022: false, hasDeepTest: true, sortOrder: 71 },
  { clauseRef: 'A.8.6', section: 'Annex A.8 — Technological', controlName: 'Capacity management', description: 'The use of resources shall be monitored and adjusted in line with current and expected capacity requirements.', newIn2022: false, hasDeepTest: false, sortOrder: 72 },
  { clauseRef: 'A.8.7', section: 'Annex A.8 — Technological', controlName: 'Protection against malware', description: 'Protection against malware shall be implemented and supported by appropriate user awareness.', newIn2022: false, hasDeepTest: true, sortOrder: 73 },
  { clauseRef: 'A.8.8', section: 'Annex A.8 — Technological', controlName: 'Management of technical vulnerabilities', description: 'Information about technical vulnerabilities of information systems in use shall be obtained in a timely fashion, the organisation\'s exposure to such vulnerabilities evaluated, and appropriate measures taken.', newIn2022: true, hasDeepTest: true, sortOrder: 74 },
  { clauseRef: 'A.8.9', section: 'Annex A.8 — Technological', controlName: 'Configuration management', description: 'Configurations, including security configurations, of hardware, software, services, and networks shall be established, documented, implemented, monitored, and reviewed.', newIn2022: true, hasDeepTest: true, sortOrder: 75 },
  { clauseRef: 'A.8.10', section: 'Annex A.8 — Technological', controlName: 'Information deletion', description: 'Information stored in information systems, devices, or in any other storage media shall be deleted when no longer required.', newIn2022: true, hasDeepTest: false, sortOrder: 76 },
  { clauseRef: 'A.8.11', section: 'Annex A.8 — Technological', controlName: 'Data masking', description: 'Data masking shall be used in accordance with the organisation\'s topic-specific policy on access control.', newIn2022: true, hasDeepTest: false, sortOrder: 77 },
  { clauseRef: 'A.8.12', section: 'Annex A.8 — Technological', controlName: 'Data leakage prevention', description: 'Data leakage prevention measures shall be applied to systems, networks, and any other devices that process, store, or transmit sensitive information.', newIn2022: true, hasDeepTest: true, sortOrder: 78 },
  { clauseRef: 'A.8.13', section: 'Annex A.8 — Technological', controlName: 'Information backup', description: 'Backup copies of information, software, and systems shall be maintained and regularly tested in accordance with the agreed topic-specific policy on backup.', newIn2022: false, hasDeepTest: true, sortOrder: 79 },
  { clauseRef: 'A.8.14', section: 'Annex A.8 — Technological', controlName: 'Redundancy of information processing facilities', description: 'Information processing facilities shall be implemented with redundancy sufficient to meet availability requirements.', newIn2022: false, hasDeepTest: false, sortOrder: 80 },
  { clauseRef: 'A.8.15', section: 'Annex A.8 — Technological', controlName: 'Logging', description: 'Logs that record activities, exceptions, faults, and other relevant events shall be produced, stored, protected, and analysed.', newIn2022: false, hasDeepTest: true, sortOrder: 81 },
  { clauseRef: 'A.8.16', section: 'Annex A.8 — Technological', controlName: 'Monitoring activities', description: 'Networks, systems, and applications shall be monitored for anomalous behaviour and appropriate actions taken to evaluate potential IS incidents.', newIn2022: true, hasDeepTest: true, sortOrder: 82 },
  { clauseRef: 'A.8.17', section: 'Annex A.8 — Technological', controlName: 'Clock synchronisation', description: 'The clocks of information processing systems used by the organisation shall be synchronised to approved time sources.', newIn2022: false, hasDeepTest: false, sortOrder: 83 },
  { clauseRef: 'A.8.18', section: 'Annex A.8 — Technological', controlName: 'Use of privileged utility programs', description: 'The use of utility programs that can be capable of overriding system and application controls shall be restricted and tightly controlled.', newIn2022: false, hasDeepTest: false, sortOrder: 84 },
  { clauseRef: 'A.8.19', section: 'Annex A.8 — Technological', controlName: 'Installation of software on operational systems', description: 'Procedures and measures shall be implemented to securely manage software installation on operational systems.', newIn2022: false, hasDeepTest: false, sortOrder: 85 },
  { clauseRef: 'A.8.20', section: 'Annex A.8 — Technological', controlName: 'Networks security', description: 'Networks and network devices shall be secured, managed, and controlled to protect information in systems and applications.', newIn2022: false, hasDeepTest: true, sortOrder: 86 },
  { clauseRef: 'A.8.21', section: 'Annex A.8 — Technological', controlName: 'Security of network services', description: 'Security mechanisms, service levels, and service requirements for all network services shall be identified, implemented, and monitored.', newIn2022: false, hasDeepTest: false, sortOrder: 87 },
  { clauseRef: 'A.8.22', section: 'Annex A.8 — Technological', controlName: 'Segregation of networks', description: 'Groups of information services, users, and information systems shall be segregated in the organisation\'s networks.', newIn2022: false, hasDeepTest: true, sortOrder: 88 },
  { clauseRef: 'A.8.23', section: 'Annex A.8 — Technological', controlName: 'Web filtering', description: 'Access to external websites shall be managed to reduce exposure to malicious content.', newIn2022: true, hasDeepTest: false, sortOrder: 89 },
  { clauseRef: 'A.8.24', section: 'Annex A.8 — Technological', controlName: 'Use of cryptography', description: 'Rules for the effective use of cryptography, including cryptographic key management, shall be defined and implemented.', newIn2022: false, hasDeepTest: true, sortOrder: 90 },
  { clauseRef: 'A.8.25', section: 'Annex A.8 — Technological', controlName: 'Secure development life cycle', description: 'Rules for the secure development of software and systems shall be established and applied.', newIn2022: false, hasDeepTest: false, sortOrder: 91 },
  { clauseRef: 'A.8.26', section: 'Annex A.8 — Technological', controlName: 'Application security requirements', description: 'Information security requirements shall be identified, specified, and approved when developing or acquiring applications.', newIn2022: false, hasDeepTest: false, sortOrder: 92 },
  { clauseRef: 'A.8.27', section: 'Annex A.8 — Technological', controlName: 'Secure system architecture and engineering principles', description: 'Principles for engineering secure systems shall be established, documented, maintained, and applied to any information system development activities.', newIn2022: false, hasDeepTest: false, sortOrder: 93 },
  { clauseRef: 'A.8.28', section: 'Annex A.8 — Technological', controlName: 'Secure coding', description: 'Secure coding principles shall be applied to software development.', newIn2022: true, hasDeepTest: false, sortOrder: 94 },
  { clauseRef: 'A.8.29', section: 'Annex A.8 — Technological', controlName: 'Security testing in development and acceptance', description: 'Security testing processes shall be defined and implemented in the development life cycle.', newIn2022: false, hasDeepTest: false, sortOrder: 95 },
  { clauseRef: 'A.8.30', section: 'Annex A.8 — Technological', controlName: 'Outsourced development', description: 'The organisation shall direct, monitor, and review the activities related to outsourced system development.', newIn2022: false, hasDeepTest: false, sortOrder: 96 },
  { clauseRef: 'A.8.31', section: 'Annex A.8 — Technological', controlName: 'Separation of development, test, and production environments', description: 'Development, testing, and production environments shall be separated and secured.', newIn2022: false, hasDeepTest: false, sortOrder: 97 },
  { clauseRef: 'A.8.32', section: 'Annex A.8 — Technological', controlName: 'Change management', description: 'Changes to information processing facilities and information systems shall be subject to change management procedures.', newIn2022: false, hasDeepTest: true, sortOrder: 98 },
  { clauseRef: 'A.8.33', section: 'Annex A.8 — Technological', controlName: 'Test information', description: 'Test information shall be appropriately selected, protected, and managed.', newIn2022: false, hasDeepTest: false, sortOrder: 99 },
  { clauseRef: 'A.8.34', section: 'Annex A.8 — Technological', controlName: 'Protection of information systems during audit testing', description: 'Audit tests and other assurance activities involving assessment of operational systems shall be planned and agreed between the tester and appropriate management.', newIn2022: false, hasDeepTest: false, sortOrder: 100 },
]

export async function seedControls() {
  console.log('Seeding ISO 27001:2022 controls...')
  for (const control of controls) {
    await prisma.control.upsert({
      where: { id: `iso27001-${control.clauseRef.replace(/\./g, '-')}` },
      update: control,
      create: { id: `iso27001-${control.clauseRef.replace(/\./g, '-')}`, framework: 'ISO27001:2022', ...control },
    })
  }
  console.log(`Seeded ${controls.length} controls.`)
}

async function seedUsers() {
  console.log('Seeding demo users...')
  const users = [
    { id: 'user-auditor-1', email: 'riya.sharma@kpmg.com', name: 'Riya Sharma', adGroup: 'GRC-Auditors', role: 'AUDITOR' as const },
    { id: 'user-auditor-2', email: 'arjun.mehta@kpmg.com', name: 'Arjun Mehta', adGroup: 'GRC-Auditors', role: 'AUDITOR' as const },
    { id: 'user-manager-1', email: 'priya.nair@kpmg.com', name: 'Priya Nair', adGroup: 'GRC-Managers', role: 'MANAGER' as const },
    { id: 'user-partner-1', email: 'vikram.das@kpmg.com', name: 'Vikram Das', adGroup: 'GRC-Partners', role: 'PARTNER' as const },
  ]
  for (const user of users) {
    await prisma.user.upsert({ where: { id: user.id }, update: user, create: user })
  }
  console.log('Seeded 4 demo users.')
}

async function seedEngagement() {
  console.log('Seeding demo engagement...')
  const eng = await prisma.engagement.upsert({
    where: { engagementCode: 'AXIS-ISO-2024-001' },
    update: {},
    create: {
      id: 'eng-demo-1',
      clientName: 'Axis Bank Ltd',
      engagementCode: 'AXIS-ISO-2024-001',
      frameworks: ['ISO27001:2022'],
      startDate: new Date('2024-10-01'),
      targetDate: new Date('2024-12-31'),
      status: 'ACTIVE',
      createdBy: 'user-manager-1',
    },
  })
  await prisma.engagementPool.createMany({
    skipDuplicates: true,
    data: [
      { engagementId: eng.id, userId: 'user-auditor-1', role: 'AUDITOR' },
      { engagementId: eng.id, userId: 'user-auditor-2', role: 'AUDITOR' },
      { engagementId: eng.id, userId: 'user-manager-1', role: 'MANAGER' },
      { engagementId: eng.id, userId: 'user-partner-1', role: 'PARTNER' },
    ],
  })
  console.log('Seeded demo engagement.')
}

async function seedInsights() {
  console.log('Seeding knowledge base insights...')
  const insights = [
    { controlId: 'iso27001-A-8-8', gapType: 'Process Gap', technique: 'VLOOKUP between Tenable scan CSV and JIRA remediation tracker to find CVEs with no ticket raised within SLA.', firstQuestion: 'Can you show me your vulnerability scan results from the last quarter and the corresponding remediation tickets?', severity: 'HIGH' as Severity, contributedBy: 'user-auditor-1' },
    { controlId: 'iso27001-A-5-18', gapType: 'Access Control Gap', technique: 'Export AD group membership and cross-reference with HR leavers list to find orphaned accounts still active.', firstQuestion: 'What is your process for revoking access when an employee leaves? Can you walk me through the last 5 offboardings?', severity: 'CRITICAL' as Severity, contributedBy: 'user-auditor-1' },
    { controlId: 'iso27001-A-8-15', gapType: 'Logging Gap', technique: 'Ask for SIEM log retention policy then check actual storage configuration — often logs are 30 days vs policy requiring 90.', firstQuestion: 'What is your log retention period and where are logs stored? Can I see the SIEM configuration?', severity: 'MEDIUM' as Severity, contributedBy: 'user-auditor-2' },
    { controlId: 'iso27001-A-5-3', gapType: 'SoD Violation', technique: 'Request the access matrix for financial systems and check if the same user can both create and approve transactions.', firstQuestion: 'Who has the ability to both create and approve financial transactions in your ERP system?', severity: 'HIGH' as Severity, contributedBy: 'user-auditor-2' },
    { controlId: 'iso27001-A-8-5', gapType: 'MFA Gap', technique: 'Check MFA enforcement policy vs actual enforcement — test by attempting login to critical systems without second factor.', firstQuestion: 'Is MFA enforced for all users accessing critical systems, including internal admin portals?', severity: 'CRITICAL' as Severity, contributedBy: 'user-auditor-1' },
    { controlId: 'iso27001-A-6-7', gapType: 'Remote Work Policy Gap', technique: 'Review remote work policy date vs last update — if pre-2020, likely hasn\'t been updated for permanent remote work.', firstQuestion: 'When was your remote working security policy last updated and what controls apply to personal devices?', severity: 'MEDIUM' as Severity, contributedBy: 'user-auditor-2' },
    { controlId: 'iso27001-A-8-13', gapType: 'Backup Testing Gap', technique: 'Ask for last backup restoration test evidence — most orgs run backups but never test restoration.', firstQuestion: 'When did you last perform a full backup restoration test? Can I see the test report?', severity: 'HIGH' as Severity, contributedBy: 'user-auditor-1' },
    { controlId: 'iso27001-A-5-23', gapType: 'Cloud Security Gap', technique: 'Request cloud security posture reports (AWS Security Hub / Azure Defender) and check for public S3 buckets or storage accounts.', firstQuestion: 'Do you have a cloud security posture management tool in place? Can you share the last report?', severity: 'CRITICAL' as Severity, contributedBy: 'user-auditor-1' },
    { controlId: 'iso27001-A-8-9', gapType: 'Configuration Drift', technique: 'Compare CIS benchmark baseline with actual server configurations using a config management tool export.', firstQuestion: 'Do you have a documented hardening baseline for servers? How is configuration drift detected?', severity: 'HIGH' as Severity, contributedBy: 'user-auditor-2' },
    { controlId: 'iso27001-A-5-34', gapType: 'PII Inventory Gap', technique: 'Request data flow diagram and PII inventory — check if all systems storing PII are listed and whether DPDPA obligations are mapped.', firstQuestion: 'Do you maintain a register of all systems that process personal data? Has this been updated for DPDPA 2023?', severity: 'HIGH' as Severity, contributedBy: 'user-auditor-1' },
  ]
  for (let i = 0; i < insights.length; i++) {
    await prisma.kBInsight.upsert({
      where: { id: `insight-seed-${i + 1}` },
      update: { ...insights[i], industry: 'BFSI' },
      create: { id: `insight-seed-${i + 1}`, ...insights[i], industry: 'BFSI' },
    })
  }
  console.log('Seeded 10 knowledge base insights.')
}

async function main() {
  await seedUsers()
  await seedControls()
  await seedEngagement()
  await seedInsights()
}

main().catch(console.error).finally(() => prisma.$disconnect())
