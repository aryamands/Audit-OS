import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import type { Control, ControlResponse } from '../types'

const api = (url: string, opts?: RequestInit) =>
  fetch(url, { credentials: 'include', ...opts }).then(r => { if (!r.ok) throw new Error('API error'); return r.json() })

export function useFrameworkControls(framework = 'ISO27001:2022') {
  return useQuery<Control[]>({ queryKey: ['controls', framework], queryFn: () => api(`/api/controls/framework/${framework}`) })
}

export function useControlResponses(engagementId: string) {
  return useQuery<ControlResponse[]>({
    queryKey: ['control-responses', engagementId],
    queryFn: () => api(`/api/controls/engagement/${engagementId}`),
    enabled: !!engagementId,
  })
}

export function useDeepTestSteps(controlId: string) {
  return useQuery({ queryKey: ['deep-test', controlId], queryFn: () => api(`/api/controls/${controlId}/deep-test-steps`), enabled: !!controlId })
}

export function useUpdateControlResponse(engagementId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ controlId, ...data }: { controlId: string; [key: string]: any }) =>
      api(`/api/controls/engagement/${engagementId}/control/${controlId}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['control-responses', engagementId] })
      qc.invalidateQueries({ queryKey: ['engagement-stats', engagementId] })
    },
  })
}
