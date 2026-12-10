import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Trophy, X, Medal, Gamepad2, Flame, Timer } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import useStore from '../../store/useStore'
import dataService from '../../services/dataService'
import { useSounds } from '../../utils/useSounds'
import { selectIsStudioDark } from '../../utils/uiLayoutState'
import './LeaderboardOverlay.css'

const GAMES = [
  { id: 'snake', name: 'Snake' },
  { id: 'tetris', name: 'Tetris' },
  { id: 'pong', name: 'Pong' },
  { id: 'dino', name: 'Dino Run' },
  { id: 'breakout', name: 'Breakout' },
  { id: 'speedrun', name: 'Speedrun' },
]

function formatRunMs(ms) {
  const totalSec = Math.max(0, Number(ms) || 0) / 1000
  const mins = Math.floor(totalSec / 60)
  const secs = Math.floor(totalSec % 60)
  const cs = Math.floor((totalSec * 100) % 100)
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(cs).padStart(2, '0')}`
}

export default function LeaderboardOverlay() {
  const { t } = useTranslation()
  const showLeaderboard = useStore((state) => state.showLeaderboard)
  const closeLeaderboard = useStore((state) => state.closeLeaderboard)
  const activeLeaderboardGame = useStore((state) => state.activeLeaderboardGame)
  const isDark = useStore(selectIsStudioDark)
  const { playClick } = useSounds()

  const [currentGame, setCurrentGame] = useState(activeLeaderboardGame || 'snake')
  const [scores, setScores] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (activeLeaderboardGame) {
      setCurrentGame(activeLeaderboardGame)
    }
  }, [activeLeaderboardGame])

  useEffect(() => {
    if (!showLeaderboard) return
    let active = true
    setLoading(true)

    const loader =
      currentGame === 'speedrun'
        ? dataService.getSpeedrunLeaderboard()
        : dataService.getGameLeaderboard(currentGame)

    loader.then((data) => {
      if (active) {
        setScores(data || [])
        setLoading(false)
      }
    })

    return () => {
      active = false
    }
  }, [showLeaderboard, currentGame])

  if (!showLeaderboard) return null

  return (
    <AnimatePresence>
      <div
        className={`leaderboard-backdrop ${isDark ? 'dark' : ''}`}
        onClick={closeLeaderboard}
      >
        <motion.div
          initial={{ scale: 0.94, opacity: 0, y: 16 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.94, opacity: 0, y: 16 }}
          className={`leaderboard-modal ${isDark ? 'dark' : ''}`}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="leaderboard-header">
            <div className="leaderboard-title-group">
              <div className="leaderboard-icon-box">
                <Trophy size={20} />
              </div>
              <div>
                <h2 className="leaderboard-title">{t('leaderboard.title')}</h2>
                <p className="leaderboard-sub">{t('leaderboard.subtitle')}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                playClick()
                closeLeaderboard()
              }}
              className="leaderboard-close"
              aria-label="Close"
            >
              <X size={17} />
            </button>
          </div>

          <div className="leaderboard-tabs">
            {GAMES.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => {
                  playClick()
                  setCurrentGame(g.id)
                }}
                className={`leaderboard-tab ${currentGame === g.id ? 'active' : ''}`}
              >
                {g.id === 'speedrun' ? <Timer size={13} /> : <Gamepad2 size={13} />}
                <span>{g.id === 'speedrun' ? t('game.speedrun.tab_label') : g.name}</span>
              </button>
            ))}
          </div>

          <div className="leaderboard-body">
            {loading ? (
              <div className="leaderboard-empty">{t('leaderboard.loading')}</div>
            ) : scores.length === 0 ? (
              <div className="leaderboard-empty">
                <Medal size={28} />
                <span>{t('leaderboard.empty')}</span>
              </div>
            ) : (
              <div className="leaderboard-list">
                {scores.map((item, index) => {
                  const isTop1 = index === 0
                  return (
                    <div
                      key={index}
                      className={`leaderboard-row ${isTop1 ? 'top-1' : ''}`}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                        <div className="leaderboard-rank">{index + 1}</div>
                        <span className="leaderboard-player">{item.player_name}</span>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                        <span className="leaderboard-score">
                          {currentGame === 'speedrun'
                            ? formatRunMs(item.duration_ms)
                            : item.score?.toLocaleString()}
                        </span>
                        {isTop1 && <Flame size={15} style={{ color: isDark ? '#fbbf24' : '#b4532a' }} />}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          <div className="leaderboard-footer">
            <span>{t('leaderboard.footer_hint')}</span>
            <span className="leaderboard-live-tag">{t('leaderboard.auto_update')}</span>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}
