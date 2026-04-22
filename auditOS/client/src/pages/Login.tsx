import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

interface DemoUser { id: string; name: string; role: string; email: string }

export function Login() {
  const { login, user } = useAuth()
  const navigate = useNavigate()
  const [demoUsers, setDemoUsers] = useState<DemoUser[]>([])
  const [selected, setSelected] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    fetch('/api/auth/demo-users').then(r => r.json()).then(setDemoUsers)
  }, [])

  useEffect(() => { if (user) navigate('/engagements') }, [user, navigate])

  async function handleLogin() {
    if (!selected) return
    setLoading(true)
    await login(selected).catch(() => {})
    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-[#F2F2F2] flex items-center justify-center">
      <div className="card w-96 shadow-sm">
        <div className="text-center mb-6">
          <h1 className="text-[28px] font-medium text-[#00338D]">AuditOS</h1>
          <p className="text-sm text-gray-500 mt-1">KPMG India — GRC Intelligence Platform</p>
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mb-5">
          <p className="text-xs text-amber-800 font-medium">Demo Mode</p>
          <p className="text-xs text-amber-700 mt-0.5">Active Directory SSO is mocked for this demo. Select a role to continue.</p>
        </div>

        <label className="block text-xs text-gray-600 mb-1 font-medium">Sign in as</label>
        <select
          value={selected}
          onChange={e => setSelected(e.target.value)}
          className="w-full border border-[#CCCCCC] rounded px-3 py-2 text-sm bg-white mb-4 focus:outline-none focus:border-[#00338D]">
          <option value="">— Select user —</option>
          {demoUsers.map(u => (
            <option key={u.id} value={u.id}>{u.name} ({u.role})</option>
          ))}
        </select>

        <button onClick={handleLogin} disabled={!selected || loading} className="btn-primary w-full">
          {loading ? 'Signing in...' : 'Sign in'}
        </button>

        <p className="text-[10px] text-gray-400 text-center mt-4">KPMG India Internal — Confidential</p>
      </div>
    </div>
  )
}
