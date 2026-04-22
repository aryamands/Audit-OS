import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useFrameworkControls, useControlResponses, useUpdateControlResponse, useDeepTestSteps } from '../hooks/useControls'
import { StatusBadge, SeverityBadge, NewBadge } from '../components/Badge'
import type { Control, ControlResponse, ControlStatus, Severity } from '../types'
import { useAuth } from '../contexts/AuthContext'
import { useCopilotContext } from '../contexts/CopilotContext'

const SECTIONS = ['All', 'Clauses 4-10', 'Annex A.5 — Organisational', 'Annex A.6 — People', 'Annex A.7 — Physical', 'Annex A.8 — Technological']
const STATUSES: ControlStatus[] = ['NOT_STARTED', 'IN_PROGRESS', 'COMPLIANT', 'PARTIAL', 'NON_COMPLIANT']
const SEVERITIES: Severity[] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']

function DeepTestPanel({ controlId, engagementId, response }: { controlId: string; engagementId: string; response?: ControlResponse }) {
  const { data: steps = [] } = useDeepTestSteps(controlId)
  const update = useUpdateControlResponse(engagementId)
  const [stepNotes, setStepNotes] = useState<Record<number, string>>(
    () => (response?.deepTestData as any)?.stepNotes || {}
  )
  const [activeStep, setActiveStep] = useState(0)

  function saveStep(step: number, notes: string) {
    const updated = { ...stepNotes, [step]: notes }
    setStepNotes(updated)
    update.mutate({ controlId, status: response?.status || 'IN_PROGRESS', deepTestData: { stepNotes: updated } })
  }

  if (!steps.length) return null

  return (
    <div className="mt-3 border border-[#E1F5EE] rounded-lg overflow-hidden">
      <div className="bg-[#E1F5EE] px-3 py-1.5 flex items-center gap-2">
        <span className="text-[10px] font-medium text-[#085041] uppercase tracking-wide">Deep Test Walkthrough</span>
        <span className="badge bg-[#085041] text-white">6-step</span>
      </div>
      <div className="flex">
        <div className="w-36 border-r border-[#E1F5EE]">
          {steps.map((s: any) => (
            <button key={s.step} onClick={() => setActiveStep(s.step - 1)}
              className={`w-full text-left px-3 py-2 text-xs border-b border-[#F2F2F2] transition-colors ${activeStep === s.step - 1 ? 'bg-[#E1F5EE] text-[#085041] font-medium' : 'hover:bg-gray-50'}`}>
              <span className="text-[#085041] font-medium mr-1.5">{s.step}.</span>{s.title}
            </button>
          ))}
        </div>
        <div className="flex-1 p-3">
          {steps[activeStep] && (
            <>
              <p className="text-xs font-medium text-[#1A1A1A] mb-1">{steps[activeStep].title}</p>
              <p className="text-xs text-gray-600 mb-2">{steps[activeStep].description}</p>
              <textarea
                value={stepNotes[activeStep + 1] || ''}
                onChange={e => setStepNotes(n => ({ ...n, [activeStep + 1]: e.target.value }))}
                onBlur={e => saveStep(activeStep + 1, e.target.value)}
                rows={3}
                placeholder="Document your testing notes here..."
                className="w-full text-xs border border-[#CCCCCC] rounded px-2 py-1.5 resize-none focus:outline-none focus:border-[#085041]"
              />
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function ControlRow({ control, response, engagementId, onExpand, expanded }: {
  control: Control; response?: ControlResponse; engagementId: string; onExpand: () => void; expanded: boolean
}) {
  const update = useUpdateControlResponse(engagementId)
  const { user } = useAuth()
  const { openCopilot } = useCopilotContext()
  const [notes, setNotes] = useState(response?.auditorRemarks || '')
  const [status, setStatus] = useState<ControlStatus>(response?.status || 'NOT_STARTED')
  const [severity, setSeverity] = useState<Severity | ''>(response?.severity || '')

  function save() {
    update.mutate({ controlId: control.id, status, auditorRemarks: notes, severity: severity || null })
  }

  return (
    <div className={`border-b border-[#CCCCCC] last:border-0 ${response?.auditorRemarksAiAssisted ? 'border-l border-l-[#FAC775] bg-[#FAEEDA22]' : ''}`}>
      <div className="flex items-center gap-3 px-4 py-2.5 hover:bg-[#F5F8FF] cursor-pointer" onClick={onExpand}>
        <span className="text-[10px] font-medium text-[#00338D] w-12 shrink-0">{control.clauseRef}</span>
        <div className="flex-1 min-w-0">
          <p className="text-xs text-[#1A1A1A] truncate">
            {control.controlName}
            {control.newIn2022 && <NewBadge />}
            {control.hasDeepTest && <span className="ml-1 badge bg-[#E1F5EE] text-[#085041]">Deep test</span>}
          </p>
        </div>
        <StatusBadge status={status} />
        <span className="text-gray-400 text-xs ml-1">{expanded ? '▲' : '▼'}</span>
      </div>

      {expanded && (
        <div className="px-4 pb-3 bg-white">
          <p className="text-xs text-gray-600 mb-3 mt-1">{control.description}</p>

          <div className="flex flex-wrap gap-3 mb-3">
            <div>
              <label className="block text-[10px] text-gray-500 mb-1">Status</label>
              <select value={status} onChange={e => setStatus(e.target.value as ControlStatus)}
                className="text-xs border border-[#CCCCCC] rounded px-2 py-1 focus:outline-none focus:border-[#00338D]">
                {STATUSES.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
              </select>
            </div>
            {(status === 'PARTIAL' || status === 'NON_COMPLIANT') && (
              <div>
                <label className="block text-[10px] text-gray-500 mb-1">Severity</label>
                <select value={severity} onChange={e => setSeverity(e.target.value as Severity)}
                  className="text-xs border border-[#CCCCCC] rounded px-2 py-1 focus:outline-none focus:border-[#00338D]">
                  <option value="">— Select —</option>
                  {SEVERITIES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            )}
          </div>

          <label className="block text-[10px] text-gray-500 mb-1">Auditor Notes</label>
          <textarea
            value={notes}
            onChange={e => setNotes(e.target.value)}
            rows={3}
            placeholder="Document your testing approach, observations, and conclusions..."
            className={`w-full text-xs border rounded px-2 py-1.5 resize-none focus:outline-none focus:border-[#00338D] mb-2 ${response?.auditorRemarksAiAssisted ? 'border-[#FAC775] bg-[#FAEEDA22]' : 'border-[#CCCCCC]'}`}
          />

          {response?.auditorRemarksAiAssisted && (
            <div className="mb-2 flex flex-wrap items-center gap-2 text-[10px] text-amber-800">
              <span className="badge bg-[#FAC775] text-[#1A1A1A]">Copilot-assisted</span>
              <span>
                {response.auditorRemarksAiAt ? new Date(response.auditorRemarksAiAt).toLocaleString('en-IN') : 'Timestamp unavailable'}
                {' · '}
                {response.updatedByUser?.name || user?.name || 'Auditor'}
              </span>
            </div>
          )}

          {control.hasDeepTest && <DeepTestPanel controlId={control.id} engagementId={engagementId} response={response} />}

          <div className="flex gap-2 mt-2">
            <button onClick={save} disabled={update.isPending} className="btn-primary text-xs py-1 px-3">
              {update.isPending ? 'Saving...' : 'Save'}
            </button>
            <button
              onClick={() =>
                openCopilot(
                  response?.auditorRemarksAiAssisted
                    ? `Refine observation for ${control.clauseRef}`
                    : `Write full observation for ${control.clauseRef}`,
                )
              }
              className="text-xs bg-[#FAC775] text-[#1A1A1A] px-3 py-1 rounded font-medium hover:bg-amber-300 transition-colors"
            >
              {response?.auditorRemarksAiAssisted ? 'Refine with Copilot' : 'Draft with Copilot'}
            </button>
            {response?.updatedByUser && (
              <span className="text-[10px] text-gray-400 self-center">Last updated by {response.updatedByUser.name}</span>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export function Checklist() {
  const { engagementId } = useParams<{ engagementId: string }>()
  const { data: controls = [] } = useFrameworkControls()
  const { data: responses = [] } = useControlResponses(engagementId!)
  const [section, setSection] = useState('All')
  const [statusFilter, setStatusFilter] = useState<string>('All')
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const { setRuntimeContext } = useCopilotContext()

  const responseMap = useMemo(() => Object.fromEntries(responses.map(r => [r.controlId, r])), [responses])

  useEffect(() => {
    const handler = (event: Event) => {
      const custom = event as CustomEvent<{ action?: string }>
      if (custom.detail?.action === 'filter_non_compliant') setStatusFilter('NON_COMPLIANT')
    }
    window.addEventListener('copilot:navigate', handler as EventListener)
    return () => window.removeEventListener('copilot:navigate', handler as EventListener)
  }, [])

  useEffect(() => {
    if (!expandedId) {
      setRuntimeContext({ controlId: undefined, controlRef: undefined, controlName: undefined, controlStatus: undefined, severity: undefined, auditorRemarksText: undefined, isoRequirementText: undefined, newIn2022: undefined })
      return
    }
    const control = controls.find(c => c.id === expandedId)
    if (!control) return
    const response = responseMap[expandedId]
    setRuntimeContext({
      controlId: control.id,
      controlRef: control.clauseRef,
      controlName: control.controlName,
      controlStatus: (response?.status || 'IN_PROGRESS') as ControlStatus,
      severity: response?.severity || null,
      auditorRemarksText: response?.auditorRemarks || '',
      isoRequirementText: control.description,
      newIn2022: control.newIn2022,
    })
  }, [controls, expandedId, responseMap, setRuntimeContext])

  const filtered = controls.filter(c =>
    (section === 'All' || c.section === section) &&
    (statusFilter === 'All' || (responseMap[c.id]?.status || 'NOT_STARTED') === statusFilter)
  )

  const grouped = SECTIONS.slice(1).reduce<Record<string, Control[]>>((acc, s) => {
    acc[s] = filtered.filter(c => c.section === s)
    return acc
  }, {})

  return (
    <div className="flex-1 p-6 max-w-5xl">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-[17px] font-medium text-[#00338D]">ISO 27001:2022 Checklist</h1>
        <div className="flex gap-2">
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
            className="text-xs border border-[#CCCCCC] rounded px-2 py-1.5 bg-white focus:outline-none focus:border-[#00338D]">
            <option value="All">All statuses</option>
            {STATUSES.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>

      {/* Section tabs */}
      <div className="flex gap-1 mb-4 flex-wrap">
        {SECTIONS.map(s => (
          <button key={s} onClick={() => setSection(s)}
            className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${section === s ? 'bg-[#00338D] text-white border-[#00338D]' : 'border-[#CCCCCC] text-gray-600 hover:border-[#00338D]'}`}>
            {s === 'All' ? `All (${controls.length})` : s.split('—')[0].trim()}
          </button>
        ))}
      </div>

      {/* Controls */}
      {(section === 'All' ? SECTIONS.slice(1) : [section]).map(sec => {
        const sectionControls = section === 'All' ? grouped[sec] : filtered
        if (!sectionControls?.length) return null
        return (
          <div key={sec} className="card mb-3 p-0 overflow-hidden">
            <div className="bg-[#00338D] px-4 py-2 flex items-center justify-between">
              <span className="text-xs font-medium text-white">{sec}</span>
              <span className="text-[10px] text-blue-200">{sectionControls.length} controls</span>
            </div>
            {sectionControls.map(control => (
              <ControlRow
                key={control.id}
                control={control}
                response={responseMap[control.id]}
                engagementId={engagementId!}
                expanded={expandedId === control.id}
                onExpand={() => setExpandedId(expandedId === control.id ? null : control.id)}
              />
            ))}
          </div>
        )
      })}
    </div>
  )
}
