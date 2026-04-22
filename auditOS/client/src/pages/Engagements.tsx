import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useEngagements, useCreateEngagement } from '../hooks/useEngagement'
import { useAuth } from '../contexts/AuthContext'
import { ProgressBar } from '../components/ProgressBar'
import type { Engagement } from '../types'

function StatusDot({ status }: { status: string }) {
  const color = { ACTIVE: 'bg-green-400', UNDER_REVIEW: 'bg-amber-400', CLOSED: 'bg-gray-400' }[status] || 'bg-gray-400'
  return <span className={`inline-block w-2 h-2 rounded-full ${color} mr-1.5`} />
}

function CreateModal({ onClose }: { onClose: () => void }) {
  const { mutateAsync, isPending } = useCreateEngagement()
  const [form, setForm] = useState({ clientName: '', startDate: '', targetDate: '' })

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    await mutateAsync({ ...form, frameworks: ['ISO27001:2022'], startDate: new Date(form.startDate).toISOString(), targetDate: new Date(form.targetDate).toISOString() })
    onClose()
  }

  return (
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
      <div className="card w-[440px] shadow-lg">
        <h2 className="text-[14px] font-medium text-[#1A1A1A] mb-4">New Engagement</h2>
        <form onSubmit={submit} className="space-y-3">
          <div>
            <label className="block text-xs text-gray-600 mb-1">Client Name</label>
            <input required value={form.clientName} onChange={e => setForm(f => ({ ...f, clientName: e.target.value }))}
              className="w-full border border-[#CCCCCC] rounded px-3 py-2 text-sm focus:outline-none focus:border-[#00338D]" placeholder="e.g. Axis Bank Ltd" />
          </div>
          <div>
            <label className="block text-xs text-gray-600 mb-1">Framework</label>
            <div className="border border-[#CCCCCC] rounded px-3 py-2 text-sm bg-gray-50 text-gray-500">ISO 27001:2022 (v1.0)</div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-gray-600 mb-1">Start Date</label>
              <input required type="date" value={form.startDate} onChange={e => setForm(f => ({ ...f, startDate: e.target.value }))}
                className="w-full border border-[#CCCCCC] rounded px-3 py-2 text-sm focus:outline-none focus:border-[#00338D]" />
            </div>
            <div>
              <label className="block text-xs text-gray-600 mb-1">Target Date</label>
              <input required type="date" value={form.targetDate} onChange={e => setForm(f => ({ ...f, targetDate: e.target.value }))}
                className="w-full border border-[#CCCCCC] rounded px-3 py-2 text-sm focus:outline-none focus:border-[#00338D]" />
            </div>
          </div>
          <div className="flex gap-2 pt-2">
            <button type="submit" disabled={isPending} className="btn-primary flex-1">{isPending ? 'Creating...' : 'Create Engagement'}</button>
            <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  )
}

function EngagementCard({ eng }: { eng: Engagement }) {
  const navigate = useNavigate()
  const assessed = (eng._count?.controlResponses || 0)
  const total = 100
  return (
    <div onClick={() => navigate(`/engagement/${eng.id}`)} className="card cursor-pointer hover:shadow-sm transition-shadow">
      <div className="flex items-start justify-between mb-2">
        <div>
          <h3 className="text-[13px] font-medium text-[#1A1A1A]">{eng.clientName}</h3>
          <p className="text-[10px] text-[#00338D] font-medium mt-0.5">{eng.engagementCode}</p>
        </div>
        <span className={`badge ${eng.myRole === 'MANAGER' || eng.myRole === 'PARTNER' ? 'bg-[#00338D] text-white' : 'bg-blue-100 text-[#00338D]'}`}>{eng.myRole}</span>
      </div>
      <ProgressBar compliant={0} partial={0} nonCompliant={0} total={total} />
      <div className="flex justify-between mt-2 text-[10px] text-gray-500">
        <span><StatusDot status={eng.status} />{eng.status}</span>
        <span>{assessed}/{total} assessed</span>
        <span>Due {new Date(eng.targetDate).toLocaleDateString('en-IN')}</span>
      </div>
    </div>
  )
}

export function Engagements() {
  const { data: engagements, isLoading } = useEngagements()
  const { user } = useAuth()
  const [showCreate, setShowCreate] = useState(false)

  return (
    <div className="flex-1 p-6">
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-[17px] font-medium text-[#00338D]">Engagements</h1>
        {(user?.role === 'MANAGER' || user?.role === 'PARTNER' || user?.role === 'ADMIN') && (
          <button onClick={() => setShowCreate(true)} className="btn-primary">+ New Engagement</button>
        )}
      </div>

      {isLoading ? (
        <div className="text-sm text-gray-500">Loading...</div>
      ) : !engagements?.length ? (
        <div className="card text-center py-10 text-sm text-gray-500">No engagements assigned yet.</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {engagements.map(eng => <EngagementCard key={eng.id} eng={eng} />)}
        </div>
      )}

      {showCreate && <CreateModal onClose={() => setShowCreate(false)} />}
    </div>
  )
}
