import { useParams, Link } from 'react-router-dom'
import { useEngagement, useEngagementStats } from '../hooks/useEngagement'
import { ProgressBar } from '../components/ProgressBar'

export function Dashboard() {
  const { engagementId } = useParams<{ engagementId: string }>()
  const { data: engagement } = useEngagement(engagementId!)
  const { data: stats } = useEngagementStats(engagementId!)

  if (!engagement) {
    return <div className="flex-1 p-6 text-sm text-gray-500">Loading...</div>
  }

  const team = engagement.pools.filter(p => p.role !== 'CLIENT')
  const daysLeft = Math.ceil((new Date(engagement.targetDate).getTime() - Date.now()) / 86400000)
  const assessed = (stats?.compliant ?? 0) + (stats?.partial ?? 0) + (stats?.nonCompliant ?? 0)
  const total = stats?.total ?? 100
  const pct = total ? Math.round((assessed / total) * 100) : 0

  return (
    <div className="flex-1 p-6 max-w-5xl">
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-[20px] font-semibold text-[#1A1A1A]">{engagement.clientName}</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {engagement.engagementCode} · ISO 27001:2022 · Phase {engagement.currentPhase ?? '—'}
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="checklist" className="btn-secondary text-sm">Checklist</Link>
          <Link to="review" className="btn-primary text-sm">Review</Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Compliant',     value: stats?.compliant ?? '—',    color: 'text-green-600',  sub: 'controls' },
          { label: 'Partial',       value: stats?.partial ?? '—',      color: 'text-amber-600',  sub: 'in progress' },
          { label: 'Non-Compliant', value: stats?.nonCompliant ?? '—', color: 'text-red-600',    sub: 'gaps to close' },
          { label: 'Open Flags',    value: stats?.openFlags ?? '—',    color: 'text-[#00338D]',  sub: 'need review' },
        ].map(k => (
          <div key={k.label} className="card p-4">
            <p className="text-[11px] text-gray-500 uppercase tracking-wide font-medium mb-1">{k.label}</p>
            <p className={`text-[28px] font-semibold ${k.color}`}>{k.value}</p>
            <p className="text-[11px] text-gray-400 mt-0.5">{k.sub}</p>
          </div>
        ))}
      </div>

      {/* Assessment Progress */}
      <div className="card p-4 mb-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-[13px] font-semibold text-[#1A1A1A]">Assessment Progress</h2>
          <span className="text-[12px] text-gray-500">{assessed} / {total} assessed · {pct}%</span>
        </div>
        <ProgressBar
          compliant={stats?.compliant ?? 0}
          partial={stats?.partial ?? 0}
          nonCompliant={stats?.nonCompliant ?? 0}
          total={total}
        />
        <div className="flex gap-4 mt-3 text-[11px] text-gray-500">
          <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-green-500 inline-block" />Compliant</span>
          <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-amber-400 inline-block" />Partial</span>
          <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-red-500 inline-block" />Non-Compliant</span>
        </div>
      </div>

      {/* Quick Links */}
      <div className="grid grid-cols-3 gap-4 mb-4">
        {[
          { label: 'Checklist',      desc: `${stats?.notStarted ?? '—'} controls pending`, to: 'checklist' },
          { label: 'Evidence Vault', desc: `${stats?.evidenceCount ?? 0} files uploaded`,  to: 'evidence' },
          { label: 'Review',         desc: `${stats?.openFlags ?? 0} open flags`,          to: 'review' },
        ].map(q => (
          <Link key={q.label} to={q.to} className="card p-4 hover:border-[#00338D] transition-colors block">
            <p className="text-[13px] font-semibold text-[#1A1A1A] mb-1">{q.label}</p>
            <p className="text-[11px] text-gray-400">{q.desc}</p>
          </Link>
        ))}
      </div>

      {/* Team & Timeline */}
      <div className="grid grid-cols-2 gap-4">
        <div className="card">
          <div className="px-4 py-3 border-b border-[#E5EAF2]">
            <h2 className="text-[13px] font-semibold text-[#1A1A1A]">Team — {team.length} members</h2>
          </div>
          {team.map(p => (
            <div key={p.userId} className="flex items-center justify-between px-4 py-2.5 border-b border-[#F2F2F2] last:border-0">
              <span className="text-[12.5px] text-[#1A1A1A]">{p.user.name}</span>
              <span className="badge bg-[#EEF2FF] text-[#00338D]">{p.role}</span>
            </div>
          ))}
        </div>

        <div className="card">
          <div className="px-4 py-3 border-b border-[#E5EAF2]">
            <h2 className="text-[13px] font-semibold text-[#1A1A1A]">Timeline</h2>
          </div>
          {[
            ['Start',  new Date(engagement.startDate).toLocaleDateString('en-IN')],
            ['Target', new Date(engagement.targetDate).toLocaleDateString('en-IN')],
          ].map(([k, v]) => (
            <div key={k} className="flex items-center justify-between px-4 py-2.5 border-b border-[#F2F2F2]">
              <span className="text-[12px] text-gray-500">{k}</span>
              <span className="text-[12.5px] font-medium text-[#1A1A1A]">{v}</span>
            </div>
          ))}
          <div className="flex items-center justify-between px-4 py-2.5">
            <span className="text-[12px] text-gray-500">Days remaining</span>
            <span className={`badge ${daysLeft < 14 ? 'bg-red-100 text-red-700' : daysLeft < 30 ? 'bg-amber-100 text-amber-700' : 'bg-green-100 text-green-700'}`}>
              {daysLeft} days
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
