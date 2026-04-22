import { useParams } from 'react-router-dom'
import { useEngagements, useEngagementStats } from '../hooks/useEngagement'
import { useControlResponses } from '../hooks/useControls'
import { ProgressBar } from '../components/ProgressBar'
import { StatusBadge } from '../components/Badge'

export function ManagerCentre() {
  const { engagementId } = useParams<{ engagementId: string }>()
  const { data: engagements = [] } = useEngagements()
  const { data: stats } = useEngagementStats(engagementId!)
  const { data: responses = [] } = useControlResponses(engagementId!)

  const recent = [...responses].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()).slice(0, 10)

  return (
    <div className="flex-1 p-6 max-w-5xl">
      <h1 className="text-[17px] font-medium text-[#00338D] mb-4">Manager Centre</h1>

      {/* Cross-engagement table */}
      <div className="card p-0 overflow-hidden mb-4">
        <div className="bg-[#00338D] px-4 py-2"><span className="text-xs font-medium text-white">All My Engagements</span></div>
        <table className="w-full">
          <thead><tr className="table-header">
            <th className="px-3 py-2 text-left text-xs">Client</th>
            <th className="px-3 py-2 text-left text-xs">Code</th>
            <th className="px-3 py-2 text-left text-xs">Status</th>
            <th className="px-3 py-2 text-left text-xs">Due</th>
            <th className="px-3 py-2 text-left text-xs">Progress</th>
          </tr></thead>
          <tbody>
            {engagements.map(eng => (
              <tr key={eng.id} className="table-row">
                <td className="px-3 py-2 text-xs font-medium">{eng.clientName}</td>
                <td className="px-3 py-2 text-[10px] text-[#00338D]">{eng.engagementCode}</td>
                <td className="px-3 py-2"><span className="badge badge-in-progress">{eng.status}</span></td>
                <td className="px-3 py-2 text-xs text-gray-600">{new Date(eng.targetDate).toLocaleDateString('en-IN')}</td>
                <td className="px-3 py-2 w-32"><ProgressBar compliant={0} partial={0} nonCompliant={0} total={100} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Recent activity on current engagement */}
      {engagementId && (
        <div className="card p-0 overflow-hidden">
          <div className="bg-[#00338D] px-4 py-2"><span className="text-xs font-medium text-white">Recent Auditor Activity</span></div>
          {!recent.length ? (
            <p className="px-4 py-4 text-sm text-gray-500">No activity yet.</p>
          ) : (
            <table className="w-full">
              <thead><tr className="table-header">
                <th className="px-3 py-2 text-left text-xs">Control</th>
                <th className="px-3 py-2 text-left text-xs">Status</th>
                <th className="px-3 py-2 text-left text-xs">Updated By</th>
                <th className="px-3 py-2 text-left text-xs">Time</th>
              </tr></thead>
              <tbody>
                {recent.map(r => (
                  <tr key={r.id} className="table-row">
                    <td className="px-3 py-2 text-[10px] text-[#00338D] font-medium">{r.control.clauseRef}</td>
                    <td className="px-3 py-2"><StatusBadge status={r.status} /></td>
                    <td className="px-3 py-2 text-xs">{r.updatedByUser?.name || '—'}</td>
                    <td className="px-3 py-2 text-[10px] text-gray-400">{new Date(r.updatedAt).toLocaleString('en-IN')}</td>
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
