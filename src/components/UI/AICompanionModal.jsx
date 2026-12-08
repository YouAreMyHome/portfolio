import { memo, useState, useEffect, useRef } from 'react'
import { Bot, Send, X, Sparkles } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import useStore from '../../store/useStore'
import { askPortfolioCompanion, isEdgeAIConfigured } from '../../services/aiCompanionService'
import { emitSound } from '../../utils/eventBus'
import './AICompanionModal.css'

function AICompanionModal() {
  const { t, i18n } = useTranslation()
  const showAICompanion = useStore((state) => state.showAICompanion)
  const closeAICompanion = useStore((state) => state.closeAICompanion)
  const setActivePanel = useStore((state) => state.setActivePanel)
  const openCustomizer = useStore((state) => state.openCustomizer)
  const toggleCatLaserMode = useStore((state) => state.toggleCatLaserMode)
  const openQuickCV = useStore((state) => state.openQuickCV)
  const isNightMode = useStore((state) => state.isNightMode)
  const lightingPreset = useStore((state) => state.lightingPreset)
  const discoveredIds = useStore((state) => state.discoveredIds)
  const collectedIds = useStore((state) => state.collectedIds)
  const collectedShards = useStore((state) => state.collectedShards)

  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [thinking, setThinking] = useState(false)
  const listRef = useRef(null)
  const edgeConnected = isEdgeAIConfigured()

  useEffect(() => {
    if (showAICompanion && messages.length === 0) {
      setMessages([
        {
          id: 'ai_welcome',
          role: 'assistant',
          text: t('game.ai.welcome'),
          actions: [],
        },
      ])
    }
  }, [showAICompanion, messages.length, t])

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight
    }
  }, [messages, thinking])

  if (!showAICompanion) return null

  const activePreset = isNightMode ? 'night' : lightingPreset || 'morning'
  const isDark =
    isNightMode || activePreset === 'rainy' || activePreset === 'sunset' || activePreset === 'aurora'

  const sendPrompt = async (rawText) => {
    const clean = String(rawText || '').trim()
    if (!clean || thinking) return
    emitSound('click')
    setInput('')
    setMessages((prev) => [...prev, { id: `u_${Date.now()}`, role: 'user', text: clean }])
    setThinking(true)

    const res = await askPortfolioCompanion({
      message: clean,
      lang: i18n.language === 'en' ? 'en' : 'vi',
      storeSnapshot: {
        discoveredCount: discoveredIds.length,
        relicsCount: collectedIds.length,
        shardsCount: collectedShards.length,
      },
    })

    setMessages((prev) => [
      ...prev,
      {
        id: `a_${Date.now()}`,
        role: 'assistant',
        text: res.reply,
        actions: res.actions || [],
      },
    ])
    setThinking(false)
  }

  const handleAction = (act) => {
    emitSound('click')
    if (act.type === 'quickcv') {
      closeAICompanion()
      openQuickCV()
    } else if (act.type === 'panel' && act.target) {
      closeAICompanion()
      setActivePanel(act.target)
    } else if (act.type === 'customizer') {
      closeAICompanion()
      openCustomizer()
    } else if (act.type === 'laser') {
      toggleCatLaserMode()
      closeAICompanion()
    }
  }

  const quickChips = [
    t('game.ai.chip_projects'),
    t('game.ai.chip_skills'),
    t('game.ai.chip_contact'),
    t('game.ai.chip_secrets'),
  ]

  return (
    <div className={`ai-companion-panel ${isDark ? 'dark' : ''}`}>
      <div className="ai-companion-header">
        <div className="ai-companion-title-wrap">
          <div className="ai-companion-avatar">
            <Bot size={16} />
          </div>
          <div>
            <div className="ai-companion-title">{t('game.ai.title')}</div>
            <div className="ai-companion-sub">
              <Sparkles size={10} />
              <span>{edgeConnected ? t('game.ai.mode_edge') : t('game.ai.mode_local')}</span>
            </div>
          </div>
        </div>
        <button
          type="button"
          className="ai-companion-close"
          onClick={closeAICompanion}
          aria-label="Close"
        >
          <X size={15} />
        </button>
      </div>

      <div className="ai-companion-messages" ref={listRef}>
        {messages.map((msg) => (
          <div key={msg.id} className={`ai-msg ${msg.role}`}>
            <div className="ai-msg-bubble">{msg.text}</div>
            {Array.isArray(msg.actions) && msg.actions.length > 0 && (
              <div className="ai-msg-actions">
                {msg.actions.map((act, idx) => (
                  <button
                    key={`${act.type}-${idx}`}
                    type="button"
                    className="ai-action-pill"
                    onClick={() => handleAction(act)}
                  >
                    {t(act.labelKey)}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
        {thinking && <div className="ai-msg assistant"><div className="ai-msg-bubble">...</div></div>}
      </div>

      <div className="ai-quick-chips">
        {quickChips.map((chip) => (
          <button
            key={chip}
            type="button"
            className="ai-chip-btn"
            onClick={() => sendPrompt(chip)}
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
        <input
          type="text"
          className="ai-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t('game.ai.placeholder')}
          maxLength={220}
        />
        <button type="submit" className="ai-send-btn" disabled={thinking || !input.trim()}>
          <Send size={14} />
        </button>
      </form>
    </div>
  )
}

export default memo(AICompanionModal)
