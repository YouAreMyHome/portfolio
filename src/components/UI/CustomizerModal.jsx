import { memo } from 'react'
import { X, Palette, Check, Glasses, Headphones, Crown, Lock, Ban, Sparkles } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import useStore from '../../store/useStore'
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
  const crownUnlocked = useStore((state) => state.crownUnlocked)
  const isNightMode = useStore((state) => state.isNightMode)
  const lightingPreset = useStore((state) => state.lightingPreset)

  if (!showCustomizer) return null

  const activePreset = isNightMode ? 'night' : lightingPreset || 'morning'
  const isDark =
    isNightMode || activePreset === 'rainy' || activePreset === 'sunset' || activePreset === 'aurora'

  return (
    <div className={`customizer-panel ${isDark ? 'dark' : ''}`}>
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
    </div>
  )
}

export default memo(CustomizerModal)
