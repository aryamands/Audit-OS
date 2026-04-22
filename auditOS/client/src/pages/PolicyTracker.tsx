import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../contexts/AuthContext'

const api = (url: string, opts?: RequestInit) =>
  fetch(url, { credentials: 'include', ...opts }).then(r => r.json())

const STATUSES = ['NOT_STARTED', 'DRAFT', 'UNDER_REVIEW', 'APPROVED', 'ISSUED'] as const
const STATUS_COLORS: Record<string, string> = {
  NOT_STARTED: 'bg-gray-100 text-gray-600',
  DRAFT: 'bg-blue-100 text-blue-700',
  UNDER_REVIEW: 'bg-amber-100 text-amber-700',
  APPROVED: 'bg-green-100 text-green-700',
  ISSUED: 'bg-[#00338D] text-white',
}

const DEFAULT_POLICIES = [
  'Information Security Policy', 'Acceptable Use Policy', 'Access Control Policy',
  'Password Policy', 'Data Classification Policy', 'Incident Management Policy',
  'Business Continuity Policy', 'Risk Management Policy', 'Supplier Security Policy',
  'Remote Working Policy', 'Bring Your Own Device (BYOD) Policy', 'Change Management Policy',
  'Backup & Recovery Policy', 'Cryptography Policy', 'Physical Security Policy',
  'Human Resources Security Policy', 'Asset Management Policy', 'Vulnerability Management Policy',
]

const EMPTY_FORM = {
  policyName: '', owner: '', status: 'NOT_STARTED' as const,
  version: '0.1', content: '', reviewCycle: 'Annual',
  mappedControls: '', managerRemarks: '',
}

export function PolicyTracker() {
  const { engagementId } = useParams<{ engagementId: string }>()
  const { user } = useAuth()
  const qc = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<any>(null)
  const [form, setForm] = useState({ ...EMPTY_FORM })
  const [draftingId, setDraftingId] = useState<string | null>(null)
  const [expanded, setExpanded] = useState<string | null>(null)

  const { data: policies = [], isLoading } = useQuery({
    queryKey: ['policies', engagementId],
    queryFn: () => api(`/api/policies/engagement/${engagementId}`),
  })

  const saveMutation = useMutation({
    mutationFn: (data: any) => {
      const method = editing ? 'PUT' : 'POST'
      const url = editing
        ? `/api/policies/engagement/${engagementId}/${editing.id}`
        : `/api/policies/engagement/${engagementId}`
      return api(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['policies', engagementId] }); closeForm() },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api(`/api/policies/engagement/${engagementId}/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['policies', engagementId] }),
  })

  async function draftContent(policy: any) {
    setDraftingId(policy.id)
    try {
      const data = await api(`/api/policies/engagement/${engagementId}/${policy.id}/draft`, { method: 'POST' })
      await api(`/api/policies/engagement/${engagementId}/${policy.id}`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: data.content, status: 'DRAFT' }),
      })
      qc.invalidateQueries({ queryKey: ['policies', engagementId] })
    } finally { setDraftingId(null) }
  }

  async function seedDefaults() {
    for (const name of DEFAULT_POLICIES) {
      const exists = (policies as any[]).find((p: any) => p.policyName === name)
      if (!exists) {
        await api(`/api/policies/engagement/${engagementId}`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ policyName: name, owner: 'CISO', status: 'NOT_STARTED', mappedControls: [] }),
        })
      }
    }
    qc.invalidateQueries({ queryKey: ['policies', engagementId] })
  }

  function openNew() { setEditing(null); setForm({ ...EMPTY_FORM }); setShowForm(true) }
  function openEdit(p: any) {
    setEditing(p)
    setForm({
      policyName: p.policyName, owner: p.owner, status: p.status,
      version: p.version, content: p.content || '', reviewCycle: p.reviewCycle,
      mappedControls: p.mappedControls?.join(', ') || '', managerRemarks: p.managerRemarks || '',
    })
    setShowForm(true)
  }
  function closeForm() { setShowForm(false); setEditing(null) }

  function submit() {
    saveMutation.mutate({
      ...form,
      mappedControls: form.mappedControls ? form.mappedControls.split(',').map((s: string) => s.trim()).filter(Boolean) : [],
    })
  }

  const f = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm(p => ({ ...p, [k]: e.target.value }))

  const canEdit = user?.role === 'MANAGER' || user?.role === 'PARTNER' || user?.role === 'AUDITOR'
  const canApprove = user?.role === 'PARTNER'

  const stats = {
    issued: (policies as any[]).filter((p: any) => p.status === 'ISSUED').length,
    approved: (policies as any[]).filter((p: any) => p.status === 'APPROVED').length,
    total: policies.length,
  }

  return (
    <div className="flex-1 p-6 max-w-6xl">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-[17px] font-medium text-[#00338D]">Policy Tracker</h1>
          <p className="text-[11px] text-gray-500 mt-0.5">{stats.issued} issued · {stats.approved} approved · {stats.total} total</p>
        </div>
        <div className="flex gap-2">
          {policies.length === 0 && (
            <button onClick={seedDefaults} className="btn-secondary text-xs">Seed 18 Default Policies</button>
          )}
          {canEdit && <button onClick={openNew} className="btn-primary">+ Add Policy</button>}
        </div>
      </div>

      {isLoading ? (
        <div className="text-sm text-gray-500">Loading...</div>
      ) : policies.length === 0 ? (
        <div className="card text-center py-10">
          <p className="text-sm text-gray-500 mb-3">No policies yet. Click "Seed 18 Default Policies" to auto-populate ISO 27001 required documents.</p>
        </div>
      ) : (
        <div className="card p-0 overflow-hidden">
          {(policies as any[]).map((p: any) => (
            <div key={p.id} className="border-b border-[#CCCCCC] last:border-0">
              <div className="flex items-center justify-between px-4 py-3 hover:bg-gray-50 cursor-pointer" onClick={() => setExpanded(expanded === p.id ? null : p.id)}>
                <div className="flex items-center gap-3">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${STATUS_COLORS[p.status]}`}>
                    {p.status.replace('_', ' ')}
                  </span>
                  <span className="text-sm font-medium">{p.policyName}</span>
                  <span className="text-[10px] text-gray-400">v{p.version}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-[11px] text-gray-500">{p.owner}</span>
                  <span className="text-[11px] text-gray-400">{p.reviewCycle}</span>
                  {canEdit && (
                    <button onClick={e => { e.stopPropagation(); openEdit(p) }} className="text-[11px] text-[#00338D] hover:underline">Edit</button>
                  )}
                  {(user?.role === 'MANAGER' || user?.role === 'PARTNER' || user?.role === 'ADMIN') && (
                    <button onClick={e => { e.stopPropagation(); deleteMutation.mutate(p.id) }} className="text-[11px] text-red-500 hover:underline">Del</button>
                  )}
                </div>
              </div>
              {expanded === p.id && (
                <div className="px-4 pb-3 bg-gray-50 border-t border-[#CCCCCC]">
                  {p.content ? (
                    <div className="mt-2">
                      <p className="text-xs font-medium text-gray-700 mb-1">Policy Content</p>
                      <pre className="text-[11px] text-gray-700 whitespace-pre-wrap font-sans">{p.content}</pre>
                    </div>
                  ) : (
                    <div className="mt-2 flex items-center gap-3">
                      <p className="text-[11px] text-gray-500 italic">No content yet.</p>
                      {(user?.role === 'MANAGER' || user?.role === 'PARTNER') && (
                        <button
                          onClick={() => draftContent(p)}
                          disabled={draftingId === p.id}
                          className="text-[10px] bg-[#FAC775] text-[#1A1A1A] px-2 py-1 rounded font-medium hover:bg-amber-300"
                        >
                          {draftingId === p.id ? 'Drafting...' : 'Draft via Copilot'}
                        </button>
                      )}
                    </div>
                  )}
                  {p.mappedControls?.length > 0 && (
                    <p className="text-[11px] text-gray-500 mt-2">Controls: {p.mappedControls.join(', ')}</p>
                  )}
                  {p.managerRemarks && (
                    <p className="text-[11px] text-gray-600 mt-1 italic">Remarks: {p.managerRemarks}</p>
                  )}
                  {canApprove && p.status === 'UNDER_REVIEW' && (
                    <button
                      onClick={() => saveMutation.mutate({ status: 'APPROVED' })}
                      className="mt-2 text-[11px] bg-green-600 text-white px-3 py-1 rounded hover:bg-green-700"
                    >
                      Partner Approve
                    </button>
                  )}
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
              <span className="text-white font-medium text-sm">{editing ? 'Edit Policy' : 'New Policy Document'}</span>
              <button onClick={closeForm} className="text-white/70 hover:text-white text-lg">×</button>
            </div>
            <div className="p-5 flex flex-col gap-3">
              <div>
                <label className="form-label">Policy Name *</label>
                <input value={form.policyName} onChange={f('policyName')} className="form-input" placeholder="e.g. Access Control Policy" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="form-label">Owner *</label>
                  <input value={form.owner} onChange={f('owner')} className="form-input" placeholder="e.g. CISO" />
                </div>
                <div>
                  <label className="form-label">Status</label>
                  <select value={form.status} onChange={f('status')} className="form-input">
                    {STATUSES.map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="form-label">Version</label>
                  <input value={form.version} onChange={f('version')} className="form-input" placeholder="0.1" />
                </div>
                <div>
                  <label className="form-label">Review Cycle</label>
                  <select value={form.reviewCycle} onChange={f('reviewCycle')} className="form-input">
                    {['Annual', 'Bi-Annual', 'Quarterly'].map(r => <option key={r}>{r}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="form-label">Mapped Controls (comma-separated)</label>
                <input value={form.mappedControls} onChange={f('mappedControls')} className="form-input" placeholder="A.5.15, A.5.16" />
              </div>
              <div>
                <label className="form-label">Content (optional)</label>
                <textarea value={form.content} onChange={f('content')} className="form-input" rows={4} placeholder="Policy content or leave blank to draft via Copilot" />
              </div>
              {(user?.role === 'MANAGER' || user?.role === 'PARTNER') && (
                <div>
                  <label className="form-label">Manager Remarks</label>
                  <textarea value={form.managerRemarks} onChange={f('managerRemarks')} className="form-input" rows={2} />
                </div>
              )}
            </div>
            <div className="px-5 pb-5 flex justify-end gap-2">
              <button onClick={closeForm} className="btn-secondary">Cancel</button>
              <button onClick={submit} disabled={saveMutation.isPending} className="btn-primary">
                {saveMutation.isPending ? 'Saving...' : editing ? 'Update' : 'Add Policy'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
