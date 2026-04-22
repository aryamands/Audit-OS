import type { ControlStatus, Severity } from '../types'

const statusClass: Record<ControlStatus, string> = {
  COMPLIANT:      'bg-green-100 text-green-700',
  PARTIAL:        'bg-amber-100 text-amber-700',
  NON_COMPLIANT:  'bg-red-100 text-red-700',
  IN_PROGRESS:    'bg-blue-100 text-blue-700',
  NOT_STARTED:    'bg-gray-100 text-gray-500',
  NOT_APPLICABLE: 'bg-gray-100 text-gray-500',
}

const statusLabel: Record<ControlStatus, string> = {
  COMPLIANT:      'Compliant',
  PARTIAL:        'Partial',
  NON_COMPLIANT:  'Non-Compliant',
  IN_PROGRESS:    'In Progress',
  NOT_STARTED:    'Not Started',
  NOT_APPLICABLE: 'Not Applicable',
}

const severityClass: Record<Severity, string> = {
  LOW:      'bg-blue-100 text-blue-700',
  MEDIUM:   'bg-amber-100 text-amber-700',
  HIGH:     'bg-orange-100 text-orange-700',
  CRITICAL: 'bg-red-100 text-red-700',
}

export function StatusBadge({ status }: { status: ControlStatus }) {
  return (
    <span className={`badge ${statusClass[status]}`}>
      {statusLabel[status]}
    </span>
  )
}

export function SeverityBadge({ severity }: { severity: Severity }) {
  return (
    <span className={`badge ${severityClass[severity]}`}>
      {severity}
    </span>
  )
}

export function NewBadge() {
  return (
    <span className="badge bg-[#E8F0FE] text-[#00338D] ml-1">
      NEW 2022
    </span>
  )
}
