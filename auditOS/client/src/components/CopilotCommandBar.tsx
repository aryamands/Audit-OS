import { useEffect, useMemo, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useControlResponses, useFrameworkControls, useUpdateControlResponse } from '../hooks/useControls'
import { useAcceptCopilot, useCopilotCommand } from '../hooks/useCopilot'
import type { CopilotCommandPayload, ControlStatus, GlobalRole } from '../types'
import type { CopilotRuntimeContext } from '../contexts/CopilotContext'

type OverlayState = 'command' | 'preview' | 'generating' | 'draft'

type CopilotRoute =
  | {
      kind: 'copilot'
      intent: CopilotCommandPayload['intent']
      outputFormat: CopilotCommandPayload['outputFormat']
      targetField: string
      requiresControl?: boolean
      bulkClause?: string
    }
  | {
      kind: 'local'
      action: 'FILTER_NON_COMPLIANT' | 'NOOP'
      message: string
    }

function mapStatusToCopilot(status?: ControlStatus): string | undefined {
  if (!status) return undefined
  if (status === 'NOT_STARTED') return 'NOT_STARTED'
  if (status === 'IN_PROGRESS') return 'IN_PROGRESS'
  if (status === 'COMPLIANT') return 'COMPLIANT'
  if (status === 'PARTIAL') return 'PARTIAL'
  if (status === 'NON_COMPLIANT') return 'NON_COMPLIANT'
  if (status === 'NOT_APPLICABLE') return 'NA'
  return undefined
}

function routeCommand(command: string): CopilotRoute {
  const raw = command.toLowerCase().trim()

  if (raw.includes('show all non-compliant controls')) {
    return {
      kind: 'local',
      action: 'FILTER_NON_COMPLIANT',
      message: 'Applied filter: showing non-compliant controls only.',
    }
  }

  if (raw.includes('management remark') || raw.includes('manager remark')) {
    return { kind: 'copilot', intent: 'WRITE_MANAGER_REMARK', outputFormat: 'KPMG_MANAGER_REMARK', targetField: 'managerRemarks', requiresControl: true }
  }
  if (raw.includes('executive summary')) {
    return { kind: 'copilot', intent: 'DRAFT_EXEC_SUMMARY', outputFormat: 'KPMG_EXEC_SUMMARY', targetField: 'executiveSummary' }
  }
  if (raw.includes('recommendation')) {
    return { kind: 'copilot', intent: 'DRAFT_RECOMMENDATION', outputFormat: 'KPMG_FINDING', targetField: 'auditorRemarks', requiresControl: true }
  }
  if (raw.includes('finding') && raw.includes('all non-compliant')) {
    const match = raw.match(/in\s+(a\.\d+)/i)
    return {
      kind: 'copilot',
      intent: 'WRITE_FINDING',
      outputFormat: 'KPMG_FINDING',
      targetField: 'auditorRemarks',
      bulkClause: match?.[1]?.toUpperCase(),
    }
  }
  if (raw.includes('finding')) {
    return { kind: 'copilot', intent: 'WRITE_FINDING', outputFormat: 'KPMG_FINDING', targetField: 'auditorRemarks', requiresControl: true }
  }
  if (raw.includes('soa')) {
    return { kind: 'copilot', intent: 'GENERATE_SOA', outputFormat: 'KPMG_POLICY_DRAFT', targetField: 'soaText' }
  }
  if (raw.includes('risk register') || raw.includes('risk entry')) {
    return { kind: 'copilot', intent: 'CREATE_RISK_ENTRY', outputFormat: 'KPMG_FINDING', targetField: 'riskDraft' }
  }
  if (raw.includes('mrm')) {
    return { kind: 'copilot', intent: 'DRAFT_MRM', outputFormat: 'MRM_SLIDE_TEXT', targetField: 'mrmDraft' }
  }
  if (raw.includes('training agenda')) {
    return { kind: 'copilot', intent: 'TRAINING_AGENDA', outputFormat: 'KPMG_POLICY_DRAFT', targetField: 'trainingAgenda' }
  }

  return { kind: 'copilot', intent: 'WRITE_OBSERVATION', outputFormat: 'KPMG_OBSERVATION', targetField: 'auditorRemarks', requiresControl: true }
}

function suggestionsFor(context: CopilotRuntimeContext) {
  const ref = context.controlRef || 'current control'
  const statusLabel = (context.controlStatus || 'IN_PROGRESS').replace('_', ' ')

  return {
    control: {
      heading: `Suggested for ${ref} - ${statusLabel}`,
      items: [
        { label: `Write full observation for ${ref}`, helper: 'Auditor remarks' },
        { label: 'Draft finding and recommendation', helper: 'Auditor remarks' },
        { label: 'Write management remark', helper: 'Manager remarks' },
      ],
    },
    docs: {
      heading: 'Document generation',
      items: [
        { label: 'Draft executive summary', helper: 'Report summary' },
        { label: 'Generate the SoA', helper: 'SoA draft' },
        { label: 'Draft the MRM deck', helper: 'Slide text' },
      ],
    },
    query: {
      heading: 'Navigate and query',
      items: [
        { label: 'Show all non-compliant controls', helper: 'Checklist filter' },
        { label: 'What evidence is missing?', helper: 'Query' },
        { label: 'Which phase gate items are blocking us?', helper: 'Query' },
      ],
    },
  }
}

function SuggestionSection({
  heading,
  iconClass,
  items,
  onSelect,
}: {
  heading: string
  iconClass: string
  items: Array<{ label: string; helper: string }>
  onSelect: (text: string) => void
}) {
  return (
    <div>
      <p className="mb-2 text-[11px] font-medium text-gray-500">{heading}</p>
      <div className="space-y-1">
        {items.map(item => (
          <button
            key={item.label}
            onClick={() => onSelect(item.label)}
            className="flex w-full items-center rounded-md px-2 py-1.5 text-left text-xs transition-colors hover:bg-[#EAF2FF] hover:text-[#00338D]"
          >
            <span className={`mr-2 inline-flex h-[22px] w-[22px] items-center justify-center rounded ${iconClass}`} />
            <span className="flex-1">{item.label}</span>
            <span className="text-[10px] text-gray-400">{item.helper}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

export function CopilotCommandBar({
  isOpen,
  context,
  role,
  prefillCommand,
  onClose,
}: {
  isOpen: boolean
  context: CopilotRuntimeContext
  role: GlobalRole
  prefillCommand: string
  onClose: () => void
}) {
  const modalRef = useRef<HTMLDivElement>(null)
  const queryClient = useQueryClient()
  const [overlayState, setOverlayState] = useState<OverlayState>('command')
  const [command, setCommand] = useState('')
  const [draft, setDraft] = useState('')
  const [generatedDraft, setGeneratedDraft] = useState('')
  const [logId, setLogId] = useState<string | null>(null)
  const [localMessage, setLocalMessage] = useState<string | null>(null)
  const [route, setRoute] = useState<CopilotRoute | null>(null)
  const [needsBulkConfirm, setNeedsBulkConfirm] = useState(false)

  const { data: responses = [] } = useControlResponses(context.engagementId || '')
  const { data: controls = [] } = useFrameworkControls('ISO27001:2022')
  const updateControl = useUpdateControlResponse(context.engagementId || '')
  const commandMutation = useCopilotCommand()
  const acceptMutation = useAcceptCopilot(context.engagementId || '')

  const suggestionGroups = useMemo(() => suggestionsFor(context), [context])

  useEffect(() => {
    if (!isOpen) {
      setOverlayState('command')
      setDraft('')
      setGeneratedDraft('')
      setLogId(null)
      setLocalMessage(null)
      setRoute(null)
      setNeedsBulkConfirm(false)
      return
    }
    setCommand(prefillCommand || '')
  }, [isOpen, prefillCommand])

  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const applyRoute = () => {
    const selectedRoute = routeCommand(command)
    setRoute(selectedRoute)

    if (selectedRoute.kind === 'local') {
      if (selectedRoute.action === 'FILTER_NON_COMPLIANT') {
        window.dispatchEvent(new CustomEvent('copilot:navigate', { detail: { action: 'filter_non_compliant' } }))
      }
      setLocalMessage(selectedRoute.message)
      setOverlayState('draft')
      return
    }

    if (selectedRoute.requiresControl && !context.controlId) {
      setLocalMessage('Open a control card first so Copilot can inject control-level context.')
      setOverlayState('draft')
      return
    }

    if (selectedRoute.intent === 'WRITE_MANAGER_REMARK' && role === 'AUDITOR') {
      setLocalMessage('Only Manager, Partner, or Admin can draft management remarks.')
      setOverlayState('draft')
      return
    }

    const isBulk = Boolean(selectedRoute.bulkClause)
    if (isBulk) {
      setNeedsBulkConfirm(true)
    }

    setOverlayState('preview')
  }

  const buildPayload = (): CopilotCommandPayload | null => {
    if (!context.engagementId || !route || route.kind !== 'copilot') return null

    const base: CopilotCommandPayload = {
      engagementId: context.engagementId,
      intent: route.intent,
      outputFormat: route.outputFormat,
      targetField: route.targetField,
      controlRef: context.controlRef,
      controlName: context.controlName,
      controlStatus: mapStatusToCopilot(context.controlStatus),
      severity: context.severity || undefined,
      isoRequirementText: context.isoRequirementText,
      newIn2022: context.newIn2022,
      auditorRemarksText: context.auditorRemarksText,
    }

    if (route.bulkClause) {
      const matching = responses
        .filter(r => r.status === 'NON_COMPLIANT')
        .filter(r => r.control.clauseRef.startsWith(route.bulkClause || ''))
        .map(r => ({ ref: r.control.clauseRef, name: r.control.controlName, status: r.status }))
      base.controlStatusSummary = matching
    }

    if (route.intent === 'DRAFT_EXEC_SUMMARY') {
      const nonCompliant = responses.filter(r => r.status === 'NON_COMPLIANT').length
      const partial = responses.filter(r => r.status === 'PARTIAL').length
      base.criticalCount = responses.filter(r => r.severity === 'CRITICAL').length
      base.highCount = responses.filter(r => r.severity === 'HIGH').length
      base.maturityScore = Math.max(0, 100 - nonCompliant * 4 - partial * 2)
      base.controlStatusSummary = responses.map(r => ({
        ref: r.control.clauseRef,
        name: r.control.controlName,
        status: r.status,
      }))
    }

    if (!base.controlName && context.controlId) {
      const control = controls.find(c => c.id === context.controlId)
      base.controlName = control?.controlName
      base.controlRef = control?.clauseRef
      base.isoRequirementText = control?.description
      base.newIn2022 = control?.newIn2022
    }

    return base
  }

  const payload = buildPayload()
  const bulkCount = payload?.controlStatusSummary?.length || 0

  const runCopilot = async () => {
    if (!payload) return
    setOverlayState('generating')
    try {
      const result = await commandMutation.mutateAsync(payload)
      setDraft(result.draft)
      setGeneratedDraft(result.draft)
      setLogId(result.logId)
      setLocalMessage(null)
      setOverlayState('draft')
      setNeedsBulkConfirm(false)
    } catch (error) {
      setLocalMessage(error instanceof Error ? error.message : 'Copilot unavailable')
      setOverlayState('draft')
    }
  }

  const acceptDraft = async () => {
    if (!route || route.kind !== 'copilot' || !context.engagementId || !logId) return

    const editedAfter = draft !== generatedDraft

    if (context.controlId && (route.targetField === 'auditorRemarks' || route.targetField === 'managerRemarks')) {
      await updateControl.mutateAsync({
        controlId: context.controlId,
        status: context.controlStatus || 'IN_PROGRESS',
        severity: context.severity || null,
        [route.targetField]: draft,
      })
    }

    await acceptMutation.mutateAsync({
      logId,
      engagementId: context.engagementId,
      controlId: context.controlId,
      targetField: route.targetField,
      editedAfter,
    })

    queryClient.invalidateQueries({ queryKey: ['copilot-usage', context.engagementId] })
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/35 px-4 py-8"
      onMouseDown={event => {
        if (modalRef.current && !modalRef.current.contains(event.target as Node)) onClose()
      }}
    >
      <div ref={modalRef} className="mx-auto max-w-[480px] rounded-xl border border-[#D7DCE5] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E5EAF2] bg-[#F6F8FC] px-3 py-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-gray-500">Context loaded:</span>
            {context.controlRef && <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] text-blue-700">{context.controlRef}</span>}
            {context.engagementName && <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] text-blue-700">{context.engagementName}</span>}
            {context.controlStatus && (
              <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] text-blue-700">{context.controlStatus.replace('_', ' ')}</span>
            )}
            {!context.controlRef && context.phaseName && <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] text-blue-700">{context.phaseName}</span>}
          </div>
          <span className="text-[10px] text-green-700">✓ No client data in payload</span>
        </div>

        {overlayState === 'command' && (
          <div className="p-3">
            <div className="mb-3 flex items-center gap-2 rounded-md border border-[#E5EAF2] px-2 py-2">
              <span className="relative inline-block h-[14px] w-[14px] rounded-[2px] bg-[#FAC775]">
                <span className="absolute left-[3px] top-[3px] inline-block h-[8px] w-[8px] rounded-[1px] bg-[#633806]" />
              </span>
              <input
                value={command}
                onChange={event => setCommand(event.target.value)}
                onKeyDown={event => {
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    applyRoute()
                  }
                }}
                autoFocus
                placeholder="What do you want Copilot to do?"
                className="flex-1 border-0 text-[13px] outline-none"
              />
              <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] text-gray-500">Esc to close</span>
            </div>

            <div className="space-y-3">
              <SuggestionSection
                heading={suggestionGroups.control.heading}
                iconClass="bg-[#FAC775]"
                items={suggestionGroups.control.items}
                onSelect={setCommand}
              />
              <SuggestionSection
                heading={suggestionGroups.docs.heading}
                iconClass="bg-blue-200"
                items={suggestionGroups.docs.items}
                onSelect={setCommand}
              />
              <SuggestionSection
                heading={suggestionGroups.query.heading}
                iconClass="bg-green-200"
                items={suggestionGroups.query.items}
                onSelect={setCommand}
              />
            </div>

            <div className="mt-3 flex justify-end">
              <button onClick={applyRoute} className="rounded bg-[#00338D] px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-900">Run</button>
            </div>
          </div>
        )}

        {overlayState === 'preview' && payload && (
          <div className="p-3">
            <p className="mb-2 text-xs font-medium text-gray-700">Copilot will receive - no client files, no evidence content</p>
            {needsBulkConfirm && (
              <div className="mb-2 rounded border border-[#FAC775] bg-[#FAEEDA22] px-2 py-2 text-xs text-amber-800">
                This will draft findings for {bulkCount} controls. Each draft will require individual review. Continue?
              </div>
            )}
            <pre className="max-h-44 overflow-auto rounded border border-[#E5EAF2] bg-[#F9FBFF] p-2 text-[11px] text-gray-700">{JSON.stringify(payload, null, 2)}</pre>
            <div className="mt-3 flex items-center justify-between text-[11px] text-gray-500">
              <span>Sending: control metadata + auditor notes only.</span>
              <div className="flex gap-2">
                <button onClick={() => setOverlayState('command')} className="rounded border border-[#D7DCE5] px-2 py-1 text-xs">Back</button>
                <button onClick={runCopilot} className="rounded bg-[#00338D] px-3 py-1 text-xs text-white">Run</button>
              </div>
            </div>
          </div>
        )}

        {overlayState === 'generating' && (
          <div className="p-4">
            <p className="text-sm text-[#1A1A1A]">Copilot is drafting your observation... ~3 seconds</p>
            <p className="mt-1 text-xs text-gray-500">Sending: control metadata + auditor notes only. No files. No client documents.</p>
          </div>
        )}

        {overlayState === 'draft' && (
          <div className="p-3">
            {localMessage ? (
              <div className="rounded border border-[#E5EAF2] bg-[#F9FBFF] p-3 text-xs text-gray-700">{localMessage}</div>
            ) : (
              <>
                <textarea
                  value={draft}
                  onChange={event => setDraft(event.target.value)}
                  rows={10}
                  className="w-full rounded border border-[#D7DCE5] px-2 py-2 text-xs focus:border-[#00338D] focus:outline-none"
                />
                <p className="mt-1 text-[10px] text-amber-700">Accepting logs this as AI-assisted in the audit trail. Manager will see the AI badge.</p>
              </>
            )}
            <div className="mt-3 flex items-center justify-end gap-2">
              {!localMessage && <button onClick={runCopilot} className="rounded border border-[#D7DCE5] px-2 py-1 text-xs">Regenerate</button>}
              <button onClick={() => setOverlayState('command')} className="rounded border border-[#D7DCE5] px-2 py-1 text-xs">Edit command</button>
              {!localMessage && (
                <button
                  onClick={acceptDraft}
                  disabled={acceptMutation.isPending || updateControl.isPending}
                  className="rounded bg-[#00338D] px-3 py-1 text-xs text-white"
                >
                  Accept - insert into field
                </button>
              )}
              {localMessage && <button onClick={onClose} className="rounded bg-[#00338D] px-3 py-1 text-xs text-white">Close</button>}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
