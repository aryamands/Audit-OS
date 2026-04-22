import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useEvidence, useUploadEvidence } from '../hooks/useEvidence'
import { useFrameworkControls } from '../hooks/useControls'
import type { Evidence as EvidenceType } from '../types'

function EvidenceRow({ ev }: { ev: EvidenceType }) {
  const statusColor = { PENDING: 'badge-not-started', ACCEPTED: 'badge-compliant', REJECTED: 'badge-non-compliant' }[ev.status]
  return (
    <tr className="table-row">
      <td className="px-3 py-2 text-[10px] font-medium text-[#00338D]">{ev.control.clauseRef}</td>
      <td className="px-3 py-2 text-xs text-gray-600 max-w-[200px] truncate">{ev.control.controlName}</td>
      <td className="px-3 py-2 text-xs">{ev.fileName}</td>
      <td className="px-3 py-2"><span className={statusColor}>{ev.status}</span></td>
      <td className="px-3 py-2 text-xs text-gray-500">{ev.uploadedByUser.name}</td>
      <td className="px-3 py-2 text-[10px] text-gray-400">{new Date(ev.createdAt).toLocaleDateString('en-IN')}</td>
      {ev.managerNote && <td className="px-3 py-2 text-xs text-amber-700">{ev.managerNote}</td>}
    </tr>
  )
}

function UploadModal({ engagementId, onClose }: { engagementId: string; onClose: () => void }) {
  const { data: controls = [] } = useFrameworkControls()
  const upload = useUploadEvidence(engagementId)
  const [controlId, setControlId] = useState('')
  const [file, setFile] = useState<File | null>(null)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!file || !controlId) return
    const reader = new FileReader()
    reader.onload = async () => {
      const base64 = (reader.result as string).split(',')[1]
      await upload.mutateAsync({ controlId, fileName: file.name, fileData: base64 })
      onClose()
    }
    reader.readAsDataURL(file)
  }

  return (
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
      <div className="card w-[420px] shadow-lg">
        <div className="bg-[#E1F5EE] -mx-4 -mt-4 px-4 py-2 mb-4 rounded-t-xl">
          <p className="text-[10px] font-medium text-[#085041]">Evidence Vault — Secure Zone</p>
          <p className="text-[10px] text-[#085041]">Files stored on KPMG internal network. Never sent to AI.</p>
        </div>
        <h2 className="text-[14px] font-medium mb-3">Upload Evidence</h2>
        <form onSubmit={submit} className="space-y-3">
          <div>
            <label className="block text-xs text-gray-600 mb-1">Control</label>
            <select required value={controlId} onChange={e => setControlId(e.target.value)}
              className="w-full border border-[#CCCCCC] rounded px-2 py-1.5 text-xs focus:outline-none focus:border-[#00338D]">
              <option value="">— Select control —</option>
              {controls.map(c => <option key={c.id} value={c.id}>{c.clauseRef} — {c.controlName}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-600 mb-1">File</label>
            <input required type="file" onChange={e => setFile(e.target.files?.[0] || null)}
              className="w-full text-xs border border-[#CCCCCC] rounded px-2 py-1.5" />
          </div>
          <div className="flex gap-2 pt-1">
            <button type="submit" disabled={upload.isPending} className="btn-primary flex-1">{upload.isPending ? 'Uploading...' : 'Upload'}</button>
            <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  )
}

export function Evidence() {
  const { engagementId } = useParams<{ engagementId: string }>()
  const { data: evidence = [], isLoading } = useEvidence(engagementId!)
  const [showUpload, setShowUpload] = useState(false)

  const grouped = evidence.reduce<Record<string, EvidenceType[]>>((acc, ev) => {
    const key = ev.control.clauseRef
    ;(acc[key] = acc[key] || []).push(ev)
    return acc
  }, {})

  return (
    <div className="flex-1 p-6 max-w-5xl">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-[17px] font-medium text-[#00338D]">Evidence Vault</h1>
          <p className="text-[11px] text-[#085041] mt-0.5">All files stored on KPMG internal network — never transmitted to AI</p>
        </div>
        <button onClick={() => setShowUpload(true)} className="btn-primary">+ Upload Evidence</button>
      </div>

      {isLoading ? (
        <div className="text-sm text-gray-500">Loading...</div>
      ) : !evidence.length ? (
        <div className="card text-center py-10 text-sm text-gray-500">No evidence uploaded yet. Upload files tagged to specific controls.</div>
      ) : (
        <div className="card p-0 overflow-hidden">
          <table className="w-full text-sm">
            <thead><tr className="table-header">
              <th className="px-3 py-2 text-left text-xs">Ref</th>
              <th className="px-3 py-2 text-left text-xs">Control</th>
              <th className="px-3 py-2 text-left text-xs">File</th>
              <th className="px-3 py-2 text-left text-xs">Status</th>
              <th className="px-3 py-2 text-left text-xs">Uploaded By</th>
              <th className="px-3 py-2 text-left text-xs">Date</th>
            </tr></thead>
            <tbody>{evidence.map(ev => <EvidenceRow key={ev.id} ev={ev} />)}</tbody>
          </table>
        </div>
      )}

      {showUpload && <UploadModal engagementId={engagementId!} onClose={() => setShowUpload(false)} />}
    </div>
  )
}
