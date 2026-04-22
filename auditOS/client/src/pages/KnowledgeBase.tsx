import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { SeverityBadge } from '../components/Badge'
import type { Insight } from '../types'

const api = (url: string) => fetch(url, { credentials: 'include' }).then(r => r.json())

const SEVERITY_FILTER = ['All', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW']

export function KnowledgeBase() {
  const [severity, setSeverity] = useState('All')
  const { data: insights = [], isLoading } = useQuery<Insight[]>({
    queryKey: ['insights', severity],
    queryFn: () => api(`/api/insights${severity !== 'All' ? `?severity=${severity}` : ''}`),
  })

  return (
    <div className="flex-1 p-6 max-w-4xl">
      <div className="mb-4">
        <h1 className="text-[17px] font-medium text-[#00338D]">Knowledge Base</h1>
        <p className="text-[11px] text-gray-500 mt-0.5">Institutional audit intelligence — KPMG staff only. Clients never see this.</p>
      </div>

      <div className="flex gap-1 mb-4">
        {SEVERITY_FILTER.map(s => (
          <button key={s} onClick={() => setSeverity(s)}
            className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${severity === s ? 'bg-[#00338D] text-white border-[#00338D]' : 'border-[#CCCCCC] text-gray-600 hover:border-[#00338D]'}`}>
            {s}
          </button>
        ))}
      </div>

      {isLoading ? <div className="text-sm text-gray-500">Loading...</div> : (
        <div className="space-y-3">
          {insights.map(insight => (
            <div key={insight.id} className="card">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <span className="text-[10px] font-medium text-[#00338D]">{insight.control?.clauseRef}</span>
                  <span className="text-[10px] text-gray-500 mx-1.5">·</span>
                  <span className="text-[10px] text-gray-600">{insight.control?.controlName}</span>
                </div>
                <div className="flex items-center gap-2">
                  <SeverityBadge severity={insight.severity} />
                  <span className="badge bg-gray-100 text-gray-600">{insight.gapType}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-[#F5F8FF] rounded p-2">
                  <p className="text-[10px] font-medium text-[#00338D] mb-1">Testing Technique</p>
                  <p className="text-xs text-gray-700">{insight.technique}</p>
                </div>
                <div className="bg-amber-50 rounded p-2">
                  <p className="text-[10px] font-medium text-amber-800 mb-1">Opening Question</p>
                  <p className="text-xs text-gray-700 italic">"{insight.firstQuestion}"</p>
                </div>
              </div>

              <p className="text-[10px] text-gray-400 mt-2">Contributed by {insight.contributedByUser.name}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
