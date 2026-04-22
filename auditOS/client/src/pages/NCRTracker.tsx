import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'

const api = (url: string, opts?: RequestInit) =>
  fetch(url, { credentials: 'include', ...opts }).then(r => r.json())

const SEVERITIES = ['MAJOR', 'MINOR', 'OBSERVATION'] as const
const STATUSES = ['OPEN', 'IN_PROGRESS', 'CLOSED', 'VERIFIED'] as const

const SEV_COLORS: Record<string, string> = {
  MAJOR: 'bg-red-100 text-red-700 font-bold',
  MINOR: 'bg-amber-100 text-amber-700',
  OBSERVATION: 'bg-blue-100 text-blue-700',
}
const STATUS_COLORS: Record<string, string> = {
  OPEN: 'bg-red-100 text-red-700',
  IN_PROGRESS: 'bg-amber-100 text-amber-700',
  CLOSED: 'bg-green-100 text-green-700',
  VERIFIED: 'bg-[#00338D] text-white',
}

const EMPTY_FORM = {
  controlId: '', finding: '', severity: 'MINOR' as const,
  evidence: '', rootCause: '', correctiveAction: '',
  preventiveAction: '', responsiblePerson: '', targetDate: '',
  status: 'OPEN' as const,
}

export function NCRTracker() {
  const { engagementId } = useParams<{ engagementId: string }>()
  const qc = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<any>(null)
  const [form, setForm] = useState({ ...EMPTY_FORM })
  const [expanded, setExpanded] = useState<string | null>(null)

  const { data: ncrs = [], isLoading } = useQuery({
    queryKey: ['ncrs', engagementId],
    queryFn: () => api(`/api/ncr/engagement/${engagementId}`),
  })

  const { data: controls = [] } = useQuery({
    queryKey: ['controls-framework', 'ISO27001'],
    queryFn: () => api('/api/controls/framework/ISO27001'),
  })

  const saveMutation = useMutation({
    mutationFn: (data: any) => {
      const method = editing ? 'PUT' : 'POST'
      const url = editing
        ? `/api/ncr/engagement/${engagementId}/${editing.id}`
        : `/api/ncr/engagement/${engagementId}`
      return api(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['ncrs', engagementId] }); closeForm() },
  })

  function openNew() { setEditing(null); setForm({ ...EMPTY_FORM }); setShowForm(true) }
  function openEdit(n: any) {
    setEditing(n)
    setForm({
      controlId: n.controlId, finding: n.finding, severity: n.severity,
      evidence: n.evidence, rootCause: n.rootCause || '', correctiveAction: n.correctiveAction || '',
      preventiveAction: n.preventiveAction || '', responsiblePerson: n.responsiblePerson || '',
      targetDate: n.targetDate ? n.targetDate.slice(0, 10) : '', status: n.status,
    })
    setShowForm(true)
  }
  function closeForm() { setShowForm(false); setEditing(null) }

  function submit() {
    saveMutation.mutate({
      ...form,
      targetDate: form.targetDate ? new Date(form.targetDate).toISOString() : null,
    })
  }

  const f = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm(p => ({ ...p, [k]: e.target.value }))

  const stats = {
    major: (ncrs as any[]).filter((n: any) => n.severity === 'MAJOR').length,
    minor: (ncrs as any[]).filter((n: any) => n.severity === 'MINOR').length,
    open: (ncrs as any[]).filter((n: any) => n.status === 'OPEN' || n.status === 'IN_PROGRESS').length,
  }

  return (
    <div className="flex-1 p-6 max-w-5xl">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-[17px] font-medium text-[#00338D]">NCR / CAPA Tracker</h1>
          <p className="text-[11px] text-gray-500 mt-0.5">
            {stats.major} major · {stats.minor} minor · {stats.open} open
          </p>
        </div>
        <button onClick={openNew} className="btn-primary">+ Raise NCR</button>
      </div>

      {isLoading ? (
        <div className="text-sm text-gray-500">Loading...</div>
      ) : ncrs.length === 0 ? (
        <div className="card text-center py-10 text-sm text-gray-500">No NCRs raised yet.</div>
      ) : (
        <div className="card p-0 overflow-hidden">
          {(ncrs as any[]).map((n: any) => (
            <div key={n.id} className="border-b border-[#CCCCCC] last:border-0">
              <div
                className="flex items-start justify-between px-4 py-3 hover:bg-gray-50 cursor-pointer"
                onClick={() => setExpanded(expanded === n.id ? null : n.id)}
              >
                <div className="flex items-start gap-3">
                  <span className={`px-2 py-0.5 rounded text-[10px] ${SEV_COLORS[n.severity]}`}>{n.severity}</span>
                  <div>
                    <span className="text-[11px] font-mono text-[#00338D] mr-2">{n.ncrNumber}</span>
                    <span className="text-sm font-medium">{n.finding.slice(0, 80)}{n.finding.length > 80 ? '…' : ''}</span>
                    <p className="text-[11px] text-gray-500 mt-0.5">Raised by: {n.raisedByUser?.name}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0 ml-4">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] ${STATUS_COLORS[n.status]}`}>{n.status.replace('_', ' ')}</span>
                  <button onClick={e => { e.stopPropagation(); openEdit(n) }} className="text-[11px] text-[#00338D] hover:underline">Edit</button>
                </div>
              </div>

              {expanded === n.id && (
                <div className="px-4 pb-4 bg-gray-50 border-t border-[#CCCCCC]">
                  <div className="grid grid-cols-2 gap-3 mt-3">
                    <div>
                      <p className="text-[10px] text-gray-400 uppercase mb-1">Finding</p>
                      <p className="text-xs text-gray-800">{n.finding}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-gray-400 uppercase mb-1">Evidence</p>
                      <p className="text-xs text-gray-800">{n.evidence}</p>
                    </div>
                    {n.rootCause && (
                      <div>
                        <p className="text-[10px] text-gray-400 uppercase mb-1">Root Cause</p>
                        <p className="text-xs text-gray-800">{n.rootCause}</p>
                      </div>
                    )}
                    {n.correctiveAction && (
                      <div>
                        <p className="text-[10px] text-gray-400 uppercase mb-1">Corrective Action</p>
                        <p className="text-xs text-gray-800">{n.correctiveAction}</p>
                      </div>
                    )}
                    {n.preventiveAction && (
                      <div>
                        <p className="text-[10px] text-gray-400 uppercase mb-1">Preventive Action</p>
                        <p className="text-xs text-gray-800">{n.preventiveAction}</p>
                      </div>
                    )}
                    {n.responsiblePerson && (
                      <div>
                        <p className="text-[10px] text-gray-400 uppercase mb-1">Responsible</p>
                        <p className="text-xs text-gray-800">{n.responsiblePerson}</p>
                      </div>
                    )}
                    {n.targetDate && (
                      <div>
                        <p className="text-[10px] text-gray-400 uppercase mb-1">Target Date</p>
                        <p className="text-xs text-gray-800">{new Date(n.targetDate).toLocaleDateString()}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="bg-[#00338D] px-5 py-3 rounded-t-xl flex items-center justify-between">
              <span className="text-white font-medium text-sm">{editing ? 'Edit NCR' : 'Raise Non-Conformity'}</span>
              <button onClick={closeForm} className="text-white/70 hover:text-white text-lg">×</button>
            </div>
            <div className="p-5 flex flex-col gap-3">
              <div>
                <label className="form-label">Control *</label>
                <select value={form.controlId} onChange={f('controlId')} className="form-input">
                  <option value="">Select control...</option>
                  {(controls as any[]).map((c: any) => (
                    <option key={c.id} value={c.id}>{c.clauseRef} — {c.controlName}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="form-label">Severity *</label>
                  <select value={form.severity} onChange={f('severity')} className="form-input">
                    {SEVERITIES.map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="form-label">Status</label>
                  <select value={form.status} onChange={f('status')} className="form-input">
                    {STATUSES.map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="form-label">Finding *</label>
                <textarea value={form.finding} onChange={f('finding')} className="form-input" rows={3} placeholder="Describe the non-conformity" />
              </div>
              <div>
                <label className="form-label">Objective Evidence *</label>
                <textarea value={form.evidence} onChange={f('evidence')} className="form-input" rows={2} placeholder="Evidence observed during audit" />
              </div>
              <div>
                <label className="form-label">Root Cause Analysis</label>
                <textarea value={form.rootCause} onChange={f('rootCause')} className="form-input" rows={2} placeholder="Why did this non-conformity occur?" />
              </div>
              <div>
                <label className="form-label">Corrective Action (CAPA)</label>
                <textarea value={form.correctiveAction} onChange={f('correctiveAction')} className="form-input" rows={2} placeholder="Action to fix the issue" />
              </div>
              <div>
                <label className="form-label">Preventive Action</label>
                <textarea value={form.preventiveAction} onChange={f('preventiveAction')} className="form-input" rows={2} placeholder="Action to prevent recurrence" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="form-label">Responsible Person</label>
                  <input value={form.responsiblePerson} onChange={f('responsiblePerson')} className="form-input" placeholder="Name" />
                </div>
                <div>
                  <label className="form-label">Target Date</label>
                  <input type="date" value={form.targetDate} onChange={f('targetDate')} className="form-input" />
                </div>
              </div>
            </div>
            <div className="px-5 pb-5 flex justify-end gap-2">
              <button onClick={closeForm} className="btn-secondary">Cancel</button>
              <button onClick={submit} disabled={saveMutation.isPending} className="btn-primary">
                {saveMutation.isPending ? 'Saving...' : editing ? 'Update NCR' : 'Raise NCR'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
