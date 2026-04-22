import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import type { Evidence } from '../types'

const api = (url: string, opts?: RequestInit) =>
  fetch(url, { credentials: 'include', ...opts }).then(r => { if (!r.ok) throw new Error('API error'); return r.json() })

export function useEvidence(engagementId: string) {
  return useQuery<Evidence[]>({
    queryKey: ['evidence', engagementId],
    queryFn: () => api(`/api/evidence/engagement/${engagementId}`),
    enabled: !!engagementId,
  })
}

export function useUploadEvidence(engagementId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: { controlId: string; fileName: string; fileData?: string }) =>
      api(`/api/evidence/engagement/${engagementId}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['evidence', engagementId] }),
  })
}
