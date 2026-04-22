import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useControlResponses } from '../hooks/useControls'
import { useEngagementStats } from '../hooks/useEngagement'
import { StatusBadge } from '../components/Badge'
import { ProgressBar } from '../components/ProgressBar'
import { useAuth } from '../contexts/AuthContext'

export function Report() {
  const { engagementId } = useParams<{ engagementId: string }>()
  const { user } = useAuth()
  const { data: responses = [] } = useControlResponses(engagementId!)
  const { data: stats } = useEngagementStats(engagementId!)
  const [draftLoading, setDraftLoading] = useState<string | null>(null)
  const [drafts, setDrafts] = useState<Record<string, { finding: string; recommendation: string }>>({})

  const findings = responses.filter(r => r.status === 'NON_COMPLIANT' || r.status === 'PARTIAL')
  const canGenerate = user?.role === 'MANAGER' || user?.role === 'PARTNER'

  async function download(endpoint: string, filename: string) {
    const r = await fetch(`/api/report/engagement/${engagementId}/${endpoint}`, { credentials: 'include' })
    const blob = await r.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a'); a.href = url; a.download = filename; a.click()
    URL.revokeObjectURL(url)
  }

  async function draftFinding(controlId: string) {
    setDraftLoading(controlId)
    try {
      const r = await fetch(`/api/report/engagement/${engagementId}/draft-finding`, {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ controlId }),
      })
      const data = await r.json()
      setDrafts(d => ({ ...d, [controlId]: data }))
    } finally { setDraftLoading(null) }
  }

  return (
    <div className="flex-1 p-6 max-w-5xl">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-[17px] font-medium text-[#00338D]">Report Generator</h1>
        {canGenerate && (
          <div className="flex gap-2">
            <button onClick={() => download('docx', 'AuditOS-Report.docx')} className="btn-primary">Download DOCX</button>
            <button onClick={() => download('xlsx', 'AuditOS-Checklist.xlsx')} className="btn-secondary">Download XLSX</button>
            <button onClick={() => download('weekly-deck', 'WeeklyDeck.docx')} className="btn-secondary">Weekly Deck</button>
          </div>
        )}
      </div>

      {/* Compliance summary preview */}
      {stats && (
        <div className="card mb-4">
          <p className="text-[13px] font-medium mb-2">Compliance Summary</p>
          <ProgressBar compliant={stats.compliant} partial={stats.partial} nonCompliant={stats.nonCompliant} total={stats.total} />
          <div className="grid grid-cols-4 gap-3 mt-3">
            {[
              { label: 'Compliant', value: stats.compliant, color: 'text-compliant' },
              { label: 'Partial', value: stats.partial, color: 'text-partial' },
              { label: 'Non-Compliant', value: stats.nonCompliant, color: 'text-nonCompliant' },
              { label: 'Not Assessed', value: stats.notStarted + stats.inProgress, color: 'text-gray-400' },
            ].map(k => (
              <div key={k.label} className="text-center">
                <p className={`text-xl font-medium ${k.color}`}>{k.value}</p>
                <p className="text-[10px] text-gray-500">{k.label}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Findings with Copilot draft */}
      <div className="card p-0 overflow-hidden">
        <div className="bg-[#00338D] px-4 py-2"><span className="text-xs font-medium text-white">Findings — {findings.length} controls</span></div>
        {!findings.length ? (
          <p className="px-4 py-4 text-sm text-gray-500">No findings to report.</p>
        ) : findings.map(r => (
          <div key={r.id} className="border-b border-[#CCCCCC] last:border-0 px-4 py-3">
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-medium text-[#00338D]">{r.control.clauseRef}</span>
                <span className="text-xs text-[#1A1A1A]">{r.control.controlName}</span>
                <StatusBadge status={r.status} />
              </div>
              {canGenerate && (
                <button onClick={() => draftFinding(r.controlId)} disabled={draftLoading === r.controlId}
                  className="text-[10px] bg-[#FAC775] text-[#1A1A1A] px-2 py-1 rounded font-medium hover:bg-amber-300 transition-colors">
                  {draftLoading === r.controlId ? 'Drafting...' : 'Draft via Copilot'}
                </button>
              )}
            </div>

            {r.auditorRemarks && <p className="text-xs text-gray-600 mb-2">{r.auditorRemarks}</p>}

            {drafts[r.controlId] && (
              <div className="bg-[#FAEEDA] border border-[#FAC775] rounded p-3 mt-2">
                <div className="flex items-center gap-1 mb-2">
                  <span className="badge bg-[#FAC775] text-[#1A1A1A]">Copilot Draft</span>
                  <span className="text-[10px] text-amber-700">Review and edit before including in final report</span>
                </div>
                <p className="text-xs text-gray-800 mb-1"><strong>Finding:</strong> {drafts[r.controlId].finding}</p>
                <p className="text-xs text-gray-800"><strong>Recommendation:</strong> {drafts[r.controlId].recommendation}</p>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
