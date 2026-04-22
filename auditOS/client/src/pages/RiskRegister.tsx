import { useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'

const api = (url: string, opts?: RequestInit) =>
  fetch(url, { credentials: 'include', ...opts }).then(r => r.json())

const TREATMENTS = ['MITIGATE', 'ACCEPT', 'TRANSFER', 'AVOID'] as const
const RISK_TYPES = ['ASSET_BASED', 'PROCESS_BASED'] as const
const STATUSES = ['OPEN', 'IN_TREATMENT', 'CLOSED', 'ACCEPTED'] as const
const THREAT_CATEGORIES = ['Malware', 'Phishing', 'Insider Threat', 'Data Breach', 'Physical Access', 'Natural Disaster', 'Third Party', 'Misconfiguration', 'Other']

function riskColor(score: number) {
  if (score >= 20) return 'bg-red-100 text-red-700 font-bold'
  if (score >= 12) return 'bg-orange-100 text-orange-700 font-bold'
  if (score >= 6) return 'bg-yellow-100 text-yellow-700'
  return 'bg-green-100 text-green-700'
}

function riskLabel(score: number) {
  if (score >= 20) return 'Critical'
  if (score >= 12) return 'High'
  if (score >= 6) return 'Medium'
  return 'Low'
}

const EMPTY_FORM = {
  riskType: 'ASSET_BASED' as const,
  assetOrProcess: '', assetType: '', assetOwner: '',
  assetValue: 3, threat: '', threatCategory: 'Malware',
  vulnerability: '', existingControls: '',
  likelihoodInherent: 3, impactInherent: 3,
  treatment: 'MITIGATE' as const, treatmentAction: '', responsiblePerson: '',
  targetDate: '', likelihoodResidual: '', impactResidual: '',
  linkedControls: '', status: 'OPEN' as const,
}

type ImportStep = 'idle' | 'mapping' | 'importing' | 'done'

interface FieldMapping { excelHeader: string; auditosField: string | null }

function ImportModal({ engagementId, onClose, onDone }: { engagementId: string; onClose: () => void; onDone: () => void }) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [step, setStep] = useState<ImportStep>('idle')
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<any>(null)
  const [mapping, setMapping] = useState<FieldMapping[]>([])
  const [saveTemplate, setSaveTemplate] = useState(true)
  const [result, setResult] = useState<{ imported: number; skipped: number } | null>(null)
  const [error, setError] = useState('')

  async function handleFile(f: File) {
    setFile(f)
    setError('')
    const fd = new FormData()
    fd.append('file', f)
    const res = await fetch(`/api/risk/engagement/${engagementId}/import-preview`, {
      method: 'POST', credentials: 'include', body: fd,
    })
    const data = await res.json()
    if (!res.ok) { setError(data.error || 'Parse failed'); return }
    setPreview(data)
    setMapping(data.mapping)
    setStep('mapping')
  }

  async function confirmImport() {
    if (!file) return
    setStep('importing')
    const fd = new FormData()
    fd.append('file', file)
    fd.append('meta', JSON.stringify({ mapping, saveTemplate }))
    const res = await fetch(`/api/risk/engagement/${engagementId}/import-confirm`, {
      method: 'POST', credentials: 'include', body: fd,
    })
    const data = await res.json()
    if (!res.ok) { setError(data.error || 'Import failed'); setStep('mapping'); return }
    setResult({ imported: data.imported, skipped: data.skipped })
    setStep('done')
    onDone()
  }

  function updateMapping(idx: number, field: string | null) {
    setMapping(prev => prev.map((m, i) => i === idx ? { ...m, auditosField: field } : m))
  }

  const FIELD_OPTIONS: Record<string, string> = {
    assetOrProcess: 'Asset / Process', assetType: 'Asset Type', assetOwner: 'Asset Owner',
    assetValue: 'Asset Value (1–5)', threat: 'Threat', threatCategory: 'Threat Category',
    vulnerability: 'Vulnerability', existingControls: 'Existing Controls',
    likelihoodInherent: 'Likelihood (Inherent)', impactInherent: 'Impact (Inherent)',
    treatment: 'Treatment', treatmentAction: 'Treatment Action',
    responsiblePerson: 'Responsible Person', targetDate: 'Target Date',
    likelihoodResidual: 'Likelihood (Residual)', impactResidual: 'Impact (Residual)',
    linkedControls: 'Linked Controls', status: 'Status', riskType: 'Risk Type',
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col">
        <div className="bg-[#00338D] px-5 py-3 rounded-t-xl flex items-center justify-between shrink-0">
          <div>
            <span className="text-white font-medium text-sm">Import Risk Register from Excel</span>
            {preview?.hasSavedTemplate && (
              <span className="ml-2 text-[10px] bg-amber-400 text-amber-900 px-2 py-0.5 rounded-full">
                Saved mapping applied
              </span>
            )}
          </div>
          <button onClick={onClose} className="text-white/70 hover:text-white text-lg">×</button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">

          {/* Step: Upload */}
          {step === 'idle' && (
            <div
              className="border-2 border-dashed border-[#CCCCCC] rounded-xl p-10 text-center cursor-pointer hover:border-[#00338D] transition-colors"
              onClick={() => fileRef.current?.click()}
              onDragOver={e => e.preventDefault()}
              onDrop={e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) handleFile(f) }}
            >
              <div className="text-4xl mb-3">📊</div>
              <p className="text-sm font-medium text-gray-700">Drop your Excel file here, or click to browse</p>
              <p className="text-xs text-gray-400 mt-1">Supports .xlsx / .xls / .csv · Any column format · Up to 10MB</p>
              <p className="text-xs text-[#00338D] mt-3">The tool will auto-detect your columns and suggest a mapping</p>
              {error && <p className="text-xs text-red-600 mt-2">{error}</p>}
              <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" className="hidden"
                onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f) }} />
            </div>
          )}

          {/* Step: Column Mapper */}
          {step === 'mapping' && preview && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <div>
                  <p className="text-sm font-medium text-gray-800">Map your columns to AuditOS fields</p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {preview.totalRows} rows detected · {preview.headers.length} columns ·
                    {mapping.filter((m: FieldMapping) => m.auditosField).length} auto-mapped
                  </p>
                </div>
                {preview.hasSavedTemplate && (
                  <span className="text-[10px] text-amber-700 bg-amber-50 border border-amber-200 px-2 py-1 rounded">
                    ✓ Previous mapping loaded from last import
                  </span>
                )}
              </div>

              <div className="space-y-2">
                {mapping.map((m: FieldMapping, idx: number) => (
                  <div key={m.excelHeader} className={`flex items-center gap-3 px-3 py-2 rounded-lg border ${m.auditosField ? 'border-green-200 bg-green-50' : 'border-gray-200 bg-gray-50'}`}>
                    <div className="w-5 text-center text-xs">
                      {m.auditosField ? '✓' : <span className="text-gray-400">—</span>}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-gray-700 truncate">{m.excelHeader}</p>
                      <p className="text-[10px] text-gray-400 truncate">
                        Sample: {String(preview.previewRows[0]?.[m.excelHeader] ?? '—').slice(0, 40)}
                      </p>
                    </div>
                    <div className="text-gray-400 text-xs">→</div>
                    <select
                      value={m.auditosField ?? ''}
                      onChange={e => updateMapping(idx, e.target.value || null)}
                      className="text-xs border border-[#CCCCCC] rounded px-2 py-1 focus:outline-none focus:border-[#00338D] w-48"
                    >
                      <option value="">— Skip this column —</option>
                      {Object.entries(FIELD_OPTIONS).map(([val, label]) => (
                        <option key={val} value={val}>{label}</option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex items-center gap-2">
                <input type="checkbox" id="saveTemplate" checked={saveTemplate} onChange={e => setSaveTemplate(e.target.checked)} />
                <label htmlFor="saveTemplate" className="text-xs text-gray-600">
                  Save this mapping — next upload from this client will auto-apply it
                </label>
              </div>

              {error && <p className="text-xs text-red-600 mt-2">{error}</p>}
            </div>
          )}

          {/* Step: Importing */}
          {step === 'importing' && (
            <div className="py-10 text-center">
              <div className="text-3xl mb-3 animate-spin">⚙️</div>
              <p className="text-sm text-gray-700">Importing {preview?.totalRows} risk items...</p>
            </div>
          )}

          {/* Step: Done */}
          {step === 'done' && result && (
            <div className="py-8 text-center">
              <div className="text-4xl mb-3">✅</div>
              <p className="text-base font-medium text-gray-800">{result.imported} risks imported successfully</p>
              {result.skipped > 0 && <p className="text-xs text-amber-600 mt-1">{result.skipped} rows skipped (missing required fields)</p>}
              {saveTemplate && <p className="text-xs text-green-600 mt-2">Column mapping saved — next upload will auto-apply this configuration</p>}
            </div>
          )}
        </div>

        <div className="px-5 pb-5 flex justify-end gap-2 shrink-0 border-t border-gray-100 pt-4">
          {step === 'done' ? (
            <button onClick={onClose} className="btn-primary">Close</button>
          ) : step === 'mapping' ? (
            <>
              <button onClick={onClose} className="btn-secondary">Cancel</button>
              <button onClick={confirmImport} className="btn-primary">
                Import {preview?.totalRows} rows →
              </button>
            </>
          ) : (
            <button onClick={onClose} className="btn-secondary">Cancel</button>
          )}
        </div>
      </div>
    </div>
  )
}

export function RiskRegister() {
  const { engagementId } = useParams<{ engagementId: string }>()
  const qc = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [showImport, setShowImport] = useState(false)
  const [editing, setEditing] = useState<any>(null)
  const [form, setForm] = useState({ ...EMPTY_FORM })

  const { data: risks = [], isLoading } = useQuery({
    queryKey: ['risks', engagementId],
    queryFn: () => api(`/api/risk/engagement/${engagementId}`),
  })

  const saveMutation = useMutation({
    mutationFn: (data: any) => {
      const method = editing ? 'PUT' : 'POST'
      const url = editing
        ? `/api/risk/engagement/${engagementId}/${editing.id}`
        : `/api/risk/engagement/${engagementId}`
      return api(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['risks', engagementId] }); closeForm() },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api(`/api/risk/engagement/${engagementId}/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['risks', engagementId] }),
  })

  function openNew() { setEditing(null); setForm({ ...EMPTY_FORM }); setShowForm(true) }
  function openEdit(r: any) {
    setEditing(r)
    setForm({
      riskType: r.riskType, assetOrProcess: r.assetOrProcess, assetType: r.assetType || '',
      assetOwner: r.assetOwner, assetValue: r.assetValue, threat: r.threat,
      threatCategory: r.threatCategory, vulnerability: r.vulnerability,
      existingControls: r.existingControls, likelihoodInherent: r.likelihoodInherent,
      impactInherent: r.impactInherent, treatment: r.treatment,
      treatmentAction: r.treatmentAction || '', responsiblePerson: r.responsiblePerson || '',
      targetDate: r.targetDate ? r.targetDate.slice(0, 10) : '',
      likelihoodResidual: r.likelihoodResidual ?? '', impactResidual: r.impactResidual ?? '',
      linkedControls: r.linkedControls?.join(', ') || '', status: r.status,
    })
    setShowForm(true)
  }
  function closeForm() { setShowForm(false); setEditing(null) }

  function submit() {
    const payload: any = {
      ...form,
      assetValue: Number(form.assetValue),
      likelihoodInherent: Number(form.likelihoodInherent),
      impactInherent: Number(form.impactInherent),
      linkedControls: form.linkedControls ? form.linkedControls.split(',').map(s => s.trim()).filter(Boolean) : [],
      targetDate: form.targetDate ? new Date(form.targetDate).toISOString() : null,
      likelihoodResidual: form.likelihoodResidual ? Number(form.likelihoodResidual) : null,
      impactResidual: form.impactResidual ? Number(form.impactResidual) : null,
    }
    saveMutation.mutate(payload)
  }

  const f = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm(p => ({ ...p, [k]: e.target.value }))

  const inherentScore = Number(form.likelihoodInherent) * Number(form.impactInherent)
  const residualScore = form.likelihoodResidual && form.impactResidual ? Number(form.likelihoodResidual) * Number(form.impactResidual) : null

  return (
    <div className="flex-1 p-6 max-w-7xl">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-[17px] font-medium text-[#00338D]">Risk Register</h1>
          <p className="text-[11px] text-gray-500 mt-0.5">{risks.length} risk items · ISO 27001:2022 Clause 6.1</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setShowImport(true)} className="btn-secondary flex items-center gap-1.5">
            <span>📊</span> Import from Excel
          </button>
          <button onClick={openNew} className="btn-primary">+ Add Risk</button>
        </div>
      </div>

      {isLoading ? (
        <div className="text-sm text-gray-500">Loading...</div>
      ) : risks.length === 0 ? (
        <div className="card text-center py-10 text-sm text-gray-500">No risks recorded yet. Click "Add Risk" to begin.</div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[#CCCCCC]">
          <table className="min-w-full text-xs">
            <thead className="bg-[#00338D] text-white">
              <tr>
                {['Risk ID', 'Asset / Process', 'Threat', 'Category', 'Inherent', 'Treatment', 'Residual', 'Owner', 'Status', ''].map(h => (
                  <th key={h} className="px-3 py-2 text-left font-medium whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {risks.map((r: any) => (
                <tr key={r.id} className="border-b border-[#CCCCCC] hover:bg-gray-50">
                  <td className="px-3 py-2 font-mono text-[11px] text-[#00338D]">{r.riskId}</td>
                  <td className="px-3 py-2 max-w-[180px]">
                    <p className="font-medium truncate">{r.assetOrProcess}</p>
                    <p className="text-gray-400">{r.riskType === 'ASSET_BASED' ? 'Asset' : 'Process'}</p>
                  </td>
                  <td className="px-3 py-2 max-w-[160px] truncate">{r.threat}</td>
                  <td className="px-3 py-2 text-gray-600">{r.threatCategory}</td>
                  <td className="px-3 py-2">
                    <span className={`px-2 py-0.5 rounded text-[11px] ${riskColor(r.inherentScore)}`}>
                      {r.inherentScore} — {riskLabel(r.inherentScore)}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-gray-600">{r.treatment}</td>
                  <td className="px-3 py-2">
                    {r.residualScore != null ? (
                      <span className={`px-2 py-0.5 rounded text-[11px] ${riskColor(r.residualScore)}`}>
                        {r.residualScore} — {riskLabel(r.residualScore)}
                      </span>
                    ) : <span className="text-gray-400">—</span>}
                  </td>
                  <td className="px-3 py-2 truncate max-w-[120px]">{r.assetOwner}</td>
                  <td className="px-3 py-2">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] ${r.status === 'CLOSED' ? 'bg-green-100 text-green-700' : r.status === 'OPEN' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}`}>
                      {r.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex gap-2">
                      <button onClick={() => openEdit(r)} className="text-[#00338D] hover:underline text-[11px]">Edit</button>
                      <button onClick={() => deleteMutation.mutate(r.id)} className="text-red-500 hover:underline text-[11px]">Del</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showImport && (
        <ImportModal
          engagementId={engagementId!}
          onClose={() => setShowImport(false)}
          onDone={() => { qc.invalidateQueries({ queryKey: ['risks', engagementId] }); setShowImport(false) }}
        />
      )}

      {showForm && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="bg-[#00338D] px-5 py-3 rounded-t-xl flex items-center justify-between">
              <span className="text-white font-medium text-sm">{editing ? 'Edit Risk' : 'New Risk Item'}</span>
              <button onClick={closeForm} className="text-white/70 hover:text-white text-lg">×</button>
            </div>
            <div className="p-5 grid grid-cols-2 gap-4">
              <div>
                <label className="form-label">Risk Type</label>
                <select value={form.riskType} onChange={f('riskType')} className="form-input">
                  {RISK_TYPES.map(t => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="form-label">Asset / Process *</label>
                <input value={form.assetOrProcess} onChange={f('assetOrProcess')} className="form-input" placeholder="e.g. Customer Database" />
              </div>
              <div>
                <label className="form-label">Asset Type</label>
                <input value={form.assetType} onChange={f('assetType')} className="form-input" placeholder="e.g. Database, Application" />
              </div>
              <div>
                <label className="form-label">Asset Owner *</label>
                <input value={form.assetOwner} onChange={f('assetOwner')} className="form-input" placeholder="Name or team" />
              </div>
              <div>
                <label className="form-label">Asset Value (1–5)</label>
                <input type="number" min={1} max={5} value={form.assetValue} onChange={f('assetValue')} className="form-input" />
              </div>
              <div>
                <label className="form-label">Threat Category</label>
                <select value={form.threatCategory} onChange={f('threatCategory')} className="form-input">
                  {THREAT_CATEGORIES.map(t => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div className="col-span-2">
                <label className="form-label">Threat *</label>
                <input value={form.threat} onChange={f('threat')} className="form-input" placeholder="Describe the threat scenario" />
              </div>
              <div className="col-span-2">
                <label className="form-label">Vulnerability *</label>
                <textarea value={form.vulnerability} onChange={f('vulnerability')} className="form-input" rows={2} placeholder="What weakness does this threat exploit?" />
              </div>
              <div className="col-span-2">
                <label className="form-label">Existing Controls</label>
                <input value={form.existingControls} onChange={f('existingControls')} className="form-input" placeholder="Controls already in place" />
              </div>
              <div>
                <label className="form-label">Likelihood Inherent (1–5)</label>
                <input type="number" min={1} max={5} value={form.likelihoodInherent} onChange={f('likelihoodInherent')} className="form-input" />
              </div>
              <div>
                <label className="form-label">Impact Inherent (1–5)</label>
                <input type="number" min={1} max={5} value={form.impactInherent} onChange={f('impactInherent')} className="form-input" />
              </div>
              <div className="col-span-2 bg-gray-50 rounded p-2 text-center">
                <span className={`px-3 py-1 rounded text-sm ${riskColor(inherentScore)}`}>
                  Inherent Risk Score: {inherentScore} — {riskLabel(inherentScore)}
                </span>
              </div>
              <div>
                <label className="form-label">Treatment *</label>
                <select value={form.treatment} onChange={f('treatment')} className="form-input">
                  {TREATMENTS.map(t => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="form-label">Status</label>
                <select value={form.status} onChange={f('status')} className="form-input">
                  {STATUSES.map(s => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div className="col-span-2">
                <label className="form-label">Treatment Action</label>
                <textarea value={form.treatmentAction} onChange={f('treatmentAction')} className="form-input" rows={2} placeholder="What specific actions will be taken?" />
              </div>
              <div>
                <label className="form-label">Responsible Person</label>
                <input value={form.responsiblePerson} onChange={f('responsiblePerson')} className="form-input" placeholder="Name" />
              </div>
              <div>
                <label className="form-label">Target Date</label>
                <input type="date" value={form.targetDate} onChange={f('targetDate')} className="form-input" />
              </div>
              <div>
                <label className="form-label">Likelihood Residual (1–5)</label>
                <input type="number" min={1} max={5} value={form.likelihoodResidual} onChange={f('likelihoodResidual')} className="form-input" placeholder="After treatment" />
              </div>
              <div>
                <label className="form-label">Impact Residual (1–5)</label>
                <input type="number" min={1} max={5} value={form.impactResidual} onChange={f('impactResidual')} className="form-input" placeholder="After treatment" />
              </div>
              {residualScore !== null && (
                <div className="col-span-2 bg-gray-50 rounded p-2 text-center">
                  <span className={`px-3 py-1 rounded text-sm ${riskColor(residualScore)}`}>
                    Residual Risk Score: {residualScore} — {riskLabel(residualScore)}
                  </span>
                </div>
              )}
              <div className="col-span-2">
                <label className="form-label">Linked Controls (comma-separated, e.g. A.5.15, A.8.8)</label>
                <input value={form.linkedControls} onChange={f('linkedControls')} className="form-input" placeholder="A.5.15, A.8.8" />
              </div>
            </div>
            <div className="px-5 pb-5 flex justify-end gap-2">
              <button onClick={closeForm} className="btn-secondary">Cancel</button>
              <button onClick={submit} disabled={saveMutation.isPending} className="btn-primary">
                {saveMutation.isPending ? 'Saving...' : editing ? 'Update' : 'Add Risk'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
