import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useControlResponses } from '../hooks/useControls'
import { StatusBadge, SeverityBadge } from '../components/Badge'
import { useAuth } from '../contexts/AuthContext'
import type { Flag } from '../types'
import { useCopilotUsage } from '../hooks/useCopilot'

const api = (url: string, opts?: RequestInit) =>
  fetch(url, { credentials: 'include', ...opts }).then(r => r.json())

export function Review() {
  const { engagementId } = useParams<{ engagementId: string }>()
  const { user } = useAuth()
  const qc = useQueryClient()
  const { data: responses = [] } = useControlResponses(engagementId!)
  const { data: flags = [] } = useQuery<Flag[]>({ queryKey: ['flags', engagementId], queryFn: () => api(`/api/flags/engagement/${engagementId}`) })
  const { data: copilotUsage } = useCopilotUsage(
    engagementId!,
    !!engagementId && (user?.role === 'MANAGER' || user?.role === 'PARTNER' || user?.role === 'ADMIN'),
  )

  const [flagMsg, setFlagMsg] = useState<Record<string, string>>({})
  const [showFlagFor, setShowFlagFor] = useState<string | null>(null)

  const createFlag = useMutation({
    mutationFn: ({ controlId, message }: { controlId: string; message: string }) =>
      api(`/api/flags/engagement/${engagementId}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ controlId, message }) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['flags', engagementId] }); setShowFlagFor(null) },
  })

  const resolveFlag = useMutation({
    mutationFn: (flagId: string) => api(`/api/flags/${flagId}/resolve`, { method: 'PATCH' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['flags', engagementId] }),
  })

  const approve = useMutation({
    mutationFn: (section: string) =>
      api(`/api/approvals/engagement/${engagementId}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ section }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['approvals', engagementId] }),
  })

  const findings = responses.filter(r => r.status === 'PARTIAL' || r.status === 'NON_COMPLIANT')
  const aiFindingCount = findings.filter(r => r.auditorRemarksAiAssisted).length
  const openFlags = flags.filter(f => !f.resolved)
  const flagsByControl = flags.reduce<Record<string, Flag[]>>((acc, f) => { (acc[f.controlId] = acc[f.controlId] || []).push(f); return acc }, {})
  const canFlag = user?.role === 'MANAGER' || user?.role === 'PARTNER'

  return (
    <div className="flex-1 p-6 max-w-5xl">
      <h1 className="text-[17px] font-medium text-[#00338D] mb-4">Review & Approvals</h1>

      {openFlags.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 mb-4 flex items-center justify-between">
          <p className="text-sm font-medium text-[#D0021B]">{openFlags.length} open flag{openFlags.length > 1 ? 's' : ''} require attention</p>
        </div>
      )}

      {aiFindingCount > 0 && (
        <div className="mb-4 flex items-center justify-between border-b border-[#FAC775] bg-[#FAEEDA22] px-4 py-3 rounded">
          <p className="text-sm text-amber-900">⚑ This observation set includes Copilot-assisted findings. Review carefully before approving.</p>
          <span className="badge bg-[#FAC775] text-[#1A1A1A]">AI-assisted</span>
        </div>
      )}

      <div className="card p-0 overflow-hidden mb-4">
        <div className="bg-[#00338D] px-4 py-2 flex items-center justify-between">
          <span className="text-xs font-medium text-white">Findings ({findings.length})</span>
          {canFlag && (
            <button onClick={() => approve.mutate('All findings')} disabled={approve.isPending}
              className="text-[10px] bg-white text-[#00338D] px-2 py-1 rounded font-medium hover:bg-blue-50">
              Approve All Findings
            </button>
          )}
        </div>
        {!findings.length ? (
          <p className="px-4 py-4 text-sm text-gray-500">No findings yet.</p>
        ) : (
          <table className="w-full">
            <thead><tr className="table-header">
              <th className="px-3 py-2 text-left text-xs">Ref</th>
              <th className="px-3 py-2 text-left text-xs">Control</th>
              <th className="px-3 py-2 text-left text-xs">Status</th>
              <th className="px-3 py-2 text-left text-xs">Severity</th>
              <th className="px-3 py-2 text-left text-xs">Notes</th>
              <th className="px-3 py-2 text-left text-xs">Flags</th>
              {canFlag && <th className="px-3 py-2 text-left text-xs">Action</th>}
            </tr></thead>
            <tbody>
              {findings.map(r => {
                const controlFlags = flagsByControl[r.controlId] || []
                const hasOpenFlag = controlFlags.some(f => !f.resolved)
                return (
                  <tr key={r.id} className={`table-row ${hasOpenFlag ? 'bg-red-50' : ''} ${r.auditorRemarksAiAssisted ? 'bg-[#FAEEDA22]' : ''}`}>
                    <td className="px-3 py-2 text-[10px] font-medium text-[#00338D]">{r.control.clauseRef}</td>
                    <td className="px-3 py-2 text-xs max-w-[160px] truncate">{r.control.controlName}</td>
                    <td className="px-3 py-2"><StatusBadge status={r.status} /></td>
                    <td className="px-3 py-2">{r.severity ? <SeverityBadge severity={r.severity} /> : '—'}</td>
                    <td className="px-3 py-2 text-xs text-gray-600 max-w-[200px] truncate">
                      {r.auditorRemarks || '—'}
                      {r.auditorRemarksAiAssisted && <span className="ml-2 badge bg-[#FAC775] text-[#1A1A1A]">AI-assisted</span>}
                    </td>
                    <td className="px-3 py-2">
                      {controlFlags.filter(f => !f.resolved).map(f => (
                        <div key={f.id} className="flex items-start gap-1 mb-1">
                          <span className="text-[10px] text-[#D0021B] flex-1">{f.message}</span>
                          {canFlag && <button onClick={() => resolveFlag.mutate(f.id)} className="text-[9px] text-gray-400 hover:text-gray-600 shrink-0">Resolve</button>}
                        </div>
                      ))}
                    </td>
                    {canFlag && (
                      <td className="px-3 py-2">
                        {showFlagFor === r.controlId ? (
                          <div className="flex gap-1">
                            <input value={flagMsg[r.controlId] || ''} onChange={e => setFlagMsg(m => ({ ...m, [r.controlId]: e.target.value }))}
                              className="text-xs border border-[#CCCCCC] rounded px-1.5 py-1 w-32" placeholder="Flag note..." />
                            <button onClick={() => createFlag.mutate({ controlId: r.controlId, message: flagMsg[r.controlId] || '' })}
                              className="text-[10px] bg-[#D0021B] text-white px-2 py-1 rounded">Flag</button>
                          </div>
                        ) : (
                          <button onClick={() => setShowFlagFor(r.controlId)} className="text-[10px] text-[#D0021B] hover:underline">+ Flag</button>
                        )}
                      </td>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      {(user?.role === 'MANAGER' || user?.role === 'PARTNER' || user?.role === 'ADMIN') && copilotUsage && (
        <div className="card p-0 overflow-hidden mt-4">
          <div className="bg-[#00338D] px-4 py-2 flex items-center justify-between">
            <span className="text-xs font-medium text-white">AI usage in this engagement</span>
            <span className="text-[10px] text-blue-200">{aiFindingCount} of {findings.length} reviewed controls used Copilot</span>
          </div>
          {!copilotUsage.aiResponses.length ? (
            <p className="px-4 py-3 text-sm text-gray-500">No Copilot usage recorded yet.</p>
          ) : (
            <table className="w-full">
              <thead><tr className="table-header">
                <th className="px-3 py-2 text-left text-xs">Control</th>
                <th className="px-3 py-2 text-left text-xs">Copilot</th>
                <th className="px-3 py-2 text-left text-xs">By</th>
                <th className="px-3 py-2 text-left text-xs">Time</th>
              </tr></thead>
              <tbody>
                {copilotUsage.aiResponses.map(item => (
                  <tr key={item.controlId} className="table-row">
                    <td className="px-3 py-2 text-xs">
                      <span className="text-[10px] font-medium text-[#00338D]">{item.control.clauseRef}</span>
                      <span className="ml-2">{item.control.controlName}</span>
                    </td>
                    <td className="px-3 py-2"><span className="badge bg-[#FAC775] text-[#1A1A1A]">Used</span></td>
                    <td className="px-3 py-2 text-xs">{item.updatedByUser?.name || '—'}</td>
                    <td className="px-3 py-2 text-[10px] text-gray-500">{item.auditorRemarksAiAt ? new Date(item.auditorRemarksAiAt).toLocaleString('en-IN') : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  )
}
