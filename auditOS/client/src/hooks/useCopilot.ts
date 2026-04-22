import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { CopilotCommandPayload, CopilotCommandResult, CopilotUsageSummary } from '../types'

const api = async <T>(url: string, opts?: RequestInit): Promise<T> => {
  const res = await fetch(url, { credentials: 'include', ...opts })
  const data = await res.json().catch(() => null)
  if (!res.ok) {
    const message = (data && (data.error || data.message)) || 'API error'
    throw new Error(typeof message === 'string' ? message : 'API error')
  }
  return data as T
}

export function useCopilotCommand() {
  return useMutation({
    mutationFn: (payload: CopilotCommandPayload) =>
      api<CopilotCommandResult>('/api/copilot/command', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }),
  })
}

export function useAcceptCopilot(engagementId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: {
      logId: string
      engagementId: string
      controlId?: string
      targetField: string
      editedAfter?: boolean
    }) =>
      api<{ ok: true }>('/api/copilot/accept', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['control-responses', engagementId] })
      qc.invalidateQueries({ queryKey: ['copilot-usage', engagementId] })
      qc.invalidateQueries({ queryKey: ['copilot-usage-alt', engagementId] })
    },
  })
}

export function useCopilotUsage(engagementId: string, enabled = true) {
  return useQuery<CopilotUsageSummary>({
    queryKey: ['copilot-usage', engagementId],
    queryFn: () => api<CopilotUsageSummary>(`/api/copilot/usage/${engagementId}`),
    enabled: enabled && !!engagementId,
  })
}
