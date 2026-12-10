import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Send, Pin, Sparkles, MessageSquareHeart } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import useStore from '../../store/useStore'
import dataService from '../../services/dataService'
import { useSounds } from '../../utils/useSounds'
import { eventBus, APP_EVENTS } from '../../utils/eventBus'
import { selectIsStudioDark } from '../../utils/uiLayoutState'
import './GuestbookOverlay.css'

const NOTE_COLORS = [
  { key: 'yellow', bg: '#fef08a' },
  { key: 'blue', bg: '#bae6fd' },
  { key: 'pink', bg: '#fbcfe8' },
  { key: 'mint', bg: '#bbf7d0' },
  { key: 'lavender', bg: '#e9d5ff' },
]

export default function GuestbookOverlay() {
  const { t, i18n } = useTranslation()
  const showGuestbook = useStore((state) => state.showGuestbook)
  const closeGuestbook = useStore((state) => state.closeGuestbook)
  const isDark = useStore(selectIsStudioDark)
  const { playClick, playSuccess } = useSounds()

  const [notes, setNotes] = useState([])
  const [loading, setLoading] = useState(true)
  const [authorName, setAuthorName] = useState('')
  const [message, setMessage] = useState('')
  const [selectedColor, setSelectedColor] = useState(NOTE_COLORS[0].bg)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!showGuestbook) return
    let active = true
    setLoading(true)

    dataService.getGuestbookNotes().then((data) => {
      if (active) {
        setNotes(data || [])
        setLoading(false)
      }
    })

    return () => {
      active = false
    }
  }, [showGuestbook])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!message.trim() || submitting) return

    setSubmitting(true)
    playClick()

    try {
      const newNote = await dataService.addGuestbookNote({
        authorName: authorName.trim() || t('guestbook.default_author'),
        message: message.trim(),
        color: selectedColor,
      })

      if (newNote) {
        setNotes((prev) => [newNote, ...prev])
        eventBus.emit(APP_EVENTS.GUESTBOOK_UPDATED, newNote)
        setMessage('')
        playSuccess()
      }
    } catch (err) {
      console.error('Guestbook submit error:', err)
    } finally {
      setSubmitting(false)
    }
  }

  if (!showGuestbook) return null

  return (
    <AnimatePresence>
      <div
        className={`guestbook-backdrop ${isDark ? 'dark' : ''}`}
        onClick={closeGuestbook}
      >
        <motion.div
          initial={{ scale: 0.94, opacity: 0, y: 16 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.94, opacity: 0, y: 16 }}
          className={`guestbook-modal ${isDark ? 'dark' : ''}`}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="guestbook-header">
            <div className="guestbook-title-group">
              <div className="guestbook-icon-box">
                <MessageSquareHeart size={20} />
              </div>
              <div>
                <h2 className="guestbook-title">
                  <span>{t('guestbook.title')}</span>
                  <Sparkles size={15} style={{ opacity: 0.8 }} />
                </h2>
                <p className="guestbook-sub">{t('guestbook.subtitle')}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                playClick()
                closeGuestbook()
              }}
              className="guestbook-close"
              aria-label="Close"
            >
              <X size={17} />
            </button>
          </div>

          <div className="guestbook-form-wrap">
            <form onSubmit={handleSubmit} className="guestbook-form">
              <div className="guestbook-form-top">
                <input
                  type="text"
                  placeholder={t('guestbook.name_placeholder')}
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  maxLength={30}
                  className="guestbook-input"
                />

                <div className="guestbook-color-picker">
                  <span className="guestbook-color-label">{t('guestbook.color_label')}</span>
                  {NOTE_COLORS.map((c) => (
                    <button
                      key={c.bg}
                      type="button"
                      onClick={() => setSelectedColor(c.bg)}
                      className={`guestbook-color-dot ${selectedColor === c.bg ? 'active' : ''}`}
                      style={{ backgroundColor: c.bg }}
                      title={t(`guestbook.colors.${c.key}`)}
                    />
                  ))}
                </div>
              </div>

              <div className="guestbook-form-bottom">
                <input
                  type="text"
                  placeholder={t('guestbook.message_placeholder')}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  maxLength={150}
                  required
                  className="guestbook-input"
                />
                <button
                  type="submit"
                  disabled={submitting || !message.trim()}
                  className="guestbook-submit"
                >
                  <Send size={14} />
                  <span>{t('guestbook.submit_btn')}</span>
                </button>
              </div>
            </form>
          </div>

          <div className="guestbook-board">
            {loading ? (
              <div className="guestbook-empty">{t('guestbook.loading')}</div>
            ) : notes.length === 0 ? (
              <div className="guestbook-empty">
                <Pin size={28} />
                <span>{t('guestbook.empty')}</span>
              </div>
            ) : (
              <div className="guestbook-grid">
                {notes.map((note, index) => {
                  const rotation = ((index % 5) - 2) * 1.3
                  return (
                    <motion.div
                      key={note.id || index}
                      initial={{ scale: 0.9, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ delay: Math.min(index * 0.03, 0.3) }}
                      style={{
                        backgroundColor: note.color || '#fef08a',
                        transform: `rotate(${rotation}deg)`,
                      }}
                      className="guestbook-note"
                    >
                      <div className="guestbook-pin" />
                      <p className="guestbook-note-msg">{note.message}</p>
                      <div className="guestbook-note-foot">
                        <span style={{ fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 130 }}>
                          ~ {note.author_name}
                        </span>
                        <span>
                          {new Date(note.created_at).toLocaleDateString(
                            i18n.language === 'en' ? 'en-US' : 'vi-VN'
                          )}
                        </span>
                      </div>
                    </motion.div>
                  )
                })}
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}
