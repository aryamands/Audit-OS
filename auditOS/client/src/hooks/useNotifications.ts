import { useEffect, useCallback } from 'react'
import { useQueryClient } from '@tanstack/react-query'

interface SSEEvent { type: string; payload: any }

export function useNotifications(engagementId?: string) {
  const qc = useQueryClient()

  const handleEvent = useCallback((event: SSEEvent) => {
    if (event.type === 'NEW_FLAG') {
      qc.invalidateQueries({ queryKey: ['flags', engagementId] })
      // Browser notification if permitted
      if (Notification.permission === 'granted') {
        new Notification('AuditOS — New Flag', { body: `${event.payload.raisedBy}: ${event.payload.message}` })
      }
    }
  }, [qc, engagementId])

  useEffect(() => {
    const es = new EventSource('/api/notifications/stream', { withCredentials: true })
    es.onmessage = (e) => { try { handleEvent(JSON.parse(e.data)) } catch {} }
    es.onerror = () => {} // silently reconnect
    return () => es.close()
  }, [handleEvent])

  // Request notification permission on mount
  useEffect(() => {
    if (Notification.permission === 'default') Notification.requestPermission()
  }, [])
}
