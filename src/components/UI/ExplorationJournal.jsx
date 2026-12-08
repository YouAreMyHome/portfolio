import { useEffect, memo } from 'react'
import {
  X,
  Compass,
  CheckCircle2,
  Lock,
  Sparkles,
  Trophy,
  Target,
  Navigation,
  RotateCcw,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import useStore from '../../store/useStore'
import {
  ROOM_LANDMARKS,
  HIDDEN_COLLECTIBLES,
  ROOM_QUESTS,
  ACHIEVEMENTS,
  ARCADE_TROPHIES,
  STORY_CHAPTERS,
  getExplorerRank,
} from '../../data/explorationData'
import { emitGameWalkTo, emitSound } from '../../utils/eventBus'
import './ExplorationJournal.css'

function ExplorationJournal() {
  const { t } = useTranslation()
  const showJournal = useStore((state) => state.showJournal)
  const closeJournal = useStore((state) => state.closeJournal)
  const journalTab = useStore((state) => state.journalTab)
  const setJournalTab = useStore((state) => state.setJournalTab)
  const discoveredIds = useStore((state) => state.discoveredIds)
  const collectedIds = useStore((state) => state.collectedIds)
  const collectedShards = useStore((state) => state.collectedShards)
  const holoBlueprintUnlocked = useStore((state) => state.holoBlueprintUnlocked)
  const unlockedTrophies = useStore((state) => state.unlockedTrophies)
  const completedQuestIds = useStore((state) => state.completedQuestIds)
  const unlockedAchievements = useStore((state) => state.unlockedAchievements)
  const visitedPresets = useStore((state) => state.visitedPresets)
  const catPetTotal = useStore((state) => state.catPetTotal)
  const tvGamesPlayed = useStore((state) => state.tvGamesPlayed)
  const xp = useStore((state) => state.xp)
  const resetExplorationProgress = useStore((state) => state.resetExplorationProgress)
  const isNightMode = useStore((state) => state.isNightMode)
  const lightingPreset = useStore((state) => state.lightingPreset)

  useEffect(() => {
    if (!showJournal) return
    const onKey = (e) => {
      if (e.key === 'Escape') closeJournal()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [showJournal, closeJournal])

  if (!showJournal) return null

  const activePreset = isNightMode ? 'night' : lightingPreset || 'morning'
  const isDark =
    isNightMode || activePreset === 'rainy' || activePreset === 'sunset' || activePreset === 'aurora'
  const rank = getExplorerRank(xp)

  const handleWalkToLandmark = (lm) => {
    emitSound('click')
    const state = useStore.getState()
    if (state.gameMode !== 'explore') state.setGameMode('explore')
    closeJournal()
    emitGameWalkTo({
      x: lm.standPos[0],
      z: lm.standPos[1],
      lookAt: lm.lookAt,
      onArriveId: lm.id,
    })
  }

  const getQuestProgressText = (q) => {
    if (q.type === 'landmarks') {
      const done = q.requiredLandmarks.filter((id) => discoveredIds.includes(id)).length
      return `${done}/${q.requiredLandmarks.length}`
    }
    if (q.type === 'cat_pet') return `${Math.min(catPetTotal, q.targetCount)}/${q.targetCount}`
    if (q.type === 'tv_arcade') return `${discoveredIds.includes('tv') && tvGamesPlayed >= 1 ? 1 : 0}/1`
    if (q.type === 'presets') {
      const done = q.requiredPresets.filter((p) => visitedPresets.includes(p)).length
      return `${done}/${q.requiredPresets.length}`
    }
    if (q.type === 'collectibles') return `${collectedIds.length}/${q.targetCount}`
    return ''
  }

  return (
    <div className="journal-backdrop" onClick={closeJournal}>
      <div
        className={`journal-modal ${isDark ? 'dark' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="journal-header">
          <div>
            <div style={{ fontSize: 18, fontWeight: 800 }}>
              {rank.badge} {t('game.journal.title')}
            </div>
            <div style={{ fontSize: 12, opacity: 0.72 }}>
              {t(`game.ranks.${rank.id}`)} • {xp} XP • {discoveredIds.length}/{ROOM_LANDMARKS.length}{' '}
              {t('game.journal.tab_codex')}
            </div>
          </div>
          <button
            type="button"
            onClick={closeJournal}
            style={{
              background: 'rgba(148,163,184,0.18)',
              border: 'none',
              borderRadius: 10,
              width: 34,
              height: 34,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'inherit',
              cursor: 'pointer',
            }}
          >
            <X size={18} />
          </button>
        </div>

        <div className="scrapbook-strip">
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            {STORY_CHAPTERS.map((ch) => (
              <span
                key={ch.id}
                className={`scrapbook-dot ${collectedShards.includes(ch.id) ? 'lit' : ''}`}
                title={t(`game.story.chapters.${ch.id}.title`)}
              >
                {ch.emoji}
              </span>
            ))}
          </div>

          <span
            className={`scrapbook-pill ${holoBlueprintUnlocked ? 'unlocked' : ''}`}
            title={holoBlueprintUnlocked ? 'NOVA42' : t('game.cipher.locked_hint')}
          >
            {holoBlueprintUnlocked ? '🔷 NOVA42' : '🔐 📋+🗄️+🌙 → 💻'}
          </span>

          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, marginLeft: 'auto' }}>
            {ARCADE_TROPHIES.map((tr) => (
              <span
                key={tr.id}
                className={`scrapbook-dot ${unlockedTrophies.includes(tr.id) ? 'lit' : ''}`}
                title={`${t(`game.trophies.${tr.id}`)} (${tr.label})`}
              >
                {tr.emoji}
              </span>
            ))}
          </div>
        </div>

        <div className="journal-tabs">
          <button
            type="button"
            className={`journal-tab ${journalTab === 'codex' ? 'active' : ''}`}
            onClick={() => setJournalTab('codex')}
          >
            <Compass size={14} />
            <span>
              {t('game.journal.tab_codex')} ({discoveredIds.length}/{ROOM_LANDMARKS.length})
            </span>
          </button>
          <button
            type="button"
            className={`journal-tab ${journalTab === 'quests' ? 'active' : ''}`}
            onClick={() => setJournalTab('quests')}
          >
            <Target size={14} />
            <span>
              {t('game.journal.tab_quests')} ({completedQuestIds.length}/{ROOM_QUESTS.length})
            </span>
          </button>
          <button
            type="button"
            className={`journal-tab ${journalTab === 'collectibles' ? 'active' : ''}`}
            onClick={() => setJournalTab('collectibles')}
          >
            <Sparkles size={14} />
            <span>
              {t('game.journal.tab_collectibles')} ({collectedIds.length}/{HIDDEN_COLLECTIBLES.length})
            </span>
          </button>
          <button
            type="button"
            className={`journal-tab ${journalTab === 'achievements' ? 'active' : ''}`}
            onClick={() => setJournalTab('achievements')}
          >
            <Trophy size={14} />
            <span>
              {t('game.journal.tab_achievements')} ({unlockedAchievements.length}/{ACHIEVEMENTS.length})
            </span>
          </button>
        </div>

        <div className="journal-body">
          {journalTab === 'codex' && (
            <div className="journal-grid">
              {ROOM_LANDMARKS.map((lm) => {
                const discovered = discoveredIds.includes(lm.id)
                return (
                  <div key={lm.id} className={`stamp-card ${discovered ? 'done' : ''}`}>
                    <div className="stamp-top">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span className="stamp-badge">{discovered ? lm.emoji : '❔'}</span>
                        <div>
                          <div className="stamp-cat">{t(`game.categories.${lm.category}`)}</div>
                          <div style={{ fontWeight: 700, fontSize: 13 }}>
                            {discovered ? t(`game.landmarks.${lm.id}.title`) : '???'}
                          </div>
                        </div>
                      </div>
                      {discovered ? (
                        <CheckCircle2 size={16} color="#10b981" />
                      ) : (
                        <Lock size={14} opacity={0.45} />
                      )}
                    </div>
                    <button
                      type="button"
                      className="journal-walk-btn"
                      onClick={() => handleWalkToLandmark(lm)}
                    >
                      <Navigation size={12} />
                      <span>{t('game.journal.go_to')}</span>
                    </button>
                  </div>
                )
              })}
            </div>
          )}

          {journalTab === 'quests' && (
            <div className="journal-grid">
              {ROOM_QUESTS.map((q) => {
                const done = completedQuestIds.includes(q.id)
                return (
                  <div key={q.id} className={`journal-card ${done ? 'done' : ''}`}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{ fontWeight: 700, fontSize: 13.5 }}>
                        {t(`game.quests.${q.id}.title`)}
                      </span>
                      <span style={{ fontSize: 11, fontWeight: 700, color: done ? '#10b981' : '#f59e0b' }}>
                        {getQuestProgressText(q)}
                      </span>
                    </div>
                    <p style={{ fontSize: 12, opacity: 0.8, lineHeight: 1.45, margin: 0 }}>
                      {t(`game.quests.${q.id}.desc`)}
                    </p>
                    <div style={{ fontSize: 11, fontWeight: 700, opacity: 0.7 }}>+{q.xp} XP</div>
                  </div>
                )
              })}
            </div>
          )}

          {journalTab === 'collectibles' && (
            <>
              <div className="journal-grid">
                {HIDDEN_COLLECTIBLES.map((item) => {
                  const found = collectedIds.includes(item.id)
                  return (
                    <div key={item.id} className={`journal-card ${found ? 'done' : ''}`}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ fontWeight: 700, fontSize: 13.5 }}>
                          <span
                            style={{
                              display: 'inline-block',
                              width: 10,
                              height: 10,
                              borderRadius: 3,
                              background: item.color,
                              marginRight: 6,
                            }}
                          />
                          {found ? t(`game.collectibles.${item.id}.title`) : t('game.journal.hidden_relic')}
                        </span>
                        {found ? (
                          <CheckCircle2 size={15} color="#10b981" />
                        ) : (
                          <Lock size={14} opacity={0.5} />
                        )}
                      </div>
                      <p style={{ fontSize: 12, opacity: 0.8, lineHeight: 1.45, margin: 0 }}>
                        {t(`game.collectibles.${item.id}.hint`)}
                      </p>
                    </div>
                  )
                })}
              </div>

              <div className="sticker-shelf-title">
                <Trophy size={14} />
                <span>
                  {t('game.trophies.section_title')} ({unlockedTrophies.length}/{ARCADE_TROPHIES.length})
                </span>
              </div>
              <div className="journal-grid">
                {ARCADE_TROPHIES.map((tr) => {
                  const won = unlockedTrophies.includes(tr.id)
                  return (
                    <div key={tr.id} className={`trophy-sticker ${won ? 'done' : ''}`}>
                      <span className="trophy-sticker-icon" style={{ opacity: won ? 1 : 0.4 }}>
                        {tr.emoji}
                      </span>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 700, fontSize: 13 }}>{t(`game.trophies.${tr.id}`)}</div>
                        <div style={{ fontSize: 11, opacity: 0.7 }}>{tr.label}</div>
                      </div>
                      {won ? <CheckCircle2 size={16} color="#f59e0b" /> : <Lock size={14} opacity={0.45} />}
                    </div>
                  )
                })}
              </div>
            </>
          )}

          {journalTab === 'achievements' && (
            <div className="journal-grid">
              {ACHIEVEMENTS.map((ach) => {
                const unlocked = unlockedAchievements.includes(ach.id)
                return (
                  <div key={ach.id} className={`journal-card ${unlocked ? 'done' : ''}`}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{ fontWeight: 700, fontSize: 13.5 }}>
                        {ach.icon} {t(`game.achievements.${ach.id}.title`)}
                      </span>
                      {unlocked ? (
                        <CheckCircle2 size={15} color="#10b981" />
                      ) : (
                        <Lock size={14} opacity={0.5} />
                      )}
                    </div>
                    <p style={{ fontSize: 12, opacity: 0.8, lineHeight: 1.45, margin: 0 }}>
                      {t(`game.achievements.${ach.id}.desc`)}
                    </p>
                    <div style={{ fontSize: 11, fontWeight: 700, opacity: 0.7 }}>+{ach.xp} XP</div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        <div className="journal-footer">
          <span style={{ opacity: 0.7 }}>{t('game.journal.autosave_note')}</span>
          <button
            type="button"
            onClick={resetExplorationProgress}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '5px 10px',
              borderRadius: 8,
              border: '1px solid rgba(239,68,68,0.35)',
              background: 'rgba(239,68,68,0.1)',
              color: '#ef4444',
              fontSize: 11.5,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <RotateCcw size={12} />
            <span>{t('game.journal.reset')}</span>
          </button>
        </div>
      </div>
    </div>
  )
}

export default memo(ExplorationJournal)
