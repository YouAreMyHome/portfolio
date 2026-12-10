import { memo, useState, useEffect, useRef, useCallback } from 'react'
import {
  Bot,
  Send,
  X,
  Sparkles,
  RotateCcw,
  Copy,
  Check,
  Maximize2,
  Minimize2,
  Wand2,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import useStore from '../../store/useStore'
import { askPortfolioCompanion, isEdgeAIConfigured } from '../../services/aiCompanionService'
import { LANDMARK_MAP } from '../../data/explorationData'
import { emitSound, emitGameWalkTo } from '../../utils/eventBus'
import { selectIsStudioDark } from '../../utils/uiLayoutState'
import './AICompanionModal.css'

const SESSION_KEY = 'pixel_room_ai_chat_v2'

function formatTimeStamp(ts) {
  try {
    const d = new Date(ts || Date.now())
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  } catch {
    return ''
  }
}

function makeWelcomeMessage(t) {
  return {
    id: 'ai_welcome',
    role: 'assistant',
    text: t('game.ai.welcome'),
    createdAt: Date.now(),
    actions: [
      { type: 'quickcv', labelKey: 'game.ai.action_open_quickcv' },
      { type: 'panel', target: 'projects', labelKey: 'game.ai.action_open_projects' },
    ],
    followUps: [
      t('game.ai.chip_projects'),
      t('game.ai.chip_skills'),
      t('game.ai.chip_contact'),
      t('game.ai.chip_secrets'),
      t('game.ai.chip_tour'),
      t('game.ai.chip_night'),
    ],
  }
}

function loadSessionMessages(t) {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed
      }
    }
  } catch {
    // Ignore storage read issues
  }
  return [makeWelcomeMessage(t)]
}

/**
 * Pure React inline markdown renderer (bold, inline code, safe URLs).
 */
function renderInlineSegments(line, lineIdx) {
  const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`|https?:\/\/[^\s)]+)/g
  const parts = line.split(tokenRegex)
  return parts.map((part, idx) => {
    if (!part) return null
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={`${lineIdx}-${idx}`}>{part.slice(2, -2)}</strong>
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code key={`${lineIdx}-${idx}`} className="ai-inline-code">
          {part.slice(1, -1)}
        </code>
      )
    }
    if (/^https?:\/\//.test(part)) {
      return (
        <a
          key={`${lineIdx}-${idx}`}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className="ai-inline-link"
        >
          {part}
        </a>
      )
    }
    return <span key={`${lineIdx}-${idx}`}>{part}</span>
  })
}

function renderFormattedText(text) {
  const lines = String(text || '').split('\n')
  return lines.map((line, i) => (
    <span key={i} className="ai-msg-line">
      {renderInlineSegments(line, i)}
      {i < lines.length - 1 && <br />}
    </span>
  ))
}

function AICompanionModal() {
  const { t, i18n } = useTranslation()
  const showAICompanion = useStore((state) => state.showAICompanion)
  const closeAICompanion = useStore((state) => state.closeAICompanion)
  const setActivePanel = useStore((state) => state.setActivePanel)
  const openCustomizer = useStore((state) => state.openCustomizer)
  const toggleCatLaserMode = useStore((state) => state.toggleCatLaserMode)
  const openQuickCV = useStore((state) => state.openQuickCV)
  const setLightingPreset = useStore((state) => state.setLightingPreset)
  const toggleBalconyWithTransition = useStore((state) => state.toggleBalconyWithTransition)
  const toggleRecordPlayer = useStore((state) => state.toggleRecordPlayer)
  const startExpressTour = useStore((state) => state.startExpressTour)
  const openGuestbook = useStore((state) => state.openGuestbook)
  const openPhotoMode = useStore((state) => state.openPhotoMode)
  const setShowPortfolioOS = useStore((state) => state.setShowPortfolioOS)
  const openJournal = useStore((state) => state.openJournal)
  const gameMode = useStore((state) => state.gameMode)
  const setGameMode = useStore((state) => state.setGameMode)

  const isDark = useStore(selectIsStudioDark)
  const discoveredIds = useStore((state) => state.discoveredIds)
  const collectedIds = useStore((state) => state.collectedIds)
  const collectedShards = useStore((state) => state.collectedShards)

  const [messages, setMessages] = useState(() => loadSessionMessages(t))
  const [input, setInput] = useState('')
  const [thinking, setThinking] = useState(false)
  const [isExpanded, setIsExpanded] = useState(false)
  const [copiedId, setCopiedId] = useState(null)

  const listRef = useRef(null)
  const inputRef = useRef(null)
  const edgeConnected = isEdgeAIConfigured()

  // Sync welcome text cleanly when user switches VI <-> EN before asking questions
  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].id === 'ai_welcome') {
        return [makeWelcomeMessage(t)]
      }
      return prev
    })
  }, [i18n.language, t])

  // Persist messages to sessionStorage
  useEffect(() => {
    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(messages.slice(-24)))
    } catch {
      // Ignore storage quota / private mode
    }
  }, [messages])

  // Scroll to bottom when messages or typing state changes
  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight
    }
  }, [messages, thinking, showAICompanion])

  // Focus input when opened on desktop
  useEffect(() => {
    if (showAICompanion && typeof window !== 'undefined' && window.innerWidth > 768) {
      const timer = setTimeout(() => inputRef.current?.focus(), 60)
      return () => clearTimeout(timer)
    }
    return undefined
  }, [showAICompanion])

  const executeRoomCommand = useCallback(
    (cmd, { fromActionButton = false } = {}) => {
      if (!cmd || !cmd.type) return false
      switch (cmd.type) {
        case 'lighting':
          if (cmd.target) {
            setLightingPreset(cmd.target)
            return true
          }
          return false
        case 'walk': {
          const lm = LANDMARK_MAP[cmd.target]
          if (!lm) return false
          if (gameMode !== 'explore') setGameMode('explore')
          emitGameWalkTo({
            x: lm.standPos[0],
            z: lm.standPos[1],
            lookAt: lm.lookAt,
          })
          return true
        }
        case 'balcony':
          if (fromActionButton) closeAICompanion()
          toggleBalconyWithTransition()
          return true
        case 'music':
          toggleRecordPlayer()
          return true
        case 'tour_express':
          closeAICompanion()
          startExpressTour()
          return true
        case 'laser':
          toggleCatLaserMode()
          if (fromActionButton) closeAICompanion()
          return true
        case 'quickcv':
          closeAICompanion()
          openQuickCV()
          return true
        case 'panel':
          if (cmd.target) {
            closeAICompanion()
            setActivePanel(cmd.target)
            return true
          }
          return false
        case 'customizer':
          closeAICompanion()
          openCustomizer()
          return true
        case 'guestbook':
          closeAICompanion()
          openGuestbook()
          return true
        case 'photo':
          closeAICompanion()
          openPhotoMode()
          return true
        case 'os':
          closeAICompanion()
          setShowPortfolioOS(true)
          return true
        case 'journal':
          closeAICompanion()
          openJournal('codex')
          return true
        default:
          return false
      }
    },
    [
      closeAICompanion,
      gameMode,
      openCustomizer,
      openGuestbook,
      openJournal,
      openPhotoMode,
      openQuickCV,
      setActivePanel,
      setGameMode,
      setLightingPreset,
      setShowPortfolioOS,
      startExpressTour,
      toggleBalconyWithTransition,
      toggleCatLaserMode,
      toggleRecordPlayer,
    ]
  )

  if (!showAICompanion) return null

  const sendPrompt = async (rawText, { isQuickChip = false } = {}) => {
    const clean = String(rawText || '').trim()
    if (!clean || thinking) return
    emitSound('click')
    setInput('')

    const userMsg = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: clean,
      createdAt: Date.now(),
    }

    const historySnapshot = messages
      .filter((m) => m.id !== 'ai_welcome')
      .map((m) => ({ role: m.role, text: m.text }))

    setMessages((prev) => [...prev, userMsg])
    setThinking(true)

    const res = await askPortfolioCompanion({
      message: clean,
      lang: i18n.language === 'en' ? 'en' : 'vi',
      history: historySnapshot,
      isQuickChip,
      storeSnapshot: {
        discoveredCount: discoveredIds.length,
        relicsCount: collectedIds.length,
        shardsCount: collectedShards.length,
      },
    })

    const effectApplied = res.effect ? executeRoomCommand(res.effect, { fromActionButton: false }) : false

    setMessages((prev) => [
      ...prev,
      {
        id: `a_${Date.now()}`,
        role: 'assistant',
        text: res.reply,
        mode: res.mode || 'local',
        model: res.model || null,
        createdAt: Date.now(),
        actions: res.actions || [],
        followUps: res.followUps || [],
        effectApplied,
      },
    ])
    setThinking(false)
  }

  const handleAction = (act) => {
    emitSound('click')
    executeRoomCommand(act, { fromActionButton: true })
  }

  const handleResetChat = () => {
    emitSound('click')
    const fresh = [makeWelcomeMessage(t)]
    setMessages(fresh)
    try {
      sessionStorage.removeItem(SESSION_KEY)
    } catch {}
  }

  const handleCopyMessage = (msg) => {
    emitSound('click')
    navigator.clipboard?.writeText(msg.text).catch(() => {})
    setCopiedId(msg.id)
    setTimeout(() => {
      setCopiedId((prev) => (prev === msg.id ? null : prev))
    }, 1600)
  }

  const latestAssistant = [...messages].reverse().find((m) => m.role === 'assistant')
  const quickChips =
    Array.isArray(latestAssistant?.followUps) && latestAssistant.followUps.length > 0
      ? latestAssistant.followUps
      : [
          t('game.ai.chip_projects'),
          t('game.ai.chip_skills'),
          t('game.ai.chip_contact'),
          t('game.ai.chip_secrets'),
          t('game.ai.chip_tour'),
        ]

  return (
    <div className={`ai-companion-panel ${isDark ? 'dark' : ''} ${isExpanded ? 'expanded' : ''}`}>
      <div className="ai-companion-header">
        <div className="ai-companion-title-wrap">
          <div className="ai-companion-avatar">
            <Bot size={16} />
          </div>
          <div className="ai-companion-title-col">
            <div className="ai-companion-title">{t('game.ai.title')}</div>
            <div className="ai-companion-sub">
              <span className={`ai-status-dot ${edgeConnected ? 'edge' : 'local'}`} />
              <Sparkles size={10} />
              <span>{edgeConnected ? t('game.ai.mode_edge') : t('game.ai.mode_local')}</span>
            </div>
          </div>
        </div>

        <div className="ai-header-actions">
          <button
            type="button"
            className="ai-header-btn ai-expand-btn"
            onClick={() => {
              emitSound('click')
              setIsExpanded((prev) => !prev)
            }}
            title={isExpanded ? t('game.ai.collapse') : t('game.ai.expand')}
            aria-label={isExpanded ? t('game.ai.collapse') : t('game.ai.expand')}
          >
            {isExpanded ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          </button>

          <button
            type="button"
            className="ai-header-btn"
            onClick={handleResetChat}
            title={t('game.ai.clear_chat')}
            aria-label={t('game.ai.clear_chat')}
          >
            <RotateCcw size={14} />
          </button>

          <button
            type="button"
            className="ai-header-btn close"
            onClick={closeAICompanion}
            aria-label="Close"
          >
            <X size={15} />
          </button>
        </div>
      </div>

      <div className="ai-companion-messages" ref={listRef}>
        {messages.map((msg) => (
          <div key={msg.id} className={`ai-msg ${msg.role}`}>
            <div className="ai-msg-bubble">{renderFormattedText(msg.text)}</div>

            {msg.role === 'assistant' && msg.effectApplied && (
              <div className="ai-effect-badge">
                <Wand2 size={11} />
                <span>{t('game.ai.effect_applied')}</span>
              </div>
            )}

            {Array.isArray(msg.actions) && msg.actions.length > 0 && (
              <div className="ai-msg-actions">
                {msg.actions.map((act, idx) => (
                  <button
                    key={`${act.type}-${act.target || idx}`}
                    type="button"
                    className="ai-action-pill"
                    onClick={() => handleAction(act)}
                  >
                    {t(act.labelKey)}
                  </button>
                ))}
              </div>
            )}

            {msg.role === 'assistant' && msg.id !== 'ai_welcome' && (
              <div className="ai-msg-meta">
                <span>{formatTimeStamp(msg.createdAt)}</span>
                <span className={`ai-mode-pill ${msg.mode === 'edge' ? 'edge' : ''}`}>
                  {msg.mode === 'edge' && msg.model
                    ? `${t('game.ai.badge_edge')} • ${msg.model}`
                    : t(msg.mode === 'edge' ? 'game.ai.badge_edge' : 'game.ai.badge_local')}
                </span>
                <button
                  type="button"
                  className="ai-copy-btn"
                  onClick={() => handleCopyMessage(msg)}
                  title={t('game.ai.copy')}
                >
                  {copiedId === msg.id ? <Check size={11} /> : <Copy size={11} />}
                  <span>{copiedId === msg.id ? t('game.ai.copied') : t('game.ai.copy')}</span>
                </button>
              </div>
            )}
          </div>
        ))}

        {thinking && (
          <div className="ai-msg assistant">
            <div className="ai-msg-bubble ai-typing-bubble" aria-label={t('game.ai.thinking')}>
              <span className="ai-typing-dot" />
              <span className="ai-typing-dot" />
              <span className="ai-typing-dot" />
            </div>
          </div>
        )}
      </div>

      <div className="ai-quick-chips">
        {quickChips.map((chip) => (
          <button
            key={chip}
            type="button"
            className="ai-chip-btn"
            disabled={thinking}
            onClick={() => sendPrompt(chip, { isQuickChip: true })}
          >
            {chip}
          </button>
        ))}
      </div>

      <form
        className="ai-input-row"
        onSubmit={(e) => {
          e.preventDefault()
          sendPrompt(input)
        }}
      >
        <div className="ai-input-wrap">
          <input
            ref={inputRef}
            type="text"
            className="ai-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t('game.ai.placeholder')}
            maxLength={280}
          />
          {input.length > 200 && (
            <span className="ai-char-count">{input.length}/280</span>
          )}
        </div>
        <button
          type="submit"
          className="ai-send-btn"
          disabled={thinking || !input.trim()}
          aria-label="Send"
        >
          <Send size={14} />
        </button>
      </form>
    </div>
  )
}

export default memo(AICompanionModal)
