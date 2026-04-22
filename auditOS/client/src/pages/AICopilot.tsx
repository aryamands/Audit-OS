import { useState, useRef, useEffect, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  action?: {
    type: string
    label: string
    params: Record<string, any>
  }
  timestamp: Date
  loading?: boolean
}

const SUGGESTED_PROMPTS = [
  "What's our current compliance status?",
  "Which controls are non-compliant?",
  "What should I focus on next?",
  "Summarise all open flags",
  "Which risks are critical?",
  "Draft an observation for A.5.3",
  "How many NCRs are still open?",
  "Give me a KPMG-style executive summary",
]

const ACTION_COLORS: Record<string, string> = {
  UPDATE_CONTROL_REMARKS: 'bg-blue-50 border-blue-200 text-blue-800',
  UPDATE_CONTROL_STATUS: 'bg-amber-50 border-amber-200 text-amber-800',
  CREATE_NCR: 'bg-red-50 border-red-200 text-red-800',
  RESOLVE_FLAG: 'bg-green-50 border-green-200 text-green-800',
  NAVIGATE: 'bg-[#EEF2FF] border-[#BFD0FF] text-[#00338D]',
}

function parseContent(text: string) {
  // Replace <draft>...</draft> with styled blocks
  const parts = text.split(/(<draft>[\s\S]*?<\/draft>)/g)
  return parts.map((part, i) => {
    if (part.startsWith('<draft>')) {
      const inner = part.slice(7, -8)
      return (
        <div key={i} className="my-2 bg-[#F0F4FF] border border-[#BFD0FF] rounded-lg p-3 relative group">
          <div className="text-[10px] font-semibold text-[#00338D] uppercase tracking-wider mb-1.5 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-[#00338D] inline-block" />
            AI Draft — click to copy
          </div>
          <pre className="text-[12.5px] text-[#1A1A1A] whitespace-pre-wrap font-sans">{inner}</pre>
          <button
            onClick={() => navigator.clipboard.writeText(inner)}
            className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity text-[10px] bg-[#00338D] text-white px-2 py-0.5 rounded"
          >
            Copy
          </button>
        </div>
      )
    }
    // Render markdown-ish formatting
    return <MarkdownText key={i} text={part} />
  })
}

function MarkdownText({ text }: { text: string }) {
  const lines = text.split('\n')
  return (
    <div className="space-y-0.5">
      {lines.map((line, i) => {
        if (line.startsWith('**') && line.endsWith('**')) {
          return <p key={i} className="font-semibold text-[#1A1A1A]">{line.slice(2, -2)}</p>
        }
        // Bold inline **text**
        const parts = line.split(/(\*\*[^*]+\*\*)/g)
        const rendered = parts.map((p, j) =>
          p.startsWith('**') ? <strong key={j}>{p.slice(2, -2)}</strong> : p
        )
        return <p key={i} className={line.startsWith('- ') || line.startsWith('🎯') ? 'ml-0' : ''}>{rendered}</p>
      })}
    </div>
  )
}

export function AICopilot() {
  const { engagementId } = useParams<{ engagementId: string }>()
  const { user } = useAuth()
  const navigate = useNavigate()
  const sendingRef = useRef(false)
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: `Hello${user?.name ? ` ${user.name.split(' ')[0]}` : ''}! I'm AuditOS AI — your intelligent ISO 27001:2022 audit assistant.\n\nI have live access to this engagement's controls, risks, NCRs, flags, and policies. Ask me anything or try a suggestion below.`,
      timestamp: new Date(),
    }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function send(text?: string) {
    const msg = (text ?? input).trim()
    if (!msg || loading || sendingRef.current) return
    sendingRef.current = true
    setInput('')

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: msg,
      timestamp: new Date(),
    }

    const loadingMsg: Message = {
      id: 'loading',
      role: 'assistant',
      content: '',
      timestamp: new Date(),
      loading: true,
    }

    setMessages(prev => [...prev, userMsg, loadingMsg])
    setLoading(true)

    const history = messages
      .filter(m => !m.loading && m.id !== 'welcome')
      .map(m => ({ role: m.role, content: m.content }))

    try {
      const res = await fetch('/api/copilot/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ engagementId, message: msg, history }),
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Request failed')

      const aiMsg: Message = {
        id: Date.now().toString() + '_ai',
        role: 'assistant',
        content: data.message,
        action: data.action,
        timestamp: new Date(),
      }

      setMessages(prev => prev.filter(m => m.id !== 'loading').concat(aiMsg))
    } catch (err: any) {
      const errMsg: Message = {
        id: Date.now().toString() + '_err',
        role: 'assistant',
        content: `Sorry, I encountered an error: ${err.message}. Please try again.`,
        timestamp: new Date(),
      }
      setMessages(prev => prev.filter(m => m.id !== 'loading').concat(errMsg))
    } finally {
      setLoading(false)
      sendingRef.current = false
      inputRef.current?.focus()
    }
  }

  function handleKey(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      send()
    }
  }

  async function executeAction(action: Message['action']) {
    if (!action) return
    if (action.type === 'NAVIGATE') {
      navigate(`/engagement/${engagementId}/${action.params.page}`)
      return
    }
    if (action.type === 'UPDATE_CONTROL_REMARKS') {
      const res = await fetch(`/api/controls/${action.params.controlId}/response`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ engagementId, auditorRemarks: action.params.draftText || '' }),
      })
      if (res.ok) {
        setMessages(prev => [...prev, {
          id: Date.now().toString(),
          role: 'assistant',
          content: `✅ Done — observation inserted into **${action.params.controlRef}**. You can view and edit it in the Checklist.`,
          timestamp: new Date(),
        }])
      }
    } else if (action.type === 'UPDATE_CONTROL_STATUS') {
      const res = await fetch(`/api/controls/${action.params.controlId}/response`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ engagementId, status: action.params.status }),
      })
      if (res.ok) {
        setMessages(prev => [...prev, {
          id: Date.now().toString(),
          role: 'assistant',
          content: `✅ **${action.params.controlRef}** has been marked as **${action.params.status.replace('_', ' ')}**.`,
          timestamp: new Date(),
        }])
      }
    }
  }

  return (
    <div className="flex flex-col h-screen bg-[#F4F6FB]">
      {/* Header */}
      <div className="bg-white border-b border-[#E5EAF2] px-6 py-3 flex items-center gap-3 shrink-0">
        <div className="w-8 h-8 rounded-lg bg-[#00338D] flex items-center justify-center">
          <span className="text-white text-[14px]">✦</span>
        </div>
        <div>
          <h1 className="text-[14px] font-semibold text-[#1A1A1A]">AuditOS AI</h1>
          <p className="text-[11px] text-gray-400">Live engagement data · ISO 27001:2022 assistant</p>
        </div>
        <div className="ml-auto flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-green-400 inline-block" />
          <span className="text-[11px] text-gray-500">Connected</span>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
        {messages.map(msg => (
          <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            {msg.role === 'assistant' && (
              <div className="w-6 h-6 rounded-full bg-[#00338D] flex items-center justify-center shrink-0 mr-2 mt-0.5">
                <span className="text-white text-[10px]">✦</span>
              </div>
            )}
            <div className={`max-w-[72%] ${msg.role === 'user' ? 'order-1' : ''}`}>
              {msg.loading ? (
                <div className="bg-white border border-[#E5EAF2] rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm">
                  <div className="flex gap-1 items-center h-4">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#00338D] animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-1.5 h-1.5 rounded-full bg-[#00338D] animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-1.5 h-1.5 rounded-full bg-[#00338D] animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              ) : msg.role === 'user' ? (
                <div className="bg-[#00338D] text-white rounded-2xl rounded-tr-sm px-4 py-2.5 text-[13px] leading-relaxed">
                  {msg.content}
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="bg-white border border-[#E5EAF2] rounded-2xl rounded-tl-sm px-4 py-3 text-[13px] text-[#1A1A1A] leading-relaxed shadow-sm">
                    {parseContent(msg.content)}
                  </div>
                  {msg.action && msg.action.type !== 'NONE' && (
                    <div className={`border rounded-xl px-3 py-2.5 flex items-center justify-between ${ACTION_COLORS[msg.action.type] || 'bg-gray-50 border-gray-200'}`}>
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wide opacity-70 mb-0.5">Suggested Action</p>
                        <p className="text-[12.5px] font-medium">{msg.action.label}</p>
                      </div>
                      <button
                        onClick={() => executeAction(msg.action)}
                        className="ml-4 text-[12px] font-semibold bg-white bg-opacity-70 hover:bg-opacity-100 border border-current border-opacity-30 rounded-lg px-3 py-1.5 transition-all"
                      >
                        Apply
                      </button>
                    </div>
                  )}
                </div>
              )}
              <p className="text-[10px] text-gray-400 mt-1 px-1">
                {msg.timestamp.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Suggested prompts — shown until first user message */}
      {messages.filter(m => m.role === 'user').length === 0 && (
        <div className="px-6 pb-3 flex flex-wrap gap-2">
          {SUGGESTED_PROMPTS.map(p => (
            <button
              key={p}
              onClick={() => send(p)}
              className="text-[12px] bg-white border border-[#E5EAF2] text-gray-600 hover:border-[#00338D] hover:text-[#00338D] rounded-full px-3 py-1.5 transition-colors"
            >
              {p}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <div className="bg-white border-t border-[#E5EAF2] px-4 py-3 shrink-0">
        <div className="flex items-end gap-2 bg-[#F4F6FB] rounded-xl border border-[#E5EAF2] px-3 py-2 focus-within:border-[#00338D] transition-colors">
          <textarea
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Ask anything about this engagement…"
            rows={1}
            className="flex-1 bg-transparent text-[13px] text-[#1A1A1A] placeholder-gray-400 resize-none outline-none max-h-32 leading-relaxed"
            style={{ minHeight: '22px' }}
          />
          <button
            onClick={() => send()}
            disabled={!input.trim() || loading}
            className="w-7 h-7 rounded-lg bg-[#00338D] text-white flex items-center justify-center disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#002070] transition-colors shrink-0"
          >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path d="M1 11L11 1M11 1H4M11 1V8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
        </div>
        <p className="text-[10px] text-gray-400 text-center mt-1.5">
          Press Enter to send · Shift+Enter for new line · AI responses are suggestions only
        </p>
      </div>
    </div>
  )
}
