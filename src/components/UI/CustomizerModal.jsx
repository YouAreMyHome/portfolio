import { memo, useRef, useState } from 'react'
import {
  X,
  Palette,
  Check,
  Glasses,
  Headphones,
  Crown,
  Lock,
  Ban,
  Sparkles,
  Share2,
  Lightbulb,
  Bookmark,
  Trash2,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import useStore from '../../store/useStore'
import { emitSound } from '../../utils/eventBus'
import { buildRoomShareUrl } from '../../utils/roomUrlParams'
import { useFocusTrap } from '../../utils/useFocusTrap'
import './CustomizerModal.css'

const FLANNEL_OPTIONS = [
  { id: 'navy', color: '#1e3a8a' },
  { id: 'sage', color: '#166534' },
  { id: 'terracotta', color: '#c2410c' },
  { id: 'charcoal', color: '#334155' },
  { id: 'lavender', color: '#6d28d9' },
]

const ACCESSORY_OPTIONS = [
  { id: 'none', icon: <Ban size={16} /> },
  { id: 'glasses', icon: <Glasses size={16} /> },
  { id: 'headphones', icon: <Headphones size={16} /> },
  { id: 'beanie', icon: <Sparkles size={16} /> },
  { id: 'crown', icon: <Crown size={16} /> },
]

const RUG_OPTIONS = [
  { id: 'terracotta', inner: '#ede6db', border: '#8c4e3e' },
  { id: 'matcha', inner: '#eef3ea', border: '#4a6b53' },
  { id: 'indigo', inner: '#e8edf5', border: '#4f46e5' },
]

const WALL_OPTIONS = [
  { id: 'cream', color: '#f3ebd8' },
  { id: 'sage', color: '#dce7dc' },
  { id: 'midnight', color: '#243044' },
  { id: 'sakura', color: '#f5e6ea' },
]

const LED_OPTIONS = [
  { id: 'indigo', color: '#818cf8' },
  { id: 'cyan', color: '#22d3ee' },
  { id: 'amber', color: '#f59e0b' },
  { id: 'rose', color: '#fb7185' },
  { id: 'emerald', color: '#34d399' },
]

const CAT_OPTIONS = [
  { id: 'tuxedo', color: '#4B5563', accent: '#F3F4F6' },
  { id: 'ginger', color: '#d97706', accent: '#fef3c7' },
  { id: 'calico', color: '#78350f', accent: '#fff7ed' },
  { id: 'snow', color: '#cbd5e1', accent: '#ffffff' },
]

const SEASON_OPTIONS = [
  { id: 'auto', emoji: '🌍' },
  { id: 'spring', emoji: '🌸' },
  { id: 'summer', emoji: '☀️' },
  { id: 'autumn', emoji: '🍂' },
  { id: 'winter', emoji: '❄️' },
  { id: 'festival', emoji: '🎆' },
]

function CustomizerModal() {
  const { t } = useTranslation()
  const showCustomizer = useStore((state) => state.showCustomizer)
  const closeCustomizer = useStore((state) => state.closeCustomizer)
  const avatarFlannel = useStore((state) => state.avatarFlannel)
  const setAvatarFlannel = useStore((state) => state.setAvatarFlannel)
  const avatarAccessory = useStore((state) => state.avatarAccessory)
  const setAvatarAccessory = useStore((state) => state.setAvatarAccessory)
  const rugTheme = useStore((state) => state.rugTheme)
  const setRugTheme = useStore((state) => state.setRugTheme)
  const wallTheme = useStore((state) => state.wallTheme)
  const setWallTheme = useStore((state) => state.setWallTheme)
  const deskLedTheme = useStore((state) => state.deskLedTheme)
  const setDeskLedTheme = useStore((state) => state.setDeskLedTheme)
  const catTheme = useStore((state) => state.catTheme)
  const setCatTheme = useStore((state) => state.setCatTheme)
  const seasonTheme = useStore((state) => state.seasonTheme)
  const setSeasonTheme = useStore((state) => state.setSeasonTheme)
  const crownUnlocked = useStore((state) => state.crownUnlocked)
  const isNightMode = useStore((state) => state.isNightMode)
  const lightingPreset = useStore((state) => state.lightingPreset)
  const deskLampOn = useStore((state) => state.deskLampOn)
  const toggleDeskLamp = useStore((state) => state.toggleDeskLamp)
  const stringLightsOn = useStore((state) => state.stringLightsOn)
  const toggleStringLights = useStore((state) => state.toggleStringLights)
  const bedLampOn = useStore((state) => state.bedLampOn)
  const toggleBedLamp = useStore((state) => state.toggleBedLamp)
  const roomMoodSlots = useStore((state) => state.roomMoodSlots)
  const saveRoomMoodSlot = useStore((state) => state.saveRoomMoodSlot)
  const applyRoomMoodSlot = useStore((state) => state.applyRoomMoodSlot)
  const clearRoomMoodSlot = useStore((state) => state.clearRoomMoodSlot)

  const [shareCopied, setShareCopied] = useState(false)
  const [moodCopied, setMoodCopied] = useState(false)
  const dialogRef = useRef(null)
  useFocusTrap(dialogRef, showCustomizer)

  if (!showCustomizer) return null

  const activePreset = isNightMode ? 'night' : lightingPreset || 'morning'
  const isDark =
    isNightMode || activePreset === 'rainy' || activePreset === 'sunset' || activePreset === 'aurora'

  const handleCopyMoodLink = async () => {
    emitSound('click')
    try {
      const shareUrl = buildRoomShareUrl(
        window.location.origin,
        window.location.pathname,
        useStore.getState()
      )
      await navigator.clipboard?.writeText(shareUrl)
      setMoodCopied(true)
      setTimeout(() => setMoodCopied(false), 2000)
    } catch {}
  }

  const handleShareRoom = async () => {
    emitSound('click')
    try {
      const { getOrCreateVisitorId, getVisitorName } = await import('../../services/dataService')
      const id = getOrCreateVisitorId()
      const name = getVisitorName()
      const url = new URL(window.location.origin + window.location.pathname)
      url.searchParams.set('visit', id)
      url.searchParams.set('name', name)
      url.searchParams.set('wall', wallTheme)
      url.searchParams.set('led', deskLedTheme)
      url.searchParams.set('cat', catTheme)
      url.searchParams.set('rug', rugTheme)
      url.searchParams.set('flannel', avatarFlannel)
      url.searchParams.set('acc', avatarAccessory)
      await navigator.clipboard?.writeText(url.toString())
      setShareCopied(true)
      setTimeout(() => setShareCopied(false), 2000)
    } catch {}
  }

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={t('game.customizer.title')}
      className={`customizer-panel ${isDark ? 'dark' : ''}`}
    >
      <div className="customizer-header">
        <div className="customizer-title">
          <Palette size={16} />
          <span>{t('game.customizer.title')}</span>
        </div>
        <button
          type="button"
          className="customizer-close"
          onClick={closeCustomizer}
          aria-label="Close"
        >
          <X size={15} />
        </button>
      </div>

      {/* Outfit Flannel */}
      <div className="customizer-section">
        <span className="customizer-label">{t('game.customizer.outfit')}</span>
        <div className="customizer-swatches">
          {FLANNEL_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`customizer-swatch-btn ${avatarFlannel === opt.id ? 'active' : ''}`}
              style={{ backgroundColor: opt.color }}
              onClick={() => setAvatarFlannel(opt.id)}
              title={t(`game.customizer.flannels.${opt.id}`)}
            >
              {avatarFlannel === opt.id && <Check size={15} strokeWidth={3} />}
            </button>
          ))}
        </div>
      </div>

      {/* Headwear & Accessory */}
      <div className="customizer-section">
        <span className="customizer-label">{t('game.customizer.accessory')}</span>
        <div className="customizer-chips">
          {ACCESSORY_OPTIONS.map((opt) => {
            const isLocked = opt.id === 'crown' && !crownUnlocked
            return (
              <button
                key={opt.id}
                type="button"
                disabled={isLocked}
                className={`customizer-chip-btn ${avatarAccessory === opt.id ? 'active' : ''}`}
                onClick={() => setAvatarAccessory(opt.id)}
                title={isLocked ? t('game.customizer.locked') : t(`game.customizer.accessories.${opt.id}`)}
              >
                {isLocked && <Lock size={10} className="customizer-lock-badge" />}
                {opt.icon}
                <span>{t(`game.customizer.accessories.${opt.id}`)}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Wall Palette */}
      <div className="customizer-section">
        <span className="customizer-label">{t('game.customizer.wall')}</span>
        <div className="customizer-swatches">
          {WALL_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`customizer-swatch-btn ${wallTheme === opt.id ? 'active' : ''}`}
              style={{ backgroundColor: opt.color, color: opt.id === 'midnight' ? '#ffffff' : '#0f172a' }}
              onClick={() => setWallTheme(opt.id)}
              title={t(`game.customizer.walls.${opt.id}`)}
            >
              {wallTheme === opt.id && <Check size={15} strokeWidth={3} />}
            </button>
          ))}
        </div>
      </div>

      {/* Desk RGB LED */}
      <div className="customizer-section">
        <span className="customizer-label">{t('game.customizer.desk_led')}</span>
        <div className="customizer-swatches">
          {LED_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`customizer-swatch-btn ${deskLedTheme === opt.id ? 'active' : ''}`}
              style={{ backgroundColor: opt.color }}
              onClick={() => setDeskLedTheme(opt.id)}
              title={t(`game.customizer.leds.${opt.id}`)}
            >
              {deskLedTheme === opt.id && <Check size={15} strokeWidth={3} />}
            </button>
          ))}
        </div>
      </div>

      {/* Companion Cat Coat */}
      <div className="customizer-section">
        <span className="customizer-label">{t('game.customizer.cat_coat')}</span>
        <div className="customizer-cats">
          {CAT_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`customizer-rug-btn ${catTheme === opt.id ? 'active' : ''}`}
              onClick={() => setCatTheme(opt.id)}
            >
              <span
                className="customizer-rug-preview"
                style={{ backgroundColor: opt.color, borderColor: opt.accent }}
              />
              <span>{t(`game.customizer.cats.${opt.id}`)}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Rug Palette */}
      <div className="customizer-section">
        <span className="customizer-label">{t('game.customizer.rug')}</span>
        <div className="customizer-rugs">
          {RUG_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`customizer-rug-btn ${rugTheme === opt.id ? 'active' : ''}`}
              onClick={() => setRugTheme(opt.id)}
            >
              <span
                className="customizer-rug-preview"
                style={{ backgroundColor: opt.inner, borderColor: opt.border }}
              />
              <span>{t(`game.customizer.rugs.${opt.id}`)}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Dynamic Seasons */}
      <div className="customizer-section">
        <span className="customizer-label">{t('game.customizer.season')}</span>
        <div className="customizer-chips">
          {SEASON_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`customizer-chip-btn ${seasonTheme === opt.id ? 'active' : ''}`}
              onClick={() => setSeasonTheme(opt.id)}
            >
              <span style={{ fontSize: 15, lineHeight: 1 }}>{opt.emoji}</span>
              <span>{t(`game.customizer.seasons.${opt.id}`)}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Smart Home Lights */}
      <div className="customizer-section">
        <span className="customizer-label">{t('game.customizer.smart_lights')}</span>
        <div className="customizer-chips">
          <button
            type="button"
            className={`customizer-chip-btn ${deskLampOn ? 'active' : ''}`}
            onClick={toggleDeskLamp}
          >
            <Lightbulb size={14} />
            <span>{t('game.customizer.light_desk')}</span>
          </button>
          <button
            type="button"
            className={`customizer-chip-btn ${stringLightsOn ? 'active' : ''}`}
            onClick={toggleStringLights}
          >
            <Sparkles size={14} />
            <span>{t('game.customizer.light_fairy')}</span>
          </button>
          <button
            type="button"
            className={`customizer-chip-btn ${bedLampOn ? 'active' : ''}`}
            onClick={toggleBedLamp}
          >
            <Lightbulb size={14} />
            <span>{t('game.customizer.light_bed')}</span>
          </button>
        </div>
      </div>

      {/* Saved Room Mood Slots (3 Slots) */}
      <div className="customizer-section">
        <span className="customizer-label">{t('game.customizer.mood_slots')}</span>
        <div className="customizer-mood-slots">
          {[0, 1, 2].map((slotIdx) => {
            const saved = roomMoodSlots?.[slotIdx]
            const ledOpt = LED_OPTIONS.find((l) => l.id === saved?.deskLedTheme)
            return (
              <div key={slotIdx} className="customizer-mood-row">
                <div className="customizer-mood-info">
                  <span
                    className="customizer-mood-dot"
                    style={{ backgroundColor: ledOpt?.color || '#64748b' }}
                  />
                  <span>
                    {t('game.customizer.slot_label')} {slotIdx + 1}
                    {saved ? ` • ${saved.lightingPreset}` : ` (${t('game.customizer.slot_empty')})`}
                  </span>
                </div>
                <div className="customizer-mood-actions">
                  <button
                    type="button"
                    className="customizer-slot-btn"
                    onClick={() => saveRoomMoodSlot(slotIdx)}
                    title={t('game.customizer.slot_save')}
                  >
                    <Bookmark size={12} />
                    <span>{t('game.customizer.slot_save')}</span>
                  </button>
                  {saved && (
                    <>
                      <button
                        type="button"
                        className="customizer-slot-btn apply"
                        onClick={() => applyRoomMoodSlot(slotIdx)}
                      >
                        {t('game.customizer.slot_apply')}
                      </button>
                      <button
                        type="button"
                        className="customizer-slot-btn clear"
                        onClick={() => clearRoomMoodSlot(slotIdx)}
                        aria-label={t('game.customizer.slot_clear')}
                      >
                        <Trash2 size={12} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Shareable Room Mood Link & Visitor Room Link */}
      <button type="button" className="customizer-share-btn" onClick={handleCopyMoodLink}>
        {moodCopied ? <Check size={14} /> : <Share2 size={14} />}
        <span>
          {moodCopied ? t('game.customizer.mood_copied') : t('game.customizer.copy_mood_link')}
        </span>
      </button>

      <button type="button" className="customizer-share-btn" onClick={handleShareRoom}>
        {shareCopied ? <Check size={14} /> : <Share2 size={14} />}
        <span>{shareCopied ? t('game.customizer.share_copied') : t('game.customizer.share_room')}</span>
      </button>
    </div>
  )
}

export default memo(CustomizerModal)
