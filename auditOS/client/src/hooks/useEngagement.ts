import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import type { Engagement, EngagementStats } from '../types'

const api = (url: string, opts?: RequestInit) =>
  fetch(url, { credentials: 'include', ...opts }).then(r => {
    if (!r.ok) throw new Error('API error')
    return r.json()
  })

export function useEngagements() {
  return useQuery<Engagement[]>({ queryKey: ['engagements'], queryFn: () => api('/api/engagements') })
}

export function useEngagement(id: string) {
  return useQuery<Engagement>({ queryKey: ['engagement', id], queryFn: () => api(`/api/engagements/${id}`), enabled: !!id })
}

export function useEngagementStats(id: string) {
  return useQuery<EngagementStats>({ queryKey: ['engagement-stats', id], queryFn: () => api(`/api/engagements/${id}/stats`), enabled: !!id })
}

export function useCreateEngagement() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: object) => api('/api/engagements', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['engagements'] }),
  })
}
