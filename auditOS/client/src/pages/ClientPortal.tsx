import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ProgressBar } from '../components/ProgressBar'
import { useAuth } from '../contexts/AuthContext'

const api = (url: string, opts?: RequestInit) =>
  fetch(url, { credentials: 'include', ...opts }).then(r => r.json())

function InviteClient({ engagementId }: { engagementId: string }) {
  const [email, setEmail] = useState('')
  const [result, setResult] = useState<{ otp: string; message: string } | null>(null)
  const [loading, setLoading] = useState(false)

  async function invite() {
    setLoading(true)
    const data = await api('/api/client/invite', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, engagementId }),
    })
    setResult(data)
    setLoading(false)
  }

  return (
    <div className="card mb-4">
      <p className="text-[13px] font-medium mb-3">Invite Client to Portal</p>
      <div className="flex gap-2">
        <input value={email} onChange={e => setEmail(e.target.value)} placeholder="client@company.com"
          className="flex-1 border border-[#CCCCCC] rounded px-3 py-2 text-sm focus:outline-none focus:border-[#00338D]" />
        <button onClick={invite} disabled={!email || loading} className="btn-primary">
          {loading ? 'Sending...' : 'Send Invite'}
        </button>
      </div>
      {result && (
        <div className="mt-3 bg-amber-50 border border-amber-200 rounded p-3">
          <p className="text-xs text-amber-800 font-medium">Demo Mode — OTP shown here (normally sent by email)</p>
          <p className="text-2xl font-mono font-bold text-[#00338D] mt-1 tracking-widest">{result.otp}</p>
          <p className="text-xs text-gray-600 mt-1">Share this OTP with {email} to access the client portal</p>
        </div>
      )}
    </div>
  )
}

function ClientView({ engagementId }: { engagementId: string }) {
  const { data, isLoading } = useQuery({
    queryKey: ['client-portal', engagementId],
    queryFn: () => api(`/api/client/portal/${engagementId}`),
  })

  if (isLoading) return <div className="text-sm text-gray-500">Loading...</div>
  if (data?.error) return <div className="card text-sm text-red-600">Not authenticated as client.</div>

  const { engagement, stats } = data || {}

  return (
    <div className="card">
      <div className="bg-[#00338D] -mx-4 -mt-4 px-4 py-3 mb-4 rounded-t-xl">
        <p className="text-white font-medium">{engagement?.clientName}</p>
        <p className="text-blue-200 text-[11px]">{engagement?.engagementCode} · Client View</p>
      </div>
      <div className="grid grid-cols-3 gap-3 mb-4">
        {[
          { label: 'Compliant', value: stats?.compliant, color: 'text-compliant' },
          { label: 'In Progress', value: stats?.partial, color: 'text-partial' },
          { label: 'Gaps Found', value: stats?.nonCompliant, color: 'text-nonCompliant' },
        ].map(k => (
          <div key={k.label} className="text-center p-3 bg-gray-50 rounded-lg">
            <p className={`text-2xl font-medium ${k.color}`}>{k.value ?? '—'}</p>
            <p className="text-[11px] text-gray-500">{k.label}</p>
          </div>
        ))}
      </div>
      <ProgressBar compliant={stats?.compliant || 0} partial={stats?.partial || 0} nonCompliant={stats?.nonCompliant || 0} total={stats?.total || 100} />
      <p className="text-[11px] text-gray-500 mt-2">{stats?.assessed} of {stats?.total} controls assessed</p>
      <div className="mt-4 bg-[#E1F5EE] rounded p-3">
        <p className="text-[11px] font-medium text-[#085041]">What you can see here</p>
        <p className="text-[11px] text-[#085041] mt-0.5">Progress summary only. Detailed findings and auditor notes are internal to KPMG.</p>
      </div>
    </div>
  )
}

export function ClientPortal() {
  const { engagementId } = useParams<{ engagementId: string }>()
  const { user } = useAuth()
  const [showClientView, setShowClientView] = useState(false)
  const canInvite = user?.role === 'MANAGER' || user?.role === 'PARTNER'

  return (
    <div className="flex-1 p-6 max-w-3xl">
      <div className="mb-4">
        <h1 className="text-[17px] font-medium text-[#00338D]">Client Portal</h1>
        <p className="text-[11px] text-gray-500 mt-0.5">Clients see progress summary only — no internal findings, no auditor notes.</p>
      </div>

      {canInvite && <InviteClient engagementId={engagementId!} />}

      <div className="flex gap-2 mb-4">
        <button onClick={() => setShowClientView(false)} className={`text-xs px-3 py-1.5 rounded-full border ${!showClientView ? 'bg-[#00338D] text-white border-[#00338D]' : 'border-[#CCCCCC] text-gray-600'}`}>
          KPMG View
        </button>
        <button onClick={() => setShowClientView(true)} className={`text-xs px-3 py-1.5 rounded-full border ${showClientView ? 'bg-[#00338D] text-white border-[#00338D]' : 'border-[#CCCCCC] text-gray-600'}`}>
          Client View (Preview)
        </button>
      </div>

      {showClientView && <ClientView engagementId={engagementId!} />}
      {!showClientView && (
        <div className="card text-center py-8 text-sm text-gray-500">
          Click "Client View (Preview)" to see what your client sees when they log in.
        </div>
      )}
    </div>
  )
}
