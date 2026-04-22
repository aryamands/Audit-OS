import React, { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { useAuth } from './AuthContext'
import { CopilotCommandBar } from '../components/CopilotCommandBar'
import type { ControlStatus, Severity } from '../types'

export interface CopilotRuntimeContext {
  engagementId?: string
  engagementName?: string
  phaseName?: string
  controlId?: string
  controlRef?: string
  controlName?: string
  controlStatus?: ControlStatus
  severity?: Severity | null
  auditorRemarksText?: string
  isoRequirementText?: string
  newIn2022?: boolean
}

interface CopilotContextValue {
  isOpen: boolean
  context: CopilotRuntimeContext
  openCopilot: (prefill?: string) => void
  closeCopilot: () => void
  setRuntimeContext: (patch: Partial<CopilotRuntimeContext>) => void
  prefillCommand: string
}

const CopilotContext = createContext<CopilotContextValue | null>(null)

function CopilotTriggerButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      title="Open Copilot command bar - context auto-loaded"
      className="fixed right-6 top-4 z-40 flex items-center gap-2 rounded-md border border-[#D7DCE5] bg-white px-3 py-2 text-xs font-medium text-[#1A1A1A] shadow-sm transition-colors hover:bg-[#F6F8FC]"
    >
      <span className="relative inline-block h-[14px] w-[14px] rounded-[2px] bg-[#FAC775]">
        <span className="absolute left-[3px] top-[3px] inline-block h-[8px] w-[8px] rounded-[1px] bg-[#633806]" />
      </span>
      <span>Ctrl+K - Copilot command</span>
    </button>
  )
}

export function CopilotProvider({
  children,
  engagementId,
  engagementName,
  phaseName = 'Gap Assessment',
}: {
  children: React.ReactNode
  engagementId?: string
  engagementName?: string
  phaseName?: string
}) {
  const { user } = useAuth()
  const [isOpen, setIsOpen] = useState(false)
  const [prefillCommand, setPrefillCommand] = useState('')
  const [context, setContext] = useState<CopilotRuntimeContext>({
    engagementId,
    engagementName,
    phaseName,
  })

  useEffect(() => {
    setContext(prev => ({
      ...prev,
      engagementId,
      engagementName,
      phaseName,
    }))
  }, [engagementId, engagementName, phaseName])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setIsOpen(true)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const value = useMemo<CopilotContextValue>(() => ({
    isOpen,
    context,
    openCopilot: (prefill?: string) => {
      if (prefill) setPrefillCommand(prefill)
      setIsOpen(true)
    },
    closeCopilot: () => {
      setIsOpen(false)
      setPrefillCommand('')
    },
    setRuntimeContext: (patch: Partial<CopilotRuntimeContext>) => {
      setContext(prev => ({ ...prev, ...patch }))
    },
    prefillCommand,
  }), [context, isOpen, prefillCommand])

  return (
    <CopilotContext.Provider value={value}>
      {children}
      {user && <CopilotTriggerButton onClick={() => setIsOpen(true)} />}
      {user && (
        <CopilotCommandBar
          isOpen={isOpen}
          context={context}
          role={user.role}
          prefillCommand={prefillCommand}
          onClose={() => {
            setIsOpen(false)
            setPrefillCommand('')
          }}
        />
      )}
    </CopilotContext.Provider>
  )
}

export function useCopilotContext() {
  const ctx = useContext(CopilotContext)
  if (!ctx) throw new Error('useCopilotContext must be used inside CopilotProvider')
  return ctx
}
