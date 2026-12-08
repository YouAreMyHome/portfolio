import { useState, useEffect, useRef } from 'react'
import { Send } from 'lucide-react'
import useStore from '../../../store/useStore'
import { eventBus, APP_EVENTS, emitSound } from '../../../utils/eventBus'

const QUICK_EMOTES = ['👋', '🔥', '💻']

export default function BBSChatApp() {
  const cloudStatus = useStore((state) => state.cloudStatus)
  const onlineCount = useStore((state) => state.onlineCount)
  const [messages, setMessages] = useState([
    {
      id: 'sys_welcome',
      author: 'SYSTEM',
      text: 'Welcome to PixelRoom BBS v2.0 (#lobby). Messages sync live when Supabase Realtime is active.',
      at: Date.now(),
      isSystem: true,
    },
  ])
  const [draft, setDraft] = useState('')
  const listRef = useRef(null)

  useEffect(() => {
    let mounted = true
    import('../../../services/realtimeService')
      .then(({ recentChatMessages }) => {
        if (!mounted || !Array.isArray(recentChatMessages) || recentChatMessages.length === 0) return
        setMessages((prev) => {
          const seen = new Set(prev.map((m) => m.id))
          const extras = recentChatMessages.filter((m) => !seen.has(m.id))
          return extras.length > 0 ? [...prev, ...extras].slice(-45) : prev
        })
      })
      .catch(() => {})

    const unsub = eventBus.on(APP_EVENTS.BBS_CHAT_MESSAGE, (msg) => {
      if (!msg || !msg.id) return
      setMessages((prev) => {
        if (prev.some((m) => m.id === msg.id)) return prev
        return [...prev, msg].slice(-45)
      })
    })

    return () => {
      mounted = false
      unsub()
    }
  }, [])

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight
    }
  }, [messages])

  const sendMessage = (e) => {
    e.preventDefault()
    const clean = draft.trim()
    if (!clean) return
    emitSound('click')
    setDraft('')
    import('../../../services/realtimeService')
      .then(({ realtimeService }) => {
        realtimeService.broadcastChatMessage(clean)
      })
      .catch(() => {})
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        background: '#0b1020',
        color: '#e2e8f0',
        fontFamily: "'Courier New', monospace",
        fontSize: '12px',
      }}
    >
      {/* Top BBS Status Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '6px 10px',
          background: '#162036',
          borderBottom: '1px solid #334155',
          fontSize: '11px',
        }}
      >
        <span style={{ color: '#38bdf8', fontWeight: 700 }}>BBS // #pixel-room-lobby</span>
        <span style={{ color: cloudStatus === 'live' ? '#4ade80' : '#fbbf24', fontWeight: 700 }}>
          {cloudStatus === 'live' ? `● LIVE (${onlineCount})` : '○ LOCAL ECHO'}
        </span>
      </div>

      {/* Chat Log */}
      <div
        ref={listRef}
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '8px 10px',
          display: 'flex',
          flexDirection: 'column',
          gap: '5px',
        }}
      >
        {messages.map((m) => {
          const timeStr = new Date(m.at || Date.now()).toLocaleTimeString('vi-VN', {
            hour: '2-digit',
            minute: '2-digit',
          })
          return (
            <div key={m.id} style={{ lineHeight: 1.4, wordBreak: 'break-word' }}>
              <span style={{ color: '#64748b', marginRight: 6 }}>[{timeStr}]</span>
              <span
                style={{
                  color: m.isSystem ? '#fbbf24' : m.isSelf ? '#4ade80' : '#38bdf8',
                  fontWeight: 700,
                  marginRight: 6,
                }}
              >
                &lt;{m.author}&gt;
              </span>
              <span style={{ color: m.isSystem ? '#fde68a' : '#f1f5f9' }}>{m.text}</span>
            </div>
          )
        })}
      </div>

      {/* Quick Emotes & Input */}
      <form
        onSubmit={sendMessage}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          padding: '6px 8px',
          background: '#111827',
          borderTop: '1px solid #334155',
        }}
      >
        {QUICK_EMOTES.map((em) => (
          <button
            key={em}
            type="button"
            onClick={() => setDraft((prev) => `${prev}${em}`)}
            style={{
              background: '#1e293b',
              border: '1px solid #475569',
              borderRadius: '3px',
              padding: '3px 5px',
              cursor: 'pointer',
              fontSize: '12px',
            }}
          >
            {em}
          </button>
        ))}

        <input
          type="text"
          maxLength={180}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Say hi to #lobby..."
          style={{
            flex: 1,
            minWidth: 0,
            background: '#090d16',
            color: '#f8fafc',
            border: '1px solid #475569',
            padding: '5px 8px',
            fontFamily: 'inherit',
            fontSize: '12px',
            outline: 'none',
          }}
        />

        <button
          type="submit"
          style={{
            background: '#2563eb',
            color: '#ffffff',
            border: '1px solid #60a5fa',
            padding: '5px 9px',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            fontWeight: 700,
            fontSize: '11px',
            cursor: 'pointer',
          }}
        >
          <Send size={12} />
          <span>Send</span>
        </button>
      </form>
    </div>
  )
}
