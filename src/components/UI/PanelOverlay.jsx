import useStore from '../../store/useStore'
import { useSounds } from '../../utils/useSounds'
import { selectIsStudioDark } from '../../utils/uiLayoutState'
import { Cat, PartyPopper } from 'lucide-react'
import {
  ProjectsPanel,
  SkillsPanel,
  BooksPanel,
  AboutPanel,
  ContactPanel,
} from '../Panels'
import './Panels.css'

/**
 * PanelOverlay - Modal manager for Portfolio panels
 * Uses Compound / Container-Presenter design pattern.
 * Seamless Camera-to-OS transition delay (Henry Heffernan style)
 */
function PanelOverlay() {
  const activePanel = useStore((state) => state.activePanel)
  const closePanel = useStore((state) => state.closePanel)
  const showEasterEgg = useStore((state) => state.showEasterEgg)
  const isDark = useStore(selectIsStudioDark)
  const { playClick } = useSounds()

  // TVGameOverlay handles 'playground'
  if (activePanel === 'playground') return null

  // WorkstationOverlay handles 'projects' (Góc nhìn trạm máy tính trong phòng 3D - Image 2)
  if (activePanel === 'projects') return null

  if (!activePanel && !showEasterEgg) return null

  const handleClose = () => {
    playClick()
    closePanel()
  }

  // Easter Egg display
  if (showEasterEgg) {
    return (
      <div className="easter-egg-overlay">
        <div className={`easter-egg-content ${isDark ? 'dark' : ''}`}>
          <span className="easter-egg-emoji">
            <Cat size={64} />
          </span>
          <p>
            Meow! You found me!{' '}
            <PartyPopper size={20} style={{ display: 'inline', verticalAlign: 'middle' }} />
          </p>
        </div>
      </div>
    )
  }

  const renderPanel = () => {
    switch (activePanel) {
      case 'skills':
        return <SkillsPanel />
      case 'contact':
        return <ContactPanel />
      case 'about':
        return <AboutPanel />
      case 'blog':
        return <BooksPanel />
      default:
        return null
    }
  }

  return (
    <div className={`panel-overlay ${isDark ? 'dark' : ''}`} onClick={handleClose}>
      <div
        className={`panel-container ${isDark ? 'dark' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        <button className="panel-close" onClick={handleClose} aria-label="Close">
          ×
        </button>
        <div className="panel-scroll-content">{renderPanel()}</div>
      </div>
    </div>
  )
}

export default PanelOverlay
